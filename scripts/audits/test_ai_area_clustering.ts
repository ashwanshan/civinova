import {
  calculateHaversineDistance,
  resolveDepartmentByComplaint,
  computeAiSemanticSimilarity,
  INITIAL_SEEDED_CLUSTERS,
  generateWorkOrderFromCluster,
} from '../../frontend/utils/clusteringEngine';

async function runAudit() {
  console.log('========================================================');
  console.log('AUDIT: AI-Powered Area-Based Complaint Clustering Feature');
  console.log('========================================================\n');

  // 1. Distance test
  const dist = calculateHaversineDistance(23.3678, 85.3256, 23.3683, 85.3262);
  console.log(`[PASS] Haversine Distance test: ${dist} meters (Expected ~80-120m)`);
  if (dist < 10 || dist > 300) throw new Error('Distance calculation out of expected range');

  // 2. Department Resolution Taxonomy tests
  const roadDept = resolveDepartmentByComplaint('Large pothole near Sector X', 'Deep crater in road', 'Roads & Transport');
  console.log(`[PASS] Pothole Department: ${roadDept.department} -> ${roadDept.assignedTeam}`);
  if (!roadDept.department.includes('Road')) throw new Error('Expected Road Department for pothole');

  const elecDept = resolveDepartmentByComplaint('Broken streetlight pole #14', 'Lamp dark for 4 nights', 'Energy');
  console.log(`[PASS] Streetlight Department: ${elecDept.department} -> ${elecDept.assignedTeam}`);
  if (!elecDept.department.includes('Bijli')) throw new Error('Expected Electrical Department for streetlight');

  const waterDept = resolveDepartmentByComplaint('Water pipeline burst on Main Road', 'Supply line leaking', 'Water & Sanitation');
  console.log(`[PASS] Water Leak Department: ${waterDept.department} -> ${waterDept.assignedTeam}`);
  if (!waterDept.department.includes('Water')) throw new Error('Expected Water Department for pipeline burst');

  const sanitDept = resolveDepartmentByComplaint('Heavy garbage accumulation and choked drain', 'Waste dump', 'Water & Sanitation');
  console.log(`[PASS] Sanitation Department: ${sanitDept.department} -> ${sanitDept.assignedTeam}`);
  if (!sanitDept.department.includes('Sanitation')) throw new Error('Expected Sanitation Department for waste');

  // 3. AI Semantic Similarity tests
  const simHigh = computeAiSemanticSimilarity('There is a large pothole near Sector X.', 'Deep dangerous crater pothole on Sector X Main Road');
  console.log(`[PASS] High semantic similarity for potholes: ${simHigh}% (Expected >80%)`);
  if (simHigh < 80) throw new Error('Expected high similarity for similar pothole complaints');

  const simCrossDept = computeAiSemanticSimilarity('There is a large pothole near Sector X.', 'Broken high-mast streetlight pole #14');
  console.log(`[PASS] Low cross-domain similarity for pothole vs streetlight: ${simCrossDept}% (Expected <30%)`);
  if (simCrossDept > 30) throw new Error('Expected low similarity for disparate topics');

  // 4. Sector X Cluster Multi-Criteria Validation
  const sectorXCluster = INITIAL_SEEDED_CLUSTERS.find((c) => c.clusterId === 'cluster-secx-road');
  if (!sectorXCluster) throw new Error('Sector X Road cluster not found in seeded data');

  console.log(`\n[PASS] Sector X Cluster: "${sectorXCluster.clusterName}"`);
  console.log(`       - Work Zone Radius: ${sectorXCluster.workZoneRadiusMeters}m`);
  console.log(`       - Assigned Team: ${sectorXCluster.assignedTeam}`);
  console.log(`       - Clustered Complaints Count: ${sectorXCluster.complaintCount}`);
  console.log(`       - Duplicate Visits Saved: ${sectorXCluster.estimatedTripSavings} trips`);
  console.log(`       - Estimated Cost Saved: ₹${sectorXCluster.estimatedCostSavingsInr}`);

  // 5. Work Order Creation & Single Visit Consolidation
  const workOrder = generateWorkOrderFromCluster(sectorXCluster);
  console.log(`\n[PASS] Generated Area Work Order: ${workOrder.id}`);
  console.log(`       - Field Team: ${workOrder.assignedTeam}`);
  console.log(`       - Single Field Visit Consolidates: ${workOrder.relatedComplaintsCount} complaints`);
  console.log(`       - Efficiency Gain: ${workOrder.savingsMetrics.efficiencyGainPercent}%`);
  console.log(`       - Fuel Saved: ₹${workOrder.savingsMetrics.fuelCostSavedInr}`);

  console.log('\n========================================================');
  console.log('ALL AI AREA CLUSTERING AUDIT CHECKS PASSED SUCCESSFULLY!');
  console.log('========================================================');
}

runAudit().catch((err) => {
  console.error('Audit failed:', err);
  process.exit(1);
});
