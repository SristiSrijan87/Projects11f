/**
 * sarvamService.js - Sarvam AI Bulbul Neural Text-to-Speech
 *
 * Uses the official Sarvam AI REST API with the 'bulbul:v4-flash' model
 * to generate ultra-realistic Indian Hindi speech with native inflection and accents.
 *
 * Official Endpoint: POST https://api.sarvam.ai/text-to-speech
 * Recommended Model: bulbul:v4-flash
 * Official Speaker Personas for Hindi: ishita_enhi_companion, shubh_enhi_ads, simran_hi_narration
 */

import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { sanitizeHindiForTTS } from './ttsUtils.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, '.env');

// Default model & speaker persona for Sarvam Bulbul
export const DEFAULT_SARVAM_MODEL = 'bulbul:v4-flash';
export const DEFAULT_SARVAM_SPEAKER = 'ishita_enhi_companion';

/**
 * Synthesizes Hindi text into speech using Sarvam Bulbul.
 *
 * @param {string} hindiText - The Hindi text to convert to audio.
 * @param {object} options - Optional overrides (speaker, model, apiKey).
 * @returns {Promise<{ audioBase64: string, mimeType: string, language: string, voice: string, provider: string, model: string }>}
 */
export async function generateSarvamSpeech(hindiText, options = {}) {
  dotenv.config({ path: envPath, override: true });
  const apiKey = typeof options.apiKey !== 'undefined' ? options.apiKey : process.env.SARVAM_API_KEY;
  const model = options.model || process.env.SARVAM_MODEL || DEFAULT_SARVAM_MODEL;
  const speaker = options.speaker || process.env.SARVAM_SPEAKER || DEFAULT_SARVAM_SPEAKER;

  // 1. Verify API Key
  if (!apiKey || apiKey === 'YOUR_SARVAM_KEY_HERE' || apiKey.trim() === '') {
    const keyError = new Error(
      'Sarvam AI API key is not configured. Please add SARVAM_API_KEY to server/.env'
    );
    keyError.statusCode = 400;
    keyError.provider = 'sarvam';
    keyError.setupHelp = 'Get your Sarvam AI API key from: https://www.sarvam.ai/ (Dashboard -> API Keys)';
    throw keyError;
  }

  // 2. Sanitize Hindi Text
  const sanitizedText = sanitizeHindiForTTS(hindiText);
  if (!sanitizedText) {
    const textError = new Error('Hindi text is empty or invalid after sanitization.');
    textError.statusCode = 400;
    throw textError;
  }

  if (sanitizedText.length > 2500) {
    const lengthError = new Error('Text exceeds the maximum Sarvam limit of 2,500 characters.');
    lengthError.statusCode = 400;
    throw lengthError;
  }

  const endpoint = 'https://api.sarvam.ai/text-to-speech';

  // 3. Construct payload adhering to the official Sarvam Bulbul v4-flash contract
  const requestPayload = {
    inputs: [sanitizedText],
    target_language_code: 'hi-IN',
    model: model,
    speaker: speaker,
    pace: 1.0,
    speech_sample_rate: 24000,
    enable_preprocessing: true,
  };

  // 4. Send request to Sarvam AI REST API
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'api-subscription-key': apiKey.trim(),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(requestPayload),
  });

  // 5. Handle API Errors
  if (!response.ok) {
    let errorDetails = '';
    try {
      const errJson = await response.json();
      errorDetails = errJson.detail || errJson.message || JSON.stringify(errJson);
    } catch {
      errorDetails = await response.text();
    }

    const apiError = new Error(`Sarvam Bulbul API Error (${response.status}): ${errorDetails}`);
    apiError.statusCode = response.status;
    apiError.provider = 'sarvam';
    throw apiError;
  }

  const data = await response.json();

  // 6. Validate returned audio payload
  const audioBase64 = Array.isArray(data.audios) && data.audios[0] ? data.audios[0] : null;

  if (!audioBase64) {
    throw new Error('Sarvam API succeeded but returned no audio in the "audios" array.');
  }

  return {
    audioBase64,
    mimeType: 'audio/wav',
    language: 'hi-IN',
    voice: `Sarvam Bulbul (${speaker})`,
    provider: 'Sarvam Bulbul',
    model: model,
  };
}
