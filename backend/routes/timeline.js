const express = require('express');
const { pool } = require('../config/db');
const router = express.Router();

function getIo(req) {
  return req.app.get && req.app.get('io');
}

router.get('/incident/:incidentId', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT * FROM incident_timeline WHERE incident_id = $1 ORDER BY created_at ASC`,
      [req.params.incidentId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/incident/:incidentId', async (req, res) => {
  const { incidentId } = req.params;
  const { event_type, description, created_by, metadata } = req.body;
  if (!event_type) return res.status(400).json({ error: 'event_type is required' });
  try {
    const { rows } = await pool.query(
      `INSERT INTO incident_timeline (incident_id, event_type, description, created_by, metadata)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [incidentId, event_type, description || null, created_by || null, metadata ? JSON.stringify(metadata) : null]
    );
    const io = getIo(req);
    if (io) {
      io.emit('timeline_updated', { incidentId, event: rows[0] });
      io.to(`incident:${incidentId}`).emit('timeline_updated', { incidentId, event: rows[0] });
    }
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
