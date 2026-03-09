const express = require('express');
const { pool } = require('../config/db');
const router = express.Router();

router.get('/incident/:incidentId', async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM root_cause_analysis WHERE incident_id = $1',
      [req.params.incidentId]
    );
    res.json(rows[0] || null);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/incident/:incidentId', async (req, res) => {
  const { incidentId } = req.params;
  const { summary, cause_category, contributing_factors, resolution_steps, prevention_actions } = req.body;
  try {
    const { rows } = await pool.query(
      `INSERT INTO root_cause_analysis (incident_id, summary, cause_category, contributing_factors, resolution_steps, prevention_actions)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (incident_id) DO UPDATE SET
         summary = COALESCE(EXCLUDED.summary, root_cause_analysis.summary),
         cause_category = COALESCE(EXCLUDED.cause_category, root_cause_analysis.cause_category),
         contributing_factors = COALESCE(EXCLUDED.contributing_factors, root_cause_analysis.contributing_factors),
         resolution_steps = COALESCE(EXCLUDED.resolution_steps, root_cause_analysis.resolution_steps),
         prevention_actions = COALESCE(EXCLUDED.prevention_actions, root_cause_analysis.prevention_actions),
         updated_at = NOW()
       RETURNING *`,
      [incidentId, summary || null, cause_category || null, contributing_factors || null, resolution_steps || null, prevention_actions || null]
    );
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
