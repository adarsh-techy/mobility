require('dotenv').config();
const express = require('express');
const cors = require('cors');
const pool = require('./db');

const authRoutes          = require('./routes/auth');
const dashboardRoutes     = require('./routes/dashboard');
const vehiclesRoutes      = require('./routes/vehicles');
const ordersRoutes        = require('./routes/orders');
const testDrivesRoutes    = require('./routes/testDrives');
const notificationsRoutes = require('./routes/notifications');
const documentsRoutes     = require('./routes/documents');
const pdiRoutes           = require('./routes/pdi');
const yardRoutes          = require('./routes/yard');
const usersRoutes         = require('./routes/users');
const reportsRoutes       = require('./routes/reports');
const slaRoutes           = require('./routes/sla');
const workflowRoutes      = require('./routes/workflow');
const auditLogsRoutes     = require('./routes/auditLogs');
const maintenanceRoutes   = require('./routes/maintenance');
const driverRoutes        = require('./routes/driver');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Serve uploaded vehicle images statically
const path = require('path');
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/auth',          authRoutes);
app.use('/api/dashboard',     dashboardRoutes);
app.use('/api/vehicles',      vehiclesRoutes);
app.use('/api/orders',        ordersRoutes);
app.use('/api/test-drives',   testDrivesRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/documents',     documentsRoutes);
app.use('/api/pdi',           pdiRoutes);
app.use('/api/yard',          yardRoutes);
app.use('/api/users',         usersRoutes);
app.use('/api/reports',       reportsRoutes);
app.use('/api/sla',           slaRoutes);
app.use('/api/workflow',      workflowRoutes);
app.use('/api/audit-logs',    auditLogsRoutes);
app.use('/api/maintenance',   maintenanceRoutes);
app.use('/api/driver',        driverRoutes);

async function runMigrations() {
  const fs = require('fs');
  const path = require('path');
  try {
    const schemaPath = path.join(__dirname, 'db', 'schema.sql');
    if (fs.existsSync(schemaPath)) {
      const schemaSql = fs.readFileSync(schemaPath, 'utf8');
      await pool.query(schemaSql);
      console.log('Database schema successfully initialized from schema.sql');
    }
  } catch (err) {
    console.error('Failed to execute schema.sql:', err.message);
  }

  const migrations = [
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS password VARCHAR(255) NOT NULL DEFAULT ''`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar VARCHAR(255)`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS location VARCHAR(200)`,
    `ALTER TABLE users ALTER COLUMN role SET DEFAULT 'user'`,
    `ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS fuel_type VARCHAR(50) DEFAULT 'Petrol'`,
    `ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS transmission VARCHAR(50) DEFAULT 'Manual'`,
    `ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS engine VARCHAR(50)`,
    `ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS registration_number VARCHAR(30)`,
    `ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS description TEXT`,
    `ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS colors JSONB DEFAULT '[]'`,
    `ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS features JSONB DEFAULT '{}'`,
    `ALTER TABLE orders ADD COLUMN IF NOT EXISTS colour VARCHAR(50)`,
    `ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_type VARCHAR(20) DEFAULT 'home'`,
    `ALTER TABLE orders ADD COLUMN IF NOT EXISTS pickup_date DATE`,
    `ALTER TABLE orders ADD COLUMN IF NOT EXISTS pickup_time VARCHAR(20)`,
    `ALTER TABLE orders ADD COLUMN IF NOT EXISTS address TEXT`,
    `ALTER TABLE orders ADD COLUMN IF NOT EXISTS city VARCHAR(100)`,
    `ALTER TABLE orders ADD COLUMN IF NOT EXISTS zip_code VARCHAR(20)`,
    `ALTER TABLE orders ADD COLUMN IF NOT EXISTS phone VARCHAR(20)`,
    `ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_step INT DEFAULT 0`,
    `ALTER TABLE orders ADD COLUMN IF NOT EXISTS showroom VARCHAR(150)`,
    `ALTER TABLE orders ADD COLUMN IF NOT EXISTS user_id INT REFERENCES users(id) ON DELETE SET NULL`,
    `ALTER TABLE test_drives ADD COLUMN IF NOT EXISTS user_id INT REFERENCES users(id) ON DELETE SET NULL`,
    `ALTER TABLE test_drives ADD COLUMN IF NOT EXISTS destination VARCHAR(200)`,
    `CREATE TABLE IF NOT EXISTS documents (
      id SERIAL PRIMARY KEY,
      user_id INT REFERENCES users(id) ON DELETE CASCADE,
      order_id INT REFERENCES orders(id) ON DELETE CASCADE,
      type VARCHAR(50) NOT NULL,
      status VARCHAR(20) DEFAULT 'pending',
      file_url VARCHAR(255),
      created_at TIMESTAMP DEFAULT NOW()
    )`,
    `CREATE TABLE IF NOT EXISTS notifications (
      id SERIAL PRIMARY KEY,
      user_id INT REFERENCES users(id) ON DELETE CASCADE,
      type VARCHAR(50),
      message TEXT,
      is_read BOOLEAN DEFAULT false,
      created_at TIMESTAMP DEFAULT NOW()
    )`,
    `ALTER TABLE yards ADD COLUMN IF NOT EXISTS manager VARCHAR(100)`,
    `ALTER TABLE yards ADD COLUMN IF NOT EXISTS status VARCHAR(50)`,
    `ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS image_url VARCHAR(500)`,
    `ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS added_by_id INT REFERENCES users(id) ON DELETE SET NULL`,
    `CREATE TABLE IF NOT EXISTS vehicle_images (
      id SERIAL PRIMARY KEY,
      vehicle_id INT REFERENCES vehicles(id) ON DELETE CASCADE,
      url VARCHAR(500) NOT NULL,
      is_primary BOOLEAN DEFAULT false,
      created_at TIMESTAMP DEFAULT NOW()
    )`,
    `ALTER TABLE test_drives ADD COLUMN IF NOT EXISTS phone VARCHAR(20)`,
    `ALTER TABLE test_drives ADD COLUMN IF NOT EXISTS assigned_executive VARCHAR(100)`,
    `ALTER TABLE test_drives ADD COLUMN IF NOT EXISTS notes TEXT`,
    `ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS yard_id INT REFERENCES yards(id) ON DELETE SET NULL`,
    `ALTER TABLE orders ADD COLUMN IF NOT EXISTS current_department VARCHAR(100)`,
    `ALTER TABLE orders ADD COLUMN IF NOT EXISTS sla_deadline TIMESTAMP`,
    `ALTER TABLE orders ADD COLUMN IF NOT EXISTS escalated BOOLEAN DEFAULT false`,
    `CREATE TABLE IF NOT EXISTS sla_settings (
      id SERIAL PRIMARY KEY,
      department VARCHAR(100) UNIQUE NOT NULL,
      sla_hours INT NOT NULL DEFAULT 24,
      updated_at TIMESTAMP DEFAULT NOW()
    )`,
    `CREATE TABLE IF NOT EXISTS audit_logs (
      id SERIAL PRIMARY KEY,
      user_id INT REFERENCES users(id) ON DELETE SET NULL,
      action VARCHAR(200) NOT NULL,
      entity_type VARCHAR(100),
      entity_id INT,
      old_value JSONB,
      new_value JSONB,
      remarks TEXT,
      created_at TIMESTAMP DEFAULT NOW()
    )`,
    `CREATE TABLE IF NOT EXISTS maintenance_records (
      id SERIAL PRIMARY KEY,
      vehicle_id INT REFERENCES vehicles(id) ON DELETE CASCADE,
      service_type VARCHAR(100) NOT NULL,
      service_date DATE,
      next_service_date DATE,
      odometer INT,
      cost DECIMAL(10,2),
      technician VARCHAR(100),
      notes TEXT,
      created_at TIMESTAMP DEFAULT NOW()
    )`,
    `CREATE TABLE IF NOT EXISTS order_workflow_stages (
      id SERIAL PRIMARY KEY,
      order_id INT REFERENCES orders(id) ON DELETE CASCADE,
      department VARCHAR(100) NOT NULL,
      status VARCHAR(30) DEFAULT 'pending',
      assigned_to INT REFERENCES users(id) ON DELETE SET NULL,
      started_at TIMESTAMP,
      completed_at TIMESTAMP,
      notes TEXT,
      created_at TIMESTAMP DEFAULT NOW()
    )`,
    `ALTER TABLE order_workflow_stages ADD COLUMN IF NOT EXISTS stage_index INT DEFAULT 0`,
    `ALTER TABLE order_workflow_stages ADD COLUMN IF NOT EXISTS remarks TEXT`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_ows_order_dept ON order_workflow_stages (order_id, department)`,
    `ALTER TABLE orders ADD COLUMN IF NOT EXISTS verified_at TIMESTAMP`,
    `ALTER TABLE orders ADD COLUMN IF NOT EXISTS driver_id INT REFERENCES users(id) ON DELETE SET NULL`,
    `ALTER TABLE orders ADD COLUMN IF NOT EXISTS driver_status VARCHAR(50) DEFAULT 'pending'`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS is_blocked BOOLEAN DEFAULT false`,
    `ALTER TABLE orders ADD COLUMN IF NOT EXISTS yard_in_time TIMESTAMP`,
    `ALTER TABLE orders ADD COLUMN IF NOT EXISTS driver_pickup_time TIMESTAMP`,
    `ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_confirmed_at TIMESTAMP`,
    `CREATE TABLE IF NOT EXISTS driver_tasks (
  id SERIAL PRIMARY KEY,
  vehicle_id INT REFERENCES vehicles(id) ON DELETE SET NULL,
  from_yard_id INT REFERENCES yards(id) ON DELETE SET NULL,
  to_showroom VARCHAR(255) NOT NULL,
  driver_id INT REFERENCES users(id) ON DELETE SET NULL,
  status VARCHAR(50) DEFAULT 'pending',
  notes TEXT,
  created_by INT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  accepted_at TIMESTAMP,
  picked_at TIMESTAMP,
  completed_at TIMESTAMP
)`,
    `ALTER TABLE driver_tasks ADD COLUMN IF NOT EXISTS priority VARCHAR(20) DEFAULT 'normal'`,
    `ALTER TABLE orders ADD COLUMN IF NOT EXISTS verified_by_id INT REFERENCES users(id) ON DELETE SET NULL`,
    `ALTER TABLE vehicle_images ADD COLUMN IF NOT EXISTS color VARCHAR(50)`,
    `ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS color VARCHAR(50)`,
    // Backfill: copy vehicle's primary color into vehicle_images rows that have no color yet
    `UPDATE vehicle_images vi
     SET color = v.color
     FROM vehicles v
     WHERE vi.vehicle_id = v.id
       AND vi.color IS NULL
       AND v.color IS NOT NULL`,
    `ALTER TABLE orders ADD COLUMN IF NOT EXISTS assigned_staff VARCHAR(150)`,
  ];
  for (const sql of migrations) {
    try { await pool.query(sql); } catch (_) {}
  }
  console.log('Migrations applied');
}

app.listen(PORT, async () => {
  console.log(`Server running on port ${PORT}`);
  try {
    await pool.query('SELECT 1');
    console.log('Database connected successfully');
    await runMigrations();
    startEscalationJob();
  } catch (err) {
    console.error('Database connection failed:', err.message);
  }
});


// Background job: every 30 min — escalate orders overdue in Orders / PDI / Accounts to Managers
function startEscalationJob() {

  const DEPT_LABELS = {
    'Sales':        'Order Management',
    'PDI':          'PDI Management',
    'Accounts':     'Accounts',
    'Verification': 'Document Verification',
  };

  async function checkEscalations() {
    try {
      // Find orders that have been sitting in a key department past their SLA deadline
      // and haven't been escalated yet
      const overdue = await pool.query(`
        SELECT o.id, o.customer_name, o.current_department,
               o.sla_deadline, o.created_at,
               v.model AS vehicle_model,
               v.registration_number AS reg
        FROM orders o
        LEFT JOIN vehicles v ON o.vehicle_id = v.id
        WHERE o.current_department IN ('Sales', 'PDI', 'Accounts', 'Verification')
          AND o.status NOT IN ('cancelled', 'delivered', 'completed')
          AND o.escalated = false
          AND (
            -- Respect explicit SLA deadline if set
            (o.sla_deadline IS NOT NULL AND o.sla_deadline < NOW())
            OR
            -- Fallback: 24h from order creation if no sla_deadline
            (o.sla_deadline IS NULL AND o.created_at < NOW() - INTERVAL '24 hours')
          )
      `);

      if (overdue.rows.length === 0) return;

      // Get all managers to notify
      const managers = await pool.query(
        "SELECT id FROM users WHERE role IN ('Manager', 'Admin', 'Super Admin')"
      );
      if (managers.rows.length === 0) return;

      for (const order of overdue.rows) {
        const deadline = order.sla_deadline || new Date(new Date(order.created_at).getTime() + 24 * 3600000);
        const hoursOverdue = Math.max(1, Math.floor((Date.now() - new Date(deadline).getTime()) / 3600000));
        const deptLabel = DEPT_LABELS[order.current_department] || order.current_department;
        const vehicle   = order.vehicle_model ? `${order.vehicle_model}${order.reg ? ' ('+order.reg+')' : ''}` : `Order #${order.id}`;

        const message = `ESCALATION: ${deptLabel} — ${vehicle} for ${order.customer_name} is ${hoursOverdue}h overdue. Immediate action required.`;

        for (const manager of managers.rows) {
          await pool.query(
            `INSERT INTO notifications (user_id, type, message) VALUES ($1, 'escalation', $2)`,
            [manager.id, message]
          );
        }

        // Mark order as escalated so we don't spam
        await pool.query('UPDATE orders SET escalated = true WHERE id = $1', [order.id]);
        console.log(`[Escalation] Order #${order.id} — ${deptLabel} — ${hoursOverdue}h overdue → notified ${managers.rows.length} manager(s)`);
      }

    } catch (err) {
      console.error('Escalation job error:', err.message);
    }
  }

  // Run immediately on start, then every 30 minutes
  checkEscalations();
  setInterval(checkEscalations, 30 * 60 * 1000);
}


