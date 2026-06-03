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
    cb(null, `doc_${Date.now()}_${Math.round(Math.random() * 1e6)}${ext}`);
  }
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

// GET /api/documents?order_id=X&status=pending
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { order_id, status } = req.query;
    const isStaff = ['Super Admin', 'Admin', 'Staff', 'Manager'].includes(req.user.role);
    let query, params;
    if (isStaff) {
      query = `SELECT d.*, o.customer_name, u.name AS user_name
               FROM documents d
               LEFT JOIN orders o ON d.order_id = o.id
               LEFT JOIN users u ON d.user_id = u.id
               WHERE 1=1`;
      params = [];
      if (order_id) { params.push(order_id); query += ` AND d.order_id = $${params.length}`; }
      if (status)   { params.push(status);   query += ` AND d.status = $${params.length}`; }
      query += ' ORDER BY d.created_at DESC';
    } else {
      query = 'SELECT * FROM documents WHERE user_id = $1';
      params = [req.user.id];
      if (order_id) { params.push(order_id); query += ` AND order_id = $${params.length}`; }
      query += ' ORDER BY created_at DESC';
    }
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/documents  — accepts multipart with a 'file' field
router.post('/', authMiddleware, upload.single('file'), async (req, res) => {
  const { order_id, type } = req.body;
  if (!type) return res.status(400).json({ error: 'type is required' });
  const file_url = req.file ? `/uploads/${req.file.filename}` : (req.body.file_url || null);
  try {
    const result = await pool.query(
      'INSERT INTO documents (user_id, order_id, type, file_url, status) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      [req.user.id, order_id || null, type, file_url, 'pending']
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PATCH /api/documents/:id/status
router.patch('/:id/status', authMiddleware, async (req, res) => {
  const { status } = req.body;
  if (!['pending','verified','failed'].includes(status))
    return res.status(400).json({ error: 'Invalid status' });
  const isStaff = ['Super Admin', 'Admin', 'Staff', 'Manager'].includes(req.user.role);
  try {
    const query = isStaff
      ? 'UPDATE documents SET status=$1 WHERE id=$2 RETURNING *'
      : 'UPDATE documents SET status=$1 WHERE id=$2 AND user_id=$3 RETURNING *';
    const params = isStaff ? [status, req.params.id] : [status, req.params.id, req.user.id];
    const result = await pool.query(query, params);
    if (!result.rows.length) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PATCH /api/documents/link-order  — link uploaded docs to a newly created order
router.patch('/link-order', authMiddleware, async (req, res) => {
  const { order_id, doc_ids } = req.body;
  if (!order_id || !Array.isArray(doc_ids) || !doc_ids.length)
    return res.status(400).json({ error: 'order_id and doc_ids are required' });
  try {
    await pool.query(
      'UPDATE documents SET order_id = $1 WHERE id = ANY($2::int[]) AND user_id = $3',
      [order_id, doc_ids, req.user.id]
    );
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;

