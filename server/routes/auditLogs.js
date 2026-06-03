const express = require('express');
const router = express.Router();
const pool = require('../db');
const authMiddleware = require('../middleware/auth');

// GET audit logs with optional filters
router.get('/', authMiddleware, async (req, res) => {
  const role = req.user?.role?.toLowerCase();
  const isManager = role === 'manager';
  if (!['super admin', 'admin'].includes(role) && !isManager)
    return res.status(403).json({ error: 'Not authorized' });
  const { user_id, action, entity_type, from, to, page = 1, limit = 50 } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  const conditions = [];
  const params = [];
  let idx = 1;

  if (user_id)     { conditions.push(`al.user_id = $${idx++}`);              params.push(user_id); }
  if (action)      { conditions.push(`al.action ILIKE $${idx++}`);           params.push(`%${action}%`); }
  if (entity_type) { conditions.push(`al.entity_type ILIKE $${idx++}`);      params.push(`%${entity_type}%`); }
  if (from)        { conditions.push(`al.created_at >= $${idx++}`);          params.push(from); }
  if (to)          { conditions.push(`al.created_at <= $${idx++}`);          params.push(to + ' 23:59:59'); }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  try {
    const [logsRes, countRes] = await Promise.all([
      pool.query(
        `SELECT al.*, u.name AS user_name, u.role AS user_role
         FROM audit_logs al
         LEFT JOIN users u ON al.user_id = u.id
         ${where}
         ORDER BY al.created_at DESC
         LIMIT $${idx++} OFFSET $${idx}`,
        [...params, parseInt(limit), offset]
      ),
      pool.query(`SELECT COUNT(*) FROM audit_logs al ${where}`, params),
    ]);
    res.json({ logs: logsRes.rows, total: parseInt(countRes.rows[0].count) });
  } catch (err) {
    console.error('Audit log fetch error:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST - create audit log entry
router.post('/', authMiddleware, async (req, res) => {
  const { user_id, action, entity_type, entity_id, old_value, new_value, remarks } = req.body;
  if (!action) return res.status(400).json({ error: 'action is required' });
  try {
    const result = await pool.query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, old_value, new_value, remarks)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [
        user_id || null,
        action,
        entity_type || null,
        entity_id || null,
        old_value ? JSON.stringify(old_value) : null,
        new_value ? JSON.stringify(new_value) : null,
        remarks || null,
      ]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
