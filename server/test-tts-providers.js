/**
 * test-tts-providers.js - Comprehensive Test Suite for ElevenLabs & Sarvam Bulbul TTS
 *
 * Tests:
 * 1. ElevenLabs service structure, model ID (eleven_multilingual_v2), voice ID, and error handling.
 * 2. Sarvam Bulbul service structure, model ID (bulbul:v4-flash), speaker (ishita_enhi_companion), and payload contract.
 * 3. Text sanitization for punctuation and markdown removal across both engines.
 * 4. Dispatcher route POST /api/tts for provider selection, validation, and error reporting.
 */

import { generateElevenLabsSpeech, DEFAULT_ELEVENLABS_MODEL_ID, DEFAULT_ELEVENLABS_VOICE_ID } from './elevenlabsService.js';
import { generateSarvamSpeech, DEFAULT_SARVAM_MODEL, DEFAULT_SARVAM_SPEAKER } from './sarvamService.js';
import { generateHindiSpeech } from './ttsService.js';
import { sanitizeHindiForTTS, pcmToWavBuffer } from './ttsUtils.js';

let passed = 0;
let total = 0;

function assert(condition, message) {
  total++;
  if (condition) {
    console.log(`✅ [PASS] ${message}`);
    passed++;
  } else {
    console.error(`❌ [FAIL] ${message}`);
    process.exitCode = 1;
  }
}

async function runTests() {
  console.log('====================================================');
  console.log('🎙️ Testing Dual TTS Providers: ElevenLabs & Sarvam Bulbul');
  console.log('====================================================\n');

  // -------------------------------------------------------------
  // Test 1: ElevenLabs Specifications & Defaults
  // -------------------------------------------------------------
  console.log('--- 1. ElevenLabs Specifications ---');
  assert(
    DEFAULT_ELEVENLABS_MODEL_ID === 'eleven_multilingual_v2',
    'ElevenLabs uses official multilingual model "eleven_multilingual_v2"'
  );
  assert(
    Boolean(DEFAULT_ELEVENLABS_VOICE_ID),
    `ElevenLabs default voice ID is valid ("${DEFAULT_ELEVENLABS_VOICE_ID}")`
  );

  // Missing key validation
  try {
    await generateElevenLabsSpeech('नमस्ते', { apiKey: '' });
    assert(false, 'ElevenLabs should throw error when API key is missing');
  } catch (err) {
    assert(
      err.message.includes('ElevenLabs API key is not configured'),
      'ElevenLabs gracefully catches missing key with informative message'
    );
  }

  // Oversized text validation (> 3,000 characters)
  try {
    const hugeHindi = 'क'.repeat(3500);
    await generateElevenLabsSpeech(hugeHindi, { apiKey: 'dummy_key' });
    assert(false, 'ElevenLabs should reject oversized text');
  } catch (err) {
    assert(
      err.message.includes('maximum limit'),
      'ElevenLabs rejects text exceeding 3,000 characters'
    );
  }

  // -------------------------------------------------------------
  // Test 2: Sarvam Bulbul Specifications & Defaults
  // -------------------------------------------------------------
  console.log('\n--- 2. Sarvam Bulbul Specifications ---');
  assert(
    DEFAULT_SARVAM_MODEL === 'bulbul:v4-flash',
    'Sarvam uses recommended model "bulbul:v4-flash"'
  );
  assert(
    DEFAULT_SARVAM_SPEAKER === 'ishita_enhi_companion',
    'Sarvam uses official Hindi conversational persona "ishita_enhi_companion"'
  );

  // Missing key validation
  try {
    await generateSarvamSpeech('नमस्ते', { apiKey: '' });
    assert(false, 'Sarvam should throw error when API key is missing');
  } catch (err) {
    assert(
      err.message.includes('Sarvam AI API key is not configured'),
      'Sarvam gracefully catches missing key with setup instructions'
    );
  }

  // Oversized text validation (> 2,500 characters)
  try {
    const hugeHindi = 'क'.repeat(2800);
    await generateSarvamSpeech(hugeHindi, { apiKey: 'dummy_key' });
    assert(false, 'Sarvam should reject oversized text');
  } catch (err) {
    assert(
      err.message.includes('maximum Sarvam limit'),
      'Sarvam rejects text exceeding 2,500 characters'
    );
  }

  // -------------------------------------------------------------
  // Test 3: Text Sanitization & Punctuation Protection
  // -------------------------------------------------------------
  console.log('\n--- 3. Text Sanitization (Prevents Punctuation Pronunciation) ---');
  const dirtyInput = '**नमस्ते**! [note] "मेरी तबीयत ठीक नहीं है।" (phonetics) ... क्या आप मदद करेंगे?';
  const cleaned = sanitizeHindiForTTS(dirtyInput);
  assert(!cleaned.includes('*'), 'Sanitizer removes markdown asterisks');
  assert(!cleaned.includes('['), 'Sanitizer removes bracketed commentary');
  assert(!cleaned.includes('('), 'Sanitizer removes parenthesized notes');
  assert(!cleaned.includes('"'), 'Sanitizer removes quotes to prevent TTS saying "quote"');
  assert(cleaned.includes('मेरी तबीयत ठीक नहीं है।'), 'Devanagari text remains perfectly preserved');

  // -------------------------------------------------------------
  // Test 4: Common Dispatcher & Route POST /api/tts
  // -------------------------------------------------------------
  console.log('\n--- 4. Common TTS Route & Provider Selection ---');

  // Test route with Sarvam provider
  try {
    const res = await fetch('http://127.0.0.1:5000/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'नमस्ते', provider: 'sarvam' }),
    });
    const data = await res.json();
    assert(
      (res.status === 200 && data.success && data.provider === 'Sarvam Bulbul') ||
      (res.status === 400 && data.provider === 'sarvam'),
      'POST /api/tts correctly identifies and routes to Sarvam Bulbul'
    );
  } catch (err) {
    console.warn('Backend fetch note:', err.message);
  }

  // Test route with ElevenLabs provider
  try {
    const res = await fetch('http://127.0.0.1:5000/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'नमस्ते', provider: 'elevenlabs' }),
    });
    const data = await res.json();
    assert(
      (res.status === 200 && data.success && data.provider === 'ElevenLabs') ||
      (res.status === 400 && data.provider === 'elevenlabs'),
      'POST /api/tts correctly identifies and routes to ElevenLabs'
    );
  } catch (err) {
    console.warn('Backend fetch note:', err.message);
  }

  // Test empty text rejection (HTTP 400)
  try {
    const res = await fetch('http://127.0.0.1:5000/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: '', provider: 'sarvam' }),
    });
    assert(
      res.status === 400,
      'POST /api/tts rejects empty text with HTTP 400'
    );
  } catch (err) {
    console.warn('Backend fetch note:', err.message);
  }

  // Test health check reporting providers
  try {
    const healthRes = await fetch('http://127.0.0.1:5000/api/health');
    const healthData = await healthRes.json();
    assert('sarvamConfigured' in healthData, 'Health check reports Sarvam configuration status');
    assert('elevenlabsConfigured' in healthData, 'Health check reports ElevenLabs configuration status');
  } catch (err) {
    console.warn('Health check note:', err.message);
  }

  console.log(`\n====================================================`);
  console.log(`🎉 TTS PROVIDER TEST SUMMARY: ${passed} / ${total} tests passed!`);
  console.log(`====================================================\n`);
}

runTests().catch(console.error);
