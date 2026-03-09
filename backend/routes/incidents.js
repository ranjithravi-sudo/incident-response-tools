const express = require('express');
const { pool } = require('../config/db');
const { notifyNewIncident, notifyStatusChange, createWarRoomChannel } = require('../services/slack');
const { checkAndEscalate } = require('../services/escalation');
const router = express.Router();

const STATUSES = ['Open', 'Investigating', 'Mitigating', 'Resolved', 'Closed'];
const SEVERITIES = ['P0', 'P1', 'P2', 'P3', 'P4'];

router.get('/', async (req, res) => {
  const { status, severity, teamId } = req.query;
  try {
    let query = `
      SELECT i.*, t.name as assigned_team_name
      FROM incidents i
      LEFT JOIN teams t ON i.assigned_team_id = t.id
      WHERE 1=1
    `;
    const params = [];
    let idx = 1;
    if (status) { query += ` AND i.status = $${idx}`; params.push(status); idx++; }
    if (severity) { query += ` AND i.severity = $${idx}`; params.push(severity); idx++; }
    if (teamId) { query += ` AND i.assigned_team_id = $${idx}`; params.push(teamId); idx++; }
    query += ' ORDER BY i.created_at DESC';
    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

async function enrichWithSla(rows) {
  if (!rows.length) return rows;
  const { rows: rules } = await pool.query('SELECT severity, sla_minutes FROM escalation_rules');
  const slaBySeverity = Object.fromEntries((rules || []).map((r) => [r.severity, r.sla_minutes]));
  return rows.map((row) => {
    const slaMinutes = slaBySeverity[row.severity];
    const sla_deadline = slaMinutes && row.reported_at
      ? new Date(new Date(row.reported_at).getTime() + slaMinutes * 60 * 1000).toISOString()
      : null;
    return { ...row, sla_minutes: slaMinutes ?? null, sla_deadline };
  });
}

router.get('/dashboard', async (req, res) => {
  try {
    const { rows: active } = await pool.query(`
      SELECT i.*, t.name as assigned_team_name
      FROM incidents i
      LEFT JOIN teams t ON i.assigned_team_id = t.id
      WHERE i.status NOT IN ('Resolved', 'Closed')
      ORDER BY
        CASE i.severity WHEN 'P0' THEN 0 WHEN 'P1' THEN 1 WHEN 'P2' THEN 2 WHEN 'P3' THEN 3 ELSE 4 END,
        i.created_at ASC
    `);
    const { rows: counts } = await pool.query(`
      SELECT status, COUNT(*) as count FROM incidents GROUP BY status
    `);
    const byStatus = Object.fromEntries(counts.map(c => [c.status, parseInt(c.count, 10)]));
    const activeWithSla = await enrichWithSla(active);
    res.json({ activeIncidents: activeWithSla, countsByStatus: byStatus });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/metrics', async (req, res) => {
  try {
    const { rows: mttaRows } = await pool.query(`
      SELECT AVG(EXTRACT(EPOCH FROM (acknowledged_at - reported_at)) / 60) as mtta_minutes
      FROM incidents WHERE acknowledged_at IS NOT NULL
    `);
    const { rows: mttrRows } = await pool.query(`
      SELECT AVG(EXTRACT(EPOCH FROM (resolved_at - reported_at)) / 60) as mttr_minutes
      FROM incidents WHERE resolved_at IS NOT NULL
    `);
    const mtta = mttaRows[0]?.mtta_minutes ? Math.round(parseFloat(mttaRows[0].mtta_minutes)) : null;
    const mttr = mttrRows[0]?.mttr_minutes ? Math.round(parseFloat(mttrRows[0].mttr_minutes)) : null;
    res.json({ mttaMinutes: mtta, mttrMinutes: mttr });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT i.*, t.name as assigned_team_name
      FROM incidents i
      LEFT JOIN teams t ON i.assigned_team_id = t.id
      WHERE i.id = $1
    `, [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Incident not found' });
    const [enriched] = await enrichWithSla(rows);
    res.json(enriched);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  const { title, description, severity, assigned_team_id } = req.body;
  if (!title || !severity) {
    return res.status(400).json({ error: 'title and severity are required' });
  }
  if (!SEVERITIES.includes(severity)) {
    return res.status(400).json({ error: 'severity must be P0, P1, P2, P3, or P4' });
  }
  const client = await pool.connect();
  try {
    const { rows } = await client.query(
      `INSERT INTO incidents (title, description, severity, assigned_team_id)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [title, description || null, severity, assigned_team_id || null]
    );
    const incident = rows[0];
    await client.query(
      `INSERT INTO incident_timeline (incident_id, event_type, description)
       VALUES ($1, 'created', 'Incident created')`,
      [incident.id]
    );
    const { rows: [teamRow] } = await client.query(
      'SELECT name FROM teams WHERE id = $1',
      [incident.assigned_team_id]
    );
    const teamName = teamRow?.name || 'Unassigned';
    await notifyNewIncident(incident, teamName);
    if (['P0', 'P1'].includes(incident.severity)) {
      const warRoomChannelId = await createWarRoomChannel(incident, teamName);
      if (warRoomChannelId) {
        await client.query(
          'UPDATE incidents SET war_room_channel_id = $1, updated_at = NOW() WHERE id = $2',
          [warRoomChannelId, incident.id]
        );
        incident.war_room_channel_id = warRoomChannelId;
      }
    }
    const io = req.app.get('io');
    if (io) {
      io.emit('incident_created', incident);
    }
    res.status(201).json(incident);
  } catch (err) {
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

router.patch('/:id', async (req, res) => {
  const { id } = req.params;
  const { status, assigned_team_id, title, description } = req.body;
  const client = await pool.connect();
  try {
    const { rows: existing } = await client.query('SELECT * FROM incidents WHERE id = $1', [id]);
    if (!existing[0]) return res.status(404).json({ error: 'Incident not found' });
    const old = existing[0];

    const updates = [];
    const values = [];
    let idx = 1;
    if (status !== undefined) {
      if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid status' });
      updates.push(`status = $${idx++}`);
      values.push(status);
      if (status === 'Investigating' && !old.acknowledged_at) {
        updates.push('acknowledged_at = NOW()');
      }
      if (status === 'Resolved') {
        updates.push('resolved_at = NOW()');
      }
      if (status === 'Closed') {
        updates.push('closed_at = NOW()');
      }
    }
    if (assigned_team_id !== undefined) {
      updates.push(`assigned_team_id = $${idx++}`);
      values.push(assigned_team_id);
    }
    if (title !== undefined) {
      updates.push(`title = $${idx++}`);
      values.push(title);
    }
    if (description !== undefined) {
      updates.push(`description = $${idx++}`);
      values.push(description);
    }
    if (updates.length === 0) return res.json(old);

    updates.push('updated_at = NOW()');
    values.push(id);
    const { rows } = await client.query(
      `UPDATE incidents SET ${updates.join(', ')} WHERE id = $${idx} RETURNING *`,
      values
    );
    const updated = rows[0];
    if (status && status !== old.status) {
      const { rows: [t] } = await client.query('SELECT name FROM teams WHERE id = $1', [updated.assigned_team_id]);
      await notifyStatusChange(updated, old.status, t?.name || 'Unassigned');
    }
    if (status) {
      await client.query(
        `INSERT INTO incident_timeline (incident_id, event_type, description) VALUES ($1, $2, $3)`,
        [id, 'status_change', `Status changed to ${updated.status}`]
      );
    }
    await checkAndEscalate(id);
    const io = req.app.get('io');
    if (io) {
      io.emit('incident_updated', updated);
      io.to(`incident:${id}`).emit('incident_updated', updated);
    }
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { rowCount } = await pool.query('DELETE FROM incidents WHERE id = $1', [req.params.id]);
    if (rowCount === 0) return res.status(404).json({ error: 'Incident not found' });
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
