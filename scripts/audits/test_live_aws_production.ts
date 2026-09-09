import { Pool } from 'pg';
import * as dotenv from 'dotenv';
dotenv.config();

const AWS_BASE = 'http://13.60.31.87/api';
const AWS_HTTPS_BASE = 'https://13.60.31.87.sslip.io/api';

let passed = 0;
let failed = 0;

function assert(condition: boolean, testName: string, detail?: string) {
  if (condition) {
    console.log(`  ✅ [PASS] ${testName}`);
    passed++;
  } else {
    console.error(`  ❌ [FAIL] ${testName} - ${detail || 'Assertion failed'}`);
    failed++;
  }
}

async function testLiveAws() {
  console.log('\n======================================================');
  console.log('🌐 LIVE AWS PRODUCTION AUDIT (http://13.60.31.87)');
  console.log('======================================================\n');

  // 1. Health & DB Diagnostic
  console.log('--- 1. Live AWS Health & DB Diagnostics ---');
  const healthRes = await fetch(`${AWS_BASE}/health`);
  assert(healthRes.status === 200, 'HTTP /api/health returns 200 OK');
  const healthData = await healthRes.json();
  assert(healthData.status === 'ok', 'Service status is ok');

  const httpsHealthRes = await fetch(`${AWS_HTTPS_BASE}/health`);
  assert(httpsHealthRes.status === 200, 'HTTPS /api/health returns 200 OK on sslip.io');

  const dbStatusRes = await fetch(`${AWS_BASE}/db-status`);
  const dbStatus = await dbStatusRes.json();
  assert(dbStatus.isConnected === true, 'Database pool is connected on live AWS', dbStatus.message);

  // 2. Government Public Registration Blocked
  console.log('\n--- 2. RBAC & Security: Public Government Registration Blocked ---');
  const fakeGovRes = await fetch(`${AWS_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      role: 'government',
      fullName: 'Fake Hacker Officer',
      email: `fakegov_${Date.now()}@gmail.com`,
      password: 'HackerPassword123!',
      department: 'Secretariat',
    }),
  });
  assert(fakeGovRes.status === 403, 'Public Government registration returns 403 Forbidden');

  // 3. Authorized Government Login
  console.log('\n--- 3. Authorized Government Official Authentication ---');
  const govLoginRes = await fetch(`${AWS_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      emailOrPhone: 'govt@gmail.com',
      password: 'Password123!',
    }),
  });
  let govToken = '';
  if (govLoginRes.status === 200) {
    const govData = await govLoginRes.json();
    govToken = govData.token;
    assert(govData.user.role === 'government', 'Official Government login succeeds as role: government');
  } else {
    // Try 123456
    const altRes = await fetch(`${AWS_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        emailOrPhone: 'govt@gmail.com',
        password: '123456',
      }),
    });
    const altData = await altRes.json();
    govToken = altData.token;
    assert(altRes.status === 200 && altData.user.role === 'government', 'Official Government login succeeds with verified password');
  }

  // 4. Live AI Chatbot Language Mirroring on AWS
  console.log('\n--- 4. Live AWS AI Sahayak Language Mirroring & Context ---');

  // 4.1 English
  const enRes = await fetch(`${AWS_BASE}/ai/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'There is a huge pothole in my village road.' }),
  });
  assert(enRes.status === 200, 'AI Chat endpoint returns 200 OK');
  const enData = await enRes.json();
  assert(enData.detectedLanguage === 'en', 'Detects English on AWS live', `Got: ${enData.detectedLanguage}`);
  assert(!/[\u0900-\u097F]/.test(enData.reply), 'English reply has no Devanagari on AWS');
  assert(!enData.reply.toLowerCase().includes('main civinova master'), 'Zero canned Master AI intro in English');

  // 4.2 Hindi Devanagari
  const hiRes = await fetch(`${AWS_BASE}/ai/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'मेरे गांव की सड़क बहुत खराब है।' }),
  });
  const hiData = await hiRes.json();
  assert(hiData.detectedLanguage === 'hi', 'Detects Hindi Devanagari on AWS live', `Got: ${hiData.detectedLanguage}`);
  assert(/[\u0900-\u097F]/.test(hiData.reply), 'Hindi reply is in Devanagari script');
  assert(!hiData.reply.includes('Main CIVINOVA Master AI hoon'), 'Zero canned Master AI intro in Hindi');

  // 4.3 Hinglish
  const hingRes = await fetch(`${AWS_BASE}/ai/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'mere gaon ki sadak bahut kharab hai kanke' }),
  });
  const hingData = await hingRes.json();
  assert(hingData.detectedLanguage === 'hinglish', 'Detects Hinglish on AWS live', `Got: ${hingData.detectedLanguage}`);
  assert(!/[\u0900-\u097F]/.test(hingData.reply), 'Hinglish reply is in Roman script (no Devanagari)');

  // 4.4 Explicit switch
  const switchRes = await fetch(`${AWS_BASE}/ai/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'speak in english' }),
  });
  const switchData = await switchRes.json();
  assert(switchData.detectedLanguage === 'en', 'Explicit switch to English detected on AWS');
  assert(!switchData.reply.toLowerCase().includes('main civinova master'), 'No platform intro on explicit switch');

  // 4.5 Dual-track Innovation intent recognition
  const innovChatRes = await fetch(`${AWS_BASE}/ai/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'I want to build an AI system to detect potholes' }),
  });
  const innovChatData = await innovChatRes.json();
  assert(innovChatData.intent === 'innovation_idea', 'AI recognizes innovation proposal intent on AWS live');

  // 5. Multi-Role End-to-End Flow on AWS
  console.log('\n--- 5. Multi-Role End-to-End Lifecycle on AWS Live ---');
  const testId = Date.now();
  const citizenEmail = `aws_test_citizen_${testId}@gmail.com`;
  const studentEmail = `aws_test_student_${testId}@iisc.ac.in`;
  const companyEmail = `aws_test_company_${testId}@industry.com`;

  // 5.1 Register Citizen (Jharkhand)
  const regCitRes = await fetch(`${AWS_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      role: 'citizen',
      fullName: 'AWS Live Citizen',
      email: citizenEmail,
      phone: '9' + Math.floor(100000000 + Math.random() * 900000000),
      password: 'Password123!',
      state: 'Jharkhand',
      district: 'Ranchi',
      preferredLanguage: 'en',
    }),
  });
  assert(regCitRes.status === 201, 'Citizen registers successfully on AWS live');
  const citData = await regCitRes.json();
  const citToken = citData.token;

  // 5.2 Submit Civic Complaint as Citizen
  const compRes = await fetch(`${AWS_BASE}/challenges`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${citToken}`,
    },
    body: JSON.stringify({
      title: 'Broken Culvert Flooding Village Road in Kanke',
      description: 'The approach road culvert collapsed and water is inundating the main road during rains.',
      district: 'Ranchi',
      village: 'Kanke Block Model School',
      category: 'Roads & Transport',
      severity: 'High',
      priority: 'High',
      affectedPopulation: 800,
    }),
  });
  assert(compRes.status === 201, 'Citizen creates civic challenge on AWS live');
  const createdComp = await compRes.json();
  const challengeId = createdComp.id;
  assert(!!challengeId, `Generated Challenge Tracking ID: ${challengeId}`);
  assert(createdComp.isPhysicalCivicIssue === true, 'Assigned physical civic issue flag');
  assert(!!createdComp.assignedAuthority, `Assigned Authority: ${createdComp.assignedAuthority}`);

  // 5.3 Register All-India Student Innovator
  const regStudRes = await fetch(`${AWS_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      role: 'student',
      fullName: 'AWS Live Student',
      email: studentEmail,
      phone: '9' + Math.floor(100000000 + Math.random() * 900000000),
      password: 'Password123!',
      state: 'Karnataka',
      city: 'Bengaluru',
      organization: 'IISc Bangalore',
      course: 'B.Tech / M.Tech',
      branch: 'Computer Science & AI',
      preferredLanguage: 'en',
    }),
  });
  assert(regStudRes.status === 201, 'All-India Student registers from Karnataka on AWS live');
  const studData = await regStudRes.json();
  const studToken = studData.token;

  // 5.4 Submit Innovation Proposal for Challenge
  const innovRes = await fetch(`${AWS_BASE}/challenges/${challengeId}/innovations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${studToken}`,
    },
    body: JSON.stringify({
      title: 'Automated Culvert Water-Level Telemetry Node',
      problemUnderstanding: 'Sub-surface culvert flooding in Kanke occurs during heavy rainfall without automated telemetry.',
      proposedSolution: 'An ultrasonic IoT solar node measuring stormwater level to alert municipal engineering before flooding occurs.',
      technologyUsed: ['IoT Sensors', 'LoRaWAN', 'Telemetry'],
      expectedImpact: 'Prevents road inundation and enables proactive drainage clearance.',
      requiredExpertise: ['IoT Sensors', 'Embedded Systems'],
      prototypeTimeline: '4 Weeks',
    }),
  });
  assert(innovRes.status === 201, 'Student submits innovation proposal on AWS live');
  const innovData = await innovRes.json();
  assert(!!innovData.id, `Created Innovation Proposal ID: ${innovData.id}`);

  // 5.5 Register Company & Offer Partnership
  const regCompRes = await fetch(`${AWS_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      role: 'industry',
      fullName: 'AWS Live Tech Partner',
      email: companyEmail,
      phone: '9' + Math.floor(100000000 + Math.random() * 900000000),
      password: 'Password123!',
      companyName: 'Adani Infrastructure CSR',
      industryDomain: 'Smart Cities & Clean Tech',
      state: 'Gujarat',
      city: 'Ahmedabad',
      preferredLanguage: 'en',
    }),
  });
  assert(regCompRes.status === 201, 'Company registers on AWS live');
  const compRegData = await regCompRes.json();
  const compToken = compRegData.token;

  const partnerRes = await fetch(`${AWS_BASE}/partnerships`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${compToken}`,
    },
    body: JSON.stringify({
      challengeId,
      innovationId: innovData.id,
      companyName: 'Adani Infrastructure CSR',
      supportTypes: ['Funding & CSR Grant', 'Hardware / Equipment'],
      proposedContribution: '₹1,50,000 prototype grant and 5 LoRa transceivers',
      scopeOfWork: 'Sponsor pilot hardware fabrication and municipal dashboard setup.',
    }),
  });
  assert(partnerRes.status === 201, 'Company submits partnership proposal on AWS live');
  const partnerData = await partnerRes.json();
  assert(partnerData.status === 'Pending', 'Partnership created with Pending status');

  // 5.6 Government Updates Authority Status
  if (govToken) {
    const govUpdateRes = await fetch(`${AWS_BASE}/challenges/${challengeId}/authority-status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${govToken}`,
      },
      body: JSON.stringify({
        status: 'Work In Progress',
        actionRequired: 'PWD deployed emergency crew with excavator to clear drainage culvert.',
        notes: 'Crew on site at Kanke Block junction.',
      }),
    });
    const govUpdateData = await govUpdateRes.json();
    assert(govUpdateRes.status === 200 && govUpdateData.authorityStatus === 'Work In Progress', 'Government Authority successfully updates official status on AWS live');
  }

  // 5.7 Database Verification & Clean Up Test Records
  console.log('\n--- 6. Database Verification & Clean Up ---');
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const client = await pool.connect();

  // Verify challenge in DB
  const dbChal = await client.query('SELECT id, title, authority_status FROM challenges WHERE id = $1', [challengeId]);
  assert(dbChal.rows.length === 1, 'Challenge persisted in PostgreSQL database');

  // Verify partnership in DB
  const dbPart = await client.query('SELECT id, status FROM partnerships WHERE id = $1', [partnerData.id]);
  assert(dbPart.rows.length === 1, 'Partnership persisted in PostgreSQL database');

  // Clean up only temporary test records
  await client.query('DELETE FROM partnerships WHERE id = $1', [partnerData.id]);
  await client.query('DELETE FROM innovations WHERE id = $1', [innovData.id]);
  await client.query('DELETE FROM challenges WHERE id = $1', [challengeId]);
  await client.query("DELETE FROM users WHERE email IN ($1, $2, $3)", [citizenEmail, studentEmail, companyEmail]);
  console.log('  🧹 Cleaned up temporary AWS live test records.');

  client.release();
  await pool.end();

  console.log('\n======================================================');
  console.log(`LIVE AWS AUDIT SUMMARY: ${passed} PASSED | ${failed} FAILED`);
  console.log('======================================================\n');
}

testLiveAws().catch((err) => {
  console.error('Fatal error in AWS audit:', err);
  process.exit(1);
});
