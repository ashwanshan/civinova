import dotenv from 'dotenv';
dotenv.config();
import { Database } from '../../backend/database/db';
import { hashPassword, verifyPassword } from '../../backend/auth/auth';

async function runTests() {
  console.log('🚀 Starting Comprehensive CiviNova Multi-Role Authentication & Profile Tests...');
  await Database.initDb();

  const timestamp = Date.now();

  // 1. Citizen Registration & Login
  console.log('\n--- 1. Testing Citizen Registration & Login ---');
  const citizenEmail = `citizen_${timestamp}@testcivinova.org`;
  const citizenPhone = `98765${Math.floor(10000 + Math.random() * 90000)}`;
  const citizenPass = 'CitizenPass@123';

  const citizenHash = await hashPassword(citizenPass);
  const citizenUser = await Database.createUser(
    {
      email: citizenEmail,
      phone: citizenPhone,
      emailOrPhone: citizenEmail,
      role: 'citizen',
      name: 'Aarav Sharma',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
      preferredLanguage: 'en',
    },
    citizenHash
  );

  console.log(`✅ Citizen registered successfully: id=${citizenUser.id}, role=${citizenUser.role}, name=${citizenUser.name}`);
  if (citizenUser.role !== 'citizen') throw new Error('Role mismatch for citizen');

  // Verify finding by email and phone
  const citizenFoundByEmail = await Database.findUserWithPassword(citizenEmail);
  if (!citizenFoundByEmail) throw new Error('Citizen not found by email');
  const citizenEmailPassMatch = await verifyPassword(citizenPass, citizenFoundByEmail.passwordHash);
  if (!citizenEmailPassMatch) throw new Error('Citizen password verification failed for email');

  const citizenFoundByPhone = await Database.findUserWithPassword(citizenPhone);
  if (!citizenFoundByPhone) throw new Error('Citizen not found by phone');
  const citizenPhonePassMatch = await verifyPassword(citizenPass, citizenFoundByPhone.passwordHash);
  if (!citizenPhonePassMatch) throw new Error('Citizen password verification failed for phone');
  console.log('✅ Citizen can log in via both Email and Phone Number with hashed password');

  // 2. Student Registration & Profile Verification
  console.log('\n--- 2. Testing Student Registration & Profile ---');
  const studentEmail = `student_${timestamp}@testcivinova.org`;
  const studentPhone = `98764${Math.floor(10000 + Math.random() * 90000)}`;
  const studentPass = 'StudentPass@123';

  const studentHash = await hashPassword(studentPass);
  const studentUser = await Database.createUser(
    {
      email: studentEmail,
      phone: studentPhone,
      emailOrPhone: studentEmail,
      role: 'student',
      name: 'Priya Verma',
      organization: 'BIT Mesra', // University / College
      department: 'Civil Engineering', // Department
      course: 'B.Tech',
      branch: 'Structural Engineering',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
      preferredLanguage: 'hi',
    },
    studentHash
  );

  console.log(`✅ Student registered: id=${studentUser.id}, role=${studentUser.role}, org=${studentUser.organization}, course=${studentUser.course}, branch=${studentUser.branch}`);
  if (studentUser.course !== 'B.Tech' || studentUser.branch !== 'Structural Engineering') {
    throw new Error('Student course/branch was not saved correctly');
  }

  // 3. University / Research Lab Registration
  console.log('\n--- 3. Testing University / Research Lab Registration ---');
  const univEmail = `research_${timestamp}@bitmesra.edu`;
  const univPhone = `98763${Math.floor(10000 + Math.random() * 90000)}`;
  const univPass = 'UnivPass@123';

  const univHash = await hashPassword(univPass);
  const univUser = await Database.createUser(
    {
      email: univEmail,
      phone: univPhone,
      emailOrPhone: univEmail,
      role: 'university',
      name: 'Dr. Anand Raman', // Contact Person
      organization: 'BIT Mesra Innovation Hub', // Institution Name
      department: 'Robotics & Civil AI Lab', // Lab / Department
      designation: 'Principal Investigator & Faculty Mentor',
      preferredLanguage: 'en',
    },
    univHash
  );

  console.log(`✅ University registered: id=${univUser.id}, role=${univUser.role}, institution=${univUser.organization}, lab=${univUser.department}`);
  if (univUser.organization !== 'BIT Mesra Innovation Hub' || univUser.department !== 'Robotics & Civil AI Lab') {
    throw new Error('University institution/department was not saved correctly');
  }

  // 4. Government / Authority Registration
  console.log('\n--- 4. Testing Government / Authority Registration ---');
  const govtEmail = `officer_${timestamp}@ranchi.gov.in`;
  const govtPhone = `98762${Math.floor(10000 + Math.random() * 90000)}`;
  const govtPass = 'GovtPass@123';

  const govtHash = await hashPassword(govtPass);
  const govtUser = await Database.createUser(
    {
      email: govtEmail,
      phone: govtPhone,
      emailOrPhone: govtEmail,
      role: 'government',
      name: 'Shri Rajesh Kumar', // Officer Name
      organization: 'Ranchi Municipal Corporation (RMC)',
      department: 'Urban Water & Drainage Division', // Department
      designation: 'Executive Engineer', // Designation
      preferredLanguage: 'hinglish',
    },
    govtHash
  );

  console.log(`✅ Government registered: id=${govtUser.id}, role=${govtUser.role}, dept=${govtUser.department}, designation=${govtUser.designation}`);
  if (govtUser.department !== 'Urban Water & Drainage Division' || govtUser.designation !== 'Executive Engineer') {
    throw new Error('Government department/designation was not saved correctly');
  }

  // 5. Industry / CSR Partner Registration
  console.log('\n--- 5. Testing Industry / CSR Partner Registration ---');
  const indEmail = `csr_${timestamp}@tatasteel.com`;
  const indPhone = `98761${Math.floor(10000 + Math.random() * 90000)}`;
  const indPass = 'IndustryPass@123';

  const indHash = await hashPassword(indPass);
  const indUser = await Database.createUser(
    {
      email: indEmail,
      phone: indPhone,
      emailOrPhone: indEmail,
      role: 'industry',
      name: 'Sunita Mehra', // Contact Person
      organization: 'Tata Steel CSR Foundation', // Organization Name
      department: 'Rural Innovation & Sustainability',
      designation: 'Head of CSR Initiatives', // Designation
      preferredLanguage: 'en',
    },
    indHash
  );

  console.log(`✅ Industry partner registered: id=${indUser.id}, role=${indUser.role}, org=${indUser.organization}, designation=${indUser.designation}`);
  if (indUser.organization !== 'Tata Steel CSR Foundation' || indUser.designation !== 'Head of CSR Initiatives') {
    throw new Error('Industry organization/designation was not saved correctly');
  }

  // 6. Profile Updates & Persistence
  console.log('\n--- 6. Testing Profile Updates & Persistence ---');
  const updatedStudent = await Database.updateUserProfile(studentUser.id, {
    name: 'Priya Verma (Honors)',
    course: 'M.Tech',
    branch: 'Advanced Structural Engineering',
    preferred_language: 'hinglish'
  });

  console.log(`✅ Student profile updated: name=${updatedStudent.name}, course=${updatedStudent.course}, branch=${updatedStudent.branch}`);
  if (updatedStudent.course !== 'M.Tech' || updatedStudent.branch !== 'Advanced Structural Engineering') {
    throw new Error('Updated profile fields not reflected in database');
  }

  // Verify reload from database
  const reloadedStudent = await Database.findUserById(studentUser.id);
  if (!reloadedStudent || reloadedStudent.course !== 'M.Tech') {
    throw new Error('Reloaded user does not match updated profile');
  }
  console.log('✅ Persistent update confirmed in Supabase PostgreSQL');

  // 7. Password Change & Verification
  console.log('\n--- 7. Testing Password Change Flow ---');
  const newCitizenPass = 'NewCitizenPass@456';
  const newCitizenHash = await hashPassword(newCitizenPass);
  await Database.updateUserPassword(citizenUser.id, newCitizenHash);

  const reloadedCitizen = await Database.findUserWithPassword(citizenEmail);
  if (!reloadedCitizen) throw new Error('Citizen not found after password update');

  const oldPassMatch = await verifyPassword(citizenPass, reloadedCitizen.passwordHash);
  if (oldPassMatch) throw new Error('Old password should NOT match after update');

  const newPassMatch = await verifyPassword(newCitizenPass, reloadedCitizen.passwordHash);
  if (!newPassMatch) throw new Error('New password failed to authenticate');
  console.log('✅ Password successfully changed; old password rejected, new password verified');

  // 8. Forgot Password Flow
  console.log('\n--- 8. Testing Forgot Password Flow ---');
  const resetToken = '789012';
  const resetExpires = new Date(Date.now() + 15 * 60 * 1000);
  await Database.setResetPasswordToken(citizenEmail, resetToken, resetExpires);

  const citizenForReset = await Database.findUserByResetToken(resetToken);
  if (!citizenForReset || citizenForReset.email !== citizenEmail) {
    throw new Error('Failed to find user by reset token');
  }

  const forgotNewPass = 'ForgotNewPass@789';
  const forgotNewHash = await hashPassword(forgotNewPass);
  await Database.updateUserPassword(citizenForReset.id, forgotNewHash);
  await Database.clearResetPasswordToken(citizenForReset.id);

  const clearedTokenCheck = await Database.findUserByResetToken(resetToken);
  if (clearedTokenCheck) throw new Error('Reset token was not cleared after use');

  const afterForgotUser = await Database.findUserWithPassword(citizenEmail);
  const forgotPassMatch = await verifyPassword(forgotNewPass, afterForgotUser!.passwordHash);
  if (!forgotPassMatch) throw new Error('Password reset via forgot password failed to match');
  console.log('✅ Forgot password token verified, password updated, and single-use token cleared');

  // 9. Public Privacy Check
  console.log('\n--- 9. Testing Public Challenge Privacy Sanitization ---');
  const publicChallenges = await Database.getChallenges();
  if (publicChallenges.length > 0) {
    for (const c of publicChallenges.slice(0, 5)) {
      if (c.postedBy && c.postedBy.toLowerCase().includes('@')) {
        throw new Error(`Email leaked in public challenge postedBy: ${c.postedBy}`);
      }
      if (c.postedByPhone) {
        throw new Error(`Phone leaked in public challenge postedByPhone: ${c.postedByPhone}`);
      }
    }
    console.log(`✅ Verified ${Math.min(5, publicChallenges.length)} public challenges: reporter remains anonymous / Community Member without email/phone leaks`);
  }

  console.log('\n🎉 ALL 9 MULTI-ROLE AUTHENTICATION & PROFILE TESTS PASSED PERFECTLY!\n');
}

runTests().then(() => {
  process.exit(0);
}).catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
