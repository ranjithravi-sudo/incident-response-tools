const express = require('express');
const { pool } = require('../config/db');
const router = express.Router();

router.get('/incident/:incidentId', async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM post_incident_review WHERE incident_id = $1',
      [req.params.incidentId]
    );
    const pir = rows[0] || null;
    if (pir && Array.isArray(pir.action_items)) {
      pir.action_items = typeof pir.action_items === 'string' ? JSON.parse(pir.action_items || '[]') : pir.action_items;
    }
    res.json(pir);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/incident/:incidentId', async (req, res) => {
  const { incidentId } = req.params;
  const { status, scheduled_at, completed_at, summary, action_items } = req.body;
  try {
    const { rows } = await pool.query(
      `INSERT INTO post_incident_review (incident_id, status, scheduled_at, completed_at, summary, action_items)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (incident_id) DO UPDATE SET
         status = COALESCE(EXCLUDED.status, post_incident_review.status),
         scheduled_at = COALESCE(EXCLUDED.scheduled_at, post_incident_review.scheduled_at),
         completed_at = COALESCE(EXCLUDED.completed_at, post_incident_review.completed_at),
         summary = COALESCE(EXCLUDED.summary, post_incident_review.summary),
         action_items = COALESCE(EXCLUDED.action_items::jsonb, post_incident_review.action_items),
         updated_at = NOW()
       RETURNING *`,
      [
        incidentId,
        status ?? 'draft',
        scheduled_at || null,
        completed_at || null,
        summary || null,
        action_items ? JSON.stringify(Array.isArray(action_items) ? action_items : []) : '[]',
      ]
    );
    const pir = rows[0];
    if (pir && typeof pir.action_items === 'string') {
      pir.action_items = JSON.parse(pir.action_items || '[]');
    }
    res.json(pir);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/incident/:incidentId/complete', async (req, res) => {
  const { incidentId } = req.params;
  const { summary, action_items } = req.body;
  try {
    const { rows } = await pool.query(
      `INSERT INTO post_incident_review (incident_id, status, completed_at, summary, action_items)
       VALUES ($1, 'completed', NOW(), $2, $3)
       ON CONFLICT (incident_id) DO UPDATE SET
         status = 'completed',
         completed_at = NOW(),
         summary = COALESCE(EXCLUDED.summary, post_incident_review.summary),
         action_items = COALESCE(EXCLUDED.action_items::jsonb, post_incident_review.action_items),
         updated_at = NOW()
       RETURNING *`,
      [incidentId, summary || null, action_items ? JSON.stringify(action_items) : '[]']
    );
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
