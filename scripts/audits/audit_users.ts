import dotenv from 'dotenv';
dotenv.config();

const API_BASE = 'http://localhost:3001/api';

async function main() {
  const loginRes = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      emailOrPhone: 'admin@civinova.org',
      password: 'Password123!',
    }),
  });
  const loginData = await loginRes.json();
  if (!loginRes.ok) {
    console.error('Admin login failed:', loginData);
    return;
  }
  console.log('Admin logged in:', loginData.user?.name);
  const token = loginData.token;

  const usersRes = await fetch(`${API_BASE}/admin/users`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const users = await usersRes.json();
  console.log(`Total users in DB: ${users.length}`);
  for (let i = 0; i < users.length; i++) {
    const u = users[i];
    console.log(`[${i+1}] ${u.email} | ${u.full_name || u.name} | Role: ${u.role} | is_active: ${u.is_active ?? (u.status === 'active')} | Approval: ${u.approval_status || u.approvalStatus}`);
  }
}

main().catch(console.error);
