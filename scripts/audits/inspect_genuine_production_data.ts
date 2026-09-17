import dotenv from 'dotenv';
import pg from 'pg';
dotenv.config();

const { Pool } = pg;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function inspect() {
  console.log('=== GENUINE PRODUCTION COMPLAINTS / CHALLENGES IN POSTGRESQL ===');
  const challRes = await pool.query(`
    SELECT id, title, category, subcategory, district, village, status, authority_status, 
           assigned_university, assigned_department, department_id,
           evidence_photos, resolution_photos, 
           sla_hours, sla_deadline, is_recurring, recurring_count, collaboration_candidate,
           reopen_count, citizen_verified_at, created_timestamp
    FROM challenges 
    ORDER BY created_timestamp DESC NULLS LAST
  `);
  console.log(`Total production challenges in DB: ${challRes.rows.length}`);
  challRes.rows.forEach((c, idx) => {
    console.log(`[${idx + 1}] ID: ${c.id}`);
    console.log(`    Title: ${c.title}`);
    console.log(`    Category: ${c.category} | Subcategory: ${c.subcategory || 'N/A'}`);
    console.log(`    Dept: ${c.assigned_department || c.department_id || 'N/A'} | Dist: ${c.district || 'N/A'}, ${c.village || 'N/A'}`);
    console.log(`    Status: ${c.status} | Authority: ${c.authority_status || 'N/A'}`);
    console.log(`    Assigned Uni: ${c.assigned_university || 'NONE (Open for voluntary opt-in)'}`);
    console.log(`    SLA: ${c.sla_hours || 'N/A'} hrs | Deadline: ${c.sla_deadline || 'N/A'}`);
    console.log(`    Recurring: ${c.is_recurring} (count: ${c.recurring_count || 0}) | Collab Candidate: ${c.collaboration_candidate}`);
    console.log(`    Reopened: ${c.reopen_count || 0} times | Citizen Verified: ${c.citizen_verified_at ? 'YES' : 'NO'}`);
    const origCount = Array.isArray(c.evidence_photos) ? c.evidence_photos.length : 0;
    const resCount = Array.isArray(c.resolution_photos) ? c.resolution_photos.length : 0;
    console.log(`    Evidence Photos: ${origCount} | Resolution Photos: ${resCount}`);
    console.log('---');
  });

  await pool.end();
  process.exit(0);
}

inspect().catch(err => {
  console.error('Inspection failed:', err);
  process.exit(1);
});
