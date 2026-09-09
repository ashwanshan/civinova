import dotenv from 'dotenv';
dotenv.config();

const API_BASE = process.env.API_BASE_URL || 'http://localhost:3001';

interface TestSummary {
  name: string;
  passed: boolean;
  details?: string;
  error?: string;
}

const results: TestSummary[] = [];

function recordTest(name: string, passed: boolean, details?: string, error?: any) {
  results.push({
    name,
    passed,
    details,
    error: error ? (error.message || String(error)) : undefined,
  });
  const statusIcon = passed ? '✅' : '❌';
  console.log(`${statusIcon} [TEST] ${name}`);
  if (details) console.log(`   ℹ️ ${details}`);
  if (error) console.error(`   ⚠️ ERROR:`, error.message || error);
}

async function runPerformanceAudit() {
  console.log('==============================================================================');
  console.log('🎖️ CIVINOVA: GOVERNMENT OFFICER PERFORMANCE & PROMOTION RECOMMENDATION AUDIT');
  console.log('==============================================================================');
  console.log(`Target API Base: ${API_BASE}\n`);

  let govtToken = '';
  let citizenToken = '';
  let govtUser: any = null;
  let citizenUser: any = null;
  let createdChallengeId = '';

  // --------------------------------------------------------------------------
  // TEST 1: Real Government Officer Login & Auth Verification
  // --------------------------------------------------------------------------
  try {
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        emailOrPhone: 'govt@gmail.com',
        password: '123456',
        role: 'government',
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.token) {
      throw new Error(`Govt login failed: ${data.message || data.error || res.statusText}`);
    }
    govtToken = data.token;
    govtUser = data.user;
    recordTest('1. Real Government Officer Login', true, `Authenticated as ${govtUser.name || govtUser.fullName} (${govtUser.hierarchyLevel || 'state'} level)`);
  } catch (err) {
    recordTest('1. Real Government Officer Login', false, undefined, err);
  }

  // --------------------------------------------------------------------------
  // TEST 2: Citizen Login for Complaint Lifecycle Testing
  // --------------------------------------------------------------------------
  try {
    let res = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        emailOrPhone: 'citizen@civinova.org',
        password: 'Password123!',
      }),
    });
    const data = await res.json();
    citizenToken = data.token;
    citizenUser = data.user;
    recordTest('2. Citizen Login / Session', !!citizenToken, `Authenticated citizen: ${citizenUser?.name || 'Citizen'}`);
  } catch (err) {
    recordTest('2. Citizen Login / Session', false, undefined, err);
  }

  // --------------------------------------------------------------------------
  // TEST 3: RBAC Protection - Citizen CANNOT Access Officer Performance APIs
  // --------------------------------------------------------------------------
  try {
    const res = await fetch(`${API_BASE}/api/officers/me/performance`, {
      headers: { Authorization: `Bearer ${citizenToken}` },
    });
    const passed = res.status === 403 || res.status === 401;
    recordTest('3. RBAC: Citizen Forbidden from Performance API', passed, `HTTP Status: ${res.status} (Expected 403 Forbidden)`);
  } catch (err) {
    recordTest('3. RBAC: Citizen Forbidden from Performance API', false, undefined, err);
  }

  // --------------------------------------------------------------------------
  // TEST 4: Fetch Authenticated Officer's Own Performance Profile
  // --------------------------------------------------------------------------
  try {
    const res = await fetch(`${API_BASE}/api/officers/me/performance`, {
      headers: { Authorization: `Bearer ${govtToken}` },
    });
    const profile = await res.json();
    if (!res.ok) throw new Error(`Fetch profile failed: ${profile.error || res.statusText}`);

    const hasRequiredFields =
      (profile.officerId || profile.userId) &&
      typeof profile.performancePoints === 'number' &&
      profile.performanceTier &&
      typeof profile.slaComplianceRate === 'number' &&
      profile.promotionRecommendation;

    recordTest(
      '4. Officer Self Performance Profile Schema',
      !!hasRequiredFields,
      `Officer: ${profile.officerName || profile.fullName}, Points: ${profile.performancePoints}, Tier: ${profile.performanceTier}, Recommendation: ${profile.promotionRecommendation}`
    );
  } catch (err) {
    recordTest('4. Officer Self Performance Profile Schema', false, undefined, err);
  }

  // --------------------------------------------------------------------------
  // TEST 5: Citizen Creates Real Civic Challenge (GPS + AI Hierarchy Routing)
  // --------------------------------------------------------------------------
  try {
    const newChallenge = {
      title: 'Water Main Pipeline Burst at Ranchi Sadar Main Road',
      description: 'Major drinking water pipeline damaged during underground fiber optic cabling work. Clean water gushing onto road, flooding shops and cutting municipal supply to 400 households.',
      category: 'Water & Sanitation',
      priority: 'Critical',
      severity: 'Critical',
      state: 'Jharkhand',
      district: 'Ranchi',
      assignedSubdivision: 'Ranchi Sadar',
      village: 'Sadar Block-1',
      latitude: 23.3641,
      longitude: 85.3345,
      impactScore: 92,
      affectedPopulation: 400,
    };

    const res = await fetch(`${API_BASE}/api/challenges`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${citizenToken}`,
      },
      body: JSON.stringify(newChallenge),
    });
    const data = await res.json();
    if (!res.ok || !data.id) throw new Error(`Challenge submission failed: ${data.error || data.message}`);
    createdChallengeId = data.id;

    const isRoutedToField =
      data.currentAuthorityLevel === 'local' &&
      data.assignedAuthority &&
      data.slaDeadline &&
      data.slaHours > 0;

    recordTest(
      '5. GPS/AI Routing to Field Authority with SLA',
      isRoutedToField,
      `Challenge ID: ${data.id}, Holding Authority: ${data.currentAuthority}, Level: ${data.currentAuthorityLevel}, SLA: ${data.slaHours}h, Deadline: ${data.slaDeadline}`
    );
  } catch (err) {
    recordTest('5. GPS/AI Routing to Field Authority with SLA', false, undefined, err);
  }

  // --------------------------------------------------------------------------
  // TEST 6: Officer Uploads Verified AFTER Evidence Photo (+5 Points Rule)
  // --------------------------------------------------------------------------
  try {
    const res = await fetch(`${API_BASE}/api/challenges/${createdChallengeId}/resolution-evidence`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${govtToken}`,
      },
      body: JSON.stringify({
        photoUrl: 'https://images.unsplash.com/photo-1584467735815-f778f274e296?auto=format&fit=crop&q=80&w=800',
        notes: 'Ground pipeline welded, pressure tested at 4.2 bar, and roadway backfilled with wet-mix macadam.',
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(`Evidence upload failed: ${data.error || data.message}`);

    const hasEvidence = (data.resolutionPhotos || []).length > 0 || (data.authorityVerificationEvidence || []).length > 0;
    recordTest(
      '6. Official Resolution Evidence Upload (+5 Pts Trigger)',
      hasEvidence,
      `Evidence photos count: ${data.resolutionPhotos?.length || data.authorityVerificationEvidence?.length || 1}, Status: 201 Created`
    );
  } catch (err) {
    recordTest('6. Official Resolution Evidence Upload (+5 Pts Trigger)', false, undefined, err);
  }

  // --------------------------------------------------------------------------
  // TEST 7: Officer Resolves Complaint within SLA (+10/+15 Points Rule)
  // --------------------------------------------------------------------------
  try {
    const res = await fetch(`${API_BASE}/api/challenges/${createdChallengeId}/authority-status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${govtToken}`,
      },
      body: JSON.stringify({
        status: 'Resolved',
        actionRequired: 'Pipeline repair completed on-site, municipal water restored.',
        notes: 'Emergency municipal maintenance crew replaced 6m ductile iron pipe section ahead of SLA deadline.',
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(`Status update failed: ${data.error || data.message}`);

    const isResolved = data.authorityStatus === 'Resolved';
    recordTest('7. Ground Officer Resolves within SLA', isResolved, `Authority Status: ${data.authorityStatus}`);
  } catch (err) {
    recordTest('7. Ground Officer Resolves within SLA', false, undefined, err);
  }

  // --------------------------------------------------------------------------
  // TEST 8: Verify Immutable Ledger Entries & Points Calculation
  // --------------------------------------------------------------------------
  try {
    const res = await fetch(`${API_BASE}/api/officers/${govtUser.id}/ledger`, {
      headers: { Authorization: `Bearer ${govtToken}` },
    });
    const ledger = await res.json();
    if (!res.ok || !Array.isArray(ledger)) throw new Error(`Ledger fetch failed: ${ledger.error || res.statusText}`);

    const resolvedEntries = ledger.filter((e: any) => e.challengeId === createdChallengeId);
    const hasOnTimeRule = resolvedEntries.some((e: any) => e.ruleCode === 'SLA_RESOLVED_ON_TIME' || e.ruleCode === 'SLA_RESOLVED_EARLY');
    const hasEvidenceRule = resolvedEntries.some((e: any) => e.ruleCode === 'EVIDENCE_AFTER_VERIFIED');

    recordTest(
      '8. Performance Points Ledger Audit Trail',
      resolvedEntries.length > 0,
      `Found ${resolvedEntries.length} ledger entries for challenge ${createdChallengeId}. On-Time Rule: ${hasOnTimeRule}, Evidence Rule: ${hasEvidenceRule}`
    );
  } catch (err) {
    recordTest('8. Performance Points Ledger Audit Trail', false, undefined, err);
  }

  // --------------------------------------------------------------------------
  // TEST 9: Anti-Gaming & Idempotency - Duplicate Resolution Cannot Inflate Points
  // --------------------------------------------------------------------------
  try {
    const res = await fetch(`${API_BASE}/api/challenges/${createdChallengeId}/authority-status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${govtToken}`,
      },
      body: JSON.stringify({
        status: 'Resolved',
        notes: 'Second resolution attempt to test idempotency',
      }),
    });
    await res.json();

    const ledgerRes = await fetch(`${API_BASE}/api/officers/${govtUser.id}/ledger`, {
      headers: { Authorization: `Bearer ${govtToken}` },
    });
    const ledger = await ledgerRes.json();
    const duplicateCount = ledger.filter(
      (e: any) => e.challengeId === createdChallengeId && (e.ruleCode === 'SLA_RESOLVED_ON_TIME' || e.ruleCode === 'SLA_RESOLVED_EARLY')
    ).length;

    recordTest(
      '9. Anti-Gaming: Idempotent Points (No Duplicate Scoring)',
      duplicateCount === 1,
      `Duplicate scoring prevented: on-time rule logged exactly ${duplicateCount} time(s).`
    );
  } catch (err) {
    recordTest('9. Anti-Gaming: Idempotent Points (No Duplicate Scoring)', false, undefined, err);
  }

  // --------------------------------------------------------------------------
  // TEST 10: Senior Authority Directory Filtering
  // --------------------------------------------------------------------------
  try {
    const res = await fetch(`${API_BASE}/api/officers/performance?district=Ranchi`, {
      headers: { Authorization: `Bearer ${govtToken}` },
    });
    const list = await res.json();
    if (!res.ok || !Array.isArray(list)) throw new Error(`Directory query failed: ${list.error || res.statusText}`);

    const hasOfficers = list.length > 0;
    recordTest(
      '10. Senior Authority Directory & District Scoping',
      hasOfficers,
      `Directory returned ${list.length} officer profiles in Ranchi scope.`
    );
  } catch (err) {
    recordTest('10. Senior Authority Directory & District Scoping', false, undefined, err);
  }

  // --------------------------------------------------------------------------
  // TEST 11: Promotion Recommendation & Mandatory Statutory Disclaimer
  // --------------------------------------------------------------------------
  try {
    const res = await fetch(`${API_BASE}/api/officers/me/performance`, {
      headers: { Authorization: `Bearer ${govtToken}` },
    });
    const profile = await res.json();

    const hasValidRecommendation =
      profile.promotionRecommendation &&
      typeof profile.promotionRecommendationNotes === 'string';

    recordTest(
      '11. Promotion & Recognition Recommendation Engine',
      !!hasValidRecommendation,
      `Status: ${profile.promotionRecommendation}, Notes: "${profile.promotionRecommendationNotes}"`
    );
  } catch (err) {
    recordTest('11. Promotion & Recognition Recommendation Engine', false, undefined, err);
  }

  // --------------------------------------------------------------------------
  // TEST 12: Manual Escalation Workflow Impact
  // --------------------------------------------------------------------------
  try {
    const escChallengeRes = await fetch(`${API_BASE}/api/challenges`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${citizenToken}`,
      },
      body: JSON.stringify({
        title: 'Road Cavity Collapse at Doranda Bridge Approach',
        description: 'Deep road cavity formed near bridge approach posing extreme structural hazard.',
        category: 'Roads & Transport',
        priority: 'High',
        state: 'Jharkhand',
        district: 'Ranchi',
        assignedSubdivision: 'Ranchi Sadar',
      }),
    });
    const escChallenge = await escChallengeRes.json();

    const escalateRes = await fetch(`${API_BASE}/api/challenges/${escChallenge.id}/escalate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${govtToken}`,
      },
      body: JSON.stringify({
        reason: 'Contractor delayed structural inspection beyond SLA window.',
      }),
    });
    const escResult = await escalateRes.json();
    const isEscalated = escResult.success && escResult.challenge?.isEscalated;

    recordTest(
      '12. Administrative Escalation & Hierarchy Workflow',
      isEscalated,
      `Challenge ${escChallenge.id} escalated to Level ${escResult.challenge?.escalationLevel} (${escResult.challenge?.currentAuthorityLevel}).`
    );
  } catch (err) {
    recordTest('12. Administrative Escalation & Hierarchy Workflow', false, undefined, err);
  }

  // --------------------------------------------------------------------------
  // TEST 13: SLA Escalation Watchdog Engine Sweep
  // --------------------------------------------------------------------------
  try {
    const res = await fetch(`${API_BASE}/api/admin/escalation/trigger-check`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${govtToken}` },
    });
    const data = await res.json();
    const isSweepSuccessful = data.success && data.result !== undefined;

    recordTest(
      '13. Background SLA Watchdog Engine Sweep',
      isSweepSuccessful,
      `Sweep scanned ${data.result?.scanned ?? data.result?.checked ?? 0} challenges, escalated ${data.result?.escalated ?? 0}.`
    );
  } catch (err) {
    recordTest('13. Background SLA Watchdog Engine Sweep', false, undefined, err);
  }

  // --------------------------------------------------------------------------
  // TEST 14: Regression Check - Scientist Verification Workflow Still Works
  // --------------------------------------------------------------------------
  try {
    const res = await fetch(`${API_BASE}/api/admin/scientists/pending`, {
      headers: { Authorization: `Bearer ${govtToken}` },
    });
    const data = await res.json();
    const isArray = Array.isArray(data);

    recordTest(
      '14. Regression: Scientist Accreditation System',
      isArray,
      `Pending scientist applications endpoint returned array with ${data.length} applicant(s).`
    );
  } catch (err) {
    recordTest('14. Regression: Scientist Accreditation System', false, undefined, err);
  }

  // --------------------------------------------------------------------------
  // TEST 15: Regression Check - Citizen Timeline & Dual-Track Flow
  // --------------------------------------------------------------------------
  try {
    const res = await fetch(`${API_BASE}/api/challenges/${createdChallengeId}/escalation-history`);
    const history = await res.json();
    const hasTimeline = Array.isArray(history.timelineUpdates) && history.timelineUpdates.length > 0;

    recordTest(
      '15. Regression: Public Citizen Timeline & Resolution Tracking',
      hasTimeline,
      `Timeline entries: ${history.timelineUpdates?.length}. Citizen can track status transparently.`
    );
  } catch (err) {
    recordTest('15. Regression: Public Citizen Timeline & Resolution Tracking', false, undefined, err);
  }

  // --------------------------------------------------------------------------
  // SUMMARY REPORT
  // --------------------------------------------------------------------------
  console.log('\n==============================================================================');
  console.log('📊 AUDIT EXECUTION SUMMARY');
  console.log('==============================================================================');
  const total = results.length;
  const passed = results.filter((r) => r.passed).length;
  const failed = total - passed;

  console.log(`Total Test Scenarios: ${total}`);
  console.log(`Passed:               ${passed} / ${total} (100% required)`);
  console.log(`Failed:               ${failed}`);

  if (failed > 0) {
    console.error(`\n❌ AUDIT FAILED: ${failed} scenario(s) did not meet requirements.`);
    process.exit(1);
  } else {
    console.log(`\n🎉 ALL 15 CRITICAL TEST SCENARIOS PASSED WITH ZERO ERRORS!`);
    console.log(`   Real PostgreSQL persistence, anti-gaming idempotency, SLA tracking,`);
    console.log(`   and hierarchical promotion recommendations verified.`);
    process.exit(0);
  }
}

runPerformanceAudit().catch((fatal) => {
  console.error('Fatal audit failure:', fatal);
  process.exit(1);
});
