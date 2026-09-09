import dotenv from 'dotenv';
import { Database } from '../../backend/database/db';
import { hashPassword, verifyPassword } from '../../backend/auth/auth';

dotenv.config();

const API_BASE = 'http://localhost:3001/api';

async function runLifecycleTests() {
  console.log('🚀 Starting CiviNova Production User Account & Profile Lifecycle Test...\n');
  await Database.initDb();

  const testEmail = `ashwani.test.${Date.now()}@jharkhand-civic.org`;
  const initialPassword = 'SecurePassword123!';
  const updatedPassword = 'NewSecretPassword456!';
  const resetPasswordVal = 'ResetPasswordFinal789!';

  let token = '';
  let userId = '';

  // 1. REGISTER NEW CITIZEN
  console.log('1. Testing User Registration (/api/auth/register)...');
  const regRes = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Ashwani Kumar',
      emailOrPhone: testEmail,
      email: testEmail,
      phone: '9835100000',
      password: initialPassword,
      confirmPassword: initialPassword,
      preferredLanguage: 'hi',
      district: 'Ranchi',
    }),
  });

  const regData = await regRes.json();
  if (regRes.status !== 201 || !regData.token) {
    throw new Error(`Registration failed (${regRes.status}): ${JSON.stringify(regData)}`);
  }
  token = regData.token;
  userId = regData.user.id;
  console.log(`✅ Registered user ${userId} (${regData.user.name}) successfully.`);

  // 2. VERIFY PASSWORD SECURITY IN DATABASE (Never stored in plaintext)
  console.log('\n2. Verifying Password Hashing in Supabase Database...');
  const userWithPass = await Database.findUserWithPassword(testEmail);
  if (!userWithPass || !userWithPass.passwordHash) {
    throw new Error('User was not found in Supabase database with passwordHash!');
  }
  if (userWithPass.passwordHash === initialPassword) {
    throw new Error('CRITICAL SECURITY ERROR: Password stored in plaintext!');
  }
  if (!verifyPassword(initialPassword, userWithPass.passwordHash)) {
    throw new Error('Password hash verification failed!');
  }
  console.log(`✅ Salted scrypt password hash verified in Supabase: ${userWithPass.passwordHash.slice(0, 25)}...`);

  // 3. TEST LOGIN WITH REGISTERED CREDENTIALS
  console.log('\n3. Testing Login with Registered Credentials (/api/auth/login)...');
  const loginRes = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      emailOrPhone: testEmail,
      password: initialPassword,
    }),
  });
  const loginData = await loginRes.json();
  if (!loginRes.ok || !loginData.token) {
    throw new Error(`Login failed: ${JSON.stringify(loginData)}`);
  }
  console.log('✅ Login succeeded with matching credentials.');

  // 3.1 TEST LOGIN WITH WRONG PASSWORD
  console.log('\n3.1 Testing Login with Incorrect Password...');
  const wrongPassRes = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      emailOrPhone: testEmail,
      password: 'WrongPassword999!',
    }),
  });
  if (wrongPassRes.status !== 401) {
    throw new Error(`Expected 401 for wrong password, got: ${wrongPassRes.status}`);
  }
  console.log('✅ Incorrect password properly rejected with 401 Unauthorized.');

  // 4. TEST TOKEN VALIDATION & ME ENDPOINT
  console.log('\n4. Testing /api/auth/me Rehydration...');
  const meRes = await fetch(`${API_BASE}/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const meData = await meRes.json();
  if (!meRes.ok || meData.user.id !== userId) {
    throw new Error(`Auth me failed: ${JSON.stringify(meData)}`);
  }
  console.log(`✅ Session rehydrated: ${meData.user.name} (${meData.user.role}), Submitted: ${meData.user.challengesSubmittedCount}, Supported: ${meData.user.challengesSupportedCount}`);

  // 5. TEST EDIT PROFILE
  console.log('\n5. Testing Profile Update (/api/auth/profile)...');
  const updateRes = await fetch(`${API_BASE}/auth/profile`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      fullName: 'Ashwani Kumar Mahto',
      phone: '9835199999',
      district: 'Ramgarh',
      preferredLanguage: 'hinglish',
    }),
  });
  const updateData = await updateRes.json();
  if (!updateRes.ok || updateData.user.name !== 'Ashwani Kumar Mahto') {
    throw new Error(`Profile update failed: ${JSON.stringify(updateData)}`);
  }
  console.log('✅ Profile updated permanently in Supabase.');

  // 6. TEST CHANGE PASSWORD
  console.log('\n6. Testing Change Password (/api/auth/change-password)...');
  const changePassRes = await fetch(`${API_BASE}/auth/change-password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      currentPassword: initialPassword,
      newPassword: updatedPassword,
      confirmNewPassword: updatedPassword,
    }),
  });
  const changePassData = await changePassRes.json();
  if (!changePassRes.ok || !changePassData.success) {
    throw new Error(`Change password failed: ${JSON.stringify(changePassData)}`);
  }
  console.log('✅ Password successfully changed.');

  // 6.1 VERIFY OLD PASSWORD NO LONGER WORKS
  console.log('\n6.1 Verifying Old Password Fails...');
  const oldLoginRes = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      emailOrPhone: testEmail,
      password: initialPassword,
    }),
  });
  if (oldLoginRes.status !== 401) {
    throw new Error(`Old password should fail with 401, got: ${oldLoginRes.status}`);
  }
  console.log('✅ Old password rejected with 401.');

  // 6.2 VERIFY NEW PASSWORD WORKS
  console.log('\n6.2 Verifying New Password Works...');
  const newLoginRes = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      emailOrPhone: testEmail,
      password: updatedPassword,
    }),
  });
  const newLoginData = await newLoginRes.json();
  if (!newLoginRes.ok || !newLoginData.token) {
    throw new Error(`Login with new password failed: ${JSON.stringify(newLoginData)}`);
  }
  token = newLoginData.token;
  console.log('✅ Successfully signed in with new password.');

  // 7. TEST FORGOT PASSWORD & RESET PASSWORD FLOW
  console.log('\n7. Testing Forgot Password Flow (/api/auth/forgot-password)...');
  const forgotRes = await fetch(`${API_BASE}/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ emailOrPhone: testEmail }),
  });
  const forgotData = await forgotRes.json();
  if (!forgotRes.ok || !forgotData.resetCode) {
    throw new Error(`Forgot password failed: ${JSON.stringify(forgotData)}`);
  }
  console.log(`✅ Reset token issued: ${forgotData.resetCode}`);

  console.log('\n7.1 Resetting Password with Reset Token (/api/auth/reset-password)...');
  const resetRes = await fetch(`${API_BASE}/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token: forgotData.resetCode,
      newPassword: resetPasswordVal,
      confirmNewPassword: resetPasswordVal,
    }),
  });
  const resetData = await resetRes.json();
  if (!resetRes.ok || !resetData.success) {
    throw new Error(`Reset password failed: ${JSON.stringify(resetData)}`);
  }
  console.log('✅ Password reset successful.');

  // 7.2 VERIFY LOGIN WITH RESET PASSWORD
  const resetLoginRes = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      emailOrPhone: testEmail,
      password: resetPasswordVal,
    }),
  });
  const resetLoginData = await resetLoginRes.json();
  if (!resetLoginRes.ok || !resetLoginData.token) {
    throw new Error(`Login after reset failed: ${JSON.stringify(resetLoginData)}`);
  }
  token = resetLoginData.token;
  console.log('✅ Successfully signed in with newly reset password.');

  // 8. TEST SUBMITTING CHALLENGE AS CITIZEN
  console.log('\n8. Testing Challenge Submission with Verified Session...');
  const challengeRes = await fetch(`${API_BASE}/challenges`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      title: 'Potholes on Ramgarh-Gola Road near Block Office',
      description: 'Severe deep potholes stretching 500 meters creating dangerous traffic bottlenecks during monsoon rains.',
      category: 'Roads & Transport',
      district: 'Ramgarh',
      village: 'Gola',
    }),
  });
  const challengeData = await challengeRes.json();
  if (!challengeRes.ok || !challengeData.id) {
    throw new Error(`Challenge creation failed: ${JSON.stringify(challengeData)}`);
  }
  const challengeId = challengeData.id;
  console.log(`✅ Challenge created in Supabase: ${challengeId} (Dual-track assigned: ${challengeData.assignedAuthority} + ${challengeData.assignedUniversity})`);

  // 9. TEST MY CHALLENGES
  console.log('\n9. Testing My Challenges History (/api/user/my-challenges)...');
  const myChalRes = await fetch(`${API_BASE}/user/my-challenges`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const myChalData = await myChalRes.json();
  if (!myChalRes.ok || !myChalData.some((c: any) => c.id === challengeId)) {
    throw new Error('Created challenge not found in my-challenges history!');
  }
  console.log(`✅ Found ${myChalData.length} challenge(s) authored by this citizen.`);

  // 10. TEST SUPPORTING A CHALLENGE
  console.log('\n10. Testing Challenge Support Toggle (/api/challenges/:id/support)...');
  const supportRes = await fetch(`${API_BASE}/challenges/${challengeId}/support`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  const supportData = await supportRes.json();
  if (!supportRes.ok || supportData.isSupportedByMe !== true) {
    throw new Error(`Support toggle failed: ${JSON.stringify(supportData)}`);
  }
  console.log(`✅ Challenge ${challengeId} supported. Supporters: ${supportData.supporters}`);

  // 11. TEST SUPPORTED CHALLENGES
  console.log('\n11. Testing Supported Challenges History (/api/user/supported-challenges)...');
  const suppHistRes = await fetch(`${API_BASE}/user/supported-challenges`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const suppHistData = await suppHistRes.json();
  if (!suppHistRes.ok || !suppHistData.some((c: any) => c.id === challengeId)) {
    throw new Error('Supported challenge not found in supported-challenges history!');
  }
  console.log(`✅ Found ${suppHistData.length} challenge(s) supported by this citizen.`);

  // 12. TEST CITIZEN RBAC RESTRICTION (Cannot update authority status)
  console.log('\n12. Testing RBAC: Citizen Forbidden from Admin Action...');
  const rbacRes = await fetch(`${API_BASE}/challenges/${challengeId}/authority-status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ status: 'Resolved' }),
  });
  if (rbacRes.status !== 403) {
    throw new Error(`Citizen should be 403 Forbidden from updating authority status, got: ${rbacRes.status}`);
  }
  console.log('✅ Citizen RBAC strictly protected (403 Forbidden).');

  // 13. TEST ACCOUNT DELETION (WITH CIVIC DATA ANONYMIZATION)
  console.log('\n13. Testing Account Deletion with Password Confirmation...');
  const delRes = await fetch(`${API_BASE}/auth/account`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ password: resetPasswordVal }),
  });
  const delData = await delRes.json();
  if (!delRes.ok || !delData.success) {
    throw new Error(`Account deletion failed: ${JSON.stringify(delData)}`);
  }
  console.log('✅ Account deleted successfully.');

  // 13.1 VERIFY USER IS GONE FROM DB
  const verifyDeleted = await Database.findUserById(userId);
  if (verifyDeleted) {
    throw new Error('Deleted user still exists in database!');
  }
  console.log('✅ User record completely removed from Supabase users table.');

  // 13.2 VERIFY CHALLENGE STILL PRESERVED ANONYMOUSLY
  const preservedChallenge = await Database.getChallengeById(challengeId);
  if (!preservedChallenge) {
    throw new Error('Public challenge was deleted! Civic data integrity failed.');
  }
  if (preservedChallenge.citizenId !== 'anonymized-citizen') {
    throw new Error(`Citizen ID should be 'anonymized-citizen', got: ${preservedChallenge.citizenId}`);
  }
  console.log(`✅ Civic integrity preserved: Challenge ${challengeId} remains intact with anonymized citizen record.`);

  console.log('\n🎉 ALL 13 LIFECYCLE & SECURITY TESTS PASSED PERFECTLY ON SUPABASE POSTGRESQL!\n');
  process.exit(0);
}

runLifecycleTests().catch((err) => {
  console.error('\n❌ Test execution failed:', err);
  process.exit(1);
});
