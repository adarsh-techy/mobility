const express = require('express');
const router = express.Router();
const pool = require('../db');
const authMiddleware = require('../middleware/auth');

// GET /api/dashboard/stats?days=30
router.get('/stats', authMiddleware, async (req, res) => {
  const days = Math.max(1, parseInt(req.query.days) || 30);
  try {
    const [vehicles, activeOrders, pendingDeliveries, revenue, newOrders] = await Promise.all([
      pool.query('SELECT COUNT(*) FROM vehicles'),
      pool.query("SELECT COUNT(*) FROM orders WHERE status IN ('active','pending','processing','shipped')"),
      pool.query("SELECT COUNT(*) FROM orders WHERE status IN ('pending','processing')"),
      pool.query(
        'SELECT COALESCE(SUM(amount), 0) AS total FROM orders WHERE created_at >= NOW() - ($1 * INTERVAL \'1 day\')',
        [days]
      ),
      pool.query(
        'SELECT COUNT(*) FROM orders WHERE created_at >= NOW() - ($1 * INTERVAL \'1 day\')',
        [days]
      ),
    ]);
    res.json({
      totalVehicles:     parseInt(vehicles.rows[0].count),
      activeOrders:      parseInt(activeOrders.rows[0].count),
      pendingDeliveries: parseInt(pendingDeliveries.rows[0].count),
      dailyRevenue:      parseFloat(revenue.rows[0].total),
      newOrders:         parseInt(newOrders.rows[0].count),
      days,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/dashboard/revenue?days=30
router.get('/revenue', authMiddleware, async (req, res) => {
  const days = Math.max(1, parseInt(req.query.days) || 7);
  try {
    const result = await pool.query(
      `SELECT TO_CHAR(created_at, 'DD Mon') AS day,
              COUNT(*) AS orders,
              COALESCE(SUM(amount), 0) AS revenue
       FROM orders
       WHERE created_at >= NOW() - ($1 * INTERVAL '1 day')
       GROUP BY TO_CHAR(created_at, 'DD Mon'), DATE(created_at)
       ORDER BY DATE(created_at)`,
      [days]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/dashboard/orders?days=30
router.get('/orders', authMiddleware, async (req, res) => {
  const days = Math.max(1, parseInt(req.query.days) || 30);
  try {
    const result = await pool.query(
      `SELECT o.id, o.customer_name, v.model AS vehicle_model,
              o.status, o.created_at, o.payment_status, o.amount
       FROM orders o
       LEFT JOIN vehicles v ON o.vehicle_id = v.id
       WHERE o.created_at >= NOW() - ($1 * INTERVAL '1 day')
       ORDER BY o.created_at DESC
       LIMIT 10`,
      [days]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/dashboard/inventory
router.get('/inventory', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT status, COUNT(*) AS count FROM vehicles GROUP BY status"
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/dashboard/notifications
router.get('/notifications', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM notifications ORDER BY created_at DESC LIMIT 10'
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/dashboard/activities
router.get('/activities', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 'order' AS type, id, 'Order #' || id || ' — ' || status AS description, created_at
      FROM orders
      UNION ALL
      SELECT 'vehicle' AS type, id, 'Vehicle updated: ' || model, created_at
      FROM vehicles
      ORDER BY created_at DESC
      LIMIT 10
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
