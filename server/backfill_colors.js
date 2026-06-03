require('dotenv').config();
const pool = require('./db');

async function run() {
  // For existing orders where colour is NULL, try to infer from the most common
  // color available for that vehicle's images
  const result = await pool.query(`
    UPDATE orders o
    SET colour = sub.color
    FROM (
      SELECT DISTINCT ON (vehicle_id) vehicle_id, color
      FROM vehicle_images
      WHERE color IS NOT NULL
      ORDER BY vehicle_id, id ASC
    ) sub
    WHERE o.vehicle_id = sub.vehicle_id
      AND o.colour IS NULL
  `);
  console.log('Backfilled colour on', result.rowCount, 'orders');
  process.exit(0);
}
run().catch(e => { console.error(e.message); process.exit(1); });
