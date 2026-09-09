/**
 * CiviNova AI Sahayak Runtime Network Flow Verification
 * Tests the exact client-side POST /api/ai/chat flow against the running server.
 */

const API_BASE = 'http://localhost:3001/api';

interface Turn {
  role: 'user' | 'model';
  parts: { text: string }[];
}

interface ChatResponse {
  reply: string;
  detectedLanguage: 'hi' | 'hinglish' | 'en';
  action?: { label: string; view?: string; problemId?: string };
  intent?: string;
  category?: string;
  district?: string;
  village?: string;
}

async function sendChatMessage(
  message: string,
  history: Turn[] = [],
  context: any = {}
): Promise<{ status: number; body: ChatResponse }> {
  const url = `${API_BASE}/ai/chat`;
  const reqPayload = {
    message,
    history,
    context,
  };

  console.log(`\n======================================================`);
  console.log(`📡 [OUTGOING REQUEST] POST ${url}`);
  console.log(`   Message: "${message}"`);
  console.log(`   History Turns: ${history.length}`);
  console.log(`   Context Language: ${context?.contextLanguage || 'none'}`);
  console.log(`======================================================`);

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(reqPayload),
  });

  const resJson: ChatResponse = await res.json();

  console.log(`📥 [INCOMING RESPONSE] HTTP ${res.status}`);
  console.log(`   Reply: "${resJson.reply}"`);
  console.log(`   Detected Language: ${resJson.detectedLanguage}`);
  console.log(`   Intent: ${resJson.intent}`);
  console.log(`   Category: ${resJson.category || 'none'}`);
  console.log(`   Action: ${resJson.action ? JSON.stringify(resJson.action) : 'none'}`);

  return { status: res.status, body: resJson };
}

async function run() {
  console.log('🚀 STARTING REAL RUNTIME NETWORK FLOW VERIFICATION...\n');

  let passed = 0;
  let failed = 0;

  function check(condition: boolean, title: string, details?: string) {
    if (condition) {
      console.log(`  ✅ [PASS] ${title}`);
      passed++;
    } else {
      console.error(`  ❌ [FAIL] ${title} - ${details || ''}`);
      failed++;
    }
  }

  // TEST 1: User says "hello"
  console.log('\n--- TEST 1: User says "hello" ---');
  const t1 = await sendChatMessage('hello', []);
  check(t1.status === 200, 'HTTP 200 OK');
  check(
    t1.body.reply.toLowerCase().includes('hello') || t1.body.reply.toLowerCase().includes('help'),
    'Natural short greeting returned'
  );
  check(!t1.body.reply.includes('Main CiviNova Master AI hoon'), 'No platform intro dumped');
  check(!t1.body.action, 'No distracting action button on simple greeting');

  // TEST 2: User says "road kharab hai"
  console.log('\n--- TEST 2: User says "road kharab hai" ---');
  const t2 = await sendChatMessage('road kharab hai', [], { contextLanguage: 'hinglish' });
  check(t2.status === 200, 'HTTP 200 OK');
  check(t2.body.detectedLanguage === 'hinglish', 'Detected language is Hinglish');
  check(
    /district|village|ward|area|kahan|kis/i.test(t2.body.reply),
    'Asks follow-up question for missing location'
  );
  check(!t2.body.reply.includes('Main CiviNova Master AI hoon'), 'No platform intro dumped');

  // TEST 3: User says "speak in english"
  console.log('\n--- TEST 3: User says "speak in english" ---');
  const historyT3: Turn[] = [
    { role: 'user', parts: [{ text: 'road kharab hai' }] },
    { role: 'model', parts: [{ text: t2.body.reply }] },
  ];
  const t3 = await sendChatMessage('speak in english', historyT3, { contextLanguage: 'hinglish' });
  check(t3.status === 200, 'HTTP 200 OK');
  check(t3.body.detectedLanguage === 'en', 'Switched to English');
  check(
    t3.body.reply.toLowerCase().includes('english') &&
      (t3.body.reply.toLowerCase().includes('reply') || t3.body.reply.toLowerCase().includes('sure') || t3.body.reply.toLowerCase().includes('help')),
    'Short English acknowledgement'
  );
  check(!t3.body.reply.includes('Main CiviNova'), 'No generic dump on language switch');

  // TEST 3b: User follows up in English: "there is a pothole near my village"
  console.log('\n--- TEST 3b: User follows up with English complaint ---');
  const historyT3b: Turn[] = [
    ...historyT3,
    { role: 'user', parts: [{ text: 'speak in english' }] },
    { role: 'model', parts: [{ text: t3.body.reply }] },
  ];
  const t3b = await sendChatMessage('there is a pothole near my village', historyT3b, { contextLanguage: 'en' });
  check(t3b.status === 200, 'HTTP 200 OK');
  check(t3b.body.detectedLanguage === 'en', 'Maintains English in subsequent turn');
  check(
    /district|village|ward|area|location|which/i.test(t3b.body.reply),
    'Naturally asks for missing location details in English'
  );

  // TEST 4: User says "मेरे गांव की सड़क खराब है" (Devanagari Hindi)
  console.log('\n--- TEST 4: User says "मेरे गांव की सड़क खराब है" ---');
  const t4 = await sendChatMessage('मेरे गांव की सड़क खराब है', []);
  check(t4.status === 200, 'HTTP 200 OK');
  check(t4.body.detectedLanguage === 'hi', 'Detected language is Hindi (hi)');
  check(/[\u0900-\u097F]/.test(t4.body.reply), 'Responds in pure Devanagari Hindi');
  check(/जिले|गाँव|वार्ड|क्षेत्र/i.test(t4.body.reply), 'Asks for location in Devanagari Hindi');

  // TEST 5: User says "mere gaon ki sadak kharab hai" (Roman Hinglish)
  console.log('\n--- TEST 5: User says "mere gaon ki sadak kharab hai" ---');
  const t5 = await sendChatMessage('mere gaon ki sadak kharab hai', []);
  check(t5.status === 200, 'HTTP 200 OK');
  check(t5.body.detectedLanguage === 'hinglish', 'Detected language is Hinglish');
  check(!/[\u0900-\u097F]/.test(t5.body.reply), 'Responds in Roman alphabet (no Devanagari)');
  check(/district|village|ward|area|kis|samasya/i.test(t5.body.reply), 'Asks for location in Hinglish');

  // TEST 6: User says "I want to build an AI system to detect potholes" (Innovation/R&D Track)
  console.log('\n--- TEST 6: User says "I want to build an AI system to detect potholes" ---');
  const t6 = await sendChatMessage('I want to build an AI system to detect potholes', []);
  check(t6.status === 200, 'HTTP 200 OK');
  check(t6.body.intent === 'innovation_idea', 'Identified as Innovation/R&D proposal');
  check(
    /innovation|research|proposal|prototype|r&d|university|collaborat/i.test(t6.body.reply),
    'Directs to Innovation / University research track'
  );
  check(
    t6.body.action?.view === 'innovations',
    'Provides action to navigate to innovations view'
  );

  console.log(`\n======================================================`);
  console.log(`TOTAL REAL RUNTIME TESTS: ${passed} PASSED | ${failed} FAILED`);
  console.log(`======================================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
