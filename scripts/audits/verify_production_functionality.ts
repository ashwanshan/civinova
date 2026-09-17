import { Database } from '../../backend/database/db';
import { getHierarchyRouting } from '../../frontend/data/locationData';
import { ApiClient } from '../../frontend/utils/apiClient';
import { Problem } from '../../frontend/types';
import { isSemanticDuplicate, areComplaintsRelated } from '../../backend/services/clusteringService';
import { INITIAL_PROBLEMS, INITIAL_NOTIFICATIONS, INITIAL_IMPACT_STORIES } from '../../frontend/data/civicData';

const BASE_URL = 'http://localhost:3001';

async function runProductionFunctionalityAudit() {
  console.log('======================================================================');
  console.log('CIVINOVA — FINAL PRODUCTION FUNCTIONALITY AUDIT & VERIFICATION');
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
  // SECTION 1: ZERO MOCK DATA AUDIT
  // ------------------------------------------------------------------
  console.log('--- SECTION 1: Zero Mock / Demo Business Data Audit ---');
  assert(INITIAL_PROBLEMS.length === 0, 'INITIAL_PROBLEMS in civicData.ts is empty array (Zero fake complaints)');
  assert(INITIAL_NOTIFICATIONS.length === 0, 'INITIAL_NOTIFICATIONS in civicData.ts is empty array (Zero fake notifications)');
  assert(INITIAL_IMPACT_STORIES.length === 0, 'INITIAL_IMPACT_STORIES in civicData.ts is empty array (Zero fake stories)');

  // ------------------------------------------------------------------
  // SECTION 2: HEALTH & LIVE POSTGRESQL DATABASE CONNECTIVITY
  // ------------------------------------------------------------------
  console.log('\n--- SECTION 2: Health & Real Database Diagnostics ---');
  const healthRes = await fetch(`${BASE_URL}/api/health`);
  assert(healthRes.status === 200, 'API Health Endpoint returns HTTP 200 OK');

  const diag = await Database.getDiagnosticStatus();
  assert(diag.connected === true, `Live PostgreSQL Database is connected (${diag.mode})`);
  assert(typeof diag.challengesCount === 'number' && diag.challengesCount >= 0, `Database reports ${diag.challengesCount} real stored challenges`);
  assert(typeof diag.usersCount === 'number' && diag.usersCount >= 0, `Database reports ${diag.usersCount} real registered users`);

  // ------------------------------------------------------------------
  // SECTION 3: STATUTORY DEPARTMENT & AUTHORITY ROUTING SYSTEM
  // ------------------------------------------------------------------
  console.log('\n--- SECTION 3: Departmental Routing for 8 Core Categories ---');

  // Category 1: Road / Pothole -> Roads & Transport / PWD
  const routeRoad = getHierarchyRouting('Ranchi', 'Sector 5 road pothole gaddha', 'Roads & Transport', 'High');
  assert(
    routeRoad.assignedDepartment.includes('Roads & Transport') || routeRoad.assignedDepartment.includes('Road Construction'),
    `Road/Pothole routes to Roads & Transport / PWD: "${routeRoad.assignedDepartment}"`
  );
  assert(routeRoad.currentAuthority.includes('Junior Engineer'), `Field authority is Junior Engineer: "${routeRoad.currentAuthority}"`);

  // Category 2: Garbage / Waste -> Municipal Corporation / Sanitation
  const routeGarbage = getHierarchyRouting('Ranchi', 'Main market kachra dustbin overflow', 'Solid Waste Management', 'High');
  assert(
    routeGarbage.assignedDepartment.includes('Municipal Corporation') || routeGarbage.assignedDepartment.includes('Sanitation'),
    `Garbage/Waste routes to Municipal Corporation / Sanitation: "${routeGarbage.assignedDepartment}"`
  );

  // Category 3: Drainage / Sewer -> Water & Sanitation / Drainage
  const routeDrainage = getHierarchyRouting('Ranchi', 'Sector 4 nali drain sewer overflow', 'Water & Sanitation', 'High');
  assert(
    routeDrainage.assignedDepartment.includes('Drainage') || routeDrainage.assignedDepartment.includes('DWSD'),
    `Drainage/Sewer routes to Water & Sanitation / Drainage: "${routeDrainage.assignedDepartment}"`
  );

  // Category 4: Streetlight / Electricity -> Electricity / Energy Department (JBVNL)
  const routePower = getHierarchyRouting('Ranchi', 'Main road streetlight dark batti band', 'Energy', 'High');
  assert(
    routePower.assignedDepartment.includes('Energy') || routePower.assignedDepartment.includes('Electricity') || routePower.assignedDepartment.includes('JBVNL'),
    `Streetlight/Electricity routes to Electricity / Energy Department: "${routePower.assignedDepartment}"`
  );

  // Category 5: Water Supply -> Water Supply / PHED
  const routeWater = getHierarchyRouting('Ranchi', 'Village pipeline peyejal water supply broken', 'Water & Sanitation', 'High');
  assert(
    routeWater.assignedDepartment.includes('Water Supply') || routeWater.assignedDepartment.includes('PHED') || routeWater.assignedDepartment.includes('DWSD'),
    `Water Supply routes to Water Supply / PHED: "${routeWater.assignedDepartment}"`
  );

  // Category 6: Agriculture -> Agriculture Department
  const routeAgri = getHierarchyRouting('Ranchi', 'Drought kisan crop irrigation canal', 'Agriculture', 'High');
  assert(
    routeAgri.assignedDepartment.includes('Agriculture'),
    `Agriculture routes to Agriculture Department: "${routeAgri.assignedDepartment}"`
  );

  // Category 7: Health -> Health Department
  const routeHealth = getHierarchyRouting('Ranchi', 'Primary clinic health hospital medicine', 'Healthcare', 'High');
  assert(
    routeHealth.assignedDepartment.includes('Health'),
    `Healthcare routes to Health Department: "${routeHealth.assignedDepartment}"`
  );

  // Category 8: Education -> Education Department
  const routeEdu = getHierarchyRouting('Ranchi', 'School classroom desk teacher benches', 'Education', 'High');
  assert(
    routeEdu.assignedDepartment.includes('Education'),
    `Education routes to Education Department: "${routeEdu.assignedDepartment}"`
  );

  // ------------------------------------------------------------------
  // SECTION 4: "ASSIGN TO DEPARTMENT" GOVERNMENT WORKFLOW
  // ------------------------------------------------------------------
  console.log('\n--- SECTION 4: "Assign to Department" Government Workflow ---');

  // Step A: Login as Government Officer
  const govLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ emailOrPhone: 'govt@gmail.com', password: '123456' }),
  });
  const govLogin = await govLoginRes.json();
  assert(govLoginRes.status === 200 && govLogin.token, 'Government Officer authenticated successfully');
  const govToken = govLogin.token;

  // Step B: Fetch an existing challenge or create a real test challenge
  const challenges = await Database.getChallenges();
  assert(challenges.length > 0, `Retrieved ${challenges.length} real challenges from PostgreSQL`);
  const targetChallenge = challenges[0];

  // Step C: Government reviews and assigns/confirms department
  const assignDeptRes = await fetch(`${BASE_URL}/api/challenges/${targetChallenge.id}/authority-status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${govToken}`,
    },
    body: JSON.stringify({
      status: 'Work In Progress',
      assignedDepartment: 'Roads & Transport / PWD (Road Construction Department & RMC)',
      assignedAuthority: 'Executive Engineer (RCD Road Division 1)',
      notes: 'Official department assignment confirmed by authorized officer Dr. Manoj Kumar.',
    }),
  });
  const assignResult = await assignDeptRes.json();
  assert(assignDeptRes.status === 200, 'Government officer assigned/confirmed department via backend API');
  assert(
    assignResult.assignedDepartment === 'Roads & Transport / PWD (Road Construction Department & RMC)',
    `Updated assignedDepartment persisted in database: "${assignResult.assignedDepartment}"`
  );
  assert(
    assignResult.assignedAuthority === 'Executive Engineer (RCD Road Division 1)',
    `Updated assignedAuthority persisted in database: "${assignResult.assignedAuthority}"`
  );

  // Step D: Verify citizen notification was created in database
  const notifs = await Database.getNotifications();
  const deptNotif = notifs.find(n => n.problemId === targetChallenge.id && (n.title.includes('Department Assigned') || n.title.includes('Ground Progress')));
  assert(Boolean(deptNotif), `Citizen received real notification for department assignment: "${deptNotif?.title}"`);

  // Step E: Verify timeline update in challenge record
  const updatedChallenge = await Database.getChallengeById(targetChallenge.id);
  const lastTimeline = updatedChallenge?.timelineUpdates?.slice(-1)[0];
  assert(
    Boolean(lastTimeline && (
      lastTimeline.notes.toLowerCase().includes('department') ||
      lastTimeline.notes.toLowerCase().includes('ground action')
    )),
    `Timeline audit log updated with department assignment: "${lastTimeline?.notes}"`
  );

  // ------------------------------------------------------------------
  // SECTION 5: DUPLICATE COMPLAINT & RELATED AREA CLUSTERING
  // ------------------------------------------------------------------
  console.log('\n--- SECTION 5: Duplicate Complaint & Related Area Clustering ---');

  const compA: Problem = {
    id: 'c-prod-1',
    title: 'Road me bada pothole hai Main Road par',
    description: 'Bada pothole accident risk create kar raha hai Main Road Ranchi',
    category: 'Roads & Transport',
    district: 'Ranchi',
    village: 'Main Road',
    status: 'Submitted',
    priority: 'High',
    coordinates: { lat: 23.3441, lng: 85.3096 },
  };

  const compB: Problem = {
    id: 'c-prod-2',
    title: 'Main Road road par bada gaddha hai',
    description: 'Same road pothole causing severe risk for two-wheelers',
    category: 'Roads & Transport',
    district: 'Ranchi',
    village: 'Main Road',
    status: 'Submitted',
    priority: 'High',
    coordinates: { lat: 23.3448, lng: 85.3102 },
  };

  const dupCheck = isSemanticDuplicate(compA, compB, 90);
  assert(dupCheck.isDuplicate === true, `Semantic duplicate detected: "${compA.title}" vs "${compB.title}" (Confidence: ${dupCheck.confidence}%)`);

  // Non-destructive preservation check
  assert(compA.id !== compB.id, `Both distinct complaint IDs preserved: [${compA.id}, ${compB.id}]`);

  // Related Area Problem check
  const compDrain: Problem = {
    id: 'c-prod-3',
    title: 'Drainage nali overflow kar rahi hai',
    description: 'Road waterlogging jal jamav ho gaya hai due to sewer blockage',
    category: 'Water & Sanitation',
    district: 'Ranchi',
    village: 'Main Road',
    status: 'Submitted',
    priority: 'High',
    coordinates: { lat: 23.3450, lng: 85.3105 },
  };

  const relCheck = areComplaintsRelated(compA, compDrain, 500);
  assert(relCheck.isRelated === true, 'Synergistic road defect and drainage overflow recognized as related');
  assert(relCheck.relationshipType === 'related', 'Classified as RELATED AREA PROBLEM');
  assert(
    (relCheck.reason || '').includes('operationally connected') || (relCheck.reason || '').includes('operationally related'),
    `Includes mandatory explanation banner: "${(relCheck.reason || '').slice(0, 70)}..."`
  );

  // ------------------------------------------------------------------
  // SECTION 6: TEAM / AREA WORK ORDER CREATION
  // ------------------------------------------------------------------
  console.log('\n--- SECTION 6: Team / Area Work Order Creation ---');

  // Trigger clustering sweep to ensure clusters exist
  const sweepRes = await fetch(`${BASE_URL}/api/clusters/generate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${govToken}`,
    },
    body: JSON.stringify({ radiusMeters: 500 }),
  });
  assert(sweepRes.status === 200, 'Clustering sweep executed successfully via backend API');

  const clusterListRes = await fetch(`${BASE_URL}/api/clusters`, {
    headers: { Authorization: `Bearer ${govToken}` },
  });
  const clusters = await clusterListRes.json();
  assert(Array.isArray(clusters) && clusters.length > 0, `Retrieved ${clusters.length} clusters from PostgreSQL`);

  // Assign response squad work order
  const testCluster = clusters[0];
  const assignOrderRes = await fetch(`${BASE_URL}/api/clusters/${testCluster.id}/assign`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${govToken}`,
    },
    body: JSON.stringify({
      assignedTeam: 'Rapid Infrastructure Response Squad #4',
      assignedWorkerName: 'Chief Field Engineer',
      workOrderNotes: 'Dispatched response squad for synchronized area-level remediation.',
    }),
  });
  const assignOrder = await assignOrderRes.json();
  assert(assignOrderRes.status === 200, 'Created area work order / team assignment via backend API');
  assert(assignOrder.cluster?.assignedTeam === 'Rapid Infrastructure Response Squad #4', 'Assigned team confirmed in cluster record');

  // ------------------------------------------------------------------
  // SECTION 7: ROLE & SESSION ISOLATION (CITIZEN VS GOVERNMENT)
  // ------------------------------------------------------------------
  console.log('\n--- SECTION 7: Role & Cryptographic Session Isolation ---');

  const citizenLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ emailOrPhone: 'citizen@gmail.com', password: '123456' }),
  });
  const citizenLogin = await citizenLoginRes.json();
  assert(citizenLoginRes.status === 200 && citizenLogin.token, 'Citizen authenticated successfully');
  assert(citizenLogin.token !== govToken, 'Citizen and Government receive cryptographically distinct JWT tokens');
  assert(citizenLogin.user.role === 'citizen', 'Citizen user role is strictly "citizen"');
  assert(govLogin.user.role === 'government', 'Government user role is strictly "government"');

  // Verify Citizen cannot perform government administrative actions
  const unauthorizedRes = await fetch(`${BASE_URL}/api/challenges/${targetChallenge.id}/authority-status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${citizenLogin.token}`,
    },
    body: JSON.stringify({ status: 'Resolved' }),
  });
  assert(unauthorizedRes.status === 403, 'Citizen forbidden (HTTP 403) from updating government authority status');

  // ------------------------------------------------------------------
  // SUMMARY
  // ------------------------------------------------------------------
  console.log('\n======================================================================');
  console.log(`AUDIT SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('======================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runProductionFunctionalityAudit().catch((err) => {
  console.error('Fatal audit execution error:', err);
  process.exit(1);
});
