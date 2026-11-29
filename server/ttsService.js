/**
 * ttsService.js - Central Text-to-Speech Coordinator for BhashaAI
 *
 * Integrates:
 * 1. Sarvam AI Bulbul (bulbul:v4-flash) - Native Indian Speech & Tone
 * 2. ElevenLabs (eleven_multilingual_v2) - Expressive Global Multilingual Voice
 * 3. Google Gemini Neural TTS - Fallback Option
 */

import { GoogleGenAI } from '@google/genai';
import { sanitizeHindiForTTS, pcmToWavBuffer } from './ttsUtils.js';
import { generateElevenLabsSpeech } from './elevenlabsService.js';
import { generateSarvamSpeech } from './sarvamService.js';

// Re-export utilities for shared access
export { sanitizeHindiForTTS, pcmToWavBuffer };
export { generateElevenLabsSpeech, generateSarvamSpeech };

/**
 * Natural Conversational Voice Style Prompt for Gemini TTS (Fallback)
 */
const HINDI_NEURAL_VOICE_INSTRUCTION = `You are an expert native Indian Hindi voice artist.
Language Code: hi-IN.

CRITICAL VOICE & CADENCE RULES:
1. NATURAL CONVERSATIONAL TONE: Speak in a warm, relaxed, everyday Indian Hindi voice. Sound like a real person talking to a friend, NOT a robotic or corporate narrator.
2. NO LITERAL PUNCTUATION: Never say punctuation marks aloud. Do NOT pronounce words like "पूर्णविराम", "comma", "dash", "quote", or "question mark". Simply pause naturally where punctuation occurs.
3. COMFORTABLE PACING: Speak at a comfortable conversational pace. Avoid rushing or speaking too fast. Allow subtle, natural breathing pauses between sentences.
4. ACCURATE PRONUNCIATION: Pronounce all Devanagari words, matras (मात्राएँ), and conjunct characters (संयुक्त अक्षर) with authentic Indian Hindi phonetics.
5. SUBTLE EMOTIONAL EXPRESSION: Preserve the emotional context of the text (empathy, friendliness, question, delight) with natural vocal inflections.
6. VERBATIM SPEECH: Read ONLY the exact sanitized Hindi text provided. Do not add introductory or closing remarks.`;

/**
 * Synthesizes Hindi speech using Google Gemini Neural TTS.
 */
export async function generateGeminiHindiSpeech(hindiText, options = {}) {
  const apiKey = options.apiKey || process.env.GEMINI_API_KEY;
  const voiceName = options.voiceName || 'Kore';
  const model = process.env.GEMINI_TTS_MODEL || process.env.GEMINI_MODEL || 'gemini-2.5-flash';

  if (!apiKey || apiKey === 'YOUR_GEMINI_API_KEY_HERE') {
    throw new Error('Gemini API key is not configured in server/.env');
  }

  const sanitizedText = sanitizeHindiForTTS(hindiText);
  if (!sanitizedText) {
    throw new Error('No valid text to synthesize.');
  }

  const aiClient = new GoogleGenAI({ apiKey });

  const prompt = `Please speak the following Hindi text in a warm, relaxed, conversational Indian voice.
Do NOT say any punctuation names (never say 'पूर्णविराम', 'comma', etc.). Just pause naturally:

"${sanitizedText}"`;

  const response = await aiClient.models.generateContent({
    model: model,
    contents: prompt,
    config: {
      systemInstruction: HINDI_NEURAL_VOICE_INSTRUCTION,
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: {
            voiceName: voiceName,
          },
        },
      },
    },
  });

  const candidate = response.candidates?.[0];
  const parts = candidate?.content?.parts || [];

  const audioPart = parts.find(
    (part) => part.inlineData && part.inlineData.mimeType && part.inlineData.mimeType.startsWith('audio/')
  );

  if (!audioPart || !audioPart.inlineData?.data) {
    const textPart = parts.find((part) => part.text);
    if (textPart) {
      throw new Error(`Gemini returned text instead of audio: ${textPart.text}`);
    }
    throw new Error('No audio stream returned from Gemini TTS model.');
  }

  const rawAudioBuffer = Buffer.from(audioPart.inlineData.data, 'base64');
  let finalAudioBase64 = audioPart.inlineData.data;
  let finalMimeType = audioPart.inlineData.mimeType || 'audio/wav';

  const isPcm = finalMimeType.toLowerCase().includes('pcm') || !rawAudioBuffer.subarray(0, 4).toString().startsWith('RIFF');
  if (isPcm) {
    const rateMatch = finalMimeType.match(/rate=(\d+)/i);
    const sampleRate = rateMatch ? parseInt(rateMatch[1], 10) : 24000;
    const wavBuffer = pcmToWavBuffer(rawAudioBuffer, sampleRate, 1, 16);
    finalAudioBase64 = wavBuffer.toString('base64');
    finalMimeType = 'audio/wav';
  }

  return {
    audioBase64: finalAudioBase64,
    mimeType: finalMimeType,
    language: 'hi-IN',
    voice: `Gemini (${voiceName})`,
    provider: 'Google Gemini Neural TTS',
  };
}

/**
 * Main Text-to-Speech Dispatcher
 * Selects between Sarvam Bulbul and ElevenLabs based on the user's provider preference.
 *
 * @param {string} hindiText - Text in Hindi to speak.
 * @param {object} options - Options including provider ('sarvam' | 'elevenlabs'), voiceId, speaker.
 * @returns {Promise<{ audioBase64: string, mimeType: string, language: string, voice: string, provider: string }>}
 */
export async function generateHindiSpeech(hindiText, options = {}) {
  if (!hindiText || !hindiText.trim()) {
    const err = new Error('Hindi text is required for audio synthesis.');
    err.statusCode = 400;
    throw err;
  }

  const provider = (options.provider || 'sarvam').toLowerCase().trim();

  // 1. Explicitly requested Sarvam Bulbul
  if (provider === 'sarvam' || provider === 'sarvam-bulbul' || provider === 'bulbul') {
    return await generateSarvamSpeech(hindiText, options);
  }

  // 2. Explicitly requested ElevenLabs
  if (provider === 'elevenlabs' || provider === 'eleven' || provider === 'eleven_labs') {
    return await generateElevenLabsSpeech(hindiText, options);
  }

  // 3. Fallback / Auto-Detection:
  // If no provider specified, check keys in order: Sarvam -> ElevenLabs -> Gemini
  const hasSarvam = Boolean(process.env.SARVAM_API_KEY && process.env.SARVAM_API_KEY !== 'YOUR_SARVAM_KEY_HERE');
  const hasEleven = Boolean(process.env.ELEVENLABS_API_KEY && process.env.ELEVENLABS_API_KEY !== 'YOUR_ELEVENLABS_KEY_HERE');

  if (hasSarvam) {
    return await generateSarvamSpeech(hindiText, options);
  }

  if (hasEleven) {
    return await generateElevenLabsSpeech(hindiText, options);
  }

  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'YOUR_GEMINI_API_KEY_HERE') {
    return await generateGeminiHindiSpeech(hindiText, options);
  }

  // If none configured, provide clear actionable guidance
  const configErr = new Error(
    'No Text-to-Speech provider key found. Please configure SARVAM_API_KEY or ELEVENLABS_API_KEY in server/.env'
  );
  configErr.statusCode = 400;
  configErr.hint = 'Get your Sarvam AI key at https://www.sarvam.ai/ or ElevenLabs key at https://elevenlabs.io/';
  throw configErr;
}
