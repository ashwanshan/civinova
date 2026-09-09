import { Pool } from 'pg';
import * as dotenv from 'dotenv';
dotenv.config();

const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/civinova';

async function checkFinalCounts() {
  const pool = new Pool({ connectionString: DATABASE_URL });
  const client = await pool.connect();
  const tables = ['challenge_supports', 'innovations', 'notifications', 'challenges', 'users'];
  console.log('=== FINAL DATABASE TABLE COUNTS ===');
  for (const table of tables) {
    const res = await client.query(`SELECT count(*)::int as count FROM ${table}`);
    console.log(`${table}: ${res.rows[0].count} records`);
  }
  client.release();
  await pool.end();
}

checkFinalCounts().catch(console.error);
