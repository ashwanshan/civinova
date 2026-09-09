import dotenv from 'dotenv';
dotenv.config();

const BASE_URL = process.env.AUDIT_BASE_URL || 'http://localhost:3001/api';

async function testCors() {
  console.log('====================================================');
  console.log('CIVINOVA CORS & MOBILE ACCESS VERIFICATION');
  console.log(`Target Base URL: ${BASE_URL}`);
  console.log('====================================================\n');

  let passed = 0;
  let total = 0;

  function assert(condition: boolean, testName: string, details: string) {
    total++;
    if (condition) {
      passed++;
      console.log(`✅ PASS: ${testName} - ${details}`);
    } else {
      console.error(`❌ FAIL: ${testName} - ${details}`);
    }
  }

  const phoneOrigin = 'http://13.60.31.87';
  const localhostOrigin = 'http://localhost:5173';
  const lanOrigin = 'http://192.168.1.100:5173';
  const evilOrigin = 'http://evil-attacker.com';

  const timestamp = Date.now();
  const testEmail = `cors_test_${timestamp}@testcivinova.org`;
  const testPhone = '9' + Math.floor(100000000 + Math.random() * 900000000).toString();
  const testPass = 'CORS_Valid_Pass@2026';
  let token = '';

  try {
    // 1. GET /api/challenges with phone public-IP origin
    const getRes = await fetch(`${BASE_URL}/challenges`, {
      headers: {
        Origin: phoneOrigin,
      },
    });
    const getData = await getRes.json();
    const getCorsHeader = getRes.headers.get('access-control-allow-origin');
    assert(
      getRes.ok && getCorsHeader === phoneOrigin && Array.isArray(getData),
      'GET /api/challenges from Phone Origin',
      `Status: ${getRes.status}, Access-Control-Allow-Origin: "${getCorsHeader}"`
    );

    // 2. Preflight OPTIONS /api/auth/login with phone public-IP origin
    const preflightRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'OPTIONS',
      headers: {
        Origin: phoneOrigin,
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'Content-Type, Authorization',
      },
    });
    const preflightCors = preflightRes.headers.get('access-control-allow-origin');
    assert(
      preflightRes.status === 204 && preflightCors === phoneOrigin,
      'OPTIONS Preflight /api/auth/login from Phone Origin',
      `Status: ${preflightRes.status}, Access-Control-Allow-Origin: "${preflightCors}"`
    );

    // 3. POST /api/auth/register with phone public-IP origin
    const regRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: phoneOrigin,
      },
      body: JSON.stringify({
        fullName: 'Mobile Test Student',
        email: testEmail,
        phone: testPhone,
        password: testPass,
        role: 'student',
        state: 'Karnataka',
        city: 'Bengaluru',
        organization: 'Indian Institute of Science (IISc) Bangalore',
        course: 'B.Tech',
        branch: 'Computer Science',
        academicLevel: 'Undergraduate',
        preferredLanguage: 'en',
      }),
    });
    const regData = await regRes.json();
    const regCors = regRes.headers.get('access-control-allow-origin');
    assert(
      regRes.ok && regData.user && regCors === phoneOrigin,
      'POST /api/auth/register from Phone Origin',
      `Registered user "${regData.user?.fullName}" with phone origin.`
    );

    // 4. POST /api/auth/login with phone public-IP origin
    const loginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: phoneOrigin,
      },
      body: JSON.stringify({
        emailOrPhone: testEmail,
        password: testPass,
        role: 'student',
      }),
    });
    const loginData = await loginRes.json();
    token = loginData.token;
    const loginCors = loginRes.headers.get('access-control-allow-origin');
    assert(
      loginRes.ok && Boolean(token) && loginCors === phoneOrigin,
      'POST /api/auth/login from Phone Origin',
      `Authenticated successfully. JWT received. Access-Control-Allow-Origin: "${loginCors}"`
    );

    // 5. GET /api/auth/me with Bearer JWT and phone public-IP origin
    const meRes = await fetch(`${BASE_URL}/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Origin: phoneOrigin,
      },
    });
    const meData = await meRes.json();
    const meCors = meRes.headers.get('access-control-allow-origin');
    assert(
      meRes.ok && meData.user?.email === testEmail && meCors === phoneOrigin,
      'GET /api/auth/me with JWT from Phone Origin',
      `User session validated for ${meData.user?.email}, role: ${meData.user?.role}`
    );

    // 6. Verify Localhost origin still works
    const localRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'OPTIONS',
      headers: {
        Origin: localhostOrigin,
        'Access-Control-Request-Method': 'POST',
      },
    });
    const localCors = localRes.headers.get('access-control-allow-origin');
    assert(
      localRes.status === 204 && localCors === localhostOrigin,
      'CORS: Localhost Development Origin Supported',
      `Status: ${localRes.status}, Access-Control-Allow-Origin: "${localCors}"`
    );

    // 7. Verify Private LAN IP origin works (WiFi testing on phone)
    const lanRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'OPTIONS',
      headers: {
        Origin: lanOrigin,
        'Access-Control-Request-Method': 'POST',
      },
    });
    const lanCors = lanRes.headers.get('access-control-allow-origin');
    assert(
      lanRes.status === 204 && lanCors === lanOrigin,
      'CORS: Mobile Private LAN IP Supported',
      `Status: ${lanRes.status}, Access-Control-Allow-Origin: "${lanCors}"`
    );

    // 8. Verify Unauthorized origin is strictly rejected
    const evilRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'OPTIONS',
      headers: {
        Origin: evilOrigin,
        'Access-Control-Request-Method': 'POST',
      },
    });
    const evilCors = evilRes.headers.get('access-control-allow-origin');
    assert(
      evilRes.status === 403 && !evilCors,
      'CORS Security: Unauthorized Origin Rejected',
      `Status: ${evilRes.status} Forbidden. Access-Control-Allow-Origin strictly omitted.`
    );

  } catch (err: any) {
    console.error('CORS Verification Exception:', err);
  } finally {
    // Cleanup temporary test account
    try {
      if (token) {
        await fetch(`${BASE_URL}/auth/account`, {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`,
            Origin: phoneOrigin,
          },
        });
        console.log('🧹 Cleaned up temporary CORS test account.');
      }
    } catch {}
  }

  console.log('\n====================================================');
  console.log(`CORS VERIFICATION SUMMARY: ${passed}/${total} Passed (${Math.round((passed / total) * 100)}%)`);
  console.log('====================================================');

  if (passed !== total) {
    process.exit(1);
  }
}

testCors();
