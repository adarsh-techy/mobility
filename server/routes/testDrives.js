const express = require('express');
const router = express.Router();
const pool = require('../db');
const authMiddleware = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure uploads dir
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `fleet_${Date.now()}_${Math.round(Math.random() * 1e6)}${ext}`);
  }
});
const upload = multer({ storage, limits: { fileSize: 8 * 1024 * 1024 } });

// Auto-create fleet_vehicles table
pool.query(`
  CREATE TABLE IF NOT EXISTS fleet_vehicles (
    id SERIAL PRIMARY KEY,
    model VARCHAR(100) NOT NULL,
    registration_number VARCHAR(30),
    type VARCHAR(50) DEFAULT 'SUV',
    fuel_type VARCHAR(50) DEFAULT 'Petrol',
    transmission VARCHAR(50) DEFAULT 'Manual',
    engine VARCHAR(50),
    status VARCHAR(20) DEFAULT 'available',
    image_url VARCHAR(255),
    year INT DEFAULT 2026,
    price DECIMAL(10,2),
    created_at TIMESTAMP DEFAULT NOW()
  )
`).catch(err => console.error('fleet_vehicles table error:', err));

pool.query(`
  ALTER TABLE test_drives
    ADD COLUMN IF NOT EXISTS colour          VARCHAR(100),
    ADD COLUMN IF NOT EXISTS location_type   VARCHAR(50) DEFAULT 'Showroom',
    ADD COLUMN IF NOT EXISTS dealership      VARCHAR(255),
    ADD COLUMN IF NOT EXISTS booking_ref     VARCHAR(20),
    ADD COLUMN IF NOT EXISTS fleet_vehicle_id INT
`).catch(() => {});

// Fleet vehicle images table
pool.query(`
  CREATE TABLE IF NOT EXISTS fleet_vehicle_images (
    id SERIAL PRIMARY KEY,
    fleet_vehicle_id INTEGER REFERENCES fleet_vehicles(id) ON DELETE CASCADE,
    url VARCHAR(255) NOT NULL,
    is_primary BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW()
  )
`).catch(err => console.error('fleet_vehicle_images table error:', err));

// GET /api/test-drives/fleet — include images array
router.get('/fleet', async (req, res) => {
  try {
    const vehicles = await pool.query('SELECT * FROM fleet_vehicles ORDER BY created_at DESC');
    const images   = await pool.query('SELECT * FROM fleet_vehicle_images ORDER BY is_primary DESC, id ASC');
    const rows = vehicles.rows.map(v => ({
      ...v,
      images: images.rows.filter(img => img.fleet_vehicle_id === v.id),
      image_url: images.rows.find(img => img.fleet_vehicle_id === v.id && img.is_primary)?.url ||
                 images.rows.find(img => img.fleet_vehicle_id === v.id)?.url ||
                 v.image_url
    }));
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/test-drives/fleet/:id/images — add image(s)
router.post('/fleet/:id/images', authMiddleware, upload.array('images', 10), async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await pool.query('SELECT COUNT(*) FROM fleet_vehicle_images WHERE fleet_vehicle_id=$1', [id]);
    const hasPrimary = parseInt(existing.rows[0].count) > 0;
    const results = [];
    for (let i = 0; i < req.files.length; i++) {
      const url = `/uploads/${req.files[i].filename}`;
      const isPrimary = !hasPrimary && i === 0;
      const r = await pool.query(
        'INSERT INTO fleet_vehicle_images (fleet_vehicle_id, url, is_primary) VALUES ($1,$2,$3) RETURNING *',
        [id, url, isPrimary]
      );
      results.push(r.rows[0]);
    }
    res.status(201).json(results);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PATCH /api/test-drives/fleet/images/:imageId/primary — set as primary
router.patch('/fleet/images/:imageId/primary', authMiddleware, async (req, res) => {
  try {
    // get fleet_vehicle_id for this image
    const img = await pool.query('SELECT fleet_vehicle_id FROM fleet_vehicle_images WHERE id=$1', [req.params.imageId]);
    if (!img.rows.length) return res.status(404).json({ error: 'Not found' });
    const fvId = img.rows[0].fleet_vehicle_id;
    await pool.query('UPDATE fleet_vehicle_images SET is_primary=false WHERE fleet_vehicle_id=$1', [fvId]);
    await pool.query('UPDATE fleet_vehicle_images SET is_primary=true  WHERE id=$1', [req.params.imageId]);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// DELETE /api/test-drives/fleet/images/:imageId
router.delete('/fleet/images/:imageId', authMiddleware, async (req, res) => {
  try {
    const img = await pool.query('SELECT * FROM fleet_vehicle_images WHERE id=$1', [req.params.imageId]);
    if (!img.rows.length) return res.status(404).json({ error: 'Not found' });
    const filePath = path.join(__dirname, '..', img.rows[0].url);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    await pool.query('DELETE FROM fleet_vehicle_images WHERE id=$1', [req.params.imageId]);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});



// POST /api/test-drives/fleet — add vehicle to fleet (not inventory)
router.post('/fleet', authMiddleware, upload.single('image'), async (req, res) => {
  const { model, registration_number, type, fuel_type, transmission, engine, status, year, price } = req.body;
  if (!model) return res.status(400).json({ error: 'Model is required' });
  const image_url = req.file ? `/uploads/${req.file.filename}` : null;
  try {
    const result = await pool.query(
      `INSERT INTO fleet_vehicles (model, registration_number, type, fuel_type, transmission, engine, status, image_url, year, price)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [model, registration_number||null, type||'SUV', fuel_type||'Petrol', transmission||'Manual',
       engine||null, status||'available', image_url, parseInt(year)||2026, parseFloat(price)||0]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PATCH /api/test-drives/fleet/:id/status
router.patch('/fleet/:id/status', authMiddleware, async (req, res) => {
  const { status } = req.body;
  if (!status) return res.status(400).json({ error: 'status is required' });
  try {
    const result = await pool.query(
      'UPDATE fleet_vehicles SET status=$1 WHERE id=$2 RETURNING *',
      [status, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PATCH /api/test-drives/fleet/:id — full update
router.patch('/fleet/:id', authMiddleware, async (req, res) => {
  const { model, registration_number, type, fuel_type, transmission, engine, status, year, price } = req.body;
  if (!model) return res.status(400).json({ error: 'Model is required' });
  try {
    const result = await pool.query(
      `UPDATE fleet_vehicles SET model=$1, registration_number=$2, type=$3, fuel_type=$4,
       transmission=$5, engine=$6, status=$7, year=$8, price=$9 WHERE id=$10 RETURNING *`,
      [model, registration_number||null, type||'SUV', fuel_type||'Petrol',
       transmission||'Manual', engine||null, status||'available',
       parseInt(year)||2026, parseFloat(price)||0, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// DELETE /api/test-drives/fleet/:id
router.delete('/fleet/:id', authMiddleware, async (req, res) => {
  try {
    const row = await pool.query('SELECT image_url FROM fleet_vehicles WHERE id=$1', [req.params.id]);
    if (row.rows[0]?.image_url) {
      const filePath = path.join(__dirname, '..', row.rows[0].image_url);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
    await pool.query('DELETE FROM fleet_vehicles WHERE id=$1', [req.params.id]);
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/test-drives/:id — single record
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT t.*,
              COALESCE(v.model, fv.model) AS vehicle_model,
              COALESCE(
                (SELECT url FROM vehicle_images WHERE vehicle_id = v.id AND is_primary = true LIMIT 1),
                v.image_url,
                (SELECT url FROM fleet_vehicle_images WHERE fleet_vehicle_id = fv.id AND is_primary = true LIMIT 1),
                fv.image_url
              ) AS vehicle_image,
              v.type AS vehicle_type, v.status AS vehicle_status, v.registration_number,
              fv.fuel_type AS fleet_fuel_type, fv.transmission AS fleet_transmission,
              fv.registration_number AS fleet_reg_number, fv.year AS fleet_year
       FROM test_drives t
       LEFT JOIN vehicles v  ON t.vehicle_id = v.id
       LEFT JOIN fleet_vehicles fv ON t.fleet_vehicle_id = fv.id
       WHERE t.id = $1`,
      [req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Not found' });
    const row = result.rows[0];
    const isStaff = ['Super Admin', 'Admin', 'Staff', 'Manager'].includes(req.user.role);
    if (!isStaff && Number(row.user_id) !== Number(req.user.id))
      return res.status(403).json({ error: 'Not authorized' });
    res.json(row);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/test-drives
router.get('/', authMiddleware, async (req, res) => {
  try {
    let query, params = [];
    const staffRoles = ['Super Admin', 'Admin', 'Manager', 'Staff', 'Driver']
    if (!staffRoles.includes(req.user.role)) {
      query = `SELECT t.*,
                      COALESCE(v.model, fv.model) AS vehicle_model,
                      COALESCE(
                        (SELECT url FROM vehicle_images WHERE vehicle_id = v.id AND is_primary = true LIMIT 1),
                        v.image_url,
                        (SELECT url FROM fleet_vehicle_images WHERE fleet_vehicle_id = fv.id AND is_primary = true LIMIT 1),
                        fv.image_url
                      ) AS vehicle_image,
                      v.type AS vehicle_type, v.status AS vehicle_status,
                      v.registration_number
               FROM test_drives t
               LEFT JOIN vehicles v ON t.vehicle_id = v.id
               LEFT JOIN fleet_vehicles fv ON t.fleet_vehicle_id = fv.id
               WHERE t.user_id = $1 ORDER BY t.scheduled_at DESC`;
      params = [req.user.id];
    } else {
      query = `SELECT t.*,
                      COALESCE(v.model, fv.model) AS vehicle_model,
                      COALESCE(
                        (SELECT url FROM vehicle_images WHERE vehicle_id = v.id AND is_primary = true LIMIT 1),
                        v.image_url,
                        (SELECT url FROM fleet_vehicle_images WHERE fleet_vehicle_id = fv.id AND is_primary = true LIMIT 1),
                        fv.image_url
                      ) AS vehicle_image,
                      v.type AS vehicle_type, v.status AS vehicle_status,
                      v.registration_number
               FROM test_drives t
               LEFT JOIN vehicles v ON t.vehicle_id = v.id
               LEFT JOIN fleet_vehicles fv ON t.fleet_vehicle_id = fv.id
               ORDER BY t.scheduled_at DESC LIMIT 50`;
    }
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/test-drives
router.post('/', authMiddleware, async (req, res) => {
  const { customer_name, vehicle_id, fleet_vehicle_id, scheduled_at, phone, assigned_executive, notes,
          colour, location_type, dealership } = req.body;
  if (!customer_name || !scheduled_at)
    return res.status(400).json({ error: 'customer_name and scheduled_at are required' });
  const booking_ref = 'TD' + String(Date.now()).slice(-6);
  try {
    // Resolve vehicle name for notification
    let vehicleModel = 'vehicle';
    if (vehicle_id) {
      const v = await pool.query('SELECT model FROM vehicles WHERE id=$1', [vehicle_id]);
      if (v.rows[0]) vehicleModel = v.rows[0].model;
    } else if (fleet_vehicle_id) {
      const v = await pool.query('SELECT model FROM fleet_vehicles WHERE id=$1', [fleet_vehicle_id]);
      if (v.rows[0]) vehicleModel = v.rows[0].model;
    }

    const result = await pool.query(
      `INSERT INTO test_drives
         (customer_name, user_id, vehicle_id, fleet_vehicle_id, scheduled_at, phone, assigned_executive, notes,
          colour, location_type, dealership, booking_ref)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
      [customer_name, req.user.id, vehicle_id||null, fleet_vehicle_id||null, scheduled_at,
       phone||null, assigned_executive||null, notes||null,
       colour||null, location_type||'Showroom', dealership||null, booking_ref]
    );

    // Notify all admin/staff about the new test drive request
    const admins = await pool.query(
      `SELECT id FROM users WHERE role IN ('Super Admin','Admin','Manager','Staff')`
    );
    const msg = `New test drive request: ${customer_name} wants to test drive ${vehicleModel} (${booking_ref})`;
    for (const admin of admins.rows) {
      pool.query(
        `INSERT INTO notifications (user_id, type, message) VALUES ($1,$2,$3)`,
        [admin.id, 'test_drive_requested', msg]
      ).catch(() => {});
    }

    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PATCH /api/test-drives/:id/status
router.patch('/:id/status', authMiddleware, async (req, res) => {
  const { status } = req.body;
  if (!status) return res.status(400).json({ error: 'status is required' });
  try {
    // Fetch current drive for notification context
    const driveRes = await pool.query(
      `SELECT t.user_id, t.scheduled_at, t.booking_ref, t.status AS old_status,
              COALESCE(v.model, fv.model) AS vehicle_model
       FROM test_drives t
       LEFT JOIN vehicles v ON t.vehicle_id = v.id
       LEFT JOIN fleet_vehicles fv ON t.fleet_vehicle_id = fv.id
       WHERE t.id = $1`,
      [req.params.id]
    );

    const result = await pool.query(
      'UPDATE test_drives SET status=$1 WHERE id=$2 RETURNING *',
      [status, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Not found' });

    // Notify customer when admin confirms their test drive
    const drive = driveRes.rows[0];
    if (drive?.user_id && status === 'confirmed' && drive.old_status !== 'confirmed') {
      const dateStr = drive.scheduled_at
        ? new Date(drive.scheduled_at).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' })
        : '';
      const model = drive.vehicle_model || 'your vehicle';
      pool.query(
        `INSERT INTO notifications (user_id, type, message) VALUES ($1,$2,$3)`,
        [drive.user_id, 'test_drive_confirmed',
         `Your test drive for ${model} on ${dateStr} has been confirmed! (${drive.booking_ref || '#' + req.params.id})`]
      ).catch(() => {});
    }

    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PATCH /api/test-drives/:id — full update (superadmin/admin)
router.patch('/:id', authMiddleware, async (req, res) => {
  const { customer_name, phone, scheduled_at, assigned_executive, notes, colour, location_type, dealership, status } = req.body;
  if (!customer_name || !scheduled_at) return res.status(400).json({ error: 'customer_name and scheduled_at are required' });
  try {
    const result = await pool.query(
      `UPDATE test_drives SET customer_name=$1, phone=$2, scheduled_at=$3, assigned_executive=$4,
       notes=$5, colour=$6, location_type=$7, dealership=$8, status=$9 WHERE id=$10 RETURNING *`,
      [customer_name, phone||null, scheduled_at, assigned_executive||null,
       notes||null, colour||null, location_type||'Showroom', dealership||null, status||'scheduled',
       req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// DELETE /api/test-drives/:id
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    await pool.query('DELETE FROM test_drives WHERE id=$1', [req.params.id]);
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
