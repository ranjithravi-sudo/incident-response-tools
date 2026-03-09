const { pool } = require('../config/db');
const { notifyEscalation } = require('./slack');

async function getEscalationRule(severity) {
  const { rows } = await pool.query(
    'SELECT * FROM escalation_rules WHERE severity = $1',
    [severity]
  );
  return rows[0] || null;
}

async function checkAndEscalate(incidentId) {
  const client = await pool.connect();
  try {
    const { rows } = await client.query(
      `SELECT i.*, t.name as team_name FROM incidents i
       LEFT JOIN teams t ON i.assigned_team_id = t.id
       WHERE i.id = $1 AND i.status NOT IN ('Resolved', 'Closed')`,
      [incidentId]
    );
    const incident = rows[0];
    if (!incident) return;

    const rule = await getEscalationRule(incident.severity);
    if (!rule || !rule.escalate_to_team_id || incident.escalated_at) return;

    const slaDeadline = new Date(incident.reported_at);
    slaDeadline.setMinutes(slaDeadline.getMinutes() + rule.sla_minutes);
    if (new Date() < slaDeadline) return;

    const { rows: [newTeam] } = await client.query(
      'SELECT name FROM teams WHERE id = $1',
      [rule.escalate_to_team_id]
    );

    await client.query(
      `UPDATE incidents SET assigned_team_id = $1, escalated_at = NOW(), updated_at = NOW() WHERE id = $2`,
      [rule.escalate_to_team_id, incidentId]
    );
    await client.query(
      `INSERT INTO incident_timeline (incident_id, event_type, description, metadata)
       VALUES ($1, 'escalation', 'Escalated due to SLA breach', $2)`,
      [incidentId, JSON.stringify({ from_team: incident.assigned_team_id, to_team: rule.escalate_to_team_id })]
    );

    const updated = { ...incident, assigned_team_id: rule.escalate_to_team_id };
    await notifyEscalation(updated, newTeam?.name || 'Unknown');
  } finally {
    client.release();
  }
}

async function runSlaChecks() {
  const { rows } = await pool.query(
    `SELECT id FROM incidents WHERE status NOT IN ('Resolved', 'Closed') AND escalated_at IS NULL`
  );
  for (const { id } of rows) {
    await checkAndEscalate(id);
  }
}

module.exports = { getEscalationRule, checkAndEscalate, runSlaChecks };
