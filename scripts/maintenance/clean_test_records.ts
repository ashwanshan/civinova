import dotenv from 'dotenv';
dotenv.config();
import { Pool } from 'pg';

async function cleanup() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    const res = await pool.query(`
      DELETE FROM users 
      WHERE email_or_phone LIKE '%@testcivinova.org' 
         OR email LIKE '%@testcivinova.org'
         OR email_or_phone LIKE 'research_%@bitmesra.edu'
         OR email_or_phone LIKE 'officer_%@ranchi.gov.in'
         OR email_or_phone LIKE 'csr_%@tatasteel.com'
         OR id LIKE 'usr_1788%'
         OR id LIKE 'user-1788%'
    `);
    console.log(`🧹 Cleaned up ${res.rowCount} test records from production users table.`);
    
    const chalDelRes = await pool.query(`
      DELETE FROM challenges 
      WHERE title LIKE '%Sukhurhutu%' 
         OR title LIKE '%Pothole%Sukhurhutu%'
         OR id LIKE 'JH-RAN-2026-8976'
         OR id LIKE 'JH-RAN-2026-7826'
    `);
    console.log(`🧹 Cleaned up ${chalDelRes.rowCount} test challenges.`);
    
    const countRes = await pool.query('SELECT COUNT(*) FROM users');
    console.log(`📊 Final production users count: ${countRes.rows[0].count}`);
    
    const chalRes = await pool.query('SELECT COUNT(*) FROM challenges');
    console.log(`📊 Final production challenges count: ${chalRes.rows[0].count}`);
  } finally {
    await pool.end();
  }
}

cleanup().then(() => process.exit(0)).catch((err) => {
  console.error(err);
  process.exit(1);
});
