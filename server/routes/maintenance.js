const express = require('express');
const router = express.Router();
const pool = require('../db');
const authMiddleware = require('../middleware/auth');

// GET all maintenance records
router.get('/', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT mr.*, v.model AS vehicle_model, v.registration_number, v.image_url
      FROM maintenance_records mr
      LEFT JOIN vehicles v ON mr.vehicle_id = v.id
      ORDER BY mr.service_date DESC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// GET upcoming maintenance alerts (next 30 days)
router.get('/alerts', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT mr.*, v.model AS vehicle_model, v.registration_number
      FROM maintenance_records mr
      LEFT JOIN vehicles v ON mr.vehicle_id = v.id
      WHERE mr.next_service_date IS NOT NULL
        AND mr.next_service_date <= NOW() + INTERVAL '30 days'
        AND mr.next_service_date >= NOW() - INTERVAL '7 days'
      ORDER BY mr.next_service_date ASC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// GET records for a specific vehicle
router.get('/vehicle/:vehicleId', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM maintenance_records WHERE vehicle_id = $1 ORDER BY service_date DESC',
      [req.params.vehicleId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST - create maintenance record
router.post('/', authMiddleware, async (req, res) => {
  if (!['Super Admin', 'Admin', 'Staff', 'Manager'].includes(req.user.role))
    return res.status(403).json({ error: 'Not authorized' });
  const { vehicle_id, service_type, service_date, next_service_date, odometer, cost, technician, notes } = req.body;
  if (!vehicle_id || !service_type) return res.status(400).json({ error: 'vehicle_id and service_type required' });
  try {
    const result = await pool.query(
      `INSERT INTO maintenance_records (vehicle_id, service_type, service_date, next_service_date, odometer, cost, technician, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [vehicle_id, service_type, service_date || null, next_service_date || null, odometer || null, cost || null, technician || null, notes || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// PATCH - update maintenance record
router.patch('/:id', authMiddleware, async (req, res) => {
  if (!['Super Admin', 'Admin', 'Staff', 'Manager'].includes(req.user.role))
    return res.status(403).json({ error: 'Not authorized' });
  const { service_type, service_date, next_service_date, odometer, cost, technician, notes } = req.body;
  try {
    const result = await pool.query(
      `UPDATE maintenance_records
       SET service_type = COALESCE($1, service_type),
           service_date = COALESCE($2, service_date),
           next_service_date = COALESCE($3, next_service_date),
           odometer = COALESCE($4, odometer),
           cost = COALESCE($5, cost),
           technician = COALESCE($6, technician),
           notes = COALESCE($7, notes)
       WHERE id = $8 RETURNING *`,
      [service_type, service_date, next_service_date, odometer, cost, technician, notes, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Record not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE maintenance record
router.delete('/:id', authMiddleware, async (req, res) => {
  if (!['Super Admin', 'Admin'].includes(req.user.role))
    return res.status(403).json({ error: 'Not authorized' });
  try {
    await pool.query('DELETE FROM maintenance_records WHERE id = $1', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
