import dotenv from 'dotenv';
import pg from 'pg';
dotenv.config();

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function run() {
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;`);
  await pool.query(`UPDATE users SET is_active = (account_status = 'active' AND approval_status = 'APPROVED');`);
  console.log('Migration successful: is_active added and updated.');
  await pool.end();
}

run().catch(console.error);
