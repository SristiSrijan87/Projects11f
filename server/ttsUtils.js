/**
 * ttsUtils.js - Audio Helpers & Text Sanitization for Neural TTS
 * Shared utilities for audio header generation and Hindi text cleanup.
 */

/**
 * Wraps raw 16-bit linear PCM audio in a valid RIFF/WAVE container header (44 bytes)
 * so that standard HTML5 <audio> elements and Web Audio API can decode and play it.
 *
 * @param {Buffer} pcmBuffer - Raw linear PCM buffer
 * @param {number} sampleRate - Sample rate in Hz (default: 24000 Hz)
 * @param {number} numChannels - Number of audio channels (1 = Mono)
 * @param {number} bitsPerSample - Bits per sample (16-bit)
 * @returns {Buffer} Valid WAV audio buffer
 */
export function pcmToWavBuffer(pcmBuffer, sampleRate = 24000, numChannels = 1, bitsPerSample = 16) {
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);

  // RIFF Chunk Descriptor
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4); // ChunkSize
  header.write('WAVE', 8);

  // "fmt " Sub-chunk
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // Subchunk1Size (16 for PCM)
  header.writeUInt16LE(1, 20); // AudioFormat (1 = Linear PCM)
  header.writeUInt16LE(numChannels, 22); // NumChannels
  header.writeUInt32LE(sampleRate, 24); // SampleRate
  header.writeUInt32LE(byteRate, 28); // ByteRate
  header.writeUInt16LE(blockAlign, 32); // BlockAlign
  header.writeUInt16LE(bitsPerSample, 34); // BitsPerSample

  // "data" Sub-chunk
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40); // Subchunk2Size

  return Buffer.concat([header, pcmBuffer]);
}

/**
 * Clean and sanitize Hindi text before sending to Neural TTS engines.
 * Solves common TTS issues:
 * - Prevents the voice from speaking punctuation marks aloud (e.g. 'पूर्णविराम', 'comma', 'quote').
 * - Strips markdown symbols, asterisks, brackets, or code backticks.
 * - Ensures natural breathing pauses between sentences.
 *
 * @param {string} rawText - Unsanitized Hindi string
 * @returns {string} Cleaned Hindi text
 */
export function sanitizeHindiForTTS(rawText) {
  if (!rawText) return '';

  let cleaned = rawText.trim();

  // 1. Remove markdown formatting (*, _, ~, `, #)
  cleaned = cleaned.replace(/[*_~`#]/g, '');

  // 2. Remove bracketed commentary or metadata like [notes] or (phonetics)
  cleaned = cleaned.replace(/\[.*?\]/g, '');
  cleaned = cleaned.replace(/\(.*?\)/g, '');

  // 3. Remove quotation marks that can cause the TTS to pronounce "quote" or "unquote"
  cleaned = cleaned.replace(/["'“”«»]/g, '');

  // 4. Normalize multiple punctuation marks to single pauses
  cleaned = cleaned.replace(/[।\.!?]+/g, '। ');
  cleaned = cleaned.replace(/[,;:]+/g, ', ');

  // 5. Remove excessive whitespace
  cleaned = cleaned.replace(/\s+/g, ' ').trim();

  return cleaned;
}
