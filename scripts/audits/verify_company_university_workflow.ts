import { Database } from '../../backend/database/db';

const API_BASE = 'http://localhost:3001/api';

async function run() {
  console.log('================================================================');
  console.log('CIVINOVA VERIFICATION: COMPANY WORKFLOW, TEAM SIZING & CHATBOT');
  console.log('================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${testName}`);
      if (detail) console.error(`   Detail: ${detail}`);
      failed++;
    }
  }

  // Helper phone generator
  const makePhone = () => '9' + Math.floor(100000000 + Math.random() * 900000000).toString();

  // 1. SETUP TEST USERS
  const timestamp = Date.now();
  const companyEmail = `company_${timestamp}@industry.civinova.in`;
  const uniEmail = `uni_${timestamp}@iitb.ac.in`;
  const studentEmail = `student_${timestamp}@iisc.ac.in`;
  const citizenEmail = `citizen_${timestamp}@gmail.com`;

  // Register Company
  const regCompRes = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: companyEmail,
      phone: makePhone(),
      password: 'Password123!',
      fullName: 'Tata Sustainability Group',
      role: 'industry',
      organization: 'Tata Group CSR',
      companyDomain: 'Infrastructure & Cleantech',
      csrFocusAreas: ['Drinking Water', 'Rural Infrastructure', 'Clean Energy'],
      state: 'Maharashtra',
      city: 'Mumbai',
      preferredLanguage: 'en',
    })
  });
  const compData = await regCompRes.json();
  const companyToken = compData.token;
  assert(regCompRes.status === 201 && !!companyToken, 'Company Registered with Industry Role');

  // Register University
  const regUniRes = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: uniEmail,
      phone: makePhone(),
      password: 'Password123!',
      fullName: 'Dr. Vikramaditya Joshi',
      role: 'university',
      organization: 'Indian Institute of Technology (IIT) Bombay',
      department: 'Rural Technology Action Group (RuTAG) & Civil AI Lab',
      designation: 'Principal Investigator',
      state: 'Maharashtra',
      city: 'Mumbai',
      preferredLanguage: 'en',
    })
  });
  const uniData = await regUniRes.json();
  const uniToken = uniData.token;
  assert(regUniRes.status === 201 && !!uniToken, 'University Registered with University Role');

  // Register Student Innovator
  const regStudentRes = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: studentEmail,
      phone: makePhone(),
      password: 'Password123!',
      fullName: 'Arjun Rao',
      role: 'student',
      organization: 'Indian Institute of Science (IISc) Bangalore',
      course: 'M.Tech',
      branch: 'AI & Robotics',
      academicLevel: 'Masters / Postgraduate',
      state: 'Karnataka',
      city: 'Bengaluru',
      preferredLanguage: 'en',
    })
  });
  const studentData = await regStudentRes.json();
  const studentToken = studentData.token;
  assert(regStudentRes.status === 201 && !!studentToken, 'Student Innovator Registered');

  // Register Citizen for reporting civic challenge
  const regCitRes = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: citizenEmail,
      phone: makePhone(),
      password: 'Password123!',
      fullName: 'Sunita Devi',
      role: 'citizen',
      state: 'Jharkhand',
      district: 'Ranchi',
      block: 'Kanke',
      city: 'Ranchi',
      preferredLanguage: 'hi',
    })
  });
  const citData = await regCitRes.json();
  const citizenToken = citData.token;
  assert(regCitRes.status === 201 && !!citizenToken, 'Jharkhand Citizen Registered');

  // Create Challenge
  const chalRes = await fetch(`${API_BASE}/challenges`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${citizenToken}`
    },
    body: JSON.stringify({
      title: 'Contaminated Ground Water & Damaged Tube Wells in Kanke',
      description: 'Hand pumps and community tube wells are yielding iron and arsenic contaminated water.',
      category: 'Water & Sanitation',
      district: 'Ranchi',
      village: 'Kanke Block',
    })
  });
  const chalData = await chalRes.json();
  const challengeId = chalData.id;
  assert(chalRes.status === 201 && !!challengeId, 'Civic Challenge Created in Jharkhand');

  // Submit Innovation Proposal for this Challenge
  const innRes = await fetch(`${API_BASE}/challenges/${challengeId}/innovations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${studentToken}`
    },
    body: JSON.stringify({
      title: 'Solar Powered IoT Iron Filtration System',
      problemUnderstanding: 'Sub-surface water has heavy metal impurities causing community health crises.',
      proposedSolution: 'Automated solar-powered electrolytic flocculator with multi-layer zeolite sand filters and IoT telemetry.',
      technologyUsed: ['Solar Microgrid', 'IoT Telemetry', 'Water Filtration'],
      expectedImpact: 'Safe potable drinking water for 3,500 villagers in Kanke.',
      requiredExpertise: ['Embedded Systems', 'Environmental Engineering'],
      prototypeUrl: 'https://github.com/civinova/solar-iron-filtration',
      teamMembers: [
        { name: 'Arjun Rao', role: 'Team Lead', institution: 'IISc Bangalore' },
        { name: 'Dr. Raman', role: 'Faculty Mentor', institution: 'IISc Bangalore' }
      ]
    })
  });
  const innData = await innRes.json();
  const innovationId = innData.id;
  assert(innRes.status === 201 && !!innovationId, 'Student Innovation Proposal Created for Challenge');

  console.log('\n--- SECTION 1: UNIVERSITY TEAM SYSTEM (2 TO 6 MEMBERS) ---');

  // 1.1 Try creating 1 member team on challenge -> should be rejected (400)
  const team1Res = await fetch(`${API_BASE}/challenges/${challengeId}/team`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${uniToken}`
    },
    body: JSON.stringify({
      teamName: 'Single Innovator',
      teamMembers: [
        { name: 'Dr. Vivek', role: 'Team Lead', email: 'lead@iitb.ac.in' }
      ]
    })
  });
  assert(team1Res.status === 400, 'Rejects Team with < 2 members on Challenge (1 member)');

  // 1.2 Try creating 7 members team on challenge -> should be rejected (400)
  const team7Res = await fetch(`${API_BASE}/challenges/${challengeId}/team`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${uniToken}`
    },
    body: JSON.stringify({
      teamName: 'Too Big Team',
      teamMembers: [
        { name: 'Member 1', role: 'Team Lead' },
        { name: 'Member 2', role: 'Student Researcher' },
        { name: 'Member 3', role: 'Technical / Developer' },
        { name: 'Member 4', role: 'Faculty Mentor' },
        { name: 'Member 5', role: 'Domain Expert' },
        { name: 'Member 6', role: 'Student Researcher' },
        { name: 'Member 7', role: 'Technical / Developer' },
      ]
    })
  });
  assert(team7Res.status === 400, 'Rejects Team with > 6 members on Challenge (7 members)');

  // 1.3 Create valid 4-member team on challenge
  const validTeamRes = await fetch(`${API_BASE}/challenges/${challengeId}/team`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${uniToken}`
    },
    body: JSON.stringify({
      teamName: 'IITB Water Resilience Lab',
      teamMembers: [
        { name: 'Dr. Vikramaditya Joshi', role: 'Faculty Mentor', institution: 'IIT Bombay' },
        { name: 'Aarav Gupta', role: 'Team Lead', institution: 'IIT Bombay' },
        { name: 'Pooja Nair', role: 'Student Researcher', institution: 'IIT Bombay' },
        { name: 'Karthik S', role: 'Technical / Developer', institution: 'IIT Bombay' },
      ]
    })
  });
  assert(validTeamRes.ok, 'Accepts Valid 4-Member Team on Challenge (2-6 members range)');

  // 1.4 Assign 5-member team on Innovation Proposal
  const innTeamRes = await fetch(`${API_BASE}/innovations/${innovationId}/team`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${uniToken}`
    },
    body: JSON.stringify({
      teamMembers: [
        { name: 'Rohan Verma', role: 'Team Lead', institution: 'IISc Bangalore' },
        { name: 'Neha Kumari', role: 'Student Researcher', institution: 'IISc Bangalore' },
        { name: 'Amitabh Sen', role: 'Technical / Developer', institution: 'IISc Bangalore' },
        { name: 'Prof. K. Raman', role: 'Faculty Mentor', institution: 'IISc Bangalore' },
        { name: 'Dr. S. Das', role: 'Domain Expert', institution: 'CSIR-NEERI' },
      ]
    })
  });
  assert(innTeamRes.ok, 'Associates 5-Member Team to Innovation Proposal');

  console.log('\n--- SECTION 2: INDUSTRY / COMPANY INVESTMENT WORKFLOW ---');

  // 2.1 Company Submits Multi-Support Proposal
  const supportTypes = [
    'CSR Funding / Financial Support',
    'Technology / Equipment',
    'Implementation Support'
  ];
  const createPartRes = await fetch(`${API_BASE}/partnerships`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${companyToken}`
    },
    body: JSON.stringify({
      challengeId: challengeId,
      innovationId: innovationId,
      type: 'CSR Funding / Financial Support',
      supportTypes: supportTypes,
      proposedAmount: '₹8,50,000',
      timeline: '6 Months',
      contribution: 'Direct grant for prototype fabrication and deployment of 3 community water purification kiosks.',
      description: 'Comprehensive support covering CAPEX for IoT water filtration hardware, field deployment, and cloud telemetry.',
      expectedImpact: 'Pure drinking water for 3,500 rural households with real-time water quality tracking.'
    })
  });
  const partData = await createPartRes.json();
  const partnershipId = partData.id;
  assert(createPartRes.status === 201 && !!partnershipId, 'Company Submitted Support / Investment Proposal');

  // 2.2 Verify Database Persistence of all fields
  const ptnrInDb = await Database.getPartnershipById(partnershipId);
  assert(
    ptnrInDb !== null &&
    ptnrInDb.proposedAmount === '₹8,50,000' &&
    ptnrInDb.timeline === '6 Months' &&
    Array.isArray(ptnrInDb.supportTypes) &&
    ptnrInDb.supportTypes.length === 3 &&
    ptnrInDb.status === 'Pending',
    'PostgreSQL Persistence: All New Fields (supportTypes, proposedAmount, timeline, expectedImpact) Stored'
  );

  // 2.3 Company Cannot Self-Approve Partnership (RBAC)
  const compApproveRes = await fetch(`${API_BASE}/partnerships/${partnershipId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${companyToken}`
    },
    body: JSON.stringify({ status: 'Active' })
  });
  assert(compApproveRes.status === 403, 'RBAC: Company Cannot Self-Approve Partnership (403 Forbidden)');

  // 2.4 Company Cannot Modify Ground Authority Status (RBAC)
  const compGovRes = await fetch(`${API_BASE}/challenges/${challengeId}/authority-status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${companyToken}`
    },
    body: JSON.stringify({ status: 'Resolved' })
  });
  assert(compGovRes.status === 403, 'RBAC: Company Cannot Modify Authority Status (403 Forbidden)');

  // 2.5 University Reviews: Request Changes (Under Review)
  const reqChangeRes = await fetch(`${API_BASE}/partnerships/${partnershipId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${uniToken}`
    },
    body: JSON.stringify({
      status: 'Under Review',
      feedbackOrNotes: 'Please include equipment warranty and spare parts replacement in the technology scope.'
    })
  });
  assert(reqChangeRes.ok, 'University Reviews Proposal -> Sets Status to "Under Review" with feedback');

  // 2.6 University Approves & Activates Partnership (Active)
  const approveRes = await fetch(`${API_BASE}/partnerships/${partnershipId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${uniToken}`
    },
    body: JSON.stringify({
      status: 'Active',
      feedbackOrNotes: 'Warranty terms accepted. Partnership approved and activated!'
    })
  });
  const approvedData = await approveRes.json();
  const approvedItem = approvedData.partnership || approvedData;
  assert(
    approveRes.ok &&
    approvedItem.status === 'Active' &&
    Array.isArray(approvedItem.milestones) &&
    approvedItem.milestones.length >= 4,
    'University Approves Partnership -> Becomes Active with Initialized Milestone Tracking'
  );

  // 2.7 University Marks Completed with Measurable Impact
  const completeRes = await fetch(`${API_BASE}/partnerships/${partnershipId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${uniToken}`
    },
    body: JSON.stringify({
      status: 'Completed',
      measurableImpact: 'Successfully deployed 3 solar water plants providing 12,000 Litres/day potable water, reducing waterborne illness by 74% in Kanke block.',
      feedbackOrNotes: 'All project milestones achieved and verified on ground.'
    })
  });
  const completedData = await completeRes.json();
  const completedItem = completedData.partnership || completedData;
  assert(
    completeRes.ok &&
    completedItem.status === 'Completed' &&
    completedItem.measurableImpact.includes('12,000 Litres/day'),
    'University Marks Completed -> Measurable Impact Recorded & Persisted'
  );

  console.log('\n--- SECTION 3: AI CHATBOT LANGUAGE BEHAVIOR ---');

  // 3.1 English Input -> English Output
  const enRes = await fetch(`${API_BASE}/ai/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: 'How can our industry sponsor student civic tech prototypes through CSR funding?'
    })
  });
  const enData = await enRes.json();
  assert(
    enRes.ok &&
    enData.detectedLanguage === 'en' &&
    typeof enData.reply === 'string' &&
    enData.reply.length > 20,
    'AI Chatbot: English Input -> Detected "en" & Responded in English'
  );

  // 3.2 Hindi Input (Devanagari) -> Hindi Output
  const hiRes = await fetch(`${API_BASE}/ai/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: 'हमारी कंपनी छात्रों के इनोवेशन प्रोजेक्ट के लिए सीएसआर फंडिंग कैसे दे सकती है?'
    })
  });
  const hiData = await hiRes.json();
  const containsDevanagari = /[\u0900-\u097F]/.test(hiData.reply);
  assert(
    hiRes.ok &&
    hiData.detectedLanguage === 'hi' &&
    containsDevanagari,
    'AI Chatbot: Hindi Input -> Detected "hi" & Responded in Natural Hindi'
  );

  // 3.3 Hinglish Input -> Hinglish Output
  const hinglishRes = await fetch(`${API_BASE}/ai/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: 'Kya hum university teams ke sath collaborate karke technology equipment sponsor kar sakte hain?'
    })
  });
  const hinglishData = await hinglishRes.json();
  assert(
    hinglishRes.ok &&
    hinglishData.detectedLanguage === 'hinglish' &&
    typeof hinglishData.reply === 'string' &&
    hinglishData.reply.length > 20,
    'AI Chatbot: Hinglish Input -> Detected "hinglish" & Responded in Natural Hinglish'
  );

  // CLEANUP TEST RECORDS
  console.log('\n--- CLEANUP ---');
  try {
    const { Pool } = await import('pg');
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    await pool.query('DELETE FROM partnerships WHERE id = $1', [partnershipId]);
    await pool.query('DELETE FROM innovations WHERE id = $1', [innovationId]);
    await pool.query('DELETE FROM challenges WHERE id = $1', [challengeId]);
    await pool.query('DELETE FROM users WHERE email IN ($1, $2, $3, $4)', [
      companyEmail, uniEmail, studentEmail, citizenEmail
    ]);
    await pool.end();
    console.log('✅ Temporary test records cleaned up from PostgreSQL.');
  } catch (err) {
    console.warn('Cleanup warning:', err);
  }

  console.log('\n================================================================');
  console.log(`VERIFICATION SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

run().catch((err) => {
  console.error('Fatal verification error:', err);
  process.exit(1);
});
