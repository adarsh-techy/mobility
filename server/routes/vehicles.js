const express = require('express');
const router = express.Router();
const pool = require('../db');
const authMiddleware = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `vehicle_${Date.now()}_${Math.round(Math.random() * 1e6)}${ext}`);
  }
});
const fileFilter = (req, file, cb) => {
  const ok = ['.jpg', '.jpeg', '.png', '.webp', '.avif'];
  ok.includes(path.extname(file.originalname).toLowerCase()) ? cb(null, true) : cb(new Error('Images only'), false);
};
const upload = multer({ storage, fileFilter, limits: { fileSize: 8 * 1024 * 1024 } });

// Helper: get primary image url for a vehicle
async function getPrimaryImage(vehicleId) {
  const r = await pool.query(
    'SELECT url FROM vehicle_images WHERE vehicle_id=$1 AND is_primary=true LIMIT 1', [vehicleId]
  );
  if (r.rows.length) return r.rows[0].url;
  const any = await pool.query('SELECT url FROM vehicle_images WHERE vehicle_id=$1 ORDER BY id LIMIT 1', [vehicleId]);
  return any.rows[0]?.url || null;
}

// GET /api/vehicles
router.get('/', async (req, res) => {
  try {
    const { status, type, limit } = req.query;
    let query = `SELECT v.*, u.name AS added_by_name, u.role AS added_by_role
                 FROM vehicles v
                 LEFT JOIN users u ON v.added_by_id = u.id
                 WHERE v.yard_id IS NULL`;
    const params = [];
    if (status) { params.push(status); query += ` AND v.status = $${params.length}`; }
    if (type)   { params.push(type);   query += ` AND v.type = $${params.length}`; }
    query += ' ORDER BY v.created_at DESC';
    if (limit)  { params.push(parseInt(limit)); query += ` LIMIT $${params.length}`; }
    const result = await pool.query(query, params);
    // Attach primary image from vehicle_images table (overrides legacy image_url)
    const rows = await Promise.all(result.rows.map(async v => {
      const img = await getPrimaryImage(v.id);
      return { ...v, image_url: img || v.image_url };
    }));
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/vehicles/:id  — includes all images
router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM vehicles WHERE id = $1', [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Vehicle not found' });
    const v = result.rows[0];
    const imgs = await pool.query('SELECT * FROM vehicle_images WHERE vehicle_id=$1 ORDER BY is_primary DESC, id ASC', [req.params.id]);
    const primaryImg = imgs.rows.find(i => i.is_primary)?.url || imgs.rows[0]?.url || v.image_url;
    res.json({ ...v, image_url: primaryImg, images: imgs.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/vehicles — accepts up to 10 images, primaryIndex picks primary
router.post('/', authMiddleware, upload.array('images', 10), async (req, res) => {
  const { model, type, status, price, year, fuel_type, transmission, engine,
          registration_number, description, color, colors, features, primaryIndex } = req.body;
  if (!model) return res.status(400).json({ error: 'model is required' });

  let added_by_id = null;
  if (req.user?.id) {
    const uc = await pool.query('SELECT id FROM users WHERE id=$1', [req.user.id]);
    if (uc.rows.length) added_by_id = req.user.id;
  }

  try {
    const result = await pool.query(
      `INSERT INTO vehicles (model, type, status, price, year, fuel_type, transmission, engine,
        registration_number, description, color, colors, features, added_by_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING *`,
      [model, type, status||'available', price||0, year, fuel_type, transmission, engine,
       registration_number, description, color||null,
       JSON.stringify(colors ? (Array.isArray(colors) ? colors : JSON.parse(colors)) : []),
       JSON.stringify(features ? (typeof features === 'object' ? features : JSON.parse(features)) : {}),
       added_by_id]
    );
    const vid = result.rows[0].id;
    const files = req.files || [];
    const pi = parseInt(primaryIndex) || 0;
    const imageColors = req.body.imageColors ? JSON.parse(req.body.imageColors) : [];

    // Insert all images into vehicle_images
    let primaryUrl = null;
    for (let i = 0; i < files.length; i++) {
      const url = `/uploads/${files[i].filename}`;
      const isPrimary = i === pi;
      const imgColor = imageColors[i] || null;
      if (isPrimary) primaryUrl = url;
      await pool.query(
        'INSERT INTO vehicle_images (vehicle_id, url, is_primary, color) VALUES ($1,$2,$3,$4)',
        [vid, url, isPrimary, imgColor]
      );
    }

    // Sync image_url on vehicle for legacy support
    if (primaryUrl) {
      await pool.query('UPDATE vehicles SET image_url=$1 WHERE id=$2', [primaryUrl, vid]);
    }

    const full = await pool.query(
      `SELECT v.*, u.name AS added_by_name FROM vehicles v LEFT JOIN users u ON v.added_by_id=u.id WHERE v.id=$1`,
      [vid]
    );
    const imgs = await pool.query('SELECT * FROM vehicle_images WHERE vehicle_id=$1 ORDER BY is_primary DESC, id ASC', [vid]);
    res.status(201).json({ ...full.rows[0], image_url: primaryUrl || null, images: imgs.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/vehicles/:id/images/:imgId/primary — set primary image
router.patch('/:id/images/:imgId/primary', authMiddleware, async (req, res) => {
  const { id, imgId } = req.params;
  try {
    await pool.query('UPDATE vehicle_images SET is_primary=false WHERE vehicle_id=$1', [id]);
    const r = await pool.query('UPDATE vehicle_images SET is_primary=true WHERE id=$1 AND vehicle_id=$2 RETURNING url', [imgId, id]);
    if (!r.rows.length) return res.status(404).json({ error: 'Image not found' });
    await pool.query('UPDATE vehicles SET image_url=$1 WHERE id=$2', [r.rows[0].url, id]);
    const imgs = await pool.query('SELECT * FROM vehicle_images WHERE vehicle_id=$1 ORDER BY is_primary DESC, id ASC', [id]);
    res.json({ primaryUrl: r.rows[0].url, images: imgs.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/vehicles/:id/images — add more images to existing vehicle
router.post('/:id/images', authMiddleware, upload.array('images', 10), async (req, res) => {
  const { id } = req.params;
  try {
    const files = req.files || [];
    const existing = await pool.query('SELECT COUNT(*) FROM vehicle_images WHERE vehicle_id=$1', [id]);
    const hasNone = parseInt(existing.rows[0].count) === 0;
    const imageColors = req.body.imageColors ? JSON.parse(req.body.imageColors) : [];
    for (let i = 0; i < files.length; i++) {
      const url = `/uploads/${files[i].filename}`;
      const isPrimary = hasNone && i === 0;
      const imgColor = imageColors[i] || null;
      await pool.query('INSERT INTO vehicle_images (vehicle_id, url, is_primary, color) VALUES ($1,$2,$3,$4)', [id, url, isPrimary, imgColor]);
      if (isPrimary) await pool.query('UPDATE vehicles SET image_url=$1 WHERE id=$2', [url, id]);
    }
    const imgs = await pool.query('SELECT * FROM vehicle_images WHERE vehicle_id=$1 ORDER BY is_primary DESC, id ASC', [id]);
    res.json(imgs.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/vehicles/:id/images/:imgId
router.delete('/:id/images/:imgId', authMiddleware, async (req, res) => {
  const { id, imgId } = req.params;
  try {
    const img = await pool.query('SELECT * FROM vehicle_images WHERE id=$1 AND vehicle_id=$2', [imgId, id]);
    if (!img.rows.length) return res.status(404).json({ error: 'Image not found' });
    // Delete file from disk
    const filePath = path.join(uploadsDir, path.basename(img.rows[0].url));
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    await pool.query('DELETE FROM vehicle_images WHERE id=$1', [imgId]);
    // If deleted was primary, promote next image
    if (img.rows[0].is_primary) {
      const next = await pool.query('SELECT * FROM vehicle_images WHERE vehicle_id=$1 ORDER BY id LIMIT 1', [id]);
      if (next.rows.length) {
        await pool.query('UPDATE vehicle_images SET is_primary=true WHERE id=$1', [next.rows[0].id]);
        await pool.query('UPDATE vehicles SET image_url=$1 WHERE id=$2', [next.rows[0].url, id]);
      } else {
        await pool.query('UPDATE vehicles SET image_url=NULL WHERE id=$1', [id]);
      }
    }
    const imgs = await pool.query('SELECT * FROM vehicle_images WHERE vehicle_id=$1 ORDER BY is_primary DESC, id ASC', [id]);
    res.json(imgs.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/vehicles/:id — update fields (no image change here)
router.put('/:id', authMiddleware, async (req, res) => {
  const { model, type, status, price, year, fuel_type, transmission, engine, color } = req.body;
  try {
    const result = await pool.query(
      `UPDATE vehicles SET
        model=COALESCE($1,model), type=COALESCE($2,type), status=COALESCE($3,status),
        price=COALESCE($4,price), year=COALESCE($5,year), fuel_type=COALESCE($6,fuel_type),
        transmission=COALESCE($7,transmission), engine=COALESCE($8,engine),
        color=COALESCE($9,color)
       WHERE id=$10 RETURNING *`,
      [model, type, status, price, year, fuel_type, transmission, engine, color||null, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Vehicle not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/vehicles/:id
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const vid = req.params.id;
    await pool.query('UPDATE orders SET vehicle_id=NULL WHERE vehicle_id=$1', [vid]);
    await pool.query('DELETE FROM pdi_reports WHERE vehicle_id=$1', [vid]);
    await pool.query('DELETE FROM test_drives WHERE vehicle_id=$1', [vid]);
    // Delete image files from disk
    const imgs = await pool.query('SELECT url FROM vehicle_images WHERE vehicle_id=$1', [vid]);
    imgs.rows.forEach(i => {
      const fp = path.join(uploadsDir, path.basename(i.url));
      if (fs.existsSync(fp)) fs.unlinkSync(fp);
    });
    await pool.query('DELETE FROM vehicles WHERE id=$1', [vid]);
    res.json({ message: 'Vehicle deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
