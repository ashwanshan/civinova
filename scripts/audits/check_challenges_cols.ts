import dotenv from 'dotenv';
import pg from 'pg';
dotenv.config();

const { Pool } = pg;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function checkCols() {
  const res = await pool.query(`
    SELECT column_name, data_type 
    FROM information_schema.columns 
    WHERE table_name = 'challenges'
    ORDER BY ordinal_position
  `);
  console.log('Columns in challenges table:');
  res.rows.forEach(r => console.log(`- ${r.column_name} (${r.data_type})`));
  await pool.end();
}

checkCols().catch(console.error);
