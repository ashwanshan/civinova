import { Pool } from 'pg';
import * as dotenv from 'dotenv';
import { verifyPassword, hashPassword } from '../backend/auth/auth';

dotenv.config();

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const res = await pool.query("SELECT id, name, email, phone, role, password_hash FROM users WHERE email = 'govt@gmail.com'");
  if (res.rows.length === 0) {
    console.log('No govt@gmail.com user found');
    await pool.end();
    return;
  }
  const row = res.rows[0];
  console.log(`Found official government user: ${row.name}, ${row.email}`);

  const candidates = [
    'govt123',
    'GovtPass@123',
    'GovtPass@123!',
    'Password123!',
    'Admin@123',
    'Manoj@123',
    'manoj123',
    'manoj',
    '123456',
    'admin',
    'admin123',
  ];

  let matched = false;
  for (const c of candidates) {
    if (row.password_hash && verifyPassword(c, row.password_hash)) {
      console.log(`✅ MATCH FOUND! Password is: "${c}"`);
      matched = true;
      break;
    }
  }

  if (!matched) {
    console.log('None of the candidates matched.');
    console.log('Hash prefix:', row.password_hash?.slice(0, 20));
  }

  // Also clean up any accidental test admin
  await pool.query("DELETE FROM users WHERE email LIKE 'fakegov_%'");
  console.log('Cleaned up any fakegov_ users.');

  await pool.end();
}

main().catch(console.error);
