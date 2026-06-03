const express = require('express');
const router = express.Router();
const pool = require('../db');
const authMiddleware = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `yard_${Date.now()}_${Math.round(Math.random() * 1e6)}${ext}`);
  },
});
const fileFilter = (req, file, cb) => {
  const ok = ['.jpg', '.jpeg', '.png', '.webp', '.avif'];
  ok.includes(path.extname(file.originalname).toLowerCase()) ? cb(null, true) : cb(new Error('Images only'), false);
};
const upload = multer({ storage, fileFilter, limits: { fileSize: 8 * 1024 * 1024 } });

// GET /api/yard — all yard zones
router.get('/', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM yards ORDER BY id ASC');
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching yards:', err.message);
    res.status(500).json({ error: 'Server error fetching yards' });
  }
});

// POST /api/yard — create a new yard zone
router.post('/', authMiddleware, async (req, res) => {
  if (!['Super Admin', 'Admin'].includes(req.user.role))
    return res.status(403).json({ error: 'Not authorized' });
  const { name, location, capacity, manager, status } = req.body;
  if (!name || !location || !capacity) {
    return res.status(400).json({ error: 'Name, location, and capacity are required' });
  }
  try {
    const result = await pool.query(
      'INSERT INTO yards (name, location, capacity, manager, status) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [name, location, parseInt(capacity), manager || null, status || 'Active']
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Error creating yard:', err.message);
    res.status(500).json({ error: 'Server error creating yard' });
  }
});

// GET /api/yard/vehicles — orders with vehicles in yard + full timestamp tracking
router.get('/vehicles', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        o.id            AS order_id,
        o.customer_name,
        o.status        AS order_status,
        o.driver_status,
        o.yard_in_time,
        o.driver_pickup_time,
        o.delivery_confirmed_at,
        v.model         AS vehicle_model,
        v.registration_number,
        v.type          AS vehicle_type,
        y.id            AS yard_id,
        y.name          AS yard_name,
        y.location      AS yard_location,
        u.name          AS driver_name
      FROM orders o
      LEFT JOIN vehicles v ON o.vehicle_id = v.id
      LEFT JOIN yards y ON v.yard_id = y.id
      LEFT JOIN users u ON o.driver_id = u.id
      WHERE o.current_department = 'Delivery'
         OR o.driver_status IN ('accepted', 'picked_from_yard')
         OR (o.status = 'delivered' AND o.delivery_confirmed_at IS NOT NULL)
      ORDER BY o.created_at DESC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching yard vehicles:', err.message);
    res.status(500).json({ error: 'Server error fetching yard vehicles' });
  }
});

// POST /api/yard/:id/add-stock — create new vehicle units in inventory and assign to this yard
router.post('/:id/add-stock', authMiddleware, upload.single('image'), async (req, res) => {
  if (!['Super Admin', 'Admin', 'Staff', 'Manager'].includes(req.user.role))
    return res.status(403).json({ error: 'Not authorized' });

  const yardId = req.params.id;
  const { model, temp_numbers } = req.body;
  // temp_numbers may arrive as a JSON string when sent via FormData
  let parsedTempNumbers = temp_numbers;
  if (typeof temp_numbers === 'string') {
    try { parsedTempNumbers = JSON.parse(temp_numbers); } catch { parsedTempNumbers = [temp_numbers]; }
  }

  if (!model || !model.trim())
    return res.status(400).json({ error: 'Vehicle model name is required' });
  if (!Array.isArray(parsedTempNumbers) || parsedTempNumbers.length === 0)
    return res.status(400).json({ error: 'At least one temporary number is required' });

  // Verify yard exists
  const yardCheck = await pool.query('SELECT id FROM yards WHERE id = $1', [yardId]);
  if (!yardCheck.rows.length) return res.status(404).json({ error: 'Yard not found' });

  const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

  try {
    const created = [];
    for (const tempNum of parsedTempNumbers) {
      if (!tempNum || !tempNum.trim()) continue;
      const result = await pool.query(
        `INSERT INTO vehicles (model, status, registration_number, yard_id, added_by_id)
         VALUES ($1, 'available', $2, $3, $4) RETURNING *`,
        [model.trim(), tempNum.trim(), yardId, req.user.id]
      );
      const vehicle = result.rows[0];
      if (imageUrl) {
        await pool.query(
          `INSERT INTO vehicle_images (vehicle_id, url, is_primary) VALUES ($1, $2, true)`,
          [vehicle.id, imageUrl]
        );
      }
      created.push(vehicle);
    }
    res.status(201).json({ created, count: created.length });
  } catch (err) {
    console.error('Error adding stock to yard:', err.message);
    res.status(500).json({ error: 'Server error adding stock' });
  }
});

// PATCH /api/yard/:id/add-vehicle — assign an existing inventory vehicle to this yard
router.patch('/:id/add-vehicle', authMiddleware, async (req, res) => {
  const { vehicle_id } = req.body
  if (!vehicle_id) return res.status(400).json({ error: 'vehicle_id is required' })
  try {
    const result = await pool.query(
      `UPDATE vehicles SET yard_id = $1 WHERE id = $2 RETURNING id, model, type AS variant, color, status, registration_number`,
      [req.params.id, vehicle_id]
    )
    if (!result.rows.length) return res.status(404).json({ error: 'Vehicle not found' })
    res.json(result.rows[0])
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// GET /api/yard/:id/vehicles — vehicles currently assigned to this yard
router.get('/:id/vehicles', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        v.id,
        v.model,
        v.type          AS variant,
        v.color,
        v.colors,
        v.status,
        v.registration_number,
        v.price,
        v.year,
        v.fuel_type,
        v.transmission,
        COALESCE(vi.url, v.image_url) AS image_url
      FROM vehicles v
      LEFT JOIN vehicle_images vi ON vi.vehicle_id = v.id AND vi.is_primary = true
      WHERE v.yard_id = $1
      ORDER BY v.model ASC, v.color ASC
    `, [req.params.id]);
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching yard vehicles:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// PATCH /api/yard/vehicles/:vehicleId/edit — Super Admin edits a yard vehicle
router.patch('/vehicles/:vehicleId/edit', authMiddleware, async (req, res) => {
  if (req.user.role !== 'Super Admin')
    return res.status(403).json({ error: 'Only Super Admin can edit yard vehicles' });
  const { model, registration_number, status, color, fuel_type, year } = req.body;
  try {
    const result = await pool.query(
      `UPDATE vehicles
       SET model               = COALESCE($1, model),
           registration_number = COALESCE($2, registration_number),
           status              = COALESCE($3, status),
           color               = COALESCE($4, color),
           fuel_type           = COALESCE($5, fuel_type),
           year                = COALESCE($6, year)
       WHERE id = $7
       RETURNING id, model, type AS variant, color, fuel_type, year, status, registration_number`,
      [model || null, registration_number || null, status || null, color || null, fuel_type || null, year || null, req.params.vehicleId]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Vehicle not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Error editing yard vehicle:', err.message);
    res.status(500).json({ error: 'Server error editing vehicle' });
  }
});

// DELETE /api/yard/vehicles/:vehicleId — Super Admin deletes a yard vehicle
router.delete('/vehicles/:vehicleId', authMiddleware, async (req, res) => {
  if (req.user.role !== 'Super Admin')
    return res.status(403).json({ error: 'Only Super Admin can delete yard vehicles' });
  try {
    await pool.query('DELETE FROM vehicle_images WHERE vehicle_id = $1', [req.params.vehicleId]);
    const result = await pool.query('DELETE FROM vehicles WHERE id = $1 RETURNING id', [req.params.vehicleId]);
    if (!result.rows.length) return res.status(404).json({ error: 'Vehicle not found' });
    res.json({ deleted: result.rows[0].id });
  } catch (err) {
    console.error('Error deleting yard vehicle:', err.message);
    res.status(500).json({ error: 'Server error deleting vehicle' });
  }
});

// PATCH /api/yard/vehicles/:orderId/arrive — record when vehicle arrives at yard

router.patch('/vehicles/:orderId/arrive', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE orders SET yard_in_time = NOW() WHERE id = $1 RETURNING *`,
      [req.params.orderId]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Order not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Error recording yard arrival:', err.message);
    res.status(500).json({ error: 'Server error recording yard arrival' });
  }
});

// PATCH /api/yard/:id — Super Admin edits a yard zone
router.patch('/:id', authMiddleware, async (req, res) => {
  if (req.user.role !== 'Super Admin')
    return res.status(403).json({ error: 'Only Super Admin can edit yard zones' });
  const { name, location, capacity, manager, status } = req.body;
  try {
    const result = await pool.query(
      `UPDATE yards
       SET name     = COALESCE($1, name),
           location = COALESCE($2, location),
           capacity = COALESCE($3, capacity),
           manager  = COALESCE($4, manager),
           status   = COALESCE($5, status)
       WHERE id = $6
       RETURNING *`,
      [name || null, location || null, capacity ? parseInt(capacity) : null, manager || null, status || null, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Yard not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Error editing yard:', err.message);
    res.status(500).json({ error: 'Server error editing yard' });
  }
});

// DELETE /api/yard/:id — Super Admin deletes a yard zone
router.delete('/:id', authMiddleware, async (req, res) => {
  if (req.user.role !== 'Super Admin')
    return res.status(403).json({ error: 'Only Super Admin can delete yard zones' });
  try {
    await pool.query('UPDATE vehicles SET yard_id = NULL WHERE yard_id = $1', [req.params.id]);
    const result = await pool.query('DELETE FROM yards WHERE id = $1 RETURNING id', [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Yard not found' });
    res.json({ deleted: result.rows[0].id });
  } catch (err) {
    console.error('Error deleting yard:', err.message);
    res.status(500).json({ error: 'Server error deleting yard' });
  }
});

module.exports = router;
