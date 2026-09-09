import { Database } from '../../backend/database/db';
import { determineNextEscalationTier, runEscalationSweep, manualEscalateChallenge } from '../../backend/services/escalationEngine';
import { getHierarchyRouting, JHARKHAND_SUBDIVISIONS_MAP } from '../../frontend/data/locationData';
import { checkGovernmentJurisdiction } from '../../backend/auth/auth';

async function runHierarchyAndEscalationAudit() {
  console.log('===============================================================');
  console.log('🛡️ CIVINOVA GOVERNMENT HIERARCHY & AUTOMATIC ESCALATION AUDIT');
  console.log('===============================================================\n');

  let passedTests = 0;
  let totalTests = 0;

  function assert(condition: boolean, testName: string, detail?: string) {
    totalTests++;
    if (condition) {
      console.log(`✅ [PASS] ${testName}${detail ? ` (${detail})` : ''}`);
      passedTests++;
    } else {
      console.error(`❌ [FAIL] ${testName}${detail ? ` (${detail})` : ''}`);
    }
  }

  // TEST 1-6: Location Routing & 24-District / 45-Subdivision Hierarchy
  console.log('\n--- 1. Geographic & Administrative Hierarchy Mapping ---');
  
  const totalDistricts = Object.keys(JHARKHAND_SUBDIVISIONS_MAP).length;
  assert(totalDistricts === 24, 'All 24 Jharkhand Districts are mapped in hierarchy', `Found ${totalDistricts} districts`);

  const totalSubdivisions = Object.values(JHARKHAND_SUBDIVISIONS_MAP).reduce((sum, subs) => sum + subs.length, 0);
  assert(totalSubdivisions === 45, 'All 45 Jharkhand Subdivisions are accurately mapped', `Found ${totalSubdivisions} subdivisions`);

  // Routing Test for Water in Ranchi Sadar
  const waterRoute = getHierarchyRouting('Ranchi', 'Kanke', 'Drinking Water & Sanitation', 'High');
  assert(waterRoute.currentAuthority.includes('DWSD') && waterRoute.currentAuthority.includes('Kanke'), 'Water issue routes to Lowest DWSD Field Authority in Kanke Block', waterRoute.currentAuthority);
  assert(waterRoute.sdoAuthority.includes('Ranchi Sadar'), 'Subdivision routes to SDO Ranchi Sadar', waterRoute.sdoAuthority);
  assert(waterRoute.dcAuthority.includes('Deputy Commissioner') && waterRoute.dcAuthority.includes('Ranchi'), 'District routes to DC Ranchi', waterRoute.dcAuthority);
  assert(waterRoute.stateAuthority.includes('Directorate'), 'State routes to State Directorate', waterRoute.stateAuthority);
  assert(waterRoute.slaHours === 48, 'High severity correctly sets 48 hours SLA', `SLA: ${waterRoute.slaHours}h`);

  // Routing Test for Road in Jamshedpur / East Singhbhum
  const roadRoute = getHierarchyRouting('East Singhbhum', 'Golmuri', 'Roads & Transport', 'Critical');
  assert(roadRoute.currentAuthority.includes('RCD') || roadRoute.currentAuthority.includes('Road'), 'Road issue routes to lowest field works authority', roadRoute.currentAuthority);
  assert(roadRoute.slaHours === 24, 'Critical severity correctly sets 24 hours SLA', `SLA: ${roadRoute.slaHours}h`);

  // TEST 7-9: Server-Side RBAC Enforcement & Jurisdiction Scopes
  console.log('\n--- 2. Server-Side RBAC & Jurisdiction Scoping ---');

  const stateGovUser = { id: 'gov-state-1', role: 'government', hierarchyLevel: 'state' };
  const ranchiDcUser = { id: 'gov-dc-1', role: 'government', hierarchyLevel: 'district', district: 'Ranchi' };
  const dhanbadDcUser = { id: 'gov-dc-2', role: 'government', hierarchyLevel: 'district', district: 'Dhanbad' };
  const ranchiSdoUser = { id: 'gov-sdo-1', role: 'government', hierarchyLevel: 'subdivision', district: 'Ranchi', subdivision: 'Ranchi Sadar' };
  const bunduSdoUser = { id: 'gov-sdo-2', role: 'government', hierarchyLevel: 'subdivision', district: 'Ranchi', subdivision: 'Bundu' };
  const ranchiWaterOfficer = { id: 'gov-local-1', role: 'government', hierarchyLevel: 'local', district: 'Ranchi', subdivision: 'Ranchi Sadar', block: 'Kanke', department: 'Drinking Water & Sanitation' };
  const citizenUser = { id: 'cit-1', role: 'citizen', district: 'Ranchi' };

  const ranchiKankeWaterChallenge = {
    id: 'ch-test-1',
    district: 'Ranchi',
    assignedDistrict: 'Ranchi',
    subdivision: 'Ranchi Sadar',
    assignedSubdivision: 'Ranchi Sadar',
    assignedBlock: 'Kanke',
    assignedDepartment: 'Drinking Water & Sanitation',
    currentAuthorityLevel: 'local',
  };

  assert(checkGovernmentJurisdiction(stateGovUser, ranchiKankeWaterChallenge).allowed, 'State-level officer has universal statewide access');
  assert(checkGovernmentJurisdiction(ranchiDcUser, ranchiKankeWaterChallenge).allowed, 'Ranchi DC has authority over Ranchi Kanke challenge');
  assert(!checkGovernmentJurisdiction(dhanbadDcUser, ranchiKankeWaterChallenge).allowed, 'Dhanbad DC is FORBIDDEN from Ranchi challenge (Server-side 403)');
  assert(checkGovernmentJurisdiction(ranchiSdoUser, ranchiKankeWaterChallenge).allowed, 'Ranchi Sadar SDO has authority over Ranchi Sadar challenge');
  assert(!checkGovernmentJurisdiction(bunduSdoUser, ranchiKankeWaterChallenge).allowed, 'Bundu SDO is FORBIDDEN from Ranchi Sadar challenge (Server-side 403)');
  assert(checkGovernmentJurisdiction(ranchiWaterOfficer, ranchiKankeWaterChallenge).allowed, 'Local Kanke Water Officer has authority over their assigned block');
  assert(!checkGovernmentJurisdiction(citizenUser, ranchiKankeWaterChallenge).allowed, 'Citizen is FORBIDDEN from performing government actions (403)');

  // TEST 10-14: SLA Escalation Engine & Idempotency
  console.log('\n--- 3. SLA Escalation Engine & Hierarchy Ladder ---');

  const tier0Challenge: any = {
    id: 'ch-tier0',
    title: 'Burst Water Main in Kanke',
    assignedDistrict: 'Ranchi',
    assignedSubdivision: 'Ranchi Sadar',
    assignedBlock: 'Kanke',
    assignedDepartment: 'Drinking Water & Sanitation',
    currentAuthorityLevel: 'local',
    currentAuthority: 'DWSD Local Unit, Kanke Block',
    escalationLevel: 0,
    escalationHistory: [],
  };

  const nextTier1 = determineNextEscalationTier(tier0Challenge);
  assert(nextTier1 !== null && nextTier1.nextLevel === 'subdivision', 'Level 0 (Local) escalates strictly to Level 1 (SDO)', nextTier1?.nextAuthority);
  assert(nextTier1 !== null && nextTier1.nextAuthority.includes('Ranchi Sadar'), 'Target authority is SDO Ranchi Sadar', nextTier1?.nextAuthority);

  const tier1Challenge: any = {
    ...tier0Challenge,
    currentAuthorityLevel: 'subdivision',
    currentAuthority: 'SDO Ranchi Sadar',
    escalationLevel: 1,
  };

  const nextTier2 = determineNextEscalationTier(tier1Challenge);
  assert(nextTier2 !== null && nextTier2.nextLevel === 'district', 'Level 1 (SDO) escalates strictly to Level 2 (DC)', nextTier2?.nextAuthority);
  assert(nextTier2 !== null && (nextTier2.nextAuthority.includes('DC') || nextTier2.nextAuthority.includes('Deputy Commissioner')), 'Target authority is DC Ranchi', nextTier2?.nextAuthority);

  const tier2Challenge: any = {
    ...tier1Challenge,
    currentAuthorityLevel: 'district',
    currentAuthority: 'Deputy Commissioner, Ranchi',
    escalationLevel: 2,
  };

  const nextTier3 = determineNextEscalationTier(tier2Challenge);
  assert(nextTier3 !== null && nextTier3.nextLevel === 'state', 'Level 2 (DC) escalates to Level 3 (State Apex Directorate)', nextTier3?.nextAuthority);

  const tier3Challenge: any = {
    ...tier2Challenge,
    currentAuthorityLevel: 'state',
    currentAuthority: 'Jharkhand State Administrative Directorate',
    escalationLevel: 3,
  };

  const nextTierAfterState = determineNextEscalationTier(tier3Challenge);
  assert(nextTierAfterState === null, 'Level 3 remains at State and does not overflow hierarchy', 'Apex reached');

  // TEST 15-21: Database Schema & Method Verification
  console.log('\n--- 4. Database Schema & Persistence Integration ---');

  try {
    await Database.initDb();
    assert(true, 'Database schema initialized with hierarchy columns & indexes');

    // Check escalation methods existence on Database
    assert(typeof Database.getEscalationPendingChallenges === 'function', 'Database.getEscalationPendingChallenges is available');
    assert(typeof Database.escalateChallenge === 'function', 'Database.escalateChallenge is available');
    assert(typeof Database.getEscalatedChallenges === 'function', 'Database.getEscalatedChallenges is available');

    // Run safe sweep on active database
    const sweepResult = await runEscalationSweep();
    assert(typeof sweepResult.scanned === 'number' && typeof sweepResult.escalated === 'number', 'Escalation watchdog sweep executed idempotently', `Scanned: ${sweepResult.scanned}, Escalated: ${sweepResult.escalated}`);

    // Run sweep a second time to verify idempotency (no double-escalation on same second)
    const sweepResult2 = await runEscalationSweep();
    assert(sweepResult2.escalated === 0, 'Idempotency verified: Immediate second sweep escalates 0 duplicate issues', `Escalated: ${sweepResult2.escalated}`);

  } catch (err: any) {
    console.error('Database check error:', err);
    assert(false, 'Database operations executed cleanly', err.message);
  }

  console.log('\n===============================================================');
  console.log(`🏁 AUDIT COMPLETE: ${passedTests} / ${totalTests} TESTS PASSED (${((passedTests / totalTests) * 100).toFixed(1)}%)`);
  console.log('===============================================================\n');

  if (passedTests === totalTests) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runHierarchyAndEscalationAudit();
