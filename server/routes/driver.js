const express = require('express');
const router = express.Router();
const pool = require('../db');
const authMiddleware = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const avatarStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `avatar_${req.user.id}_${Date.now()}${ext}`);
  },
});
const avatarFilter = (req, file, cb) => {
  const ok = ['.jpg', '.jpeg', '.png', '.webp'];
  ok.includes(path.extname(file.originalname).toLowerCase()) ? cb(null, true) : cb(new Error('Images only'), false);
};
const uploadAvatar = multer({ storage: avatarStorage, fileFilter: avatarFilter, limits: { fileSize: 5 * 1024 * 1024 } });

const ADMIN_ROLES = ['Super Admin', 'Admin', 'Staff', 'Manager'];

// Shared join query for driver_tasks
const TASK_SELECT = `
  SELECT dt.*,
         v.model AS vehicle_model,
         v.registration_number,
         COALESCE(vi.url, v.image_url) AS image_url,
         y.name AS from_yard_name,
         y.location AS from_yard_location,
         u.name AS driver_name
  FROM driver_tasks dt
  LEFT JOIN vehicles v ON dt.vehicle_id = v.id
  LEFT JOIN vehicle_images vi ON vi.vehicle_id = v.id AND vi.is_primary = true
  LEFT JOIN yards y ON dt.from_yard_id = y.id
  LEFT JOIN users u ON dt.driver_id = u.id
`;

// GET /api/driver/tasks — tasks assigned to this driver + unassigned pending tasks
router.get('/tasks', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      TASK_SELECT +
      `WHERE dt.driver_id = $1
          OR (dt.driver_id IS NULL AND dt.status = 'pending')
       ORDER BY dt.created_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/driver/tasks/:id/accept — driver accepts a task
router.patch('/tasks/:id/accept', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE driver_tasks
       SET driver_id = $1, status = 'accepted', accepted_at = NOW()
       WHERE id = $2 AND status = 'pending'
       RETURNING *`,
      [req.user.id, req.params.id]
    );
    if (!result.rows.length)
      return res.status(404).json({ error: 'Task not found or already accepted' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/driver/tasks/:id/pickup — mark as picked from yard (in_transit)
router.patch('/tasks/:id/pickup', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE driver_tasks
       SET status = 'in_transit', picked_at = NOW()
       WHERE id = $1 AND driver_id = $2 AND status = 'accepted'
       RETURNING *`,
      [req.params.id, req.user.id]
    );
    if (!result.rows.length)
      return res.status(404).json({ error: 'Task not found or not in accepted state' });

    const task = result.rows[0];

    // Notify admins and managers
    const admins = await pool.query(
      "SELECT id FROM users WHERE role IN ('Super Admin', 'Admin', 'Manager')"
    );
    for (const admin of admins.rows) {
      await pool.query(
        `INSERT INTO notifications (user_id, type, message) VALUES ($1, 'driver_pickup', $2)`,
        [
          admin.id,
          `Driver picked up vehicle (Task #${task.id}) from yard — en route to ${task.to_showroom}`,
        ]
      );
    }

    res.json(task);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/driver/tasks/:id/complete — mark as delivered to showroom
router.patch('/tasks/:id/complete', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE driver_tasks
       SET status = 'completed', completed_at = NOW()
       WHERE id = $1 AND driver_id = $2 AND status = 'in_transit'
       RETURNING *`,
      [req.params.id, req.user.id]
    );
    if (!result.rows.length)
      return res.status(404).json({ error: 'Task not found or not in transit' });

    const task = result.rows[0];

    // Notify admins and managers
    const admins = await pool.query(
      "SELECT id FROM users WHERE role IN ('Super Admin', 'Admin', 'Manager')"
    );
    for (const admin of admins.rows) {
      await pool.query(
        `INSERT INTO notifications (user_id, type, message) VALUES ($1, 'driver_delivered', $2)`,
        [
          admin.id,
          `Driver completed delivery (Task #${task.id}) — vehicle arrived at ${task.to_showroom}`,
        ]
      );
    }

    res.json(task);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/driver/location — update driver's current location
router.patch('/location', authMiddleware, async (req, res) => {
  const { location } = req.body;
  if (!location) return res.status(400).json({ error: 'location is required' });
  try {
    await pool.query('UPDATE users SET location = $1 WHERE id = $2', [location, req.user.id]);
    res.json({ message: 'Location updated', location });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/driver/list — active drivers for task assignment dropdowns (no blocked)
router.get('/list', authMiddleware, async (req, res) => {
  if (!ADMIN_ROLES.includes(req.user.role))
    return res.status(403).json({ error: 'Forbidden' });
  try {
    const result = await pool.query(
      `SELECT id, name, email, location, avatar
       FROM users
       WHERE role ILIKE 'driver' AND (is_blocked IS NULL OR is_blocked = false)
       ORDER BY name ASC`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/driver/all-drivers — ALL drivers (incl. blocked) for management view
router.get('/all-drivers', authMiddleware, async (req, res) => {
  if (!ADMIN_ROLES.includes(req.user.role))
    return res.status(403).json({ error: 'Forbidden' });
  try {
    const result = await pool.query(
      `SELECT id, name, email, location, avatar, is_blocked, created_at
       FROM users
       WHERE role ILIKE 'driver'
       ORDER BY name ASC`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/driver/:id/profile — Super Admin edits driver name / email / avatar
router.patch('/:id/profile', authMiddleware, uploadAvatar.single('avatar'), async (req, res) => {
  if (req.user.role !== 'Super Admin')
    return res.status(403).json({ error: 'Only Super Admin can edit driver profiles' });
  const { name, email } = req.body;
  if (!name?.trim() || !email?.trim())
    return res.status(400).json({ error: 'Name and email are required' });
  try {
    let avatarUrl = null;
    if (req.file) {
      avatarUrl = `/uploads/${req.file.filename}`;
      // Remove old avatar file if it was a local upload
      const old = await pool.query('SELECT avatar FROM users WHERE id = $1', [req.params.id]);
      const oldUrl = old.rows[0]?.avatar;
      if (oldUrl && oldUrl.startsWith('/uploads/avatar_')) {
        const oldPath = path.join(uploadsDir, path.basename(oldUrl));
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      }
    }
    const result = await pool.query(
      `UPDATE users
       SET name  = $1,
           email = $2
           ${avatarUrl ? ', avatar = $4' : ''}
       WHERE id = $3
       RETURNING id, name, email, avatar, is_blocked, location`,
      avatarUrl ? [name.trim(), email.trim(), req.params.id, avatarUrl] : [name.trim(), email.trim(), req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Driver not found' });
    res.json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Email already in use' });
    console.error('Error updating driver profile:', err.message);
    res.status(500).json({ error: 'Failed to update driver' });
  }
});

// GET /api/driver/all-tasks — admin/staff only — get ALL driver tasks

router.get('/all-tasks', authMiddleware, async (req, res) => {
  if (!ADMIN_ROLES.includes(req.user.role))
    return res.status(403).json({ error: 'Forbidden' });
  try {
    const result = await pool.query(
      TASK_SELECT + `ORDER BY dt.created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/driver/all-tasks — admin/staff only — create a driver task
router.post('/all-tasks', authMiddleware, async (req, res) => {
  if (!ADMIN_ROLES.includes(req.user.role))
    return res.status(403).json({ error: 'Forbidden' });

  const { vehicle_id, from_yard_id, to_showroom, driver_id, notes, priority } = req.body;
  if (!to_showroom) return res.status(400).json({ error: 'to_showroom is required' });

  try {
    const result = await pool.query(
      `INSERT INTO driver_tasks
         (vehicle_id, from_yard_id, to_showroom, driver_id, notes, priority, created_by, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        vehicle_id || null,
        from_yard_id || null,
        to_showroom,
        driver_id || null,
        notes || null,
        priority || 'normal',
        req.user.id,
        driver_id ? 'accepted' : 'pending',
      ]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/driver/all-tasks/:id — admin/staff only — delete a task
router.delete('/all-tasks/:id', authMiddleware, async (req, res) => {
  if (!ADMIN_ROLES.includes(req.user.role))
    return res.status(403).json({ error: 'Forbidden' });
  try {
    const result = await pool.query(
      'DELETE FROM driver_tasks WHERE id = $1 RETURNING id',
      [req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Task not found' });
    res.json({ message: 'Task deleted', id: result.rows[0].id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/driver/create-driver — Super Admin creates a new driver account with optional avatar
router.post('/create-driver', authMiddleware, uploadAvatar.single('avatar'), async (req, res) => {
  if (req.user.role !== 'Super Admin')
    return res.status(403).json({ error: 'Only Super Admin can create driver accounts' });

  const { name, email, password } = req.body;
  if (!name?.trim() || !email?.trim() || !password?.trim())
    return res.status(400).json({ error: 'Name, email, and password are required' });

  const avatarUrl = req.file ? `/uploads/${req.file.filename}` : null;
  try {
    const bcrypt = require('bcryptjs');
    const hash = await bcrypt.hash(password.trim(), 10);
    const result = await pool.query(
      `INSERT INTO users (name, email, password, role, avatar)
       VALUES ($1, $2, $3, 'Driver', $4)
       RETURNING id, name, email, role, avatar, created_at`,
      [name.trim(), email.trim(), hash, avatarUrl]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Email already in use' });
    console.error('Error creating driver:', err.message);
    res.status(500).json({ error: 'Failed to create driver account' });
  }
});

// PATCH /api/driver/avatar — upload/replace profile picture
router.patch('/avatar', authMiddleware, uploadAvatar.single('avatar'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No image file provided' });
  const avatarUrl = `/uploads/${req.file.filename}`;
  try {
    // Delete old avatar file if it was a local upload
    const old = await pool.query('SELECT avatar FROM users WHERE id = $1', [req.user.id]);
    const oldUrl = old.rows[0]?.avatar;
    if (oldUrl && oldUrl.startsWith('/uploads/avatar_')) {
      const oldPath = path.join(uploadsDir, path.basename(oldUrl));
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }
    await pool.query('UPDATE users SET avatar = $1 WHERE id = $2', [avatarUrl, req.user.id]);
    res.json({ avatar: avatarUrl });
  } catch (err) {
    console.error('Error updating avatar:', err.message);
    res.status(500).json({ error: 'Failed to update avatar' });
  }
});

module.exports = router;
