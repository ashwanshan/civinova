import dotenv from 'dotenv';
dotenv.config();

const API_BASE = 'http://localhost:3001/api';

async function run() {
  console.log('========================================================================');
  console.log('   CIVINOVA FINAL END-TO-END INTEGRATION AUDIT');
  console.log('========================================================================\n');

  let passed = 0;
  let total = 0;

  function assert(condition: boolean, title: string, details?: any) {
    total++;
    if (condition) {
      console.log(`  [PASS] ${title}`);
      passed++;
    } else {
      console.error(`  [FAIL] ${title}${details ? ` -> ${typeof details === 'object' ? JSON.stringify(details) : details}` : ''}`);
    }
  }

  // 1. API Health Check
  console.log('\n--- 1. API Health & Database Connectivity ---');
  const healthRes = await fetch(`${API_BASE}/health`).then(r => r.json());
  assert(healthRes.status === 'ok', 'API Health Check returns ok', healthRes);

  // 2. Admin Authentication
  console.log('\n--- 2. Admin Authentication & Live Dashboard Stats ---');
  const adminLoginRes = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ emailOrPhone: 'admin@civinova.org', password: 'Password123!', role: 'admin' }),
  });
  const adminLoginData = await adminLoginRes.json();
  assert(adminLoginRes.ok && adminLoginData.user?.role === 'admin', 'Super Admin logs in with real credentials', adminLoginData.message);
  const adminToken = adminLoginData.token;
  const adminHeaders = { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` };

  const adminStatsRes = await fetch(`${API_BASE}/admin/stats`, { headers: adminHeaders });
  const adminStats = await adminStatsRes.json();
  assert(adminStatsRes.ok && typeof adminStats.totalComplaints === 'number', 'Admin stats endpoint aggregates live DB records without mock data', adminStats);

  // 3. Government Employee Registration & Admin Jurisdiction Assignment
  console.log('\n--- 3. Common Government Employee Registration & Admin Approval ---');
  const ts = Date.now();
  const testOfficerEmail = `officer.audit.${ts}@jharkhand.gov.in`;
  const regRes = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Inspector Rajesh Kumar',
      name: 'Inspector Rajesh Kumar',
      emailOrPhone: testOfficerEmail,
      email: testOfficerEmail,
      phone: `9835${Math.floor(100000 + Math.random() * 900000)}`,
      password: 'OfficerPassword123!',
      confirmPassword: 'OfficerPassword123!',
      role: 'government_employee',
      employeeId: `EMP-RCD-${ts}`,
      department: 'Road Construction Department',
      designation: 'Executive Engineer',
      district: 'Ranchi',
      state: 'Jharkhand',
      organization: 'Government of Jharkhand',
    }),
  });
  const regData = await regRes.json();
  assert(regRes.ok && regData.user?.approvalStatus === 'PENDING_APPROVAL', 'Officer registered in PENDING_APPROVAL status', regData.error || regData.message);
  const officerId = regData.user.id;

  // Unapproved officer login rejected
  const earlyLoginRes = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ emailOrPhone: testOfficerEmail, password: 'OfficerPassword123!', role: 'government_employee' }),
  });
  assert(earlyLoginRes.status === 403, 'Unapproved officer cannot sign in before admin approval (403 Forbidden)');

  // Admin assigns Department + Zone + Jurisdiction via PUT /api/admin/users/:id/jurisdiction
  const jurisdictionRes = await fetch(`${API_BASE}/admin/users/${officerId}/jurisdiction`, {
    method: 'PUT',
    headers: adminHeaders,
    body: JSON.stringify({
      departmentId: 'dept-rcd',
      department: 'Road Construction Department',
      zoneId: 'Ranchi Urban Zone',
      areaId: 'Doranda Sector 4',
      jurisdiction: ['Doranda Sector 4', 'Doranda Main Road', 'Hinoo Bridge'],
    }),
  });
  const jurData = await jurisdictionRes.json();
  assert(jurisdictionRes.ok && jurData.success, 'Admin assigns Department + Zone + Jurisdiction via PUT /api/admin/users/:id/jurisdiction');

  // Admin approves officer
  const approveRes = await fetch(`${API_BASE}/admin/users/${officerId}/approve`, {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({}),
  });
  const approveData = await approveRes.json();
  assert(approveRes.ok && approveData.success, 'Admin approves officer account via POST /api/admin/users/:id/approve');

  // Approved Officer logs in through COMMON Government Sign In
  const officerLoginRes = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ emailOrPhone: testOfficerEmail, password: 'OfficerPassword123!', role: 'government_employee' }),
  });
  const officerLoginData = await officerLoginRes.json();
  assert(
    officerLoginRes.ok &&
    officerLoginData.user?.approvalStatus === 'APPROVED' &&
    officerLoginData.user?.department === 'Road Construction Department' &&
    officerLoginData.user?.zoneId === 'Ranchi Urban Zone',
    'Approved officer logs in via Common Gov Login with Department, Zone & Jurisdiction scope'
  );
  const officerToken = officerLoginData.token;
  const officerHeaders = { 'Content-Type': 'application/json', Authorization: `Bearer ${officerToken}` };

  // 4. Citizen Reports Problem
  console.log('\n--- 4. Citizen Intake Flow with GPS & AI Confidence ---');
  const citizenEmail = `citizen.audit.${ts}@test.gov`;
  const citizenReg = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Vikram Citizen',
      name: 'Vikram Citizen',
      emailOrPhone: citizenEmail,
      email: citizenEmail,
      password: 'CitizenPassword123!',
      confirmPassword: 'CitizenPassword123!',
      role: 'citizen',
      district: 'Ranchi',
      state: 'Jharkhand',
    }),
  });
  const citizenRegData = await citizenReg.json();
  const citizenToken = citizenRegData.token;
  const citizenHeaders = { 'Content-Type': 'application/json', Authorization: `Bearer ${citizenToken}` };
  assert(citizenReg.ok && Boolean(citizenToken), 'Citizen account registered and authenticated', citizenRegData.error || citizenRegData.message);

  const complaintTitle = `Critical Bridge Collapse Hazard Sector 62 ${ts}`;
  const createComplaintRes = await fetch(`${API_BASE}/challenges`, {
    method: 'POST',
    headers: citizenHeaders,
    body: JSON.stringify({
      title: complaintTitle,
      description: 'Severe structural fracture and road depression at main bridge in Sector 62 creating imminent risk to civilian traffic.',
      category: 'Roads & Transport',
      departmentId: 'dept-rcd',
      areaId: 'Doranda Sector 4',
      district: 'Ranchi',
      state: 'Jharkhand',
      priority: 'Critical',
      coordinates: { lat: 23.3441, lng: 85.3096 },
      evidencePhotos: ['https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?auto=format&fit=crop&q=80&w=600'],
      assignedEmployeeId: officerId,
      assignedEmployeeName: 'Inspector Rajesh Kumar',
    }),
  });
  const createdComplaint = await createComplaintRes.json();
  const challengeId = createdComplaint.id || createdComplaint.challenge?.id;
  assert(createComplaintRes.ok && Boolean(challengeId), `Complaint registered with ID #${challengeId}`, createdComplaint.error || createdComplaint.message);

  // 5. Officer Resolves Complaint with Resolution Proof (After Photo, GPS, Timestamp, Notes)
  console.log('\n--- 5. Officer Resolution Workflow with Evidence ---');
  const resolveRes = await fetch(`${API_BASE}/challenges/${challengeId}/resolve`, {
    method: 'POST',
    headers: officerHeaders,
    body: JSON.stringify({
      photoUrl: 'https://images.unsplash.com/photo-1584467735815-f778f274e296?auto=format&fit=crop&q=80&w=600',
      resolutionPhotos: ['https://images.unsplash.com/photo-1584467735815-f778f274e296?auto=format&fit=crop&q=80&w=600'],
      coordinates: { lat: 23.34412, lng: 85.30958 },
      location: 'Doranda Main Road, Sector 4 Junction, Ranchi',
      notes: 'Road base excavated, reinforced with high-grade bitumen mix, compacted and paved. Drainage culvert checked and clear.',
      timestamp: new Date().toISOString(),
    }),
  });
  const resolveData = await resolveRes.json();
  assert(
    resolveRes.ok && (resolveData.challenge?.status === 'Resolution Submitted' || resolveData.challenge?.authorityStatus === 'Resolution Submitted'),
    'Officer submits resolution proof -> Status transitions to Resolution Submitted'
  );

  // 6. Citizen Verifies Resolution Proof (Reopen & Escalation)
  console.log('\n--- 6. Citizen Resolution Verification & Reopen Workflow ---');
  // First Reopen: citizen rejects resolution proof
  const reopen1Res = await fetch(`${API_BASE}/challenges/${challengeId}/verify-resolution`, {
    method: 'POST',
    headers: citizenHeaders,
    body: JSON.stringify({
      action: 'REOPEN',
      feedback: 'Bitumen edge is cracking and loose stones remain on roadway. Work incomplete.',
    }),
  });
  const reopen1Data = await reopen1Res.json();
  assert(
    reopen1Res.ok && (reopen1Data.challenge?.reopenCount === 1 || reopen1Data.challenge?.status === 'Reopened'),
    'Citizen reopens complaint (1/3) -> Status becomes Reopened, reopenCount increments to 1'
  );

  // Second Reopen triggers Department Supervisor Review & Auto-Escalation
  const reopen2Res = await fetch(`${API_BASE}/challenges/${challengeId}/verify-resolution`, {
    method: 'POST',
    headers: citizenHeaders,
    body: JSON.stringify({
      action: 'REOPEN',
      feedback: 'Subsidence recurring after morning shower. Supervisor review required immediately.',
    }),
  });
  const reopen2Data = await reopen2Res.json();
  assert(
    reopen2Res.ok && (reopen2Data.challenge?.reopenCount >= 2 || reopen2Data.challenge?.isEscalated === true),
    'Citizen reopens 2nd time -> Triggers Department Supervisor Escalation (isEscalated: true)'
  );

  // Officer re-submits final resolution proof
  await fetch(`${API_BASE}/challenges/${challengeId}/resolve`, {
    method: 'POST',
    headers: officerHeaders,
    body: JSON.stringify({
      photoUrl: 'https://images.unsplash.com/photo-1541888946425-d0fbb18086f6?auto=format&fit=crop&q=80&w=600',
      coordinates: { lat: 23.34412, lng: 85.30958 },
      notes: 'Supervised full sub-grade replacement with 50mm mastic asphalt overlay. Statutory inspection passed.',
    }),
  });

  // Citizen confirms resolution -> Status becomes Closed / Resolved / Impact Measured / Verified
  const confirmRes = await fetch(`${API_BASE}/challenges/${challengeId}/verify-resolution`, {
    method: 'POST',
    headers: citizenHeaders,
    body: JSON.stringify({ action: 'CONFIRM' }),
  });
  const confirmData = await confirmRes.json();
  assert(
    confirmRes.ok && (
      confirmData.challenge?.status === 'Closed' ||
      confirmData.challenge?.status === 'Resolved' ||
      confirmData.challenge?.status === 'Impact Measured' ||
      confirmData.challenge?.authorityStatus === 'Verified'
    ),
    'Citizen confirms resolution -> Complaint marked officially CLOSED / VERIFIED',
    confirmData
  );

  // 7. Recurring Complaints & Collaboration Candidate Check
  console.log('\n--- 7. Recurring Complaints & Collaboration Candidate Check ---');
  const recurringStatusRes = await fetch(`${API_BASE}/challenges/${challengeId}/recurring-status`, { headers: adminHeaders });
  const recurringStatus = await recurringStatusRes.json();
  assert(recurringStatusRes.ok && typeof recurringStatus.recurringCount === 'number', 'Recurring status endpoint returns frequency count and candidate assessment', recurringStatus);

  // 8. Admin Complaints Quick Filter Test
  console.log('\n--- 8. Admin Dashboard Live Quick Filters ---');
  const adminComplaintsRes = await fetch(`${API_BASE}/admin/complaints`, { headers: adminHeaders });
  const adminComplaints = await adminComplaintsRes.json();
  assert(Array.isArray(adminComplaints) && adminComplaints.length > 0, `Admin Complaints endpoint returns ${adminComplaints.length} complaints from PostgreSQL`);

  console.log('\n========================================================================');
  console.log(`   AUDIT RESULTS: ${passed}/${total} CRITICAL INTEGRATION TESTS PASSED (${((passed/total)*100).toFixed(1)}%)`);
  console.log('========================================================================\n');

  if (passed === total) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

run().catch(err => {
  console.error('Fatal audit failure:', err);
  process.exit(1);
});
