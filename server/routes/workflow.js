const express = require('express');
const router = express.Router();
const pool = require('../db');
const authMiddleware = require('../middleware/auth');

const WORKFLOW_STAGES = ['Verification', 'Sales', 'Insurance', 'RTO', 'PDI', 'Accessories', 'Accounts', 'Delivery'];

// GET all workflow stages for an order
router.get('/:orderId', authMiddleware, async (req, res) => {
  try {
    const stages = await pool.query(
      'SELECT * FROM order_workflow_stages WHERE order_id = $1 ORDER BY stage_index ASC',
      [req.params.orderId]
    );
    const order = await pool.query(
      'SELECT current_department, sla_deadline, escalated, status FROM orders WHERE id = $1',
      [req.params.orderId]
    );
    if (!order.rows.length) return res.status(404).json({ error: 'Order not found' });
    res.json({ stages: stages.rows, current: order.rows[0], allStages: WORKFLOW_STAGES });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST - advance order to next workflow stage
router.post('/:orderId/advance', authMiddleware, async (req, res) => {
  const isAuthorized = ['Super Admin', 'Admin', 'Staff', 'Manager'].includes(req.user.role);
  if (!isAuthorized) return res.status(403).json({ error: 'Not authorized' });
  const { orderId } = req.params;
  const { remarks } = req.body;
  try {
    const orderRes = await pool.query('SELECT current_department, status FROM orders WHERE id = $1', [orderId]);
    if (!orderRes.rows.length) return res.status(404).json({ error: 'Order not found' });

    const currentDept = orderRes.rows[0].current_department || WORKFLOW_STAGES[0];
    const currentIdx = WORKFLOW_STAGES.indexOf(currentDept);
    const nextDept = currentIdx < WORKFLOW_STAGES.length - 1 ? WORKFLOW_STAGES[currentIdx + 1] : null;

    // Mark current stage as completed
    await pool.query(
      `INSERT INTO order_workflow_stages (order_id, department, stage_index, status, completed_at, remarks)
       VALUES ($1, $2, $3, 'completed', NOW(), $4)
       ON CONFLICT (order_id, department) DO UPDATE SET status = 'completed', completed_at = NOW(), remarks = EXCLUDED.remarks`,
      [orderId, currentDept, currentIdx, remarks || null]
    );

    let slaDeadline = null;
    let newStatus = 'active';

    if (nextDept) {
      const slaRes = await pool.query('SELECT sla_hours FROM sla_settings WHERE department = $1', [nextDept]);
      const hours = slaRes.rows[0]?.sla_hours || 24;
      slaDeadline = new Date(Date.now() + hours * 3600 * 1000);

      await pool.query(
        `INSERT INTO order_workflow_stages (order_id, department, stage_index, status)
         VALUES ($1, $2, $3, 'in_progress')
         ON CONFLICT (order_id, department) DO UPDATE SET status = 'in_progress'`,
        [orderId, nextDept, currentIdx + 1]
      );
    } else {
      newStatus = 'delivered';
    }

    await pool.query(
      `UPDATE orders SET current_department = $1, sla_deadline = $2, status = $3, escalated = false WHERE id = $4`,
      [nextDept, slaDeadline, newStatus, orderId]
    );

    res.json({ current_department: nextDept, sla_deadline: slaDeadline, status: newStatus });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// GET - workflow summary for all active orders (for dashboard/SLA view)
router.get('/', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        o.id, o.customer_name, o.current_department, o.sla_deadline, o.escalated, o.status,
        v.model AS vehicle_model
      FROM orders o
      LEFT JOIN vehicles v ON o.vehicle_id = v.id
      WHERE o.status NOT IN ('cancelled', 'completed', 'delivered')
      ORDER BY o.current_department, o.sla_deadline ASC NULLS LAST
    `);
    res.json({ orders: result.rows, stages: WORKFLOW_STAGES });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
