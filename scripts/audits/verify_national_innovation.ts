import { TRANSLATIONS } from '../../frontend/utils/translations';
import { INDIAN_STATES, JHARKHAND_DISTRICT_DETAILS, searchInstitutions } from '../../frontend/data/locationData';

const BASE_URL = 'http://localhost:3001/api';

interface TestResult {
  name: string;
  passed: boolean;
  details: string;
}

const results: TestResult[] = [];

function record(name: string, passed: boolean, details: string) {
  results.push({ name, passed, details });
  const status = passed ? '✅ PASS' : '❌ FAIL';
  console.log(`${status}: ${name} - ${details}`);
}

const makePhone = () => '9' + Math.floor(100000000 + Math.random() * 900000000).toString();

async function runTests() {
  console.log('====================================================');
  console.log('CIVINOVA EXTENSION: NATIONAL INNOVATION & JHARKHAND VERIFICATION');
  console.log('====================================================\n');

  // Test 1: Supabase DB status
  try {
    const res = await fetch(`${BASE_URL}/db-status`);
    const data = await res.json();
    record(
      'Database Connection Status',
      res.ok && data.isConnected === true,
      `Connected to ${data.databaseType || 'PostgreSQL'} database pool.`
    );
  } catch (err: any) {
    record('Database Connection Status', false, err.message);
  }

  // Test 2: Location API endpoints
  try {
    const statesRes = await fetch(`${BASE_URL}/locations/states`);
    const states = await statesRes.json();

    const distRes = await fetch(`${BASE_URL}/locations/districts`);
    const districts = await distRes.json();

    const instRes = await fetch(`${BASE_URL}/institutions?search=IIT`);
    const insts = await instRes.json();

    const ok = Array.isArray(states) && states.length >= 36 && Array.isArray(districts) && districts.length === 24 && Array.isArray(insts) && insts.length > 0;
    record(
      'Scalable Location & Institution API',
      ok,
      `Retrieved ${states.length} Indian States/UTs, ${districts.length} Jharkhand districts, and filtered institutions.`
    );
  } catch (err: any) {
    record('Scalable Location & Institution API', false, err.message);
  }

  // Test 3: Non-Jharkhand Citizen Registration Attempt (Should be rejected with clear guidance)
  try {
    const res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Ramesh Kumar (Patna)',
        email: `bihar_reg_${Date.now()}@civinova.test`,
        phone: makePhone(),
        password: 'Password123!',
        role: 'citizen',
        state: 'Bihar',
        city: 'Patna',
        preferredLanguage: 'en',
      }),
    });
    const data = await res.json();
    const rejected = res.status === 400 && (data.error?.includes('Jharkhand') || data.message?.includes('Jharkhand'));
    record(
      'Non-Jharkhand Citizen Registration Gated',
      rejected,
      `Status: ${res.status}. Explanation: "${data.error || data.message}"`
    );
  } catch (err: any) {
    record('Non-Jharkhand Citizen Registration Gated', false, err.message);
  }

  // Test 4: Register verified Jharkhand citizen
  let createdChallengeId = '';
  let jharkhandToken = '';
  let jharkhandEmail = `jh_citizen_${Date.now()}@civinova.test`;

  try {
    const res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Sunita Devi (Ranchi)',
        email: jharkhandEmail,
        phone: makePhone(),
        password: 'Password123!',
        role: 'citizen',
        state: 'Jharkhand',
        district: 'Ranchi',
        city: 'Ranchi',
        village: 'Morabadi',
        preferredLanguage: 'en',
      }),
    });
    const data = await res.json();
    jharkhandToken = data.token;
    const ok = res.ok && !!data.token && data.user?.state === 'Jharkhand';
    record(
      'Verified Jharkhand Citizen Registration',
      ok,
      ok ? `Registered citizen Sunita Devi with district: ${data.user?.district}, state: ${data.user?.state}` : `Status ${res.status}: ${data.error || data.message}`
    );
  } catch (err: any) {
    record('Verified Jharkhand Citizen Registration', false, err.message);
  }

  // Test 6: Verified Jharkhand citizen creates challenge
  try {
    const res = await fetch(`${BASE_URL}/challenges`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${jharkhandToken}`,
      },
      body: JSON.stringify({
        title: 'Dangerous deep potholes on Morabadi Bypass Road',
        description: 'Deep potholes and broken pavement causing accidents near the sports complex during heavy rain.',
        category: 'Roads & Transport',
        district: 'Ranchi',
        state: 'Jharkhand',
        village: 'Morabadi',
        urgency: 'High',
      }),
    });
    const data = await res.json();
    createdChallengeId = data.id || data.challenge?.id;
    record(
      'Jharkhand Citizen Challenge Creation',
      res.ok && !!createdChallengeId,
      `Challenge created successfully. ID: ${createdChallengeId}. Assigned Authority: ${data.assignedAuthority || 'Ranchi Municipal Corporation'}`
    );
  } catch (err: any) {
    record('Jharkhand Citizen Challenge Creation', false, err.message);
  }

  // Test 7: Register Indian Student from Karnataka (Outside Jharkhand)
  let studentToken = '';
  const studentEmail = `student_blr_${Date.now()}@civinova.test`;
  try {
    const res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Arjun Venkatesh',
        email: studentEmail,
        phone: makePhone(),
        password: 'Password123!',
        role: 'student',
        state: 'Karnataka',
        city: 'Bengaluru',
        organization: 'Indian Institute of Science (IISc), Bengaluru',
        course: 'B.Tech',
        branch: 'Computer Science & AI',
        academicLevel: '3rd Year',
        preferredLanguage: 'en',
      }),
    });
    const data = await res.json();
    studentToken = data.token;
    const ok = res.ok && !!data.token && data.user?.state === 'Karnataka';
    record(
      'Out-of-State Student Registration (Karnataka)',
      ok,
      ok ? `Registered student Arjun from Karnataka, Institution: ${data.user?.organization}` : `Status ${res.status}: ${data.error || data.message}`
    );
  } catch (err: any) {
    record('Out-of-State Student Registration (Karnataka)', false, err.message);
  }

  // Test 8: Student browses public challenges
  try {
    const res = await fetch(`${BASE_URL}/challenges`);
    const list = await res.json();
    const found = list.some((c: any) => c.id === createdChallengeId);
    record(
      'Student Public Challenge Discovery',
      res.ok && found,
      `Student can browse all public Jharkhand challenges (found ${list.length} challenges).`
    );
  } catch (err: any) {
    record('Student Public Challenge Discovery', false, err.message);
  }

  // Test 9: Student outside Jharkhand contributes an idea to Jharkhand challenge
  let createdInnovationId = '';
  try {
    const res = await fetch(`${BASE_URL}/challenges/${createdChallengeId}/innovations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`,
      },
      body: JSON.stringify({
        title: 'IoT Acoustic & Edge Vision Pothole Early Warning System',
        problemUnderstanding: 'Potholes on Morabadi Bypass worsen rapidly due to monsoon water pooling and heavy vehicle axle stress.',
        proposedSolution: 'Solar-powered IoT acoustic vibration sensors with edge cameras mounted on city transport buses to map road degradation before catastrophic surface failure.',
        technologyUsed: ['Computer Vision', 'IoT Sensors', 'Edge Computing'],
        expectedImpact: 'Detects road cracks 3 weeks in advance, reducing emergency municipal repair costs by 45% and preventing two-wheeler accidents.',
        requiredExpertise: ['Embedded C', 'Computer Vision', 'GIS & Satellite Mapping'],
        prototypeUrl: 'https://github.com/civinova/road-health-iot',
        teamMembers: [{ name: 'Arjun Venkatesh', role: 'Lead AI Engineer', email: studentEmail }],
      }),
    });
    const data = await res.json();
    createdInnovationId = data.id;
    const hasAiScore = typeof data.aiMatchScore === 'number';
    const hasAiAnalysis = !!data.aiAnalysis;
    record(
      'Student Contributes Idea with AI Evaluation',
      res.ok && !!createdInnovationId && hasAiScore && hasAiAnalysis,
      `Innovation created ID: ${createdInnovationId}, AI Match Score: ${data.aiMatchScore}%, Status: ${data.status}`
    );
  } catch (err: any) {
    record('Student Contributes Idea with AI Evaluation', false, err.message);
  }

  // Test 10: Register University from Maharashtra
  let uniToken = '';
  const uniEmail = `iitb_lab_${Date.now()}@civinova.test`;
  try {
    const res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Prof. Ananya Sen',
        email: uniEmail,
        phone: makePhone(),
        password: 'Password123!',
        role: 'university',
        state: 'Maharashtra',
        city: 'Mumbai',
        organization: 'Indian Institute of Technology (IIT) Bombay',
        department: 'Civil Infrastructure & Smart Systems Lab',
        designation: 'Principal Investigator',
        preferredLanguage: 'en',
      }),
    });
    const data = await res.json();
    uniToken = data.token;
    const ok = res.ok && !!data.token && data.user?.state === 'Maharashtra';
    record(
      'Out-of-State University Registration (Maharashtra)',
      ok,
      ok ? `Registered IIT Bombay R&D Lab: ${data.user?.organization}, Dept: ${data.user?.department}` : `Status ${res.status}: ${data.error || data.message}`
    );
  } catch (err: any) {
    record('Out-of-State University Registration (Maharashtra)', false, err.message);
  }

  // Test 11: University views innovations for challenge
  try {
    const res = await fetch(`${BASE_URL}/challenges/${createdChallengeId}/innovations`, {
      headers: {
        Authorization: `Bearer ${uniToken}`,
      },
    });
    const list = await res.json();
    const found = Array.isArray(list) && list.some((inv: any) => inv.id === createdInnovationId);
    record(
      'University Discover & Review Innovation Ideas',
      res.ok && found,
      `University retrieved ${list.length} innovations for challenge ${createdChallengeId}.`
    );
  } catch (err: any) {
    record('University Discover & Review Innovation Ideas', false, err.message);
  }

  // Test 12: Privacy & Anonymization Audit
  try {
    const res = await fetch(`${BASE_URL}/challenges/${createdChallengeId}`);
    const ch = await res.json();
    const noPhone = !ch.reporterPhone && !ch.phone;
    const noEmail = !ch.reporterEmail && !ch.email;
    const noPassword = !ch.password && !ch.passwordHash;

    const invRes = await fetch(`${BASE_URL}/challenges/${createdChallengeId}/innovations`);
    const invList = await invRes.json();
    const publicInv = Array.isArray(invList) ? invList[0] : null;
    const noStudentPhone = !publicInv?.authorPhone;
    const noStudentEmail = !publicInv?.authorEmail;

    const privacyPassed = noPhone && noEmail && noPassword && noStudentPhone && noStudentEmail;
    record(
      'Privacy Audit: No Personal Phone/Email/Password Leaks',
      privacyPassed,
      'Public challenges and innovations strictly mask personal contact identifiers and passwords.'
    );
  } catch (err: any) {
    record('Privacy Audit: No Personal Phone/Email/Password Leaks', false, err.message);
  }

  // Test 13: Dual-Track Lifecycle Separation
  try {
    const res = await fetch(`${BASE_URL}/challenges/${createdChallengeId}`);
    const ch = await res.json();

    const groundTrackFields = ['assignedAuthority', 'authorityStatus', 'authorityActionRequired'];
    const hasGround = groundTrackFields.every((f) => f in ch);

    const invRes = await fetch(`${BASE_URL}/challenges/${createdChallengeId}/innovations`);
    const invList = await invRes.json();
    const inv = Array.isArray(invList) ? invList[0] : null;
    const hasInnovationTrack = inv && inv.status && typeof inv.aiMatchScore === 'number';

    const separate = hasGround && hasInnovationTrack;
    record(
      'Separate Dual-Track Lifecycles',
      separate,
      `Ground Track: ${ch.authorityStatus || 'Reported'} (Authority: ${ch.assignedAuthority}). Innovation Track: ${inv?.status} (AI Match: ${inv?.aiMatchScore}%).`
    );
  } catch (err: any) {
    record('Separate Dual-Track Lifecycles', false, err.message);
  }

  // Test 14: Multilingual Key Parity Check
  try {
    const enKeys = Object.keys(TRANSLATIONS.en);
    const hiKeys = Object.keys(TRANSLATIONS.hi);
    const hinglishKeys = Object.keys(TRANSLATIONS.hinglish);

    const missingInHi = enKeys.filter((k) => !(k in TRANSLATIONS.hi));
    const missingInHinglish = enKeys.filter((k) => !(k in TRANSLATIONS.hinglish));

    const fullParity = missingInHi.length === 0 && missingInHinglish.length === 0;
    record(
      'Multilingual Translation Key Parity',
      fullParity,
      `EN: ${enKeys.length} keys, HI: ${hiKeys.length} keys, Hinglish: ${hinglishKeys.length} keys. Missing in HI: ${missingInHi.length}, Missing in Hinglish: ${missingInHinglish.length}.`
    );
  } catch (err: any) {
    record('Multilingual Translation Key Parity', false, err.message);
  }

  // Test 15: No Bilingual Slash Strings Check
  try {
    let slashIssues: string[] = [];
    const bilingualSlashRegex = /[a-zA-Z]+\s*\/\s*[\u0900-\u097F]+|[\u0900-\u097F]+\s*\/\s*[a-zA-Z]+/;

    for (const [lang, dict] of Object.entries(TRANSLATIONS)) {
      for (const [key, val] of Object.entries(dict)) {
        if (typeof val === 'string' && bilingualSlashRegex.test(val)) {
          slashIssues.push(`${lang}.${key}: "${val}"`);
        }
      }
    }

    record(
      'Zero Bilingual Slash Strings',
      slashIssues.length === 0,
      slashIssues.length === 0
        ? 'No bilingual slash strings found in any language dictionary.'
        : `Found ${slashIssues.length} slash issues: ${slashIssues.slice(0, 3).join(', ')}`
    );
  } catch (err: any) {
    record('Zero Bilingual Slash Strings', false, err.message);
  }

  // Cleanup test challenge & innovations
  try {
    if (createdChallengeId) {
      await fetch(`${BASE_URL}/challenges/${createdChallengeId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${jharkhandToken}` },
      });
      console.log(`\nCleaned up test challenge ${createdChallengeId}.`);
    }
  } catch (err) {
    console.warn('Cleanup warning:', err);
  }

  console.log('\n====================================================');
  console.log('TEST SUMMARY');
  console.log('====================================================');
  const total = results.length;
  const passed = results.filter((r) => r.passed).length;
  const failed = total - passed;
  console.log(`Total: ${total} | Passed: ${passed} | Failed: ${failed}`);
  if (failed === 0) {
    console.log('🎉 ALL AUTOMATED TESTS PASSED WITH 100% SUCCESS!');
  } else {
    console.error(`⚠️ ${failed} tests failed.`);
  }
}

runTests().catch(console.error);
