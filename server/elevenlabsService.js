/**
 * elevenlabsService.js - ElevenLabs Multilingual Neural Text-to-Speech
 *
 * Uses the official ElevenLabs REST API with the 'eleven_multilingual_v2' model
 * to produce natural, human-like Hindi speech with expressive emotion and clear pronunciation.
 *
 * Official Endpoint: POST https://api.elevenlabs.io/v1/text-to-speech/{voice_id}
 * Official Multilingual Model: eleven_multilingual_v2
 */

import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { sanitizeHindiForTTS } from './ttsUtils.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, '.env');

// Default voice options for ElevenLabs Hindi speech
// EXAVITQu4vr4xnSDxMaL = Sarah (warm, confident, premade - official free-tier compatible)
// JBFqnCBsd6RMkjVDRZzb = George (warm, captivating storyteller)
// CwhRBWXzGAHq8TQ4Fs17 = Roger (laid-back, casual)
export const DEFAULT_ELEVENLABS_VOICE_ID = 'EXAVITQu4vr4xnSDxMaL';
export const DEFAULT_ELEVENLABS_MODEL_ID = 'eleven_multilingual_v2';

/**
 * Synthesizes Hindi text into speech using ElevenLabs Multilingual v2.
 *
 * @param {string} hindiText - The Hindi text to convert to audio.
 * @param {object} options - Optional overrides (voiceId, apiKey, modelId).
 * @returns {Promise<{ audioBase64: string, mimeType: string, language: string, voice: string, provider: string, model: string }>}
 */
export async function generateElevenLabsSpeech(hindiText, options = {}) {
  dotenv.config({ path: envPath, override: true });
  const apiKey = typeof options.apiKey !== 'undefined' ? options.apiKey : process.env.ELEVENLABS_API_KEY;
  const voiceId = options.voiceId || process.env.ELEVENLABS_VOICE_ID || DEFAULT_ELEVENLABS_VOICE_ID;
  const modelId = options.modelId || process.env.ELEVENLABS_MODEL_ID || DEFAULT_ELEVENLABS_MODEL_ID;

  // 1. Verify API Key
  if (!apiKey || apiKey === 'YOUR_ELEVENLABS_KEY_HERE' || apiKey.trim() === '') {
    const keyError = new Error(
      'ElevenLabs API key is not configured. Please add ELEVENLABS_API_KEY to server/.env'
    );
    keyError.statusCode = 400;
    keyError.provider = 'elevenlabs';
    keyError.setupHelp = 'Get your ElevenLabs API key from: https://elevenlabs.io/';
    throw keyError;
  }

  // 2. Sanitize Hindi Text
  const sanitizedText = sanitizeHindiForTTS(hindiText);
  if (!sanitizedText) {
    const textError = new Error('Hindi text is empty or invalid after sanitization.');
    textError.statusCode = 400;
    throw textError;
  }

  if (sanitizedText.length > 3000) {
    const lengthError = new Error('Text exceeds the maximum limit of 3,000 characters for ElevenLabs synthesis.');
    lengthError.statusCode = 400;
    throw lengthError;
  }

  const endpoint = `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`;

  // 3. Request speech synthesis from ElevenLabs API
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'xi-api-key': apiKey.trim(),
      'Content-Type': 'application/json',
      'Accept': 'audio/mpeg',
    },
    body: JSON.stringify({
      text: sanitizedText,
      model_id: modelId,
      voice_settings: {
        stability: 0.50,         // Balanced stability for natural expression
        similarity_boost: 0.80,  // High clarity and accent adherence
        style: 0.15,             // Subtle conversational emotion
        use_speaker_boost: true, // Enhanced clarity and presence
      },
    }),
  });

  // 4. Handle API Errors
  if (!response.ok) {
    let errorDetails = '';
    try {
      const errJson = await response.json();
      errorDetails = errJson.detail?.message || errJson.message || JSON.stringify(errJson);
    } catch {
      errorDetails = await response.text();
    }

    const apiError = new Error(`ElevenLabs API Error (${response.status}): ${errorDetails}`);
    apiError.statusCode = response.status;
    apiError.provider = 'elevenlabs';
    throw apiError;
  }

  // 5. Convert MP3 binary stream to Base64
  const arrayBuffer = await response.arrayBuffer();
  const audioBase64 = Buffer.from(arrayBuffer).toString('base64');

  return {
    audioBase64,
    mimeType: 'audio/mpeg',
    language: 'hi-IN',
    voice: `ElevenLabs (${voiceId})`,
    provider: 'ElevenLabs',
    model: modelId,
  };
}
