const express = require('express');
const router = express.Router();
const pool = require('../db');
const authMiddleware = require('../middleware/auth');

// GET all PDI reports joined with vehicle, order, and customer details
router.get('/', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT r.*,
             v.model AS vehicle, v.registration_number AS reg,
             v.type AS vehicle_type, v.price,
             COALESCE(
               (SELECT url FROM vehicle_images
                WHERE vehicle_id = r.vehicle_id
                  AND LOWER(color) = LOWER(o.colour)
                LIMIT 1),
               v.image_url
             ) AS image_url,
             y.name AS yard_name, y.location AS yard_location,
             o.id AS order_id, o.customer_name, o.phone,
             o.delivery_type, o.address, o.city, o.created_at AS order_date,
             o.colour, o.pickup_date, o.assigned_staff,
             o.current_department AS order_stage
      FROM pdi_reports r
      LEFT JOIN vehicles v ON r.vehicle_id = v.id
      LEFT JOIN yards y ON v.yard_id = y.id
      LEFT JOIN LATERAL (
        SELECT * FROM orders
        WHERE vehicle_id = r.vehicle_id
        ORDER BY created_at DESC
        LIMIT 1
      ) o ON true
      ORDER BY r.created_at DESC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error fetching PDI reports' });
  }
});

// PUT /api/pdi/:id — Update PDI report status, inspector, notes
router.put('/:id', authMiddleware, async (req, res) => {
  const { id } = req.params;
  const { status, inspector, notes } = req.body;
  try {
    const result = await pool.query(
      `UPDATE pdi_reports
       SET status = COALESCE($1, status),
           inspector = COALESCE($2, inspector),
           notes = COALESCE($3, notes)
       WHERE id = $4
       RETURNING *, (SELECT model FROM vehicles WHERE id = pdi_reports.vehicle_id) AS vehicle,
                   (SELECT registration_number FROM vehicles WHERE id = pdi_reports.vehicle_id) AS reg`,
      [status, inspector, notes, id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'PDI report not found' });
    }
    const pdi = result.rows[0];

    // When PDI passes, confirm the order and advance workflow to Accessories
    let confirmedOrder = null;
    if (status === 'Passed') {
      const orderRes = await pool.query(
        `SELECT * FROM orders WHERE vehicle_id = $1 AND current_department = 'PDI' LIMIT 1`,
        [pdi.vehicle_id]
      );
      if (orderRes.rows.length > 0) {
        const order = orderRes.rows[0];
        confirmedOrder = { id: order.id, phone: order.phone, customer_name: order.customer_name };

        // Notify the customer
        if (order.user_id) {
          await pool.query(
            `INSERT INTO notifications (user_id, type, message) VALUES ($1, 'pdi_complete', $2)`,
            [order.user_id,
             `Your vehicle PDI inspection is complete and passed! Order #${order.id} is confirmed for delivery. Our team will contact you shortly to schedule delivery.`]
          );
        }

        // Get Accounts SLA hours and advance workflow
        const slaRes = await pool.query("SELECT sla_hours FROM sla_settings WHERE department = 'Accounts'");
        const hours = slaRes.rows[0]?.sla_hours || 24;
        const slaDeadline = new Date(Date.now() + hours * 3600 * 1000);

        // Mark PDI stage completed (index 4 in WORKFLOW_STAGES)
        await pool.query(
          `INSERT INTO order_workflow_stages (order_id, department, stage_index, status, completed_at)
           VALUES ($1, 'PDI', 4, 'completed', NOW())
           ON CONFLICT (order_id, department) DO UPDATE SET status='completed', completed_at=NOW()`,
          [order.id]
        );
        // Create Accounts stage as in_progress (index 6 in WORKFLOW_STAGES)
        await pool.query(
          `INSERT INTO order_workflow_stages (order_id, department, stage_index, status, started_at)
           VALUES ($1, 'Accounts', 6, 'in_progress', NOW())
           ON CONFLICT (order_id, department) DO UPDATE SET status='in_progress', started_at=NOW()`,
          [order.id]
        );
        // Advance order to Accounts
        await pool.query(
          `UPDATE orders SET current_department='Accounts', sla_deadline=$1, status='processing',
           delivery_step = CASE WHEN delivery_step < 3 THEN 3 ELSE delivery_step END
           WHERE id=$2`,
          [slaDeadline, order.id]
        );
      }
    }

    res.json(confirmedOrder ? { ...pdi, confirmed_order: confirmedOrder } : pdi);
  } catch (err) {
    console.error('Error updating PDI report:', err.message);
    res.status(500).json({ error: 'Server error updating PDI report' });
  }
});

// POST /api/pdi/:id/reset — wipe all old PDI data for this record
router.post('/:id/reset', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE pdi_reports
       SET status = 'Pending', inspector = NULL, notes = NULL
       WHERE id = $1
       RETURNING *`,
      [req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'PDI report not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/pdi/bulk — Super Admin bulk delete — must come before /:id to avoid route collision
router.delete('/bulk', authMiddleware, async (req, res) => {
  if (req.user.role !== 'Super Admin')
    return res.status(403).json({ error: 'Super Admin only' });
  const { ids } = req.body;
  if (!Array.isArray(ids) || !ids.length)
    return res.status(400).json({ error: 'ids array required' });
  try {
    await pool.query('DELETE FROM pdi_reports WHERE id = ANY($1::int[])', [ids]);
    res.json({ ok: true, deleted: ids.length });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// DELETE /api/pdi/:id — Super Admin only
router.delete('/:id', authMiddleware, async (req, res) => {
  if (req.user.role !== 'Super Admin')
    return res.status(403).json({ error: 'Super Admin only' });
  try {
    const result = await pool.query('DELETE FROM pdi_reports WHERE id=$1 RETURNING id', [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Not found' });
    res.json({ ok: true, id: result.rows[0].id });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
