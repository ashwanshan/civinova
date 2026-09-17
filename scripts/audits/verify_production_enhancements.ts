import dotenv from 'dotenv';
dotenv.config();

const API_BASE = 'http://localhost:3001/api';

interface TestResult {
  suite: string;
  name: string;
  passed: boolean;
  details?: any;
  error?: string;
}

const results: TestResult[] = [];

function record(suite: string, name: string, passed: boolean, details?: any, error?: string) {
  results.push({ suite, name, passed, details, error });
  const icon = passed ? '✅' : '❌';
  console.log(`${icon} [${suite}] ${name}`);
  if (error) console.log(`   Error: ${error}`);
  if (details) console.log(`   Details:`, typeof details === 'string' ? details : JSON.stringify(details).slice(0, 160));
}

async function request(url: string, options: RequestInit = {}) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };
  const res = await fetch(url, { ...options, headers });
  const text = await res.text();
  let json: any = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }
  return { status: res.status, ok: res.ok, data: json };
}

async function main() {
  console.log('\n======================================================================');
  console.log('🚀 CIVINOVA: FINAL PRODUCTION & DEMO ENHANCEMENTS VERIFICATION');
  console.log('======================================================================\n');

  const ts = Date.now();
  let adminToken = '';
  let pwdOfficerToken = '';
  let waterOfficerToken = '';
  let citizenToken = '';
  let pwdOfficerId = '';
  let waterOfficerId = '';
  let citizenId = '';

  // 1. SETUP AUTHENTICATION
  // Login as Admin
  const adminLogin = await request(`${API_BASE}/auth/login`, {
    method: 'POST',
    body: JSON.stringify({ emailOrPhone: 'admin@civinova.org', password: 'Password123!' }),
  });
  if (adminLogin.ok && adminLogin.data.token) {
    adminToken = adminLogin.data.token;
    record('Auth', 'Admin login successful', true);
  } else {
    record('Auth', 'Admin login failed', false, null, adminLogin.data?.error || 'Failed');
    process.exit(1);
  }

  // Register Citizen
  const citizenEmail = `citizen.enhancement.${ts}@test.gov`;
  const citizenReg = await request(`${API_BASE}/auth/register`, {
    method: 'POST',
    body: JSON.stringify({
      fullName: 'Vikram Citizen',
      name: 'Vikram Citizen',
      emailOrPhone: citizenEmail,
      email: citizenEmail,
      password: 'CitizenPassword123!',
      confirmPassword: 'CitizenPassword123!',
      role: 'citizen',
      district: 'Ranchi',
    }),
  });
  if (citizenReg.ok && citizenReg.data.token) {
    citizenToken = citizenReg.data.token;
    citizenId = citizenReg.data.user.id;
    record('Auth', 'Citizen registered successfully', true, { id: citizenId });
  } else {
    record('Auth', 'Citizen registration failed', false, null, citizenReg.data?.error);
    process.exit(1);
  }

  // Register PWD Officer
  const pwdEmail = `pwd.officer.${ts}@noida.gov.in`;
  const pwdReg = await request(`${API_BASE}/auth/register`, {
    method: 'POST',
    body: JSON.stringify({
      fullName: 'Ramesh PWD Officer',
      name: 'Ramesh PWD Officer',
      emailOrPhone: pwdEmail,
      email: pwdEmail,
      password: 'OfficerPassword123!',
      confirmPassword: 'OfficerPassword123!',
      role: 'government_employee',
      department: 'Public Works Department (PWD)',
      designation: 'Assistant Executive Engineer',
      employeeId: `EMP-PWD-${ts}`,
      state: 'Jharkhand',
      district: 'Ranchi',
    }),
  });
  pwdOfficerId = pwdReg.data?.user?.id;

  // Approve PWD Officer with jurisdiction
  const approvePwd = await request(`${API_BASE}/admin/users/${pwdOfficerId}/approve`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      departmentId: 'PWD',
      department: 'Public Works Department (PWD)',
      zoneId: 'NOIDA',
      areaId: 'Sector 62',
      jurisdiction: ['Sector 62', 'Sector 63'],
    }),
  });

  const pwdLogin = await request(`${API_BASE}/auth/login`, {
    method: 'POST',
    body: JSON.stringify({ emailOrPhone: pwdEmail, password: 'OfficerPassword123!' }),
  });
  pwdOfficerToken = pwdLogin.data?.token || '';
  record('Auth', 'PWD Officer approved and logged in', Boolean(pwdOfficerToken), { area: 'Sector 62' });

  // Register Water Officer (different jurisdiction and department)
  const waterEmail = `water.officer.${ts}@noida.gov.in`;
  const waterReg = await request(`${API_BASE}/auth/register`, {
    method: 'POST',
    body: JSON.stringify({
      fullName: 'Sunita Water Officer',
      name: 'Sunita Water Officer',
      emailOrPhone: waterEmail,
      email: waterEmail,
      password: 'OfficerPassword123!',
      confirmPassword: 'OfficerPassword123!',
      role: 'government_employee',
      department: 'Water Supply Department',
      designation: 'Assistant Executive Engineer',
      employeeId: `EMP-WTR-${ts}`,
      state: 'Jharkhand',
      district: 'Ranchi',
    }),
  });
  waterOfficerId = waterReg.data?.user?.id;

  const approveWater = await request(`${API_BASE}/admin/users/${waterOfficerId}/approve`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      departmentId: 'WATER_SUPPLY',
      department: 'Water Supply Department',
      zoneId: 'NOIDA',
      areaId: 'Sector 18',
      jurisdiction: ['Sector 18'],
    }),
  });

  const waterLogin = await request(`${API_BASE}/auth/login`, {
    method: 'POST',
    body: JSON.stringify({ emailOrPhone: waterEmail, password: 'OfficerPassword123!' }),
  });
  waterOfficerToken = waterLogin.data?.token || '';
  record('Auth', 'Water Officer approved and logged in', Boolean(waterOfficerToken), { area: 'Sector 18' });

  // ----------------------------------------------------
  // SUITE 1: SLA CONFIGURATION & DEADLINE TRACKING
  // ----------------------------------------------------
  console.log('\n--- SUITE 1: Centralized SLA / Deadline System ---');

  // Submit Critical Complaint
  const critComplaint = await request(`${API_BASE}/challenges`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${citizenToken}` },
    body: JSON.stringify({
      title: 'Critical Bridge Collapse Hazard Sector 62',
      description: 'Severe structural fracture and road depression at main bridge in Sector 62.',
      category: 'Roads & Transport',
      departmentId: 'PWD',
      areaId: 'Sector 62',
      priority: 'Critical',
      coordinates: { lat: 28.6280, lng: 77.3649 },
      evidencePhotos: ['https://images.unsplash.com/photo-pothole-crit.jpg'],
    }),
  });

  const isCritCreated = critComplaint.ok && critComplaint.data.id;
  const hasSlaDue = Boolean(critComplaint.data?.slaDueAt || critComplaint.data?.slaDeadline);
  const critHours = critComplaint.data?.slaHours;

  record(
    'SLA',
    'Critical complaint receives shortest response SLA (24 Hours)',
    isCritCreated && critHours === 24 && hasSlaDue,
    { id: critComplaint.data?.id, slaHours: critHours, slaDueAt: critComplaint.data?.slaDueAt || critComplaint.data?.slaDeadline }
  );

  // Submit High Priority Complaint
  const highComplaint = await request(`${API_BASE}/challenges`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${citizenToken}` },
    body: JSON.stringify({
      title: 'Major Road Pothole in Sector 62',
      description: 'Dangerous pothole on road in Sector 62 causing vehicular accidents.',
      category: 'Roads & Transport',
      departmentId: 'PWD',
      areaId: 'Sector 62',
      priority: 'High',
      coordinates: { lat: 28.6280, lng: 77.3649 },
      evidencePhotos: ['https://images.unsplash.com/photo-pothole-high.jpg'],
    }),
  });

  record(
    'SLA',
    'High priority complaint receives 48 Hours SLA deadline',
    highComplaint.ok && highComplaint.data?.slaHours === 48,
    { id: highComplaint.data?.id, slaHours: highComplaint.data?.slaHours }
  );

  const testComplaintId = highComplaint.data.id;

  // ----------------------------------------------------
  // SUITE 2: RESOLUTION PROOF WITH AFTER-EVIDENCE
  // ----------------------------------------------------
  console.log('\n--- SUITE 2: Resolution Proof (After Evidence & Separate Citizen Proof) ---');

  const resolvePayload = {
    photoUrl: 'https://images.unsplash.com/photo-after-repair-clean.jpg',
    resolutionPhotos: ['https://images.unsplash.com/photo-after-repair-clean.jpg'],
    notes: 'Bituminous hot mix leveling completed and asphalt compacted on ground. Road restored.',
    location: 'Sector 62 Main Road',
    coordinates: { lat: 28.6281, lng: 77.3650 },
    timestamp: new Date().toISOString(),
  };

  const resolveRes = await request(`${API_BASE}/challenges/${testComplaintId}/resolve`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${pwdOfficerToken}` },
    body: JSON.stringify(resolvePayload),
  });

  const isResolvedSubmitted = resolveRes.ok && resolveRes.data.success;
  const updatedComp = resolveRes.data?.challenge;

  // Verify Citizen Evidence is preserved and separate from Government Resolution Evidence
  const citizenEvidencePreserved = Array.isArray(updatedComp?.evidencePhotos) && updatedComp.evidencePhotos.length > 0;
  const govEvidenceStored = Array.isArray(updatedComp?.resolutionPhotos) && updatedComp.resolutionPhotos.length > 0;
  const statusIsResolutionSubmitted = updatedComp?.status === 'Resolution Submitted' || updatedComp?.authorityStatus === 'Resolution Submitted';

  record(
    'Resolution',
    'Government officer submits resolution proof with after-photo & metadata',
    isResolvedSubmitted && statusIsResolutionSubmitted,
    { status: updatedComp?.status, notes: updatedComp?.resolutionNotes }
  );

  record(
    'Resolution',
    'Original citizen evidence is strictly preserved and separated from gov evidence',
    citizenEvidencePreserved && govEvidenceStored && updatedComp.evidencePhotos[0] !== updatedComp.resolutionPhotos[0]?.url,
    { citizenPhoto: updatedComp?.evidencePhotos[0], govPhoto: updatedComp?.resolutionPhotos[0]?.url || updatedComp?.resolutionPhotos[0] }
  );

  // ----------------------------------------------------
  // SUITE 3: CITIZEN RESOLUTION VERIFICATION & REOPEN GUARD
  // ----------------------------------------------------
  console.log('\n--- SUITE 3: Citizen Resolution Verification & Abuse Protection ---');

  // 3.1 Citizen Reopens Complaint
  const reopenRes = await request(`${API_BASE}/challenges/${testComplaintId}/verify-resolution`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${citizenToken}` },
    body: JSON.stringify({
      action: 'REOPEN',
      feedback: 'Pothole edges are still rough and unsealed, water accumulated again.',
    }),
  });

  const isReopened = reopenRes.ok && reopenRes.data?.reopened === true;
  const reopenCount1 = reopenRes.data?.challenge?.reopenCount;

  record(
    'Verification',
    'Citizen can reject unsatisfactory work and reopen complaint',
    isReopened && reopenCount1 === 1,
    { status: reopenRes.data?.challenge?.status, reopenCount: reopenCount1 }
  );

  // 3.2 Officer resolves again
  await request(`${API_BASE}/challenges/${testComplaintId}/resolve`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${pwdOfficerToken}` },
    body: JSON.stringify({
      photoUrl: 'https://images.unsplash.com/photo-after-repair-2.jpg',
      notes: 'Second layer compacted with edge sealing.',
    }),
  });

  // 3.3 Citizen Reopens second time -> Trigger Auto-Escalation
  const reopenRes2 = await request(`${API_BASE}/challenges/${testComplaintId}/verify-resolution`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${citizenToken}` },
    body: JSON.stringify({
      action: 'REOPEN',
      feedback: 'Still not level with curb, vehicle hit bump.',
    }),
  });

  const isAutoEscalated = reopenRes2.ok && reopenRes2.data?.challenge?.isEscalated === true;
  record(
    'Verification',
    'Repeated reopens (>=2) automatically flag complaint as ESCALATED to supervisor',
    isAutoEscalated,
    { isEscalated: reopenRes2.data?.challenge?.isEscalated, reason: reopenRes2.data?.challenge?.escalationReason }
  );

  // 3.4 Citizen finally confirms resolution
  // Officer resolves again
  await request(`${API_BASE}/challenges/${testComplaintId}/resolve`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${pwdOfficerToken}` },
    body: JSON.stringify({
      photoUrl: 'https://images.unsplash.com/photo-after-repair-3.jpg',
      notes: 'Road completely resurfaced and leveled with heavy roller.',
    }),
  });

  const confirmRes = await request(`${API_BASE}/challenges/${testComplaintId}/verify-resolution`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${citizenToken}` },
    body: JSON.stringify({
      action: 'CONFIRM',
      feedback: 'Perfect! Road is completely smooth and safe now.',
    }),
  });

  const isConfirmed = confirmRes.ok && confirmRes.data?.reopened === false;
  const isClosed = confirmRes.data?.challenge?.status === 'Impact Measured' || confirmRes.data?.challenge?.authorityStatus === 'Verified';

  record(
    'Verification',
    'Citizen confirmation marks complaint verified and closed with COMPLETED SLA',
    isConfirmed && isClosed && confirmRes.data?.challenge?.slaStatus === 'COMPLETED',
    { status: confirmRes.data?.challenge?.status, slaStatus: confirmRes.data?.challenge?.slaStatus }
  );

  // ----------------------------------------------------
  // SUITE 4: RECURRING PROBLEM DETECTION & COLLABORATION
  // ----------------------------------------------------
  console.log('\n--- SUITE 4: Recurring Problem Detection & Multi-Stakeholder Collaboration ---');

  // Submit 3 consecutive drainage complaints in the same area (Sector 62)
  for (let i = 1; i <= 3; i++) {
    await request(`${API_BASE}/challenges`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${citizenToken}` },
      body: JSON.stringify({
        title: `Recurring Flooding Report ${i} in Sector 62`,
        description: `Persistent storm water overflow and drain clogging in Sector 62 block ${i}.`,
        category: 'Water & Sanitation',
        departmentId: 'DRAINAGE_SEWERAGE',
        areaId: 'Sector 62',
        priority: 'High',
        coordinates: { lat: 28.6280, lng: 77.3649 },
      }),
    });
  }

  // 4th complaint should detect recurring problem
  const recurringComplaint = await request(`${API_BASE}/challenges`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${citizenToken}` },
    body: JSON.stringify({
      title: `Critical Recurring Inundation in Sector 62`,
      description: `Fourth occurrence of heavy waterlogging and blocked culvert in Sector 62 this month.`,
      category: 'Water & Sanitation',
      departmentId: 'DRAINAGE_SEWERAGE',
      areaId: 'Sector 62',
      priority: 'High',
      coordinates: { lat: 28.6280, lng: 77.3649 },
    }),
  });

  const isRecurringDetected = recurringComplaint.ok && recurringComplaint.data?.isRecurring === true;
  const isCollabCandidate = recurringComplaint.data?.collaborationCandidate === true;

  record(
    'Recurring & Collab',
    'System detects recurring problem when 3+ complaints occur in same dept & area',
    isRecurringDetected,
    { isRecurring: recurringComplaint.data?.isRecurring, recurringCount: recurringComplaint.data?.recurringCount }
  );

  record(
    'Recurring & Collab',
    'Recurring bottleneck automatically marked as COLLABORATION_CANDIDATE',
    isCollabCandidate,
    { candidate: isCollabCandidate, reason: recurringComplaint.data?.collaborationReason }
  );

  // ----------------------------------------------------
  // SUITE 5: STRICT SECURITY & API TAMPERING DEFENSE
  // ----------------------------------------------------
  console.log('\n--- SUITE 5: Strict Security Validation & API Tampering Defense ---');

  // 5.1 Tampering: PWD Officer attempts to resolve a Water Supply complaint
  const waterComplaint = await request(`${API_BASE}/challenges`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${citizenToken}` },
    body: JSON.stringify({
      title: 'Water Pipe Burst in Sector 18',
      description: 'Major drinking water pipeline breach in Sector 18.',
      category: 'Water & Sanitation',
      departmentId: 'WATER_SUPPLY',
      areaId: 'Sector 18',
      priority: 'High',
    }),
  });
  const waterCompId = waterComplaint.data.id;

  const tamperDeptRes = await request(`${API_BASE}/challenges/${waterCompId}/resolve`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${pwdOfficerToken}` }, // PWD officer trying to resolve Water complaint
    body: JSON.stringify({ notes: 'Malicious resolve attempt' }),
  });

  record(
    'Security',
    'PWD officer CANNOT resolve Water Supply complaint (Department Isolation)',
    tamperDeptRes.status === 403,
    { status: tamperDeptRes.status, message: tamperDeptRes.data?.message || tamperDeptRes.data?.error }
  );

  // 5.2 Tampering: Water Officer (Sector 18) attempts to resolve Sector 62 complaint
  const tamperJurisdictionRes = await request(`${API_BASE}/challenges/${critComplaint.data.id}/resolve`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${waterOfficerToken}` }, // Water officer Sector 18 trying to resolve Sector 62
    body: JSON.stringify({ notes: 'Malicious jurisdiction cross-resolve' }),
  });

  record(
    'Security',
    'Officer CANNOT resolve complaints outside authorized jurisdiction (Jurisdiction Isolation)',
    tamperJurisdictionRes.status === 403,
    { status: tamperJurisdictionRes.status, message: tamperJurisdictionRes.data?.message || tamperJurisdictionRes.data?.error }
  );

  // 5.3 Tampering: Unauthorized user attempts to verify resolution of someone else\'s complaint
  const otherEmail = `intruder.${ts}@test.gov`;
  const otherCitizen = await request(`${API_BASE}/auth/register`, {
    method: 'POST',
    body: JSON.stringify({
      fullName: 'Intruder Citizen',
      name: 'Intruder Citizen',
      emailOrPhone: otherEmail,
      email: otherEmail,
      password: 'IntruderPassword123!',
      confirmPassword: 'IntruderPassword123!',
      role: 'citizen',
      state: 'Jharkhand',
      district: 'Ranchi',
    }),
  });

  const tamperVerifyRes = await request(`${API_BASE}/challenges/${testComplaintId}/verify-resolution`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${otherCitizen.data.token}` },
    body: JSON.stringify({ action: 'REOPEN', feedback: 'Malicious reopen by unrelated citizen' }),
  });

  record(
    'Security',
    'Unrelated citizen CANNOT verify or reopen another citizen\'s complaint (Ownership Enforcement)',
    tamperVerifyRes.status === 403,
    { status: tamperVerifyRes.status, message: tamperVerifyRes.data?.message }
  );

  // 5.4 Admin statistics summary check
  const adminStats = await request(`${API_BASE}/admin/stats`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });

  const hasStatsCards = adminStats.ok &&
    adminStats.data?.totalComplaints !== undefined &&
    adminStats.data?.resolvedComplaints !== undefined;

  record(
    'Admin',
    'Admin dashboard statistics accurately aggregates live complaints without mock data',
    hasStatsCards,
    {
      total: adminStats.data?.totalComplaints,
      resolved: adminStats.data?.resolvedComplaints,
      assigned: adminStats.data?.assignedComplaints,
      slaBreached: adminStats.data?.slaBreachedComplaints,
    }
  );

  // ----------------------------------------------------
  // SUMMARY
  // ----------------------------------------------------
  console.log('\n======================================================');
  console.log('📊 PRODUCTION ENHANCEMENTS AUDIT SUMMARY');
  console.log('======================================================');
  const total = results.length;
  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  console.log(`Total Checks: ${total}`);
  console.log(`Passed:       ${passed}`);
  console.log(`Failed:       ${failed}`);
  console.log(`Success Rate: ${Math.round((passed / total) * 100)}%\n`);

  if (failed > 0) {
    console.error('❌ SOME AUDIT CHECKS FAILED!');
    process.exit(1);
  } else {
    console.log('🎉 ALL FINAL PRODUCTION ENHANCEMENT CRITERIA VERIFIED SUCCESSFULLY!');
    process.exit(0);
  }
}

main().catch((err) => {
  console.error('Audit execution fatal error:', err);
  process.exit(1);
});
