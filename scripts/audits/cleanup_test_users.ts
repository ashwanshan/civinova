import dotenv from 'dotenv';
import pg from 'pg';
dotenv.config();

const { Pool } = pg;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const PROTECTED_EMAILS = new Set([
  'admin@civinova.org',
  'admin@gmail.com',
  'govt@gmail.com',
  'govt@civinova.org',
  'citizen@gmail.com',
  'citizen@civinova.org',
  'student@gmail.com',
  'student@civinova.org',
  'university@gmail.com',
  'university@civinova.org',
  'scientist@gmail.com',
  'scientist@civinova.org',
  'company@gmail.com',
  'company@civinova.org',
  'deveshchauhan013@gmail.com',
  'pragyaa427@gmail.com',
  'ps176075@gmail.com',
  'nikhil@gmail.com',
  'csr_1788905377051@tatasteel.com',
  'officer_1788905377051@ranchi.gov.in',
  'research_1788905377051@bitmesra.edu',
]);

async function runCleanup() {
  console.log('--- AUDITING USERS FOR CLEANUP ---');
  const allUsers = await pool.query('SELECT id, email, email_or_phone, full_name, role, created_at FROM users');
  
  const toDelete: any[] = [];
  const toKeep: any[] = [];

  for (const u of allUsers.rows) {
    const email = (u.email || u.email_or_phone || '').toLowerCase().trim();
    
    // Explicitly protect all known legitimate accounts
    if (PROTECTED_EMAILS.has(email) || u.id.startsWith('usr_admin') || u.id.startsWith('usr_citizen') || u.id.startsWith('usr_student') || u.id.startsWith('usr_university') || u.id.startsWith('usr_scientist') || u.id.startsWith('usr_company') || u.id.startsWith('usr_govt')) {
      toKeep.push(u);
      continue;
    }

    // Check if clearly a test/audit/demo artifact
    const isTestArtifact =
      email.includes('@test.gov') ||
      email.includes('@noida.gov.in') ||
      email.includes('citizen.test.') ||
      email.includes('officer.audit.') ||
      email.includes('citizen_178936') ||
      email.includes('dr_178936') ||
      email.includes('officer_178936') ||
      email.includes('citizen.audit.') ||
      email.includes('pwd.officer.') ||
      email.includes('water.officer.') ||
      email.includes('intruder.');

    if (isTestArtifact) {
      toDelete.push(u);
    } else {
      // If unclear whether legitimate, DO NOT DELETE (Per User Instruction #15)
      toKeep.push(u);
    }
  }

  console.log(`Found ${toDelete.length} test/demo users to clean up.`);
  console.log(`Preserving ${toKeep.length} legitimate users.`);

  if (toDelete.length > 0) {
    const ids = toDelete.map((u) => u.id);
    console.log('Sample users being removed:', toDelete.slice(0, 5).map(u => `${u.email} (${u.role})`));

    // Delete associated test challenges if created by these test users
    await pool.query('DELETE FROM challenges WHERE citizen_id = ANY($1)', [ids]);
    // Delete test notifications / supporter records if any
    await pool.query('DELETE FROM notifications WHERE problem_id = ANY(SELECT id FROM challenges WHERE citizen_id = ANY($1))', [ids]);
    // Delete the users
    const res = await pool.query('DELETE FROM users WHERE id = ANY($1)', [ids]);
    console.log(`Successfully deleted ${res.rowCount} test/demo users.`);
  }

  const remaining = await pool.query('SELECT id, email, full_name, role, approval_status FROM users ORDER BY role, email');
  console.log('\n--- REMAINING PRODUCTION USERS ---');
  remaining.rows.forEach((u, i) => {
    console.log(`[${i+1}] ${u.email} | ${u.full_name} | Role: ${u.role} | Approval: ${u.approval_status}`);
  });

  await pool.end();
}

runCleanup().catch((err) => {
  console.error('Cleanup error:', err);
  pool.end();
});
