/**
 * CiviNova AI Sahayak Chatbot Behavior & Language Mirroring Audit Suite
 *
 * Verifies:
 * 1. Strict Language Mirroring:
 *    - English input -> English reply
 *    - Hindi (Devanagari) input -> Hindi reply (Devanagari)
 *    - Hinglish input -> Hinglish reply (Roman script)
 *    - Explicit language switches ("speak in english", "hindi me bolo", "Hinglish me batao")
 * 2. Follow User's Actual Intent:
 *    - Zero generic platform intro dumps ("Main CiviNova Master AI hoon...")
 *    - Concise, direct answers
 * 3. Civic Problem Understanding across categories (Roads, Water, Agriculture, Schools, Colleges, Waste)
 * 4. Dual-Track Intent (Ground Authority civic issue vs Innovation/R&D proposal)
 * 5. Conversation Memory (Retains language preference across multi-turn dialogue)
 * 6. Natural Follow-Up (Asks 1-2 concise location questions if missing)
 * 7. Security & Business Rules (Jharkhand residency restriction remains enforced)
 */

import { AiService } from '../../backend/ai/aiService';

const API_BASE = 'http://localhost:3001/api';

let passed = 0;
let failed = 0;

function assert(condition: boolean, testName: string, detail?: string) {
  if (condition) {
    console.log(`  ✅ [PASS] ${testName}`);
    passed++;
  } else {
    console.error(`  ❌ [FAIL] ${testName} - ${detail || 'Assertion failed'}`);
    failed++;
  }
}

async function runChatbotAudit() {
  console.log('\n======================================================');
  console.log('🤖 CIVINOVA AI SAHAYAK CONVERSATION & BEHAVIOR AUDIT');
  console.log('======================================================\n');

  // --- SECTION 1: STRICT LANGUAGE MIRRORING ---
  console.log('📋 Test Suite 1: Strict Language Mirroring & Explicit Switching');

  // Test 1.1: English message
  {
    const res = await AiService.chat('There is no proper drainage in my area.');
    assert(
      res.detectedLanguage === 'en',
      'Detects English language correctly',
      `Got detectedLanguage: ${res.detectedLanguage}`
    );
    assert(
      !/[\u0900-\u097F]/.test(res.reply),
      'English input yields English reply (no Devanagari)',
      `Got reply: ${res.reply}`
    );
    assert(
      !res.reply.toLowerCase().includes('main civinova master ai hoon'),
      'English input does not dump generic Hindi intro',
      `Got reply: ${res.reply}`
    );
  }

  // Test 1.2: Hindi (Devanagari) message
  {
    const res = await AiService.chat('मेरे गांव में सड़क खराब है');
    assert(
      res.detectedLanguage === 'hi',
      'Detects Hindi Devanagari correctly',
      `Got detectedLanguage: ${res.detectedLanguage}`
    );
    assert(
      /[\u0900-\u097F]/.test(res.reply),
      'Hindi input yields Devanagari reply',
      `Got reply: ${res.reply}`
    );
  }

  // Test 1.3: Hinglish message
  {
    const res = await AiService.chat('mere gaon me road kharab hai');
    assert(
      res.detectedLanguage === 'hinglish',
      'Detects Hinglish correctly',
      `Got detectedLanguage: ${res.detectedLanguage}`
    );
    assert(
      !/[\u0900-\u097F]/.test(res.reply),
      'Hinglish input yields Roman Hinglish (not Devanagari)',
      `Got reply: ${res.reply}`
    );
    assert(
      /gaon|sadak|district|samasya|paas|area|kharab/i.test(res.reply),
      'Hinglish reply contains natural conversational Roman Hindi',
      `Got reply: ${res.reply}`
    );
  }

  // Test 1.4: Explicit switch to English: "speak in english"
  {
    const res = await AiService.chat('speak in english');
    assert(
      res.detectedLanguage === 'en',
      'Recognizes explicit English switch',
      `Got detectedLanguage: ${res.detectedLanguage}`
    );
    assert(
      res.reply.toLowerCase().includes('english') &&
        (res.reply.toLowerCase().includes('reply in english') || res.reply.toLowerCase().includes('how can i help')),
      'Explicit English switch immediately acknowledges without dumping platform FAQ',
      `Got reply: ${res.reply}`
    );
    assert(
      !res.reply.toLowerCase().includes('main civinova'),
      'No generic platform dump on "speak in english"',
      `Got reply: ${res.reply}`
    );
  }

  // Test 1.5: Explicit switch to Hindi: "hindi me bolo"
  {
    const res = await AiService.chat('hindi me bolo');
    assert(
      res.detectedLanguage === 'hi',
      'Recognizes explicit Hindi switch',
      `Got detectedLanguage: ${res.detectedLanguage}`
    );
    assert(
      /[\u0900-\u097F]/.test(res.reply),
      'Explicit Hindi switch replies in pure Devanagari',
      `Got reply: ${res.reply}`
    );
  }

  // Test 1.6: Explicit switch to Hinglish: "Hinglish me batao"
  {
    const res = await AiService.chat('Hinglish me batao');
    assert(
      res.detectedLanguage === 'hinglish',
      'Recognizes explicit Hinglish switch',
      `Got detectedLanguage: ${res.detectedLanguage}`
    );
    assert(
      !/[\u0900-\u097F]/.test(res.reply) && /hinglish|baat|madad/i.test(res.reply),
      'Explicit Hinglish switch replies in Roman Hinglish',
      `Got reply: ${res.reply}`
    );
  }

  // --- SECTION 2: CONVERSATION MEMORY & NO REPEATED INTRO ---
  console.log('\n📋 Test Suite 2: Conversation Memory & Intent Adherence');

  // Test 2.1: Subsequent message maintains language preference
  {
    const history = [
      { role: 'user' as const, parts: [{ text: 'speak in english' }] },
      {
        role: 'model' as const,
        parts: [{ text: "Sure. I'll reply in English from now on. How can I help you?" }],
      },
    ];

    // User follows up with short problem without explicit language marker
    const res = await AiService.chat(
      'Our street lights have stopped working for 2 weeks',
      history,
      { contextLanguage: 'en' }
    );
    assert(
      res.detectedLanguage === 'en',
      'Retains English language memory in multi-turn conversation',
      `Got detectedLanguage: ${res.detectedLanguage}`
    );
    assert(
      !/[\u0900-\u097F]/.test(res.reply),
      'Maintains English reply throughout conversation',
      `Got reply: ${res.reply}`
    );
    assert(
      !res.reply.includes('Main CiviNova Master AI hoon'),
      'Does not repeat introduction on subsequent turns',
      `Got reply: ${res.reply}`
    );
  }

  // --- SECTION 3: CIVIC PROBLEM UNDERSTANDING WITHOUT FORCED CATEGORIES ---
  console.log('\n📋 Test Suite 3: Natural Civic Problem Understanding Across Categories');

  // Test 3.1: Roads & Transport
  {
    const res = await AiService.chat('hamare school ke paas road bahut kharab hai');
    assert(
      res.intent === 'civic_problem',
      'Classifies broken school road as civic_problem',
      `Got intent: ${res.intent}`
    );
    assert(
      res.category?.toLowerCase().includes('road') || res.category?.toLowerCase().includes('transport'),
      'Automatically identifies Roads & Transport category without user selecting it',
      `Got category: ${res.category}`
    );
    assert(
      /district|village|area|gaon|kahan|kis/i.test(res.reply),
      'Asks follow-up question for missing district/location naturally',
      `Got reply: ${res.reply}`
    );
  }

  // Test 3.2: Water & Sanitation
  {
    const res = await AiService.chat('mere gaon me pani nhi aa raha');
    assert(
      res.intent === 'civic_problem',
      'Understands drinking water shortage as civic_problem',
      `Got intent: ${res.intent}`
    );
    assert(
      res.category?.toLowerCase().includes('water') || res.category?.toLowerCase().includes('sanitation'),
      'Automatically identifies Water & Sanitation category',
      `Got category: ${res.category}`
    );
  }

  // Test 3.3: Agriculture & Irrigation
  {
    const res = await AiService.chat('farmers ko irrigation ki dikkat hai canal dry ho gayi hai');
    assert(
      res.intent === 'civic_problem',
      'Understands farmer canal issue as civic_problem',
      `Got intent: ${res.intent}`
    );
    assert(
      res.category?.toLowerCase().includes('agri') || res.category?.toLowerCase().includes('irrigation'),
      'Automatically identifies Agriculture & Irrigation category',
      `Got category: ${res.category}`
    );
  }

  // Test 3.4: Schools & Education
  {
    const res = await AiService.chat('Dumka primary school me classroom ki roof toot gayi hai');
    assert(
      res.intent === 'civic_problem',
      'Understands broken school roof as civic_problem',
      `Got intent: ${res.intent}`
    );
    assert(
      res.category?.toLowerCase().includes('edu') || res.category?.toLowerCase().includes('school'),
      'Automatically identifies Education/School category',
      `Got category: ${res.category}`
    );
  }

  // Test 3.5: Colleges & Digital Connectivity
  {
    const res = await AiService.chat('college me computer lab nahi hai aur internet connectivity bhi kharab hai');
    assert(
      res.intent === 'civic_problem',
      'Understands college lab shortage as civic_problem',
      `Got intent: ${res.intent}`
    );
  }

  // Test 3.6: Municipal Services & Waste Management
  {
    const res = await AiService.chat('municipality garbage nahi utha rahi aur drain overflow ho raha hai');
    assert(
      res.intent === 'civic_problem',
      'Understands garbage and drain overflow as civic_problem',
      `Got intent: ${res.intent}`
    );
    assert(
      res.category?.toLowerCase().includes('waste') ||
        res.category?.toLowerCase().includes('sanitation') ||
        res.category?.toLowerCase().includes('municipal'),
      'Identifies Waste Management or Municipal category',
      `Got category: ${res.category}`
    );
  }

  // --- SECTION 4: DUAL-TRACK INTENT (CIVIC PROBLEM vs INNOVATION/R&D) ---
  console.log('\n📋 Test Suite 4: Dual-Track Distinction (Ground Civic vs Innovation/R&D)');

  // Test 4.1: Innovation - AI detection system
  {
    const res = await AiService.chat(
      'I have an AI-based system that can detect potholes using mobile cameras and alert municipal authorities.'
    );
    assert(
      res.intent === 'innovation_idea',
      'Identifies technical solution as innovation_idea track',
      `Got intent: ${res.intent}`
    );
    assert(
      res.reply.toLowerCase().includes('innovation') ||
        res.reply.toLowerCase().includes('research') ||
        res.reply.toLowerCase().includes('proposal') ||
        res.reply.toLowerCase().includes('solution') ||
        res.reply.toLowerCase().includes('hub') ||
        res.reply.toLowerCase().includes('university'),
      'Guides user toward Innovation/R&D portal and research collaboration',
      `Got reply: ${res.reply}`
    );
  }

  // Test 4.2: Innovation - Low-cost irrigation system
  {
    const res = await AiService.chat(
      'I want to build a low-cost IoT irrigation system prototype for Jharkhand farmers.'
    );
    assert(
      res.intent === 'innovation_idea',
      'Identifies IoT prototype as innovation_idea track',
      `Got intent: ${res.intent}`
    );
  }

  // --- SECTION 5: MULTI-TURN LOCATION DRILL-DOWN ---
  console.log('\n📋 Test Suite 5: Multi-Turn Conversation & Location Drill-Down');

  {
    // Step 1: User reports problem without location
    const step1 = await AiService.chat('hamare school ke paas road bahut kharab hai');
    assert(
      /district|area|gaon|kahan/i.test(step1.reply),
      'Step 1 asks for district/village location',
      `Got reply: ${step1.reply}`
    );

    // Step 2: User provides location
    const history = [
      { role: 'user' as const, parts: [{ text: 'hamare school ke paas road bahut kharab hai' }] },
      { role: 'model' as const, parts: [{ text: step1.reply }] },
    ];
    const step2 = await AiService.chat('Ranchi district, Kanke village', history, {
      contextLanguage: 'hinglish',
    });
    assert(
      step2.detectedLanguage === 'hinglish',
      'Step 2 maintains Hinglish conversation',
      `Got detectedLanguage: ${step2.detectedLanguage}`
    );
    assert(
      step2.district?.toLowerCase().includes('ranchi') || step2.reply.toLowerCase().includes('ranchi'),
      'Step 2 registers Ranchi district from context',
      `District: ${step2.district}, Reply: ${step2.reply}`
    );
  }

  // --- SECTION 6: API ENDPOINT LIVE VERIFICATION ---
  console.log('\n📋 Test Suite 6: Live /api/ai/chat Endpoint Verification');

  try {
    const apiRes = await fetch(`${API_BASE}/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'speak in english',
      }),
    });
    const data = await apiRes.json();
    assert(apiRes.ok, 'HTTP 200 OK from /api/ai/chat', `Status: ${apiRes.status}`);
    assert(data.detectedLanguage === 'en', 'API returns detectedLanguage: en');
    assert(
      data.reply.includes('English'),
      'API reply acknowledges English preference without dump',
      `Reply: ${data.reply}`
    );
  } catch (err: any) {
    assert(false, 'Live API endpoint check', err.message);
  }

  // --- SECTION 7: SECURITY & JHARKHAND RESTRICTION VERIFICATION ---
  console.log('\n📋 Test Suite 7: Security & Jharkhand Reporting Restrictions');

  // Verify that submitting a challenge outside Jharkhand is rejected by server
  try {
    const invalidReportRes = await fetch(`${API_BASE}/challenges`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Broken road in Mumbai',
        description: 'Road outside station is broken',
        state: 'Maharashtra', // Non-Jharkhand
        district: 'Mumbai',
        category: 'Roads & Transport',
      }),
    });

    // Should reject unauthorized (401) or non-Jharkhand (403)
    assert(
      invalidReportRes.status === 401 || invalidReportRes.status === 403 || invalidReportRes.status === 400,
      'Server blocks unauthorized or non-Jharkhand civic submissions (HTTP 401/403/400)',
      `Status: ${invalidReportRes.status}`
    );
  } catch (err: any) {
    assert(false, 'Server security check', err.message);
  }

  console.log('\n======================================================');
  console.log(`AUDIT RESULTS: ${passed} PASSED | ${failed} FAILED`);
  console.log('======================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runChatbotAudit().catch((err) => {
  console.error('Fatal error during chatbot audit:', err);
  process.exit(1);
});
