const express = require('express');
const router = express.Router();
const pool = require('../db');
const auth = require('../middleware/auth');

const ADMIN_ROLES = ['super admin', 'admin'];
const MANAGEABLE_BY_ADMIN = ['Staff', 'Manager', 'Driver', 'user'];

// Returns false and sends 403 if caller is not Super Admin or Admin
const isAdminOrHigher = (req, res) => {
  const role = req.user?.role?.toLowerCase();
  if (!ADMIN_ROLES.includes(role)) {
    res.status(403).json({ error: 'Admin or Super Admin access required' });
    return false;
  }
  return true;
};

// Super Admin can manage anyone; Admin can only manage Staff/Manager/Driver/user
const canManage = (callerRole, targetRole) => {
  if (callerRole?.toLowerCase() === 'super admin') return true;
  return MANAGEABLE_BY_ADMIN.includes(targetRole);
};

// GET users — admin/super admin sees all; manager sees staff only (read-only)
router.get('/', auth, async (req, res) => {
  const callerRole = req.user?.role?.toLowerCase();
  const isAdminPlus = ADMIN_ROLES.includes(callerRole);
  const isManager   = callerRole === 'manager';
  if (!isAdminPlus && !isManager) return res.status(403).json({ error: 'Access denied' });

  const roleFilter = isManager ? `WHERE u.role ILIKE 'staff'` : '';
  try {
    const result = await pool.query(`
      SELECT
        u.id, u.name, u.email, u.role, u.created_at, u.is_blocked,
        COUNT(v.id) AS vehicle_count,
        JSON_AGG(
          CASE WHEN v.id IS NOT NULL THEN
            JSON_BUILD_OBJECT('id', v.id, 'model', v.model, 'status', v.status, 'image_url', v.image_url, 'registration_number', v.registration_number)
          END
        ) FILTER (WHERE v.id IS NOT NULL) AS vehicles
      FROM users u
      LEFT JOIN vehicles v ON v.added_by_id = u.id
      ${roleFilter}
      GROUP BY u.id
      ORDER BY u.name ASC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching users:', err.message);
    res.status(500).json({ error: 'Server error fetching users' });
  }
});

// POST /api/users — create a new user (Admin+)
router.post('/', auth, async (req, res) => {
  if (!isAdminOrHigher(req, res)) return;
  const { name, email, password, role } = req.body;
  if (!name?.trim() || !email?.trim() || !password?.trim() || !role?.trim()) {
    return res.status(400).json({ error: 'Name, email, password, and role are required' });
  }
  if (!canManage(req.user.role, role)) {
    return res.status(403).json({ error: 'You cannot create users with this role' });
  }
  try {
    const bcrypt = require('bcryptjs');
    const hash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      `INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role, created_at, is_blocked`,
      [name.trim(), email.trim(), hash, role.trim()]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Email already in use' });
    console.error('Error creating user:', err.message);
    res.status(500).json({ error: 'Server error creating user' });
  }
});

// PUT /api/users/:id — edit name, email, role (Admin+)
router.put('/:id', auth, async (req, res) => {
  if (!isAdminOrHigher(req, res)) return;
  const { id } = req.params;
  const { name, email, role } = req.body;
  if (!name?.trim() || !email?.trim() || !role?.trim()) {
    return res.status(400).json({ error: 'Name, email, and role are required' });
  }
  try {
    // Check target user's current role
    const target = await pool.query('SELECT role FROM users WHERE id = $1', [id]);
    if (!target.rows.length) return res.status(404).json({ error: 'User not found' });
    if (!canManage(req.user.role, target.rows[0].role)) {
      return res.status(403).json({ error: 'You cannot edit this user' });
    }
    if (!canManage(req.user.role, role)) {
      return res.status(403).json({ error: 'You cannot assign this role' });
    }
    const result = await pool.query(
      `UPDATE users SET name = $1, email = $2, role = $3 WHERE id = $4
       RETURNING id, name, email, role, created_at, is_blocked`,
      [name.trim(), email.trim(), role.trim(), id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Email already in use' });
    console.error('Error updating user:', err.message);
    res.status(500).json({ error: 'Server error updating user' });
  }
});

// PATCH /api/users/:id/role — change a user's role (Admin+, restricted)
router.patch('/:id/role', auth, async (req, res) => {
  if (!isAdminOrHigher(req, res)) return;
  const { id } = req.params;
  const { role } = req.body;
  if (!role?.trim()) return res.status(400).json({ error: 'Role is required' });
  if (parseInt(id) === req.user.id) return res.status(400).json({ error: 'Cannot change your own role' });
  try {
    const target = await pool.query('SELECT role FROM users WHERE id = $1', [id]);
    if (!target.rows.length) return res.status(404).json({ error: 'User not found' });
    if (!canManage(req.user.role, target.rows[0].role)) {
      return res.status(403).json({ error: 'You cannot change this user\'s role' });
    }
    if (!canManage(req.user.role, role.trim())) {
      return res.status(403).json({ error: 'You cannot assign this role' });
    }
    const result = await pool.query(
      `UPDATE users SET role = $1 WHERE id = $2 RETURNING id, name, email, role, created_at, is_blocked`,
      [role.trim(), id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Error changing role:', err.message);
    res.status(500).json({ error: 'Server error changing role' });
  }
});

// PATCH /api/users/:id/block — toggle blocked status (Admin+)
router.patch('/:id/block', auth, async (req, res) => {
  if (!isAdminOrHigher(req, res)) return;
  const { id } = req.params;
  if (parseInt(id) === req.user.id) {
    return res.status(400).json({ error: 'Cannot block your own account' });
  }
  try {
    const target = await pool.query('SELECT role FROM users WHERE id = $1', [id]);
    if (!target.rows.length) return res.status(404).json({ error: 'User not found' });
    if (!canManage(req.user.role, target.rows[0].role)) {
      return res.status(403).json({ error: 'You cannot block/unblock this user' });
    }
    const result = await pool.query(
      `UPDATE users SET is_blocked = NOT is_blocked WHERE id = $1
       RETURNING id, name, email, role, created_at, is_blocked`,
      [id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Error toggling block:', err.message);
    res.status(500).json({ error: 'Server error toggling block status' });
  }
});

// DELETE /api/users/:id — delete user (Admin+)
router.delete('/:id', auth, async (req, res) => {
  if (!isAdminOrHigher(req, res)) return;
  const { id } = req.params;
  if (parseInt(id) === req.user.id) {
    return res.status(400).json({ error: 'Cannot delete your own account' });
  }
  try {
    const target = await pool.query('SELECT role FROM users WHERE id = $1', [id]);
    if (!target.rows.length) return res.status(404).json({ error: 'User not found' });
    if (!canManage(req.user.role, target.rows[0].role)) {
      return res.status(403).json({ error: 'You cannot delete this user' });
    }
    await pool.query('DELETE FROM users WHERE id = $1', [id]);
    res.json({ success: true });
  } catch (err) {
    console.error('Error deleting user:', err.message);
    res.status(500).json({ error: 'Server error deleting user' });
  }
});

module.exports = router;
