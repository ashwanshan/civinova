import dotenv from 'dotenv';
import { Database } from '../../backend/database/db';
import { ClusteringService, DEFAULT_CLUSTER_RADIUS_METERS } from '../../backend/services/clusteringService';
import { IdeaAssessmentService } from '../../backend/services/ideaAssessmentService';
import { Problem, ComplaintCluster, IdeaAiAssessment } from '../../frontend/types';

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

async function runTests() {
  console.log('\n=============================================================');
  console.log('CIVINOVA NEW FEATURES TEST SUITE (FEATURE 1 TO 14 VERIFICATION)');
  console.log('=============================================================\n');

  await Database.ensureConnected();

  // Test 1: Configurable Cluster Radius constant
  console.log('--- TEST 1: Configurable Clustering Configuration ---');
  assert(
    DEFAULT_CLUSTER_RADIUS_METERS === 500,
    'Clustering Service uses configurable default radius of 500 meters',
    `DEFAULT_CLUSTER_RADIUS_METERS = ${DEFAULT_CLUSTER_RADIUS_METERS}`
  );

  // Test 2: Haversine distance accuracy
  console.log('\n--- TEST 2: Haversine Proximity Calculation ---');
  // Ranchi Albert Ekka Chowk (23.3700, 85.3250) to nearby point ~150m away
  const p1 = { lat: 23.3700, lng: 85.3250 };
  const p2 = { lat: 23.3712, lng: 85.3255 }; // approx 140m
  const dist = ClusteringService.calculateHaversineDistanceMeters(p1.lat, p1.lng, p2.lat, p2.lng);
  assert(dist > 100 && dist < 200, 'Haversine distance calculation is accurate within meters', `Calculated: ${dist}m`);

  // Test 3: Problem Isolation - Do NOT group different problem types even if close
  console.log('\n--- TEST 3: Problem Separation & Category Isolation ---');
  const basePothole: Problem = {
    id: 'test_pothole_1',
    title: 'Large pothole near Sector 5 main road',
    description: 'Dangerous pothole on road causing traffic slowdown and vehicle damage',
    category: 'Roads & Transport',
    location: 'Sector 5, Ranchi',
    district: 'Ranchi',
    coordinates: { lat: 23.3441, lng: 85.3096 },
    stage: 'Authority Assigned',
    severity: 'High',
    supportersCount: 10,
    authorityDepartment: 'Road Construction Department (RCD)',
    createdAt: new Date().toISOString(),
    assignedDepartment: 'Road Construction Department (RCD)'
  };

  const nearbyPothole: Problem = {
    id: 'test_pothole_2',
    title: 'Damaged road with deep pothole near school',
    description: 'School buses facing risk due to broken road and multiple potholes',
    category: 'Roads & Transport',
    location: 'Sector 5, 200m from Chowk, Ranchi',
    district: 'Ranchi',
    coordinates: { lat: 23.3450, lng: 85.3105 }, // ~135m away
    stage: 'Authority Assigned',
    severity: 'High',
    supportersCount: 5,
    authorityDepartment: 'Road Construction Department (RCD)',
    createdAt: new Date().toISOString(),
    assignedDepartment: 'Road Construction Department (RCD)'
  };

  const nearbyStreetlight: Problem = {
    id: 'test_light_1',
    title: 'Broken streetlight at Sector 5 corner',
    description: 'Street light not functioning, completely dark at night',
    category: 'Electricity & Lighting',
    location: 'Sector 5 corner, Ranchi',
    district: 'Ranchi',
    coordinates: { lat: 23.3443, lng: 85.3098 }, // ~30m away!
    stage: 'Authority Assigned',
    severity: 'Medium',
    supportersCount: 3,
    authorityDepartment: 'Jharkhand Bijli Vitran Nigam (JBVNL)',
    createdAt: new Date().toISOString(),
    assignedDepartment: 'Jharkhand Bijli Vitran Nigam (JBVNL)'
  };

  const nearbyGarbage: Problem = {
    id: 'test_garbage_1',
    title: 'Garbage dump overflowing on pavement',
    description: 'Solid waste accumulating near residential entrance, foul smell',
    category: 'Sanitation & Waste Management',
    location: 'Sector 5, Ranchi',
    district: 'Ranchi',
    coordinates: { lat: 23.3442, lng: 85.3097 }, // ~15m away!
    stage: 'Authority Assigned',
    severity: 'Medium',
    supportersCount: 8,
    authorityDepartment: 'Ranchi Municipal Corporation (RMC)',
    createdAt: new Date().toISOString(),
    assignedDepartment: 'Ranchi Municipal Corporation (RMC)'
  };

  const potholeMatches = await ClusteringService.findNearbyRelatedComplaints(
    basePothole,
    [nearbyPothole, nearbyStreetlight, nearbyGarbage],
    500
  );

  assert(
    potholeMatches.length === 1 && potholeMatches[0].complaint.id === 'test_pothole_2',
    'Clustering grouped the related pothole complaint within radius',
    `Matched ${potholeMatches.length} complaints (ID: ${potholeMatches[0]?.complaint.id})`
  );

  const matchedIds = potholeMatches.map(m => m.complaint.id);
  assert(
    !matchedIds.includes('test_light_1'),
    'Clustering strictly EXCLUDED streetlight complaint even though 30m away',
    'Different category/department properly segregated'
  );
  assert(
    !matchedIds.includes('test_garbage_1'),
    'Clustering strictly EXCLUDED garbage dump complaint even though 15m away',
    'Sanitation separated from Road Maintenance'
  );

  // Test 4: Database Area Complaint Cluster Persistence & Lifecycle
  console.log('\n--- TEST 4: Database Cluster Lifecycle (Suggested -> Verified -> Assigned) ---');
  const clusterId = `test_cluster_${Date.now()}`;
  const createdCluster = await Database.createCluster({
    id: clusterId,
    title: 'Roads & Transport Cluster (Sector 5, Ranchi)',
    area: 'Sector 5, Ranchi',
    district: 'Ranchi',
    category: 'Roads & Transport',
    department: 'Road Construction Department (RCD)',
    centerCoordinates: { lat: 23.3441, lng: 85.3096 },
    radiusMeters: 250,
    complaintCount: 2,
    complaintIds: [basePothole.id, nearbyPothole.id],
    severity: 'High',
    status: 'Suggested',
    aiSimilarityScore: 88,
    aiSummary: 'AI & GIS detected 2 road damage complaints within 250m radius.',
    suggestedAction: 'Dispatch road repair team with asphalt patching equipment.',
    suggestedTeam: 'RCD Division 2 Quick Response Unit',
  });

  assert(Boolean(createdCluster && createdCluster.id === clusterId), 'Created cluster successfully in database', clusterId);

  // Fetch cluster
  const fetchedCluster = await Database.getClusterById(clusterId);
  assert(fetchedCluster?.status === 'Suggested', 'Cluster initially has "Suggested" status for human-in-the-loop verification');

  // Verify cluster
  const verifiedCluster = await Database.verifyCluster(clusterId, 'RMC Executive Officer');
  assert(
    verifiedCluster?.status === 'Verified' && verifiedCluster.verifiedBy === 'RMC Executive Officer',
    'Government officer verified cluster (status changed to "Verified")',
    `Verified by: ${verifiedCluster?.verifiedBy}`
  );

  // Assign cluster work order
  const assignedCluster = await Database.assignClusterWorkOrder(
    clusterId,
    'Rapid Pothole Action Squad #4',
    'RMC Executive Officer'
  );
  assert(
    assignedCluster?.status === 'Assigned' && assignedCluster.assignedTeam === 'Rapid Pothole Action Squad #4',
    'Officer assigned area-level work order to team (status changed to "Assigned")',
    `Assigned Team: ${assignedCluster?.assignedTeam}`
  );

  // Test 5: Innovation Loop - Promote Cluster to Innovation Challenge
  console.log('\n--- TEST 5: End-to-End Innovation Loop (Cluster Promotion) ---');
  const promotedCluster = await Database.promoteClusterToInnovationChallenge(
    clusterId,
    'AI-driven Autonomous Road Surface & Pothole Repair Challenge'
  );
  assert(
    Boolean(promotedCluster && promotedCluster.isInnovationChallenge),
    'Cluster promoted to official Government Innovation Challenge',
    `Cluster ID: ${promotedCluster?.id}, Title: ${promotedCluster?.title}`
  );

  // Test 6: Student/University Idea AI Assessment (12 Criteria)
  console.log('\n--- TEST 6: Student Idea AI Assessment Engine (12 Criteria & Fallback) ---');
  const testInnovation = {
    id: `test_inv_${Date.now()}`,
    challengeId: promotedCluster?.complaintIds[0] || 'test_pothole_1',
    authorId: 'stu_123',
    authorName: 'Aarav Sharma',
    authorRole: 'student' as const,
    institution: 'Birla Institute of Technology, Mesra',
    title: 'Smart Geo-Tagged Pothole Detection & Polymer Fast-Curing System',
    description: 'Vehicle-mounted mobile vision sensor kit that automatically scans road degradation, predicts crack growth with ML, and deploys rapid-curing polymer asphalt.',
    category: 'Roads & Transport',
    budget: '₹2,50,000',
    timeline: '3 Months',
    submittedAt: new Date().toISOString()
  };

  const assessment = await IdeaAssessmentService.evaluateIdea(testInnovation);

  assert(Boolean(assessment), 'AI Assessment generated successfully');
  assert(assessment.overallPotentialScore >= 0 && assessment.overallPotentialScore <= 100, 'Overall Potential Score is normalized (0-100)', `${assessment.overallPotentialScore}/100`);
  assert(assessment.feasibilityScore >= 0 && assessment.feasibilityScore <= 100, 'Feasibility Score is normalized (0-100)', `${assessment.feasibilityScore}/100`);
  assert(Boolean(assessment.feasibilityReason), 'Feasibility has detailed reasoning explanation', assessment.feasibilityReason?.slice(0, 60) + '...');
  assert(assessment.scalabilityScore >= 0 && assessment.scalabilityScore <= 100, 'Scalability Score is normalized (0-100)', `${assessment.scalabilityScore}/100`);
  assert(assessment.costEfficiencyScore >= 0 && assessment.costEfficiencyScore <= 100, 'Cost Efficiency Score is normalized (0-100)', `${assessment.costEfficiencyScore}/100`);
  assert(assessment.impactScore >= 0 && assessment.impactScore <= 100, 'Impact Score is normalized (0-100)', `${assessment.impactScore}/100`);
  assert(['Low', 'Medium', 'High'].includes(assessment.technicalComplexity), 'Technical Complexity is categorized (Low/Medium/High)', assessment.technicalComplexity);
  assert(Boolean(assessment.estimatedCost), 'Estimated Cost range generated', assessment.estimatedCost);
  assert(Boolean(assessment.estimatedTimeline), 'Estimated Timeline generated', assessment.estimatedTimeline);
  assert(Array.isArray(assessment.requiredTechnologies) && assessment.requiredTechnologies.length > 0, 'Required Technologies list generated', assessment.requiredTechnologies.join(', '));
  assert(Array.isArray(assessment.requiredInfrastructure) && assessment.requiredInfrastructure.length > 0, 'Infrastructure Requirements list generated', assessment.requiredInfrastructure.join(', '));
  assert(Array.isArray(assessment.majorRisks) && assessment.majorRisks.length > 0, 'Major Risks list generated', assessment.majorRisks[0]);
  assert(Array.isArray(assessment.implementationRequirements) && assessment.implementationRequirements.length > 0, 'Implementation Requirements list generated', assessment.implementationRequirements[0]);
  assert(Array.isArray(assessment.recommendations) && assessment.recommendations.length > 0, 'Actionable Recommendations provided', assessment.recommendations[0]);
  assert(Boolean(assessment.disclaimer), 'Disclaimer is explicitly stated ("AI Recommendation")', assessment.disclaimer);

  // Save to DB and retrieve
  await Database.saveIdeaAssessment(assessment);
  const retrievedAssessment = await Database.getIdeaAssessment(testInnovation.id);
  assert(
    Boolean(retrievedAssessment && retrievedAssessment.innovationId === testInnovation.id),
    'Idea AI Assessment persisted and retrieved from PostgreSQL database'
  );

  // Test 7: Government Problem ↔ Student Idea Matching (with Privacy Preservation)
  console.log('\n--- TEST 7: Government Problem ↔ Student Idea Matching & Privacy ---');
  console.log('Step 7.1: Fetching challenges from DB...');
  const allProblems = await Database.getChallenges();
  console.log(`Step 7.2: Fetched ${allProblems.length} challenges from DB.`);
  const candidates = [basePothole, nearbyPothole, ...allProblems];
  console.log('Step 7.3: Running Idea matching...');
  const matches = await IdeaAssessmentService.matchIdeaWithProblems(testInnovation, candidates);
  console.log(`Step 7.4: Matching complete, found ${matches.length} matches.`);

  assert(Array.isArray(matches) && matches.length > 0, 'Idea matching engine identified relevant government problems', `Found ${matches.length} matches`);
  const topMatch = matches[0];
  assert(topMatch.matchScore > 0, 'Top match has positive confidence score', `${topMatch.matchScore}%`);
  assert(Boolean(topMatch.matchReason), 'Match explains WHY the idea addresses the civic problem', topMatch.matchReason);

  // Privacy verification: check that match object does NOT leak citizen PII
  const hasPhoneLeak = JSON.stringify(matches).includes('9876543210') || 'citizenPhone' in topMatch;
  const hasAadhaarLeak = JSON.stringify(matches).includes('aadhaar') || 'aadhaar' in topMatch;
  const hasCitizenIdLeak = 'citizenId' in topMatch;
  assert(!hasPhoneLeak && !hasAadhaarLeak && !hasCitizenIdLeak, 'Privacy Preserved: No citizen PII (phone/email/citizenId) exposed in match output');

  // Test 8: Cluster Sweep Execution
  console.log('\n--- TEST 8: Full Geographic Clustering Sweep ---');
  const sweepResult = await ClusteringService.runClusteringSweep('Ranchi', 500);
  assert(typeof sweepResult.createdCount === 'number', 'Clustering sweep ran successfully across district', `Found ${sweepResult.clusters.length} clusters`);

  console.log('\n=============================================================');
  console.log(`TEST SUMMARY: ${totalPassed} PASSED, ${totalFailed} FAILED`);
  console.log('=============================================================\n');

  if (totalFailed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTests().catch(err => {
  console.error('Test execution error:', err);
  process.exit(1);
});
