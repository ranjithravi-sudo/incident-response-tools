const express = require('express');
const { pool } = require('../config/db');
const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM communication_templates ORDER BY name'
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM communication_templates WHERE id = $1',
      [req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Template not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  const { name, template_type, subject, body } = req.body;
  if (!name || !body) {
    return res.status(400).json({ error: 'name and body are required' });
  }
  try {
    const { rows } = await pool.query(
      `INSERT INTO communication_templates (name, template_type, subject, body)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [name, template_type || 'status_update', subject || null, body]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', async (req, res) => {
  const { name, template_type, subject, body } = req.body;
  try {
    const { rows } = await pool.query(
      `UPDATE communication_templates SET
         name = COALESCE($1, name),
         template_type = COALESCE($2, template_type),
         subject = COALESCE($3, subject),
         body = COALESCE($4, body),
         updated_at = NOW()
       WHERE id = $5 RETURNING *`,
      [name, template_type, subject, body, req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Template not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { rowCount } = await pool.query(
      'DELETE FROM communication_templates WHERE id = $1',
      [req.params.id]
    );
    if (rowCount === 0) return res.status(404).json({ error: 'Template not found' });
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
