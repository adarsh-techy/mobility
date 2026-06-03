CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL DEFAULT '',
  role VARCHAR(20) NOT NULL DEFAULT 'user',
  avatar VARCHAR(255),
  location VARCHAR(200),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vehicles (
  id SERIAL PRIMARY KEY,
  model VARCHAR(100) NOT NULL,
  type VARCHAR(50),
  status VARCHAR(20) DEFAULT 'available',
  price DECIMAL(10,2),
  year INT,
  fuel_type VARCHAR(50) DEFAULT 'Petrol',
  transmission VARCHAR(50) DEFAULT 'Manual',
  engine VARCHAR(50),
  registration_number VARCHAR(30),
  description TEXT,
  colors JSONB DEFAULT '[]',
  features JSONB DEFAULT '{}',
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  customer_name VARCHAR(100) NOT NULL,
  user_id INT REFERENCES users(id) ON DELETE SET NULL,
  vehicle_id INT REFERENCES vehicles(id),
  status VARCHAR(20) DEFAULT 'pending',
  booking_date TIMESTAMP DEFAULT NOW(),
  payment_status VARCHAR(20) DEFAULT 'pending',
  amount DECIMAL(10,2),
  colour VARCHAR(50),
  delivery_type VARCHAR(20) DEFAULT 'home',
  pickup_date DATE,
  pickup_time VARCHAR(20),
  address TEXT,
  city VARCHAR(100),
  zip_code VARCHAR(20),
  phone VARCHAR(20),
  delivery_step INT DEFAULT 0,
  showroom VARCHAR(150),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS documents (
  id SERIAL PRIMARY KEY,
  user_id INT REFERENCES users(id) ON DELETE CASCADE,
  order_id INT REFERENCES orders(id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL,
  status VARCHAR(20) DEFAULT 'pending',
  file_url VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payments (
  id SERIAL PRIMARY KEY,
  order_id INT REFERENCES orders(id),
  amount DECIMAL(10,2),
  method VARCHAR(50),
  status VARCHAR(20) DEFAULT 'pending',
  paid_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS test_drives (
  id SERIAL PRIMARY KEY,
  customer_name VARCHAR(100),
  user_id INT REFERENCES users(id) ON DELETE SET NULL,
  vehicle_id INT REFERENCES vehicles(id),
  scheduled_at TIMESTAMP,
  status VARCHAR(20) DEFAULT 'scheduled',
  destination VARCHAR(200),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pdi_reports (
  id SERIAL PRIMARY KEY,
  vehicle_id INT REFERENCES vehicles(id),
  status VARCHAR(20) DEFAULT 'pending',
  inspector VARCHAR(100),
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS yards (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100),
  location VARCHAR(200),
  capacity INT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  user_id INT REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(50),
  message TEXT,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sla_settings (
  id SERIAL PRIMARY KEY,
  department VARCHAR(100) UNIQUE NOT NULL,
  sla_hours INT NOT NULL DEFAULT 24,
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  user_id INT REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(200) NOT NULL,
  entity_type VARCHAR(100),
  entity_id INT,
  old_value JSONB,
  new_value JSONB,
  remarks TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS maintenance_records (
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
);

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
);

CREATE TABLE IF NOT EXISTS order_workflow_stages (
  id SERIAL PRIMARY KEY,
  order_id INT REFERENCES orders(id) ON DELETE CASCADE,
  department VARCHAR(100) NOT NULL,
  status VARCHAR(30) DEFAULT 'pending',
  assigned_to INT REFERENCES users(id) ON DELETE SET NULL,
  started_at TIMESTAMP,
  completed_at TIMESTAMP,
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);
