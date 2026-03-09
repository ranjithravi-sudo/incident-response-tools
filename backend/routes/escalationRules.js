const express = require('express');
const { pool } = require('../config/db');
const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT er.*, t.name as escalate_to_team_name
      FROM escalation_rules er
      LEFT JOIN teams t ON er.escalate_to_team_id = t.id
      ORDER BY er.severity
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:severity', async (req, res) => {
  const { severity } = req.params;
  const { sla_minutes, escalate_to_team_id } = req.body;
  if (!['P0', 'P1', 'P2', 'P3', 'P4'].includes(severity)) {
    return res.status(400).json({ error: 'Invalid severity' });
  }
  try {
    const { rows } = await pool.query(
      `INSERT INTO escalation_rules (severity, sla_minutes, escalate_to_team_id)
       VALUES ($1, $2, $3)
       ON CONFLICT (severity) DO UPDATE SET
         sla_minutes = EXCLUDED.sla_minutes,
         escalate_to_team_id = EXCLUDED.escalate_to_team_id
       RETURNING *`,
      [severity, sla_minutes ?? 60, escalate_to_team_id || null]
    );
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
