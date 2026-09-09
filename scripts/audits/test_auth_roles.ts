import dotenv from 'dotenv';
dotenv.config();

async function testAllRoles() {
  const accounts = [
    { role: 'government', email: 'govt@gmail.com' },
    { role: 'citizen', email: 'citizen@civinova.org' },
    { role: 'student', email: 'student@civinova.org' },
    { role: 'university', email: 'university@civinova.org' },
    { role: 'industry', email: 'company@civinova.org' },
    { role: 'scientist', email: 'scientist@civinova.org' }
  ];

  console.log('Testing authentication for all roles against http://localhost:3001/api/auth/login with Origin: http://localhost:5173...\n');

  let allPassed = true;
  for (const a of accounts) {
    const res = await fetch('http://localhost:3001/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Origin': 'http://localhost:5173'
      },
      body: JSON.stringify({ emailOrPhone: a.email, password: 'Password123!' })
    });

    const data = (await res.json()) as any;
    const ok = res.status === 200 && data.user?.role === a.role && Boolean(data.token);
    console.log(`[${ok ? 'PASS' : 'FAIL'}] Role: ${a.role.padEnd(10)} | Email: ${a.email.padEnd(25)} | HTTP ${res.status} | User: ${data.user?.name} | Role: ${data.user?.role}`);
    if (!ok) allPassed = false;
  }

  if (allPassed) {
    console.log('\n✅ ALL 6 USER ROLES AUTHENTICATED SUCCESSFULLY WITH VALID JWT SESSIONS.');
  } else {
    console.error('\n❌ SOME ROLES FAILED TO AUTHENTICATE.');
    process.exit(1);
  }
}

testAllRoles().catch((err) => {
  console.error(err);
  process.exit(1);
});
