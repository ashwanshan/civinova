import dotenv from 'dotenv';
import { Database } from '../../backend/database/db';
import {
  ClusteringService,
  areComplaintsRelated,
  isSemanticDuplicate,
  areComplaintsOperationallySynergistic,
  DEFAULT_CLUSTER_RADIUS_METERS,
} from '../../backend/services/clusteringService';
import { verifyPassword } from '../../backend/auth/auth';
import { Problem, ComplaintCluster } from '../../frontend/types';

dotenv.config();

let totalPassed = 0;
let totalFailed = 0;

function assert(condition: boolean, testName: string, detail?: string) {
  if (condition) {
    console.log(`✅ PASS: ${testName} ${detail ? `(${detail})` : ''}`);
    totalPassed++;
  } else {
    console.error(`❌ FAIL: ${testName} ${detail ? `(${detail})` : ''}`);
    totalFailed++;
  }
}

async function runAudit() {
  console.log('\n======================================================================');
  console.log('CIVINOVA — AI DUPLICATE & RELATED COMPLAINT CLUSTERING AUDIT SUITE');
  console.log('======================================================================\n');

  await Database.ensureConnected();

  // Reference coordinates for Sector 5, Ranchi
  const sector5Coords = { lat: 23.3441, lng: 85.3096 };
  const sector5NearbyCoords = { lat: 23.3452, lng: 85.3105 }; // ~150m away
  const farCoords = { lat: 22.8046, lng: 86.2029 }; // Jamshedpur (~110km away)

  // -------------------------------------------------------------
  // TEST 1: Exact duplicate text
  // -------------------------------------------------------------
  console.log('--- TEST 1: Exact Duplicate Text Detection ---');
  const comp1A: Problem = {
    id: 'test_exact_1a',
    title: 'Sector 5 road par bada gaddha hai',
    description: 'Road me bada pothole hai causing accident risk for two wheelers',
    category: 'Roads & Transport',
    district: 'Ranchi',
    village: 'Sector 5',
    coordinates: sector5Coords,
    severity: 'High',
    stage: 'Citizen Submitted',
    status: 'Submitted',
    createdAt: new Date().toISOString(),
  };

  const comp1B: Problem = {
    id: 'test_exact_1b',
    title: 'Sector 5 road par bada gaddha hai',
    description: 'Road me bada pothole hai causing accident risk for two wheelers',
    category: 'Roads & Transport',
    district: 'Ranchi',
    village: 'Sector 5',
    coordinates: sector5NearbyCoords,
    severity: 'High',
    stage: 'Citizen Submitted',
    status: 'Submitted',
    createdAt: new Date().toISOString(),
  };

  const check1 = areComplaintsRelated(comp1A, comp1B, 500);
  assert(check1.isRelated === true, 'Exact duplicate complaints are classified as related', `Score: ${check1.similarityScore}`);
  assert(check1.isDuplicate === true, 'Exact duplicate is flagged as duplicate', `isDuplicate: ${check1.isDuplicate}`);
  assert(check1.relationshipType === 'duplicate', 'Exact duplicate relationshipType is "duplicate"', `Type: ${check1.relationshipType}`);
  assert(check1.similarityScore >= 90, 'Exact duplicate similarity score is >= 90%', `Score: ${check1.similarityScore}%`);

  // -------------------------------------------------------------
  // TEST 2: Semantically similar complaints (Hindi / Hinglish / English)
  // -------------------------------------------------------------
  console.log('\n--- TEST 2: Semantically Similar Complaints ---');
  const comp2A: Problem = {
    id: 'test_sem_2a',
    title: 'Road me bada pothole hai',
    description: 'Sector 5 main road crater damaging vehicles and causing traffic jams',
    category: 'Roads & Transport',
    district: 'Ranchi',
    village: 'Sector 5',
    coordinates: sector5Coords,
    severity: 'High',
    stage: 'Citizen Submitted',
    createdAt: new Date().toISOString(),
  };

  const comp2B: Problem = {
    id: 'test_sem_2b',
    title: 'Sector 5 road par bada gaddha hai',
    description: 'Same road broken asphalt and deep khadda causing accident risk',
    category: 'Roads & Transport',
    district: 'Ranchi',
    village: 'Sector 5',
    coordinates: sector5NearbyCoords,
    severity: 'High',
    stage: 'Citizen Submitted',
    createdAt: new Date().toISOString(),
  };

  const check2 = areComplaintsRelated(comp2A, comp2B, 500);
  assert(check2.isRelated === true, 'Semantically similar complaints in Hindi/Hinglish are related', `Score: ${check2.similarityScore}`);
  assert(check2.isDuplicate === true, 'Semantic duplicate correctly identified via civic synonym extraction', `coreDefect: ${check2.coreDefect}`);
  assert(check2.relationshipType === 'duplicate', 'Semantic duplicate relationshipType is "duplicate"', `Type: ${check2.relationshipType}`);

  // -------------------------------------------------------------
  // TEST 3: Different complaints in same location (category isolation)
  // -------------------------------------------------------------
  console.log('\n--- TEST 3: Category Isolation at Identical Location ---');
  const comp3Pothole: Problem = {
    id: 'test_iso_pothole',
    title: 'Sector 5 main road pothole',
    description: 'Deep road crater',
    category: 'Roads & Transport',
    district: 'Ranchi',
    village: 'Sector 5',
    coordinates: sector5Coords,
    severity: 'High',
    stage: 'Citizen Submitted',
    createdAt: new Date().toISOString(),
  };

  const comp3Light: Problem = {
    id: 'test_iso_light',
    title: 'Sector 5 street light pole damaged and dark',
    description: 'Streetlight bulb not working at night',
    category: 'Electricity & Lighting',
    district: 'Ranchi',
    village: 'Sector 5',
    coordinates: sector5Coords, // Identical GPS!
    severity: 'Medium',
    stage: 'Citizen Submitted',
    createdAt: new Date().toISOString(),
  };

  const check3 = areComplaintsRelated(comp3Pothole, comp3Light, 500);
  assert(check3.isRelated === false, 'Pothole and Streetlight NEVER merge even at identical coordinates', `isRelated: ${check3.isRelated}`);
  assert(check3.relationshipType === 'unrelated', 'Category incompatible complaints are marked "unrelated"', `Type: ${check3.relationshipType}`);

  // -------------------------------------------------------------
  // TEST 4: Same category + nearby GPS
  // -------------------------------------------------------------
  console.log('\n--- TEST 4: Same Category + Nearby GPS ---');
  const comp4A: Problem = {
    id: 'test_same_cat_4a',
    title: 'Broken road asphalt',
    description: 'Pavement damaged along sector 5 corridor',
    category: 'Roads & Transport',
    district: 'Ranchi',
    village: 'Sector 5',
    coordinates: { lat: 23.3440, lng: 85.3090 },
    severity: 'High',
    stage: 'Citizen Submitted',
    createdAt: new Date().toISOString(),
  };

  const comp4B: Problem = {
    id: 'test_same_cat_4b',
    title: 'Road damage and crater',
    description: 'Damaged road surface causing commute issues',
    category: 'Roads & Transport',
    district: 'Ranchi',
    village: 'Sector 5',
    coordinates: { lat: 23.3448, lng: 85.3098 }, // ~120m
    severity: 'High',
    stage: 'Citizen Submitted',
    createdAt: new Date().toISOString(),
  };

  const check4 = areComplaintsRelated(comp4A, comp4B, 500);
  assert(check4.isRelated === true, 'Same category complaints within cluster radius are related', `Distance: ${check4.distanceMeters}m`);
  assert(check4.distanceMeters <= 500, 'Calculated distance is within 500m radius', `${check4.distanceMeters}m`);

  // -------------------------------------------------------------
  // TEST 5: Different category + nearby GPS (Garbage vs Electric)
  // -------------------------------------------------------------
  console.log('\n--- TEST 5: Different Category + Nearby GPS (Garbage vs Electric) ---');
  const comp5Garbage: Problem = {
    id: 'test_diff_garbage',
    title: 'Uncollected garbage pile',
    description: 'Kachra dumping on corner',
    category: 'Garbage & Sanitation',
    district: 'Ranchi',
    village: 'Sector 5',
    coordinates: sector5Coords,
    severity: 'High',
    stage: 'Citizen Submitted',
    createdAt: new Date().toISOString(),
  };

  const comp5Electric: Problem = {
    id: 'test_diff_electric',
    title: 'Transformer sparking',
    description: 'Electricity power transformer spark danger',
    category: 'Electricity & Lighting',
    district: 'Ranchi',
    village: 'Sector 5',
    coordinates: sector5NearbyCoords, // ~150m
    severity: 'High',
    stage: 'Citizen Submitted',
    createdAt: new Date().toISOString(),
  };

  const check5 = areComplaintsRelated(comp5Garbage, comp5Electric, 500);
  assert(check5.isRelated === false, 'Garbage and Electricity complaints within 150m do not merge', `isRelated: ${check5.isRelated}`);

  // -------------------------------------------------------------
  // TEST 6: Missing GPS (Null-Safety)
  // -------------------------------------------------------------
  console.log('\n--- TEST 6: Missing GPS Coordinate Null-Safety ---');
  const comp6NullGpsA: Problem = {
    id: 'test_null_gps_a',
    title: 'Water pipe leakage',
    description: 'Clean drinking water leaking from municipal pipe',
    category: 'Water Supply & Drainage',
    district: 'Ranchi',
    village: 'Sukhurhutu',
    coordinates: undefined as any, // Missing coordinates
    severity: 'High',
    stage: 'Citizen Submitted',
    createdAt: new Date().toISOString(),
  };

  const comp6NullGpsB: Problem = {
    id: 'test_null_gps_b',
    title: 'Drinking water pipeline burst',
    description: 'Water pipe leak near village chowk',
    category: 'Water Supply & Drainage',
    district: 'Ranchi',
    village: 'Sukhurhutu',
    coordinates: null as any, // Missing coordinates
    severity: 'High',
    stage: 'Citizen Submitted',
    createdAt: new Date().toISOString(),
  };

  const comp6DiffLocality: Problem = {
    id: 'test_null_gps_c',
    title: 'Drinking water pipeline burst',
    description: 'Water pipe leak in different village',
    category: 'Water Supply & Drainage',
    district: 'Dhanbad',
    village: 'Jharia',
    coordinates: null as any,
    severity: 'High',
    stage: 'Citizen Submitted',
    createdAt: new Date().toISOString(),
  };

  let noCrash = true;
  let check6Same = null;
  let check6Diff = null;
  try {
    check6Same = areComplaintsRelated(comp6NullGpsA, comp6NullGpsB, 500);
    check6Diff = areComplaintsRelated(comp6NullGpsA, comp6DiffLocality, 500);
  } catch (err) {
    noCrash = false;
  }

  assert(noCrash, 'Missing/null coordinates do NOT cause exceptions or NaN errors');
  assert(check6Same?.isRelated === true, 'Missing GPS complaints in verified same locality are recognized', `Similarity: ${check6Same?.similarityScore}%`);
  assert(check6Diff?.isRelated === false, 'Missing GPS complaints in different districts are safely rejected', `isRelated: ${check6Diff?.isRelated}`);

  // -------------------------------------------------------------
  // TEST 7: Related Area Problems (Coordinated Corridor Synergy)
  // -------------------------------------------------------------
  console.log('\n--- TEST 7: Related Area Problem (Road Damage + Drainage Overflow) ---');
  const comp7Road: Problem = {
    id: 'test_rel_road',
    title: 'Sector 5 road damage and potholes',
    description: 'Vehicular movement disrupted by road craters',
    category: 'Roads & Transport',
    district: 'Ranchi',
    village: 'Sector 5',
    coordinates: sector5Coords,
    severity: 'High',
    stage: 'Citizen Submitted',
    createdAt: new Date().toISOString(),
  };

  const comp7Drain: Problem = {
    id: 'test_rel_drain',
    title: 'Sector 5 nali drainage overflow and waterlogging',
    description: 'Clogged drainage causing waterlogging on road surface',
    category: 'Water Supply & Drainage',
    district: 'Ranchi',
    village: 'Sector 5',
    coordinates: sector5NearbyCoords, // ~150m along same corridor
    severity: 'High',
    stage: 'Citizen Submitted',
    createdAt: new Date().toISOString(),
  };

  const check7 = areComplaintsRelated(comp7Road, comp7Drain, 500);
  assert(check7.isRelated === true, 'Road damage and drainage overflow along same corridor are related', `isRelated: ${check7.isRelated}`);
  assert(check7.isDuplicate === false, 'Related problem is NOT misclassified as a duplicate', `isDuplicate: ${check7.isDuplicate}`);
  assert(check7.isRelatedAreaProblem === true, 'Correctly classified as isRelatedAreaProblem: true', `isRelatedAreaProblem: ${check7.isRelatedAreaProblem}`);
  assert(check7.relationshipType === 'related', 'relationshipType is "related"', `relationshipType: ${check7.relationshipType}`);
  assert(
    check7.reason.toLowerCase().includes('coordinated') || check7.reason.toLowerCase().includes('operationally related'),
    'Explanation emphasizes coordinated field response',
    check7.reason
  );

  // -------------------------------------------------------------
  // TEST 8: Unrelated Complaints
  // -------------------------------------------------------------
  console.log('\n--- TEST 8: Unrelated Complaints (Distant Geographies) ---');
  const comp8Ranchi: Problem = {
    id: 'test_unrel_ranchi',
    title: 'Sector 5 road pothole',
    description: 'Pothole in Ranchi Sector 5',
    category: 'Roads & Transport',
    district: 'Ranchi',
    village: 'Sector 5',
    coordinates: sector5Coords,
    severity: 'High',
    stage: 'Citizen Submitted',
    createdAt: new Date().toISOString(),
  };

  const comp8Jamshedpur: Problem = {
    id: 'test_unrel_jamshedpur',
    title: 'Sakchi road pothole',
    description: 'Pothole in Jamshedpur Sakchi',
    category: 'Roads & Transport',
    district: 'East Singhbhum',
    village: 'Sakchi',
    coordinates: farCoords, // 110km away!
    severity: 'High',
    stage: 'Citizen Submitted',
    createdAt: new Date().toISOString(),
  };

  const check8 = areComplaintsRelated(comp8Ranchi, comp8Jamshedpur, 500);
  assert(check8.isRelated === false, 'Distant complaints in different districts are strictly unrelated', `Distance: ${check8.distanceMeters}m`);
  assert(check8.relationshipType === 'unrelated', 'relationshipType is "unrelated"', `Type: ${check8.relationshipType}`);

  // -------------------------------------------------------------
  // TEST 9: Non-Destructive Integrity (Original Complaint IDs Intact)
  // -------------------------------------------------------------
  console.log('\n--- TEST 9: Non-Destructive Database Integrity & ID Preservation ---');
  const testClusterId = `test_audit_cluster_${Date.now()}`;
  const memberId1 = `ch_audit_${Date.now()}_1`;
  const memberId2 = `ch_audit_${Date.now()}_2`;

  // Insert two member complaints in challenges table
  const testComp1: Problem = {
    id: memberId1,
    title: 'Audit Pothole Report A',
    description: 'Detailed description of road defect with evidence photo 1',
    category: 'Roads & Transport',
    district: 'Ranchi',
    village: 'Sector 5',
    coordinates: sector5Coords,
    stage: 'Citizen Submitted',
    severity: 'High',
    status: 'Submitted',
    createdAt: new Date().toISOString(),
    citizenId: 'usr_citizen_sunita',
    reportedBy: 'Sunita Soren',
  };

  const testComp2: Problem = {
    id: memberId2,
    title: 'Audit Pothole Report B',
    description: 'Detailed description of same road defect with evidence photo 2',
    category: 'Roads & Transport',
    district: 'Ranchi',
    village: 'Sector 5',
    coordinates: sector5NearbyCoords,
    stage: 'Citizen Submitted',
    severity: 'High',
    status: 'Submitted',
    createdAt: new Date().toISOString(),
    citizenId: 'usr_citizen_sunita',
    reportedBy: 'Sunita Soren',
  };

  await Database.createChallenge(testComp1);
  await Database.createChallenge(testComp2);

  const createdCluster = await Database.createCluster({
    id: testClusterId,
    title: 'Roads & Transport — Sector 5',
    area: 'Sector 5, Ranchi',
    district: 'Ranchi',
    category: 'Roads & Transport',
    categories: ['Roads & Transport'],
    complaintIds: [memberId1, memberId2],
    complaintCount: 2,
    centerCoordinates: sector5Coords,
    radiusMeters: 250,
    severity: 'High',
    status: 'Suggested',
    aiSimilarityScore: 92,
    clusterType: 'duplicate',
    isDuplicateCluster: true,
    isRelatedAreaCluster: false,
    primaryComplaintId: memberId1,
    representativeComplaintTitle: testComp1.title,
    operationalExplanation: 'AI identified 2 reports describing essentially the same issue within 250m.',
  });

  // Verify cluster was stored with all metadata
  assert(createdCluster.id === testClusterId, 'Cluster created successfully in database');
  assert(createdCluster.complaintIds.length === 2, 'Cluster retains both member complaint IDs');
  assert(createdCluster.clusterType === 'duplicate', 'Cluster type is "duplicate"');
  assert(createdCluster.primaryComplaintId === memberId1, 'Representative complaint ID is preserved');

  // Verify original challenges table records were NOT deleted or overwritten
  const verify1 = await Database.getChallengeById(memberId1);
  const verify2 = await Database.getChallengeById(memberId2);
  assert(verify1 !== null && verify1.id === memberId1, 'Original complaint 1 remains fully intact in database');
  assert(verify2 !== null && verify2.id === memberId2, 'Original complaint 2 remains fully intact in database');
  assert(verify1?.title === testComp1.title, 'Original complaint 1 content preserved without destructive merge');

  // -------------------------------------------------------------
  // TEST 10: Response Team Creation & Work Order Dispatch
  // -------------------------------------------------------------
  console.log('\n--- TEST 10: Operational Response Team Creation & Work Order ---');
  const relatedClusterId = `test_audit_related_${Date.now()}`;
  await Database.createCluster({
    id: relatedClusterId,
    title: 'Sector 5 Infrastructure',
    area: 'Sector 5, Ranchi',
    district: 'Ranchi',
    category: 'Roads & Transport',
    categories: ['Roads & Transport', 'Water & Sanitation'],
    complaintIds: [memberId1, memberId2],
    complaintCount: 2,
    centerCoordinates: sector5Coords,
    radiusMeters: 250,
    severity: 'High',
    status: 'Verified',
    aiSimilarityScore: 82,
    clusterType: 'related',
    isDuplicateCluster: false,
    isRelatedAreaCluster: true,
    suggestedTeam: 'Rapid Infrastructure Response Squad #4',
    operationalExplanation: 'These complaints are geographically close and operationally related, so one coordinated field response may resolve multiple issues.',
  });

  const assigned = await Database.assignClusterWorkOrder(
    relatedClusterId,
    'Rapid Infrastructure Response Squad #4',
    'Ranchi Municipal Corporation Works Division',
    'Execute coordinated field remediation across road and drainage complaints.',
    'Er. Rajesh Kumar (AEE)'
  );

  assert(assigned !== null, 'Cluster work order successfully dispatched in database');
  assert(assigned?.status === 'Assigned', 'Cluster status updated to "Assigned"');
  assert(assigned?.assignedTeam === 'Rapid Infrastructure Response Squad #4', 'Assigned team is "Rapid Infrastructure Response Squad #4"');

  // Verify member complaints received timeline update
  const updatedComp1 = await Database.getChallengeById(memberId1);
  const hasTimeline = updatedComp1?.timelineUpdates?.some((t) => t.notes?.includes('Rapid Infrastructure Response Squad #4'));
  assert(Boolean(hasTimeline), 'Member complaints automatically reflect coordinated dispatch in timeline');

  // -------------------------------------------------------------
  // TEST 11: Existing Cluster Lifecycle Still Works
  // -------------------------------------------------------------
  console.log('\n--- TEST 11: Existing Cluster Lifecycle (Verify / Reject / Promote) ---');
  const lifecycleClusterId = `test_lifecycle_${Date.now()}`;
  await Database.createCluster({
    id: lifecycleClusterId,
    title: 'Sector 3 Lifecycle Test',
    area: 'Sector 3, Ranchi',
    district: 'Ranchi',
    category: 'Roads & Transport',
    complaintIds: [memberId1],
    complaintCount: 1,
    status: 'Suggested',
  });

  // Verify
  const verified = await Database.verifyCluster(lifecycleClusterId, 'Er. Manoj Kumar');
  assert(verified?.status === 'Verified', 'Government officer verification lifecycle intact');

  // Promote
  const promoted = await Database.promoteClusterToInnovationChallenge(lifecycleClusterId, 'Admin');
  assert(promoted?.isInnovationChallenge === true, 'Innovation challenge promotion lifecycle intact');

  // Reject
  const rejected = await Database.rejectCluster(lifecycleClusterId, 'Separate handling required', 'Admin');
  assert(rejected?.status === 'Rejected', 'Cluster rejection lifecycle intact');

  // -------------------------------------------------------------
  // TEST 12: Existing Authentication & Session Isolation
  // -------------------------------------------------------------
  console.log('\n--- TEST 12: Existing Authentication & Session Isolation ---');
  const govtUser = await Database.findUserById('usr_govt_official_state');
  const citizenUser = await Database.findUserById('usr_citizen_sunita');

  assert(govtUser !== null, 'Government baseline user exists and can be retrieved');
  assert(govtUser?.role === 'government', 'Government role and permissions intact');
  assert(citizenUser !== null, 'Citizen baseline user exists and can be retrieved');
  assert(citizenUser?.role === 'citizen', 'Citizen role and permissions intact');

  // Verify password authentication
  const userWithPass = await Database.findUserWithPassword('govt@gmail.com');
  assert(Boolean(userWithPass), 'User with password hash retrieved');
  if (userWithPass?.passwordHash) {
    const authOk = verifyPassword('Password123!', userWithPass.passwordHash);
    assert(authOk === true, 'Password verification against argon2/pbkdf2 hash succeeds');

    const authFail = verifyPassword('WrongPassword!', userWithPass.passwordHash);
    assert(authFail === false, 'Invalid credentials safely rejected');
  }

  // Clean up audit test records from database
  await Database.deleteChallenge(memberId1);
  await Database.deleteChallenge(memberId2);

  // -------------------------------------------------------------
  // FINAL SCORECARD
  // -------------------------------------------------------------
  console.log('\n=============================================================');
  console.log('CIVINOVA AUDIT SUMMARY: AI DUPLICATE & RELATED CLUSTERING');
  console.log('=============================================================');
  console.log(`Total Assertions Passed: ${totalPassed}`);
  console.log(`Total Assertions Failed: ${totalFailed}`);
  console.log(`Pass Rate: ${((totalPassed / (totalPassed + totalFailed)) * 100).toFixed(1)}%`);

  if (totalFailed > 0) {
    console.error('\n❌ AUDIT FAILED — Some requirements were not satisfied.');
    process.exit(1);
  } else {
    console.log('\n🎯 ALL 12 AUDIT TESTS PASSED WITH 100% SUCCESS!');
    process.exit(0);
  }
}

runAudit().catch((err) => {
  console.error('Fatal audit error:', err);
  process.exit(1);
});
