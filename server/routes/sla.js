const express = require('express');
const router = express.Router();
const pool = require('../db');
const authMiddleware = require('../middleware/auth');

// GET SLA settings for all departments
router.get('/settings', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM sla_settings ORDER BY id');
    res.json(result.rows);
  } catch (err) {
    console.error('SLA settings fetch error:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT - update SLA hours for a department
router.put('/settings/:department', authMiddleware, async (req, res) => {
  if (!['Super Admin', 'Admin'].includes(req.user.role))
    return res.status(403).json({ error: 'Not authorized' });
  const { department } = req.params;
  const { sla_hours } = req.body;
  if (!sla_hours || isNaN(sla_hours)) return res.status(400).json({ error: 'Valid sla_hours required' });
  try {
    const result = await pool.query(
      `INSERT INTO sla_settings (department, sla_hours)
       VALUES ($1, $2)
       ON CONFLICT (department) DO UPDATE SET sla_hours = $2, updated_at = NOW()
       RETURNING *`,
      [department, parseInt(sla_hours)]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// GET - active orders with SLA status
router.get('/status', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        o.id, o.customer_name, o.current_department, o.sla_deadline, o.escalated,
        o.status, o.created_at,
        v.model AS vehicle_model,
        CASE
          WHEN o.sla_deadline IS NULL THEN 'no_sla'
          WHEN NOW() > o.sla_deadline THEN 'breached'
          WHEN NOW() > o.sla_deadline - INTERVAL '2 hours' THEN 'warning'
          ELSE 'on_time'
        END AS sla_status,
        EXTRACT(EPOCH FROM (o.sla_deadline - NOW())) / 3600 AS hours_remaining
      FROM orders o
      LEFT JOIN vehicles v ON o.vehicle_id = v.id
      WHERE o.status NOT IN ('delivered', 'cancelled', 'completed')
      ORDER BY o.sla_deadline ASC NULLS LAST
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST - escalate an order
router.post('/escalate/:orderId', authMiddleware, async (req, res) => {
  if (!['Super Admin', 'Admin', 'Manager'].includes(req.user.role))
    return res.status(403).json({ error: 'Not authorized' });
  const { orderId } = req.params;
  try {
    const result = await pool.query(
      `UPDATE orders SET escalated = true WHERE id = $1 RETURNING id, escalated, current_department`,
      [orderId]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Order not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
