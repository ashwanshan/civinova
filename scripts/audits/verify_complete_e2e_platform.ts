import { Database } from '../../backend/database/db';
import { Problem, InnovationSubmission } from '../../frontend/types';

const BASE_URL = 'http://localhost:3001';

async function runCompleteE2EPlatformAudit() {
  console.log('======================================================================');
  console.log('CIVINOVA — COMPLETE END-TO-END PRODUCTION FUNCTIONALITY AUDIT');
  console.log('======================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, message: string) {
    if (condition) {
      console.log(`✅ [PASS] ${message}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${message}`);
      failed++;
    }
  }

  // ------------------------------------------------------------------
  // 1. API HEALTH & LIVE POSTGRESQL CONNECTIVITY
  // ------------------------------------------------------------------
  console.log('--- 1. API Health & Live PostgreSQL Diagnostics ---');
  const healthRes = await fetch(`${BASE_URL}/api/health`);
  assert(healthRes.status === 200, 'Health endpoint responds with HTTP 200 OK');
  const healthData = await healthRes.json();
  assert(healthData.status === 'ok', 'Health status is "ok"');

  const dbStatusRes = await fetch(`${BASE_URL}/api/db-status`);
  assert(dbStatusRes.status === 200, 'DB status endpoint responds with HTTP 200 OK');
  const dbStatus = await dbStatusRes.json();
  assert(dbStatus.isConnected === true, `PostgreSQL is connected (${dbStatus.databaseType})`);
  assert(typeof dbStatus.challengesCount === 'number', `Live challenges count: ${dbStatus.challengesCount}`);

  // ------------------------------------------------------------------
  // 2. CITIZEN WORKFLOW (AUTHENTICATION, AI ANALYSIS, SUBMISSION, UPVOTE)
  // ------------------------------------------------------------------
  console.log('\n--- 2. Citizen Workflow ---');
  const citizenLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ emailOrPhone: 'citizen@gmail.com', password: '123456' }),
  });
  assert(citizenLoginRes.status === 200, 'Citizen authenticated successfully (HTTP 200)');
  const citizenLogin = await citizenLoginRes.json();
  const citizenToken = citizenLogin.token;
  assert(Boolean(citizenToken), 'Received valid JWT token for citizen');
  assert(citizenLogin.user?.role === 'citizen', 'User role is strictly "citizen"');

  // AI Text Analysis
  const aiAnalysisRes = await fetch(`${BASE_URL}/api/analyze-challenge`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${citizenToken}`,
    },
    body: JSON.stringify({
      text: 'Gram Katkamsandi me drinking water pipeline break ho gaya hai aur handpump kharab hai, paani ki bohot samasya hai.',
      district: 'Hazaribagh',
      village: 'Katkamsandi',
    }),
  });
  assert(aiAnalysisRes.status === 200, 'AI analysis endpoint processes complaint text (HTTP 200)');
  const aiAnalysis = await aiAnalysisRes.json();
  assert(
    aiAnalysis.category === 'Water & Sanitation' || aiAnalysis.isPhysicalCivicIssue === true,
    `AI correctly classified issue domain: "${aiAnalysis.category}" (Physical issue: ${aiAnalysis.isPhysicalCivicIssue})`
  );

  // Check Duplicates
  const dupCheckRes = await fetch(`${BASE_URL}/api/challenges/check-duplicate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${citizenToken}`,
    },
    body: JSON.stringify({
      title: 'Water pipeline leak in Katkamsandi',
      description: 'Handpump and pipeline damaged in village',
      category: 'Water & Sanitation',
      district: 'Hazaribagh',
      village: 'Katkamsandi',
    }),
  });
  assert(dupCheckRes.status === 200, 'Duplicate checking endpoint executes successfully (HTTP 200)');

  // Submit Real Complaint
  const testComplaintTitle = `Katkamsandi Drinking Water Pipeline Defect ${Date.now()}`;
  const createComplaintRes = await fetch(`${BASE_URL}/api/challenges`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${citizenToken}`,
    },
    body: JSON.stringify({
      title: testComplaintTitle,
      description: 'The main drinking water supply handpump and pipeline in Katkamsandi village is damaged, disrupting water access for 400 households.',
      category: 'Water & Sanitation',
      state: 'Jharkhand',
      district: 'Hazaribagh',
      village: 'Katkamsandi',
      priority: 'High',
      coordinates: { lat: 24.0135, lng: 85.3621 },
      affectedPopulation: 400,
    }),
  });
  assert(createComplaintRes.status === 201 || createComplaintRes.status === 200, `Citizen submitted real complaint: "${testComplaintTitle}"`);
  const createdComplaint: Problem = await createComplaintRes.json();
  assert(Boolean(createdComplaint.id), `Generated real persistent ID: ${createdComplaint.id}`);
  assert(createdComplaint.status === 'Submitted', `Initial lifecycle status is "${createdComplaint.status}"`);
  assert(
    Boolean(createdComplaint.assignedDepartment || createdComplaint.authorityDepartment),
    `Statutory department routed: "${createdComplaint.assignedDepartment || createdComplaint.authorityDepartment}"`
  );

  // Upvote / Support Challenge
  const supportRes = await fetch(`${BASE_URL}/api/challenges/${createdComplaint.id}/support`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${citizenToken}` },
  });
  assert(supportRes.status === 200, 'Citizen endorsed / supported challenge (HTTP 200)');
  const supportedComplaint: Problem = await supportRes.json();
  assert(supportedComplaint.isSupportedByMe === true, 'Challenge marked supported by user session');
  assert(supportedComplaint.supporters >= 1, `Supporters counter accurately tracked: ${supportedComplaint.supporters}`);

  // Verify Citizen's My Challenges List
  const myChallengesRes = await fetch(`${BASE_URL}/api/user/my-challenges`, {
    headers: { Authorization: `Bearer ${citizenToken}` },
  });
  assert(myChallengesRes.status === 200, 'Citizen retrieved personal submitted challenges');
  const myChallenges = await myChallengesRes.json();
  assert(
    myChallenges.some((c: any) => c.id === createdComplaint.id),
    'Newly submitted complaint appears in citizen personal challenge registry'
  );

  // ------------------------------------------------------------------
  // 3. STUDENT INNOVATOR WORKFLOW (PROPOSAL, AI ASSESSMENT, TEAM)
  // ------------------------------------------------------------------
  console.log('\n--- 3. Student Innovator Workflow ---');
  const studentLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ emailOrPhone: 'student@gmail.com', password: '123456' }),
  });
  assert(studentLoginRes.status === 200, 'Student innovator authenticated successfully (HTTP 200)');
  const studentLogin = await studentLoginRes.json();
  const studentToken = studentLogin.token;

  // Submit Innovation Proposal
  const innovationTitle = `IoT Low-Cost Ultrasonic Leak Sensor ${Date.now()}`;
  const createInnovationRes = await fetch(`${BASE_URL}/api/challenges/${createdComplaint.id}/innovations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${studentToken}`,
    },
    body: JSON.stringify({
      title: innovationTitle,
      problemUnderstanding: 'Subsurface pipeline leaks cause severe pressure drops and contaminated drinking water in rural settlements.',
      proposedSolution: 'Ultrasonic acoustic sensor attached to pipeline joints with LoRa telemetry to detect subsurface leaks and pipe bursts in real time.',
      technologyUsed: ['IoT Ultrasonic Sensors', 'LoRaWAN', 'Solar Micro-Harvester', 'Leaflet Map Dashboard'],
      expectedImpact: 'Prevents up to 40% clean drinking water loss across 400 households.',
      requiredExpertise: ['Acoustic Signal Processing', 'Embedded IoT Firmware'],
      prototypeUrl: 'https://github.com/civinova-labs/leak-detect-iot',
    }),
  });
  assert(createInnovationRes.status === 201 || createInnovationRes.status === 200, `Student submitted innovation proposal: "${innovationTitle}"`);
  const createdInnovation: InnovationSubmission = await createInnovationRes.json();
  assert(Boolean(createdInnovation.id), `Innovation proposal assigned ID: ${createdInnovation.id}`);

  // AI Assessment of Innovation Proposal
  const assessRes = await fetch(`${BASE_URL}/api/innovations/${createdInnovation.id}/assess`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert(assessRes.status === 200, 'AI assessed innovation proposal for technical feasibility (HTTP 200)');
  const assessData = await assessRes.json();
  assert(typeof (assessData.assessment?.impactScore ?? assessData.assessment?.overallPotentialScore) === 'number', `Generated AI assessment score: ${assessData.assessment?.impactScore ?? assessData.assessment?.overallPotentialScore}/100`);

  // Assign Student Team to Challenge
  const assignTeamRes = await fetch(`${BASE_URL}/api/challenges/${createdComplaint.id}/team`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${studentToken}`,
    },
    body: JSON.stringify({
      teamName: 'JalRakshak Tech Innovators',
      students: [
        { name: studentLogin.user?.name || 'Aman Kumar', role: 'Team Lead / Hardware', department: 'ECE', institution: 'BIT Mesra' },
        { name: 'Priya Verma', role: 'Software & Telemetry', department: 'CSE', institution: 'BIT Mesra' },
      ],
    }),
  });
  assert(assignTeamRes.status === 200, 'Formed student engineering team on challenge');
  const teamComplaint = await assignTeamRes.json();
  assert(teamComplaint.assignedTeam === 'JalRakshak Tech Innovators' || teamComplaint.activeTeam?.teamName === 'JalRakshak Tech Innovators', 'Team name registered in challenge record');

  // ------------------------------------------------------------------
  // 4. UNIVERSITY & RESEARCH LAB WORKFLOW (ACCEPT CHALLENGE, R&D MILESTONE)
  // ------------------------------------------------------------------
  console.log('\n--- 4. University & Research Lab Workflow ---');
  const uniLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ emailOrPhone: 'university@gmail.com', password: '123456' }),
  });
  assert(uniLoginRes.status === 200, 'University faculty/lab mentor authenticated successfully');
  const uniLogin = await uniLoginRes.json();
  const uniToken = uniLogin.token;

  // Accept Challenge for Lab R&D
  const acceptRes = await fetch(`${BASE_URL}/api/challenges/${createdComplaint.id}/accept`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${uniToken}`,
    },
    body: JSON.stringify({
      universityName: uniLogin.user?.organization || 'Birla Institute of Technology, Mesra',
      facultyMentor: uniLogin.user?.name || 'Prof. S. N. Sinha',
    }),
  });
  assert(acceptRes.status === 200, 'University adopted challenge for formal lab R&D');
  const acceptedComplaint = await acceptRes.json();
  assert(acceptedComplaint.assignedUniversity?.includes('Mesra'), `University recorded on challenge: "${acceptedComplaint.assignedUniversity}"`);

  // Update R&D Milestone Telemetry
  const rdMilestoneRes = await fetch(`${BASE_URL}/api/challenges/${createdComplaint.id}/rd-status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${uniToken}`,
    },
    body: JSON.stringify({
      rdStatus: 'Prototype',
      prototypeResearchOutput: 'LoRa ultrasonic water burst detection hardware bench-tested at 5 bar pressure.',
      notes: 'Lab bench tests validated sensor sensitivity to micro-fractures in cast-iron pipelines.',
    }),
  });
  assert(rdMilestoneRes.status === 200, 'Advanced university R&D milestone to "Prototype"');
  const rdUpdated = await rdMilestoneRes.json();
  assert(rdUpdated.rdStatus === 'Prototype', 'Challenge reflects updated R&D status');

  // ------------------------------------------------------------------
  // 5. GOVERNMENT AUTHORITY WORKFLOW (CLUSTERING, WORK ORDER, RESOLUTION)
  // ------------------------------------------------------------------
  console.log('\n--- 5. Government Authority Workflow ---');
  const govLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ emailOrPhone: 'govt@gmail.com', password: '123456' }),
  });
  assert(govLoginRes.status === 200, 'Government officer authenticated successfully');
  const govLogin = await govLoginRes.json();
  const govToken = govLogin.token;

  // Run Clustering Sweep
  const sweepRes = await fetch(`${BASE_URL}/api/clusters/generate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${govToken}`,
    },
    body: JSON.stringify({ radiusMeters: 500 }),
  });
  assert(sweepRes.status === 200, 'Triggered GIS Haversine clustering sweep');
  const sweepData = await sweepRes.json();
  assert(sweepData.clustersCreatedOrUpdated >= 0, `Identified area clusters: ${sweepData.clustersCreatedOrUpdated}`);

  // Fetch Clusters
  const clustersRes = await fetch(`${BASE_URL}/api/clusters`, {
    headers: { Authorization: `Bearer ${govToken}` },
  });
  const clusters = await clustersRes.json();
  assert(Array.isArray(clusters), `Retrieved ${clusters.length} clusters from PostgreSQL`);

  if (clusters.length > 0) {
    // Verify First Cluster
    const targetCluster = clusters[0];
    const verifyClusterRes = await fetch(`${BASE_URL}/api/clusters/${targetCluster.id}/verify`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${govToken}`,
      },
      body: JSON.stringify({ notes: 'Officer verified recurring area complaint density.' }),
    });
    assert(verifyClusterRes.status === 200, `Verified cluster #${targetCluster.id}`);

    // Dispatch Area Work Order Team
    const assignOrderRes = await fetch(`${BASE_URL}/api/clusters/${targetCluster.id}/assign`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${govToken}`,
      },
      body: JSON.stringify({
        assignedTeam: 'Rapid Infrastructure Response Squad #4',
        assignedWorkerName: 'Chief Field Engineer',
        workOrderNotes: 'Dispatched synchronized field crew for area remediation.',
      }),
    });
    assert(assignOrderRes.status === 200, 'Dispatched area work order to field squad');
  } else {
    console.log('ℹ️ No active geospatial clusters present for immediate dispatch');
  }

  // Update Authority Status & Department
  const authorityUpdateRes = await fetch(`${BASE_URL}/api/challenges/${createdComplaint.id}/authority-status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${govToken}`,
    },
    body: JSON.stringify({
      status: 'Work In Progress',
      assignedDepartment: 'Water Supply / PHED (Drinking Water & Sanitation Department)',
      assignedAuthority: 'Assistant Engineer (PHED Hazaribagh Division)',
      notes: 'Field crew dispatched to replace leaking valve and defective riser pipe.',
    }),
  });
  assert(authorityUpdateRes.status === 200, 'Assigned statutory department & updated authority status to "Work In Progress"');
  const authUpdated = await authorityUpdateRes.json();
  assert(authUpdated.authorityStatus === 'Work In Progress', 'Challenge authority status persisted');

  // Upload Official Resolution Evidence Photo
  const evidenceRes = await fetch(`${BASE_URL}/api/challenges/${createdComplaint.id}/resolution-evidence`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${govToken}`,
    },
    body: JSON.stringify({
      photoUrl: 'https://images.unsplash.com/photo-1541888946425-d0fbb180c5f7?auto=format&fit=crop&w=800&q=80',
      notes: 'Repaired pipeline joint sealed and pressure verified at 3.5 bar.',
    }),
  });
  assert(evidenceRes.status === 200, 'Uploaded official ground resolution evidence photo');

  // Mark Resolved
  const resolveRes = await fetch(`${BASE_URL}/api/challenges/${createdComplaint.id}/authority-status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${govToken}`,
    },
    body: JSON.stringify({
      status: 'Resolved',
      notes: 'Drinking water handpump and supply pipeline fully restored for Katkamsandi community.',
    }),
  });
  assert(resolveRes.status === 200, 'Marked challenge "Resolved" with citizen completion telemetry');

  // Officer Performance Tracking
  const officerPerfRes = await fetch(`${BASE_URL}/api/officers/me/performance`, {
    headers: { Authorization: `Bearer ${govToken}` },
  });
  assert(officerPerfRes.status === 200, 'Retrieved officer dynamic performance profile');
  const officerPerf = await officerPerfRes.json();
  assert(typeof (officerPerf.performancePoints ?? officerPerf.totalPoints) === 'number', `Officer current total points: ${officerPerf.performancePoints ?? officerPerf.totalPoints}`);

  // ------------------------------------------------------------------
  // 6. INDUSTRY / CSR PARTNER WORKFLOW (PLEDGE RESOURCES)
  // ------------------------------------------------------------------
  console.log('\n--- 6. Industry / CSR Partner Workflow ---');
  const industryLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ emailOrPhone: 'company@gmail.com', password: '123456' }),
  });
  assert(industryLoginRes.status === 200, 'Industry / CSR partner authenticated successfully');
  const industryLogin = await industryLoginRes.json();
  const industryToken = industryLogin.token;

  // Pledge CSR Support
  const pledgeRes = await fetch(`${BASE_URL}/api/challenges/${createdComplaint.id}/pledge`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${industryToken}`,
    },
    body: JSON.stringify({
      needId: 'need-csr-water-1',
      partnerName: industryLogin.user?.organization || 'Tata Steel Civic Innovation CSR',
    }),
  });
  assert(pledgeRes.status === 200, 'Industry partner pledged CSR support / resources for challenge');

  // ------------------------------------------------------------------
  // 7. CONVERSATIONAL AI ASSISTANT CHATBOT
  // ------------------------------------------------------------------
  console.log('\n--- 7. Conversational AI Chatbot ---');

  // Hindi test
  const chatHindiRes = await fetch(`${BASE_URL}/api/ai/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: 'राँची में जल संकट की शिकायत कैसे दर्ज करें?',
    }),
  });
  assert(chatHindiRes.status === 200, 'AI Chat handles Hindi queries');
  const chatHindi = await chatHindiRes.json();
  assert(Boolean(chatHindi.reply && chatHindi.reply.length > 10), `Hindi response received: "${chatHindi.reply.slice(0, 50)}..."`);

  // Hinglish test
  const chatHinglishRes = await fetch(`${BASE_URL}/api/ai/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: 'Road pothole ki complaint track karne ke liye tracking id kahan milegi?',
    }),
  });
  assert(chatHinglishRes.status === 200, 'AI Chat handles Hinglish queries');
  const chatHinglish = await chatHinglishRes.json();
  assert(Boolean(chatHinglish.reply && chatHinglish.reply.length > 10), `Hinglish response received: "${chatHinglish.reply.slice(0, 50)}..."`);

  // English test
  const chatEnRes = await fetch(`${BASE_URL}/api/ai/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: 'How does a university research lab adopt a civic challenge?',
    }),
  });
  assert(chatEnRes.status === 200, 'AI Chat handles English queries');
  const chatEn = await chatEnRes.json();
  assert(Boolean(chatEn.reply && chatEn.reply.length > 10), `English response received: "${chatEn.reply.slice(0, 50)}..."`);

  // ------------------------------------------------------------------
  // 8. ROLE & SESSION SECURITY
  // ------------------------------------------------------------------
  console.log('\n--- 8. Role & Cryptographic Session Security ---');

  // Unauthenticated access check
  const unauthRes = await fetch(`${BASE_URL}/api/clusters/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });
  assert(unauthRes.status === 401, 'Unauthenticated request correctly rejected with HTTP 401');

  // Citizen attempting government status mutation check
  const forbiddenGovRes = await fetch(`${BASE_URL}/api/challenges/${createdComplaint.id}/authority-status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${citizenToken}`,
    },
    body: JSON.stringify({ status: 'Verified' }),
  });
  assert(forbiddenGovRes.status === 403, 'Citizen unauthorized to execute government authority mutations (HTTP 403)');

  // Student attempting government cluster sweep check
  const forbiddenStudentRes = await fetch(`${BASE_URL}/api/clusters/generate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${studentToken}`,
    },
  });
  assert(forbiddenStudentRes.status === 403, 'Student unauthorized to trigger government cluster sweep (HTTP 403)');

  // ------------------------------------------------------------------
  // SUMMARY
  // ------------------------------------------------------------------
  console.log('\n======================================================================');
  console.log(`COMPLETE E2E AUDIT SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('======================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runCompleteE2EPlatformAudit().catch((err) => {
  console.error('Fatal E2E audit error:', err);
  process.exit(1);
});
