import dotenv from 'dotenv';
dotenv.config();

import { Database } from '../../backend/database/db';
import { parseComplaintText, createProblemFromAnalysis } from '../../frontend/utils/masterAiEngine';
import { Problem } from '../../frontend/types';

async function runEndToEndDualTrackTest() {
  console.log('===============================================================');
  console.log('🧪 CIVINOVA DUAL-TRACK RESOLUTION WORKFLOW: END-TO-END TEST');
  console.log('===============================================================\n');

  // STEP 1: INITIALIZE DATABASE CONNECTION
  console.log('🔹 Step 1: Initializing Database connection (Supabase PostgreSQL)...');
  const connected = await Database.initDb();
  if (!connected) {
    throw new Error('Database initialization failed. Check PostgreSQL / Supabase credentials in .env.');
  }
  console.log(`✅ Database connected successfully! Active mode: ${Database.getMode()}\n`);

  // STEP 2: TEST COMPLAINT - POTHOLE NEAR A SCHOOL
  const complaintText =
    'Severe pothole and deep waterlogged crater on school approach road near Government High School, Ormanjhi, Ranchi causing student bicycles to fall and blocking morning school access.';
  console.log('🔹 Step 2: Running Master AI Dual-Track Entity Extraction & Routing...');
  console.log(`Complaint Text: "${complaintText}"\n`);

  const parsed = parseComplaintText(complaintText, null, 'Ranchi');

  console.log('🔍 AI Classification & Routing Results:');
  console.log(`  • Primary Category: ${parsed.category}`);
  console.log(`  • Severity / Priority: ${parsed.priority}`);
  console.log(`  • District & Village: ${parsed.district}, ${parsed.village}`);
  console.log(`  • Is Physical Civic Issue: ${parsed.isPhysicalCivicIssue}`);
  console.log(`  • Assigned Authority: ${parsed.assignedAuthority}`);
  console.log(`  • Authority Department: ${parsed.authorityDepartment}`);
  console.log(`  • Authority Action Required: ${parsed.authorityActionRequired}`);
  console.log(`  • Expected Resolution SLA: ${parsed.authorityExpectedResolution}`);
  console.log(`  • Is R&D Solution Useful: ${parsed.isRdSolutionUseful}`);
  console.log(`  • Suggested University: ${parsed.suggestedUniversity}`);
  console.log(`  • Required Lab Expertise: ${parsed.requiredLabExpertise}`);
  console.log(`  • Suggested Tech Solutions: ${JSON.stringify(parsed.suggestedTechnologySolutions)}\n`);

  // Assertions on AI Dual-Track Routing
  if (!parsed.isPhysicalCivicIssue) {
    throw new Error('Assertion failed: Pothole on school road must be flagged as a physical civic issue!');
  }
  if (!parsed.assignedAuthority || (!parsed.assignedAuthority.includes('Road') && !parsed.assignedAuthority.includes('RCD') && !parsed.assignedAuthority.includes('Ranchi Municipal'))) {
    throw new Error(`Assertion failed: Pothole issue must be routed to Road/Municipal Authority. Got: ${parsed.assignedAuthority}`);
  }
  if (!parsed.suggestedUniversity) {
    throw new Error('Assertion failed: University recommendation missing!');
  }
  if (!parsed.isRdSolutionUseful) {
    throw new Error('Assertion failed: isRdSolutionUseful should be true for pothole technology solutions!');
  }
  if (!parsed.suggestedTechnologySolutions || parsed.suggestedTechnologySolutions.length === 0) {
    throw new Error('Assertion failed: suggestedTechnologySolutions must contain tech/AI directions!');
  }
  console.log('✅ Step 2 Passed: Master AI correctly routed road pothole to Road Authority and suggested University R&D!\n');

  // STEP 3: CREATE CHALLENGE OBJECT AND PERSIST IN SUPABASE POSTGRESQL
  const testProblemId = `TEST-POTHOLE-${Date.now()}`;
  console.log(`🔹 Step 3: Persisting Challenge ${testProblemId} in Supabase PostgreSQL...`);

  const problemToCreate: Problem = {
    id: testProblemId,
    title: parsed.title,
    description: complaintText,
    category: parsed.category,
    district: parsed.district,
    village: parsed.village,
    pincode: '835219',
    coordinates: { lat: 23.4795, lng: 85.4746 },
    reportedAt: new Date().toISOString().split('T')[0],
    reportedBy: 'Citizen Reporter (School PTA)',
    citizenId: 'CITIZEN-ORMANJHI-01',
    status: 'Submitted',
    priority: parsed.priority,
    supporters: 14,
    isSupportedByMe: true,
    affectedPopulation: parsed.affectedPopulation || 1800,
    affectedVillagesCount: 2,
    impactScore: parsed.impactScore || 85,
    impactBreakdown: parsed.impactBreakdown || { population: 22, urgency: 24, feasibility: 20, severity: 24 },
    evidencePhotos: ['https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?auto=format&fit=crop&q=80&w=800'],
    aiAnalysis: {
      summary: parsed.summary,
      rootCauses: parsed.rootCauses,
      similarProblemsCount: 0,
      similarProblemIds: [],
      suggestedSolutionAreas: parsed.suggestedTechnologySolutions || [],
      recommendedDepartments: [parsed.requiredLabExpertise || 'Civil Engineering & AI Labs'],
    },
    solutionMatches: [
      {
        universityName: parsed.suggestedUniversity || 'BIT Mesra (Civil Eng & AI Lab)',
        matchScore: 94,
        department: 'Civil Engineering & Robotics',
        reason: 'Specializes in computer vision road defect telemetry and pavement durability analytics.',
        status: 'Matched',
      },
    ],
    timelineUpdates: [
      {
        stage: 'Submitted',
        date: new Date().toISOString().split('T')[0],
        actor: 'Citizen Reporter',
        notes: 'Pothole complaint registered via bilingual AI voice/text wizard.',
      },
      {
        stage: 'AI Matched',
        date: new Date().toISOString().split('T')[0],
        actor: 'Master AI Dual-Track Triage',
        notes: `Routed to ${parsed.assignedAuthority} for physical repair and ${parsed.suggestedUniversity} for R&D.`,
      },
    ],
    originalComplaintText: complaintText,
    location: 'Ormanjhi School Road, Ranchi',
    severity: parsed.priority,
    // Dual-Track Resolution Fields
    isPhysicalCivicIssue: parsed.isPhysicalCivicIssue,
    assignedAuthority: parsed.assignedAuthority,
    authorityDepartment: parsed.authorityDepartment,
    authorityActionRequired: parsed.authorityActionRequired,
    authorityStatus: 'Assigned',
    authorityExpectedResolution: parsed.authorityExpectedResolution,
    authorityVerificationEvidence: [],
    isRdSolutionUseful: parsed.isRdSolutionUseful,
    suggestedUniversity: parsed.suggestedUniversity,
    requiredLabExpertise: parsed.requiredLabExpertise,
    suggestedTechnologySolutions: parsed.suggestedTechnologySolutions,
    rdStatus: 'Matched',
    prototypeResearchOutput: 'AI Computer Vision model repository initialized',
  };

  const savedProblem = await Database.createChallenge(problemToCreate);
  console.log(`✅ Challenge created successfully! ID: ${savedProblem.id}\n`);

  // STEP 4: VERIFY RETRIEVAL AND PERSISTENCE OF BOTH TRACKS FROM SUPABASE
  console.log('🔹 Step 4: Reading back challenge from Supabase PostgreSQL to verify persistence...');
  const retrieved = await Database.getChallengeById(testProblemId);
  if (!retrieved) {
    throw new Error(`Assertion failed: Challenge ${testProblemId} could not be retrieved from database!`);
  }

  console.log('Retrieved Dual-Track Data:');
  console.log(`  • Authority Track: ${retrieved.assignedAuthority} (Status: ${retrieved.authorityStatus})`);
  console.log(`  • Action Required: ${retrieved.authorityActionRequired}`);
  console.log(`  • SLA: ${retrieved.authorityExpectedResolution}`);
  console.log(`  • R&D Track: ${retrieved.suggestedUniversity} (Status: ${retrieved.rdStatus})`);
  console.log(`  • Required Expertise: ${retrieved.requiredLabExpertise}`);
  console.log(`  • Tech Solutions: ${JSON.stringify(retrieved.suggestedTechnologySolutions)}`);

  if (retrieved.assignedAuthority !== parsed.assignedAuthority) {
    throw new Error(`Assertion failed: assignedAuthority mismatch! Expected ${parsed.assignedAuthority}, got ${retrieved.assignedAuthority}`);
  }
  if (retrieved.authorityStatus !== 'Assigned') {
    throw new Error(`Assertion failed: authorityStatus expected 'Assigned', got ${retrieved.authorityStatus}`);
  }
  if (retrieved.suggestedUniversity !== parsed.suggestedUniversity) {
    throw new Error(`Assertion failed: suggestedUniversity mismatch! Expected ${parsed.suggestedUniversity}, got ${retrieved.suggestedUniversity}`);
  }
  if (retrieved.rdStatus !== 'Matched') {
    throw new Error(`Assertion failed: rdStatus expected 'Matched', got ${retrieved.rdStatus}`);
  }
  console.log('✅ Step 4 Passed: Both assignments successfully verified and persisted in Supabase!\n');

  // STEP 5: VERIFY NOTIFICATIONS ARE GENERATED FOR STAKEHOLDERS
  console.log('🔹 Step 5: Generating and verifying notifications for all 3 stakeholders...');

  // 1. Authority notification
  const notifAuthId = `notif-auth-${Date.now()}`;
  await Database.addNotification({
    id: notifAuthId,
    title: `🏛️ Action Required: Road Damage Assigned to ${retrieved.assignedAuthority}`,
    message: `Physical ground repair required: "${retrieved.title}". Expected resolution SLA: ${retrieved.authorityExpectedResolution}.`,
    timestamp: 'Just now',
    read: false,
    type: 'alert',
    problemId: retrieved.id,
    targetRole: 'government',
  });

  // 2. University R&D notification
  const notifUnivId = `notif-univ-${Date.now()}`;
  await Database.addNotification({
    id: notifUnivId,
    title: `🎓 R&D Innovation Track: ${retrieved.id}`,
    message: `Problem routed to ${retrieved.suggestedUniversity} for scalable technology research (AI Vision Pothole Detection).`,
    timestamp: 'Just now',
    read: false,
    type: 'match',
    problemId: retrieved.id,
    targetRole: 'university',
  });

  // 3. Citizen notification
  const notifCitId = `notif-cit-${Date.now()}`;
  await Database.addNotification({
    id: notifCitId,
    title: `Dual-Track Resolution Initiated: ${retrieved.id}`,
    message: `Your issue has been routed to ${retrieved.assignedAuthority} for physical repair and ${retrieved.suggestedUniversity} for R&D.`,
    timestamp: 'Just now',
    read: false,
    type: 'info',
    problemId: retrieved.id,
    targetRole: 'citizen',
  });

  const notifications = await Database.getNotifications();
  const foundAuthNotif = notifications.find((n) => n.id === notifAuthId);
  const foundUnivNotif = notifications.find((n) => n.id === notifUnivId);
  const foundCitNotif = notifications.find((n) => n.id === notifCitId);

  if (!foundAuthNotif || !foundUnivNotif || !foundCitNotif) {
    throw new Error('Assertion failed: Stakeholder notifications were not persisted or retrieved!');
  }
  console.log('  • Authority Notification: ✅', foundAuthNotif.title);
  console.log('  • University Notification: ✅', foundUnivNotif.title);
  console.log('  • Citizen Notification: ✅', foundCitNotif.title);
  console.log('✅ Step 5 Passed: All stakeholder notifications verified in Supabase!\n');

  // STEP 6: TEST AUTHORITY STATUS UPDATE (Work In Progress -> Resolved with Evidence)
  console.log('🔹 Step 6: Testing Authority Status Updates on Ground Track...');
  const wipUpdated = await Database.updateAuthorityStatus(
    testProblemId,
    'Work In Progress',
    'Road crew dispatched with cold-mix asphalt and roller compactor.',
    undefined,
    'Road crew on site at Ormanjhi.',
    'RCD Executive Engineer'
  );
  if (!wipUpdated || wipUpdated.authorityStatus !== 'Work In Progress') {
    throw new Error(`Assertion failed: Authority status did not transition to 'Work In Progress'! Got: ${wipUpdated?.authorityStatus}`);
  }
  console.log(`  • Authority Status updated to: "${wipUpdated.authorityStatus}" ✅`);

  // Resolve with completion photo proof
  const evidenceUrl = 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&q=80&w=800';
  const resolvedUpdated = await Database.updateAuthorityStatus(
    testProblemId,
    'Resolved',
    'Cold-mix bitumen patching completed. Surface leveled and water drainage restored.',
    [evidenceUrl],
    'Road repaired and verified safe for school transit by Assistant Engineer.',
    'RCD Assistant Engineer'
  );
  if (!resolvedUpdated || resolvedUpdated.authorityStatus !== 'Resolved') {
    throw new Error(`Assertion failed: Authority status did not transition to 'Resolved'! Got: ${resolvedUpdated?.authorityStatus}`);
  }
  if (!resolvedUpdated.authorityVerificationEvidence || !resolvedUpdated.authorityVerificationEvidence.includes(evidenceUrl)) {
    throw new Error('Assertion failed: Verification evidence photo was not recorded in the database!');
  }
  console.log(`  • Authority Status updated to: "${resolvedUpdated.authorityStatus}" with Photo Evidence ✅`);

  // STEP 7: TEST R&D STATUS UPDATE (Matched -> Prototype)
  console.log('🔹 Step 7: Testing R&D Track Status Updates...');
  const rdUpdated = await Database.updateRdStatus(
    testProblemId,
    'Prototype',
    'GitHub: /civinova/ai-road-vision-detector v1.0.0 (YOLOv8 fine-tuned on local potholes)',
    'Edge inference model trained on 1,200 local road defect samples with 93.8% mAP.',
    'BIT Mesra Robotics & AI Lab'
  );
  if (!rdUpdated || rdUpdated.rdStatus !== 'Prototype') {
    throw new Error(`Assertion failed: R&D status did not transition to 'Prototype'! Got: ${rdUpdated?.rdStatus}`);
  }
  console.log(`  • R&D Status updated to: "${rdUpdated.rdStatus}" ✅`);
  console.log(`  • Prototype Output: "${rdUpdated.prototypeResearchOutput}" ✅\n`);

  // STEP 8: FINAL DATABASE VERIFICATION
  console.log('🔹 Step 8: Final DB audit check of problem record in Supabase...');
  const finalAudit = await Database.getChallengeById(testProblemId);
  if (!finalAudit) {
    throw new Error('Final audit failed: Challenge record missing!');
  }

  console.log('🏆 FINAL AUDIT RECORD:');
  console.log(`  ID: ${finalAudit.id}`);
  console.log(`  Title: ${finalAudit.title}`);
  console.log(`  🏛️ Ground Track: ${finalAudit.assignedAuthority}`);
  console.log(`  🏛️ Authority Status: ${finalAudit.authorityStatus}`);
  console.log(`  🏛️ Verification Evidence: ${JSON.stringify(finalAudit.authorityVerificationEvidence)}`);
  console.log(`  🎓 R&D Track: ${finalAudit.suggestedUniversity}`);
  console.log(`  🎓 R&D Status: ${finalAudit.rdStatus}`);
  console.log(`  🎓 Prototype Output: ${finalAudit.prototypeResearchOutput}`);
  console.log(`  Timeline Updates: ${finalAudit.timelineUpdates?.length ?? 0} audit milestone entries`);

  console.log('\n===============================================================');
  console.log('🎉 ALL END-TO-END DUAL-TRACK RESOLUTION TESTS PASSED!');
  console.log('===============================================================\n');

  process.exit(0);
}

runEndToEndDualTrackTest().catch((err) => {
  console.error('\n❌ END-TO-END TEST FAILED:', err);
  process.exit(1);
});
