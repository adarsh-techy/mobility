const express = require('express');
const router = express.Router();
const pool = require('../db');
const authMiddleware = require('../middleware/auth');

// GET /api/orders
router.get('/', authMiddleware, async (req, res) => {
  try {
    const colorImageSubquery = `
      COALESCE(
        (SELECT url FROM vehicle_images
         WHERE vehicle_id = o.vehicle_id
           AND LOWER(color) = LOWER(o.colour)
         LIMIT 1),
        v.image_url
      ) AS vehicle_image_url`;

    let query, params = [];
    if (req.user.role === 'user') {
      query = `SELECT o.*, v.model AS vehicle_model, v.registration_number, v.type AS vehicle_type,
               ${colorImageSubquery}
               FROM orders o LEFT JOIN vehicles v ON o.vehicle_id = v.id
               WHERE o.user_id = $1 ORDER BY o.created_at DESC`;
      params = [req.user.id];
    } else {
      query = `SELECT o.*, v.model AS vehicle_model, v.registration_number, v.type AS vehicle_type,
               ${colorImageSubquery}
               FROM orders o LEFT JOIN vehicles v ON o.vehicle_id = v.id
               ORDER BY o.created_at DESC`;
    }
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});


// GET /api/orders/:id
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT o.*, v.model AS vehicle_model, v.registration_number, v.type AS vehicle_type, v.price AS vehicle_price,
              v.status AS vehicle_status,
              u.name AS verified_by_name,
              COALESCE(
                (SELECT url FROM vehicle_images
                 WHERE vehicle_id = o.vehicle_id
                   AND LOWER(color) = LOWER(o.colour)
                 LIMIT 1),
                v.image_url
              ) AS vehicle_image_url
       FROM orders o
       LEFT JOIN vehicles v ON o.vehicle_id = v.id
       LEFT JOIN users u ON o.verified_by_id = u.id
       WHERE o.id = $1`,
      [req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Order not found' });
    const order = result.rows[0];
    // Regular users can only view their own orders
    if (req.user.role === 'user' && order.user_id !== req.user.id)
      return res.status(403).json({ error: 'Not authorized' });
    res.json(order);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/orders
router.post('/', authMiddleware, async (req, res) => {
  const { customer_name, vehicle_id, amount, colour, delivery_type, pickup_date, pickup_time,
          address, city, zip_code, phone, showroom } = req.body;
  if (!customer_name || !vehicle_id)
    return res.status(400).json({ error: 'customer_name and vehicle_id are required' });
  try {
    const slaDeadline = new Date(Date.now() + 24 * 3600 * 1000);
    const result = await pool.query(
      `INSERT INTO orders (customer_name, user_id, vehicle_id, amount, colour, delivery_type,
        pickup_date, pickup_time, address, city, zip_code, phone, showroom, delivery_step,
        current_department, sla_deadline)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,0,$14,$15) RETURNING *`,
      [customer_name, req.user.id, vehicle_id, amount||0, colour, delivery_type||'home',
       pickup_date||null, pickup_time||null, address||null, city||null, zip_code||null,
       phone||null, showroom||null, 'Verification', slaDeadline]
    );
    const orderId = result.rows[0].id;
    await pool.query("UPDATE vehicles SET status='booked' WHERE id=$1", [vehicle_id]);

    // Create Verification workflow stage
    await pool.query(
      `INSERT INTO order_workflow_stages (order_id, department, stage_index, status, started_at)
       VALUES ($1, 'Verification', 0, 'in_progress', NOW())
       ON CONFLICT (order_id, department) DO NOTHING`,
      [orderId]
    );

    // Notify all staff/admin/manager about new booking needing verification
    const staffUsers = await pool.query(
      "SELECT id FROM users WHERE role IN ('Super Admin', 'Admin', 'Staff', 'Manager')"
    );
    for (const u of staffUsers.rows) {
      await pool.query(
        `INSERT INTO notifications (user_id, type, message) VALUES ($1, 'new_booking', $2)`,
        [u.id, `New booking #${orderId} for ${customer_name} requires verification within 24 hours`]
      );
    }

    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PATCH /api/orders/:id/verify — staff/manager verifies booking, advances to PDI
router.patch('/:id/verify', authMiddleware, async (req, res) => {
  const isAuthorized = ['Super Admin', 'Admin', 'Staff', 'Manager'].includes(req.user.role);
  if (!isAuthorized) return res.status(403).json({ error: 'Not authorized to verify bookings' });
  try {
    const orderRes = await pool.query('SELECT * FROM orders WHERE id = $1', [req.params.id]);
    if (!orderRes.rows.length) return res.status(404).json({ error: 'Order not found' });
    const order = orderRes.rows[0];

    if (order.current_department !== 'Verification') {
      return res.status(400).json({ error: 'Order is not pending verification' });
    }

    // Get PDI SLA hours
    const slaRes = await pool.query("SELECT sla_hours FROM sla_settings WHERE department = 'PDI'");
    const hours = slaRes.rows[0]?.sla_hours || 24;
    const slaDeadline = new Date(Date.now() + hours * 3600 * 1000);

    // Mark Verification stage as completed
    await pool.query(
      `INSERT INTO order_workflow_stages (order_id, department, stage_index, status, completed_at)
       VALUES ($1, 'Verification', 0, 'completed', NOW())
       ON CONFLICT (order_id, department) DO UPDATE SET status='completed', completed_at=NOW()`,
      [order.id]
    );

    // Create PDI workflow stage as in_progress
    await pool.query(
      `INSERT INTO order_workflow_stages (order_id, department, stage_index, status, started_at)
       VALUES ($1, 'PDI', 4, 'in_progress', NOW())
       ON CONFLICT (order_id, department) DO UPDATE SET status='in_progress', started_at=NOW()`,
      [order.id]
    );

    // Advance order to PDI — mark payment as completed; only advance delivery_step if it hasn't progressed further
    const updated = await pool.query(
      `UPDATE orders SET current_department='PDI', sla_deadline=$1, verified_at=NOW(),
       verified_by_id=$2, status='active', payment_status='completed', escalated=false,
       delivery_step = CASE WHEN delivery_step < 2 THEN 2 ELSE delivery_step END
       WHERE id=$3 RETURNING *`,
      [slaDeadline, req.user.id, order.id]
    );

    // Always create a FRESH PDI record for each new order — delete old data first
    if (order.vehicle_id) {
      // Delete any previous PDI for this vehicle (old data cleared completely)
      await pool.query('DELETE FROM pdi_reports WHERE vehicle_id=$1', [order.vehicle_id]);
      // Insert a brand-new PDI row with no inspector or notes pre-filled
      await pool.query(
        `INSERT INTO pdi_reports (vehicle_id, status, notes) VALUES ($1, 'Pending', $2)`,
        [order.vehicle_id, `Order #${order.id} — ${order.customer_name}`]
      );
    }

    // Notify the customer
    if (order.user_id) {
      await pool.query(
        `INSERT INTO notifications (user_id, type, message) VALUES ($1, 'booking_verified', $2)`,
        [order.user_id,
         `Your booking #${order.id} is verified and payment confirmed! Your vehicle is now in PDI inspection.`]
      );
    }

    res.json(updated.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PATCH /api/orders/:id/accounts-complete — accounts dept clears order → advances to Delivery
router.patch('/:id/accounts-complete', authMiddleware, async (req, res) => {
  const isAuthorized = ['Super Admin', 'Admin', 'Staff', 'Manager'].includes(req.user.role);
  if (!isAuthorized) return res.status(403).json({ error: 'Not authorized' });
  const { payment_mode, payment_ref, finance_company, loan_amount, down_payment, remarks } = req.body;
  try {
    const orderRes = await pool.query('SELECT * FROM orders WHERE id = $1', [req.params.id]);
    if (!orderRes.rows.length) return res.status(404).json({ error: 'Order not found' });
    const order = orderRes.rows[0];

    if (order.current_department !== 'Accounts') {
      return res.status(400).json({ error: 'Order is not in Accounts stage' });
    }

    // Build accounts notes JSON
    const accountsNotes = JSON.stringify({
      payment_mode: payment_mode || 'Full Payment',
      payment_ref:  payment_ref  || '',
      finance_company: finance_company || '',
      loan_amount:  loan_amount  || 0,
      down_payment: down_payment || 0,
      remarks:      remarks      || '',
      cleared_by:   req.user.name || req.user.email,
      cleared_at:   new Date().toISOString(),
    });

    // Mark Accounts stage as completed (index 6 in WORKFLOW_STAGES)
    await pool.query(
      `INSERT INTO order_workflow_stages (order_id, department, stage_index, status, started_at, completed_at, notes)
       VALUES ($1, 'Accounts', 6, 'completed', NOW(), NOW(), $2)
       ON CONFLICT (order_id, department) DO UPDATE
       SET status='completed', completed_at=NOW(), notes=$2`,
      [order.id, accountsNotes]
    );

    // Create Delivery workflow stage (index 7 in WORKFLOW_STAGES)
    await pool.query(
      `INSERT INTO order_workflow_stages (order_id, department, stage_index, status, started_at)
       VALUES ($1, 'Delivery', 7, 'in_progress', NOW())
       ON CONFLICT (order_id, department) DO UPDATE SET status='in_progress', started_at=NOW()`,
      [order.id]
    );

    // Advance order to Delivery — status stays 'active' until final delivery confirmed
    const updated = await pool.query(
      `UPDATE orders SET current_department='Delivery', status='active',
       payment_status='completed', escalated=false,
       delivery_step = CASE WHEN delivery_step < 4 THEN 4 ELSE delivery_step END
       WHERE id=$1 RETURNING *`,
      [order.id]
    );

    // Notify customer
    if (order.user_id) {
      await pool.query(
        `INSERT INTO notifications (user_id, type, message) VALUES ($1, 'accounts_cleared', $2)`,
        [order.user_id,
         `Great news! Your payment for booking #${order.id} has been confirmed. Your vehicle is ready for delivery!`]
      );
    }

    res.json({ ...updated.rows[0], accountsNotes });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PATCH /api/orders/:id/booking-details — update booking fields (customer-editable)
router.patch('/:id/booking-details', authMiddleware, async (req, res) => {
  const { delivery_type, address, city, zip_code, phone, showroom, colour,
          pickup_date, pickup_time } = req.body;
  try {
    const orderRes = await pool.query('SELECT * FROM orders WHERE id = $1', [req.params.id]);
    if (!orderRes.rows.length) return res.status(404).json({ error: 'Order not found' });
    const order = orderRes.rows[0];
    const isStaff = ['Super Admin', 'Admin', 'Staff', 'Manager'].includes(req.user.role);
    if (!isStaff && order.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }
    const result = await pool.query(
      `UPDATE orders SET
        delivery_type = COALESCE($1, delivery_type),
        address       = COALESCE($2, address),
        city          = COALESCE($3, city),
        zip_code      = COALESCE($4, zip_code),
        phone         = COALESCE($5, phone),
        showroom      = COALESCE($6, showroom),
        colour        = COALESCE($7, colour),
        pickup_date   = COALESCE($8, pickup_date),
        pickup_time   = COALESCE($9, pickup_time)
       WHERE id = $10 RETURNING *`,
      [delivery_type || null, address || null, city || null, zip_code || null,
       phone || null, showroom || null, colour || null,
       pickup_date || null, pickup_time || null, req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PATCH /api/orders/:id/schedule-delivery — customer picks delivery date/time
router.patch('/:id/schedule-delivery', authMiddleware, async (req, res) => {
  const { pickup_date, pickup_time, address, city } = req.body;
  if (!pickup_date || !pickup_time) {
    return res.status(400).json({ error: 'Delivery date and time are required' });
  }
  try {
    // Only the order owner or staff can schedule
    const orderRes = await pool.query('SELECT * FROM orders WHERE id = $1', [req.params.id]);
    if (!orderRes.rows.length) return res.status(404).json({ error: 'Order not found' });
    const order = orderRes.rows[0];
    const isStaff = ['Super Admin', 'Admin', 'Staff', 'Manager'].includes(req.user.role);
    if (!isStaff && order.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const result = await pool.query(
      `UPDATE orders SET pickup_date=$1, pickup_time=$2,
       address=COALESCE($3, address), city=COALESCE($4, city)
       WHERE id=$5 RETURNING *`,
      [pickup_date, pickup_time, address || null, city || null, req.params.id]
    );

    // Notify staff about scheduled delivery
    const staffUsers = await pool.query(
      "SELECT id FROM users WHERE role IN ('Super Admin', 'Admin', 'Staff', 'Manager', 'Driver')"
    );
    for (const u of staffUsers.rows) {
      await pool.query(
        `INSERT INTO notifications (user_id, type, message) VALUES ($1, 'delivery_scheduled', $2)`,
        [u.id,
         `Customer scheduled delivery for Order #${order.id} (${order.customer_name}) on ${pickup_date} at ${pickup_time}`]
      );
    }

    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PATCH /api/orders/:id/status
router.patch('/:id/status', authMiddleware, async (req, res) => {
  const isStaff = ['Super Admin', 'Admin', 'Staff', 'Manager'].includes(req.user.role);
  const { status, payment_status, assigned_staff } = req.body;

  // Non-staff: allow order owner to confirm their own pending booking only
  if (!isStaff) {
    try {
      const orderRes = await pool.query('SELECT * FROM orders WHERE id = $1', [req.params.id]);
      if (!orderRes.rows.length) return res.status(404).json({ error: 'Order not found' });
      const order = orderRes.rows[0];
      if (order.user_id !== req.user.id || status !== 'active' || order.status !== 'pending')
        return res.status(403).json({ error: 'Not authorized' });
      const result = await pool.query(
        `UPDATE orders SET status = 'active' WHERE id = $1 RETURNING *`,
        [req.params.id]
      );
      return res.json(result.rows[0]);
    } catch (err) { return res.status(500).json({ error: err.message }); }
  }

  try {
    const result = await pool.query(
      `UPDATE orders SET
         status         = COALESCE($1, status),
         payment_status = COALESCE($2, payment_status),
         assigned_staff = COALESCE($3, assigned_staff)
       WHERE id=$4 RETURNING *`,
      [status || null, payment_status || null, assigned_staff || null, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Order not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PATCH /api/orders/:id/step  — advance delivery step
router.patch('/:id/step', authMiddleware, async (req, res) => {
  if (!['Super Admin', 'Admin', 'Staff', 'Manager'].includes(req.user.role))
    return res.status(403).json({ error: 'Not authorized' });
  const { delivery_step } = req.body;
  if (delivery_step === undefined) return res.status(400).json({ error: 'delivery_step required' });
  const step = parseInt(delivery_step);
  if (isNaN(step) || step < 0 || step > 10)
    return res.status(400).json({ error: 'delivery_step must be a number between 0 and 10' });
  try {
    const result = await pool.query(
      `UPDATE orders SET
        delivery_step = $1,
        driver_pickup_time    = CASE WHEN $1 >= 5 AND driver_pickup_time IS NULL    THEN NOW() ELSE driver_pickup_time    END,
        delivery_confirmed_at = CASE WHEN $1 >= 6 AND delivery_confirmed_at IS NULL THEN NOW() ELSE delivery_confirmed_at END,
        status = CASE WHEN $1 >= 6 THEN 'delivered' ELSE status END
       WHERE id=$2 RETURNING *`,
      [step, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Order not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PATCH /api/orders/:id/cancel  (admin or owner)
router.patch('/:id/cancel', authMiddleware, async (req, res) => {
  try {
    const isAdmin = ['Super Admin', 'Admin', 'Staff', 'Manager'].includes(req.user.role);
    const query = isAdmin
      ? 'SELECT * FROM orders WHERE id=$1'
      : 'SELECT * FROM orders WHERE id=$1 AND user_id=$2';
    const params = isAdmin ? [req.params.id] : [req.params.id, req.user.id];
    const order = await pool.query(query, params);
    if (!order.rows.length) return res.status(404).json({ error: 'Order not found' });
    const result = await pool.query(
      "UPDATE orders SET status='cancelled' WHERE id=$1 RETURNING *", [req.params.id]
    );
    if (order.rows[0].vehicle_id) {
      await pool.query("UPDATE vehicles SET status='available' WHERE id=$1", [order.rows[0].vehicle_id]);
    }
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PATCH /api/orders/:id/block  — admin toggle between blocked/active
router.patch('/:id/block', authMiddleware, async (req, res) => {
  if (!['Super Admin', 'Admin', 'Manager'].includes(req.user.role))
    return res.status(403).json({ error: 'Not authorized' });
  try {
    const order = await pool.query('SELECT * FROM orders WHERE id=$1', [req.params.id]);
    if (!order.rows.length) return res.status(404).json({ error: 'Order not found' });
    const newStatus = order.rows[0].status === 'blocked' ? 'active' : 'blocked';
    const result = await pool.query(
      'UPDATE orders SET status=$1 WHERE id=$2 RETURNING *', [newStatus, req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// DELETE /api/orders/:id  (admin only)
router.delete('/:id', authMiddleware, async (req, res) => {
  if (!['Super Admin', 'Admin'].includes(req.user.role))
    return res.status(403).json({ error: 'Not authorized' });
  try {
    await pool.query('DELETE FROM payments WHERE order_id=$1', [req.params.id]);
    await pool.query('DELETE FROM documents WHERE order_id=$1', [req.params.id]);
    await pool.query('DELETE FROM orders WHERE id=$1', [req.params.id]);
    res.json({ message: 'Order deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
