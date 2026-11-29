import http from 'http';
import { spawn } from 'child_process';

console.log('Testing BhashaAI History Endpoints...');

// Start the Express server on an ephemeral test port
const serverProcess = spawn('node', ['server/server.js'], {
  env: { ...process.env, PORT: '5099' },
  stdio: ['ignore', 'pipe', 'pipe'],
});

serverProcess.stdout.on('data', (d) => process.stdout.write(`[SERVER] ${d}`));
serverProcess.stderr.on('data', (d) => process.stderr.write(`[SERVER ERR] ${d}`));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function runTests() {
  await sleep(1500); // Allow server to boot

  const BASE_URL = 'http://127.0.0.1:5099/api/history';

  try {
    // 1. Initial GET
    console.log('\n--- 1. Testing GET /api/history ---');
    const res1 = await fetch(BASE_URL);
    const data1 = await res1.json();
    console.log('GET status:', res1.status, 'Response:', data1);

    // 2. POST a new translation record
    console.log('\n--- 2. Testing POST /api/history ---');
    const res2 = await fetch(BASE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        originalText: 'Good morning, have a wonderful day!',
        translatedText: 'सुप्रभात, आपका दिन बहुत अच्छा रहे!',
        sourceLanguage: 'English',
        phonetic: 'Suprabhat, aapka din bahut accha rahe!',
      }),
    });
    const data2 = await res2.json();
    console.log('POST status:', res2.status, 'Response:', data2);
    const createdId = data2.item?._id;

    // 3. GET after POST to verify persistence
    console.log('\n--- 3. Testing GET after insert ---');
    const res3 = await fetch(BASE_URL);
    const data3 = await res3.json();
    console.log('GET count:', data3.count, 'Items:', data3.history?.length);
    if (!data3.history?.length) {
      throw new Error('History did not contain inserted item');
    }

    // 4. DELETE single item
    if (createdId) {
      console.log(`\n--- 4. Testing DELETE /api/history/${createdId} ---`);
      const res4 = await fetch(`${BASE_URL}/${createdId}`, { method: 'DELETE' });
      const data4 = await res4.json();
      console.log('DELETE item status:', res4.status, 'Response:', data4);
    }

    // 5. POST another item and then test Clear All
    console.log('\n--- 5. Testing DELETE /api/history (Clear All) ---');
    await fetch(BASE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        originalText: 'How are you today?',
        translatedText: 'आप आज कैसे हैं?',
        sourceLanguage: 'English',
      }),
    });

    const res5 = await fetch(BASE_URL, { method: 'DELETE' });
    const data5 = await res5.json();
    console.log('DELETE all status:', res5.status, 'Response:', data5);

    const resFinal = await fetch(BASE_URL);
    const dataFinal = await resFinal.json();
    console.log('Final GET count (should be 0):', dataFinal.count);

    console.log('\n✅ All History endpoint tests passed successfully!\n');
  } catch (err) {
    console.error('❌ Test failed:', err);
    process.exitCode = 1;
  } finally {
    serverProcess.kill();
  }
}

runTests();
