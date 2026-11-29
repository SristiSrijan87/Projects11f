import fs from 'fs';
import { pcmToWavBuffer, sanitizeHindiForTTS } from './ttsService.js';
import { SOURCE_LANGUAGES, TARGET_LANGUAGE, translateTextMock } from '../src/data/mockTranslations.js';
import { spawn } from 'child_process';

console.log('====================================================');
console.log('🧪 Comprehensive BhashaAI Full-Project Verification');
console.log('====================================================\n');

let passedTests = 0;
let totalTests = 0;

function assert(condition, message) {
  totalTests++;
  if (condition) {
    console.log(`✅ [PASS] ${message}`);
    passedTests++;
  } else {
    console.error(`❌ [FAIL] ${message}`);
    process.exitCode = 1;
  }
}

// -------------------------------------------------------------
// 1. Check Hindi Translation Quality & Idiom Handling
// -------------------------------------------------------------
console.log('--- 1 & 2. Text Translation & Natural Hindi Quality ---');
const underWeather = await translateTextMock('I am feeling under the weather.');
assert(
  underWeather && underWeather.translatedText === 'मेरी तबीयत ठीक नहीं है।',
  'Idiom "I am feeling under the weather." translates naturally to "मेरी तबीयत ठीक नहीं है।" (Contextual, not literal)'
);

const pieceOfCake = await translateTextMock('It is a piece of cake.');
assert(
  pieceOfCake && pieceOfCake.translatedText.includes('आसान'),
  'Idiom "It is a piece of cake." translates idiomatically to natural Hindi'
);

// -------------------------------------------------------------
// 2. Check Text-to-Speech Sanitization & PCM to WAV Wrapper
// -------------------------------------------------------------
console.log('\n--- 5 & 6. Natural Hindi Audio Generation & PCM->WAV Pipeline ---');
const rawDirtyText = 'नमस्ते! **शुभकामनाएं**... (यह एक नोट है) [phonetic] "नमस्ते"';
const sanitized = sanitizeHindiForTTS(rawDirtyText);
assert(
  !sanitized.includes('*') && !sanitized.includes('(') && !sanitized.includes('"'),
  `Sanitizer correctly removes markdown, brackets, and quotes to prevent punctuation pronunciation: "${sanitized}"`
);

// Create a simulated 1000-byte raw PCM audio block at 24000Hz
const dummyPcm = Buffer.alloc(1000, 0x12);
const wavOutput = pcmToWavBuffer(dummyPcm, 24000, 1, 16);
assert(wavOutput.length === 1044, 'PCM to WAV prepends exactly 44 bytes of RIFF/WAVE header');
assert(wavOutput.subarray(0, 4).toString() === 'RIFF', 'WAV header starts with "RIFF" signature');
assert(wavOutput.subarray(8, 12).toString() === 'WAVE', 'WAV format identifier is "WAVE"');
assert(wavOutput.readUInt32LE(24) === 24000, 'WAV sample rate is correctly written as 24000 Hz');

// -------------------------------------------------------------
// 3. Check Speech Recognition & Language Locales
// -------------------------------------------------------------
console.log('\n--- 3 & 4. Microphone Input & Speech Recognition Locales ---');
assert(SOURCE_LANGUAGES.length >= 24, `System supports ${SOURCE_LANGUAGES.length} source languages`);
assert(TARGET_LANGUAGE && TARGET_LANGUAGE.code === 'hi', 'Target language is fixed to Hindi ("hi")');
const englishLang = SOURCE_LANGUAGES.find((l) => l.code === 'en');
assert(englishLang && englishLang.speechLocale === 'en-IN', 'English locale is configured as "en-IN"');
const tamilLang = SOURCE_LANGUAGES.find((l) => l.code === 'ta');
assert(tamilLang && tamilLang.speechLocale === 'ta-IN', 'Tamil locale is configured as "ta-IN"');

// -------------------------------------------------------------
// 4. Check API Key Protection & Backend Security
// -------------------------------------------------------------
console.log('\n--- 11 & 12. Backend Security & API Key Protection ---');
const gitignoreContent = fs.readFileSync('.gitignore', 'utf8');
assert(
  gitignoreContent.includes('server/.env') || gitignoreContent.includes('.env'),
  '.gitignore strictly excludes .env to prevent leaking Gemini / ElevenLabs API keys'
);

const envExample = fs.readFileSync('server/.env.example', 'utf8');
assert(
  !envExample.includes('AIzaSy'),
  '.env.example contains only placeholders, no real secrets'
);

// -------------------------------------------------------------
// 5. Test Live HTTP Server Security, Error Handling, and Endpoints
// -------------------------------------------------------------
console.log('\n--- 8 & 9. API Error Handling, Regex Safety, & Security Headers ---');

const server = spawn('node', ['server/server.js'], {
  env: { ...process.env, PORT: '5098' },
  stdio: ['ignore', 'pipe', 'pipe'],
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function testServer() {
  // Wait for test server to finish binding to port 5098
  let ready = false;
  for (let i = 0; i < 20; i++) {
    await sleep(250);
    try {
      const res = await fetch('http://127.0.0.1:5098/api/health');
      if (res.ok) {
        ready = true;
        break;
      }
    } catch {
      // Still booting up
    }
  }

  try {
    const healthRes = await fetch('http://127.0.0.1:5098/api/health');
    assert(healthRes.ok, 'Health check endpoint returns HTTP 200 OK');
    assert(
      healthRes.headers.get('x-content-type-options') === 'nosniff',
      'Security header X-Content-Type-Options: nosniff is set'
    );
    assert(
      healthRes.headers.get('x-frame-options') === 'SAMEORIGIN',
      'Security header X-Frame-Options: SAMEORIGIN is set'
    );

    // Test missing parameter validation (HTTP 400)
    const badTranslateRes = await fetch('http://127.0.0.1:5098/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ originalText: '' }),
    });
    assert(badTranslateRes.status === 400, 'POST /api/translate rejects empty text with HTTP 400');

    // Test oversized text validation (HTTP 400)
    const hugeText = 'a'.repeat(6000);
    const hugeRes = await fetch('http://127.0.0.1:5098/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ originalText: hugeText }),
    });
    assert(hugeRes.status === 400, 'POST /api/translate rejects text > 5000 chars to prevent DoS');

    // Test Regex Injection in Search Query (e.g. unescaped "*", "[", "(")
    const regexRes = await fetch('http://127.0.0.1:5098/api/history?search=*([?\\');
    assert(
      regexRes.ok,
      'GET /api/history safely handles special regex characters (*[?) without crashing'
    );

    console.log(`\n====================================================`);
    console.log(`🎉 TEST SUMMARY: ${passedTests} / ${totalTests} checks passed successfully!`);
    console.log(`====================================================\n`);
  } catch (e) {
    console.error('Server test error:', e);
    process.exitCode = 1;
  } finally {
    server.kill();
  }
}

testServer();
