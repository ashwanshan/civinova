import dotenv from 'dotenv';
import pg from 'pg';
dotenv.config();

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function check() {
  const cols = await pool.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'challenges' ORDER BY ordinal_position");
  console.log('Columns in challenges:', cols.rows.map(r => r.column_name).join(', '));

  const countRes = await pool.query('SELECT COUNT(*) FROM challenges');
  console.log('Total challenges in DB:', countRes.rows[0].count);

  const samples = await pool.query('SELECT id, title, category, district, status, authority_status, assigned_department, assigned_university FROM challenges LIMIT 10');
  console.log('Sample challenges:', JSON.stringify(samples.rows, null, 2));

  await pool.end();
}

check().catch(console.error);
