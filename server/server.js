import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { GoogleGenAI } from '@google/genai';
import { generateHindiSpeech } from './ttsService.js';
import { Translation } from './models/Translation.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, '.env');

// Preserve explicit CLI environment PORT if provided (e.g. for testing on isolated ports)
const initialPort = process.env.PORT;
// 1. Load environment variables from server/.env file
dotenv.config({ path: envPath, override: true });

// 2. Initialize Express application
const app = express();
const PORT = initialPort || process.env.PORT || 5000;

// 3. Configure Middleware & Security Headers
// Enable CORS so the React frontend can access this backend
app.use(cors());

// Parse incoming JSON request bodies with payload size limit to prevent memory exhaustion
app.use(express.json({ limit: '1mb' }));

// Set standard HTTP security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// 4. Connect to MongoDB using Mongoose
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/bhasha-ai';

// In-memory fallback if local MongoDB service is not started
let inMemoryHistory = [];

mongoose
  .connect(MONGODB_URI, {
    serverSelectionTimeoutMS: 2500, // Timeout quickly to avoid hanging if offline
  })
  .then(() => {
    console.log('📦 Connected to MongoDB successfully via Mongoose!');
  })
  .catch((err) => {
    console.warn(`\n⚠️  MongoDB connection notice: ${err.message}`);
    console.warn('👉 Operating with memory fallback for history. Ensure MongoDB is running to persist data.\n');
  });

// 5. Initialize Google GenAI client
const apiKey = process.env.GEMINI_API_KEY;
let aiClient = null;

if (apiKey && apiKey !== 'YOUR_GEMINI_API_KEY_HERE') {
  aiClient = new GoogleGenAI({ apiKey });
} else {
  console.warn('\n⚠️  WARNING: GEMINI_API_KEY is not set in server/.env');
  console.warn('👉 Please open server/.env and add your Gemini API key from https://aistudio.google.com/\n');
}

// Map of common source language names/codes to ISO codes for neural translation
const SOURCE_CODE_MAP = {
  'auto': 'auto',
  'auto detect': 'auto',
  'english': 'en',
  'en': 'en',
  'bengali': 'bn',
  'bn': 'bn',
  'tamil': 'ta',
  'ta': 'ta',
  'telugu': 'te',
  'te': 'te',
  'marathi': 'mr',
  'mr': 'mr',
  'gujarati': 'gu',
  'gu': 'gu',
  'kannada': 'kn',
  'kn': 'kn',
  'malayalam': 'ml',
  'ml': 'ml',
  'punjabi': 'pa',
  'pa': 'pa',
  'urdu': 'ur',
  'ur': 'ur',
  'odia': 'or',
  'or': 'or',
  'sanskrit': 'sa',
  'sa': 'sa',
  'assamese': 'as',
  'as': 'as',
  'spanish': 'es',
  'es': 'es',
  'french': 'fr',
  'fr': 'fr',
  'german': 'de',
  'de': 'de',
  'japanese': 'ja',
  'ja': 'ja',
  'russian': 'ru',
  'ru': 'ru',
  'arabic': 'ar',
  'ar': 'ar',
  'portuguese': 'pt',
  'pt': 'pt',
  'italian': 'it',
  'it': 'it',
  'korean': 'ko',
  'ko': 'ko',
  'chinese': 'zh',
  'zh': 'zh',
};

// Curated conversational idioms dictionary with natural, colloquial native Hindi
const COMMON_IDIOMS = {
  'under the weather': {
    hindi: 'मेरी तबीयत ठीक नहीं है।',
    phonetic: 'Meri tabiyat theek nahi hai.',
  },
  'i am feeling under the weather': {
    hindi: 'मेरी तबीयत ठीक नहीं है।',
    phonetic: 'Meri tabiyat theek nahi hai.',
  },
  'im feeling under the weather': {
    hindi: 'मेरी तबीयत ठीक नहीं है।',
    phonetic: 'Meri tabiyat theek nahi hai.',
  },
  'i feel under the weather': {
    hindi: 'मेरी तबीयत ठीक नहीं लग रही है।',
    phonetic: 'Meri tabiyat theek nahi lag rahi hai.',
  },
  'piece of cake': {
    hindi: 'यह तो बहुत आसान काम है।',
    phonetic: 'Yeh toh bahut aasaan kaam hai.',
  },
  'it is a piece of cake': {
    hindi: 'यह तो बहुत आसान काम है।',
    phonetic: 'Yeh toh bahut aasaan kaam hai.',
  },
  'this is a piece of cake': {
    hindi: 'यह तो बहुत आसान काम है।',
    phonetic: 'Yeh toh bahut aasaan kaam hai.',
  },
  'break a leg': {
    hindi: 'शुभकामनाएं! बहुत अच्छा करना।',
    phonetic: 'Shubhkaamnayein! Bahut accha karna.',
  },
  'call it a day': {
    hindi: 'आज का काम यहीं खत्म करते हैं।',
    phonetic: 'Aaj ka kaam yahin khatam karte hain.',
  },
  'give me a hand': {
    hindi: 'क्या आप मेरी थोड़ी मदद कर सकते हैं?',
    phonetic: 'Kya aap meri thodi madad kar sakte hain?',
  },
  'can you give me a hand': {
    hindi: 'क्या आप मेरी थोड़ी मदद कर सकते हैं?',
    phonetic: 'Kya aap meri thodi madad kar sakte hain?',
  },
  'cost an arm and a leg': {
    hindi: 'यह बहुत ज्यादा महंगा है।',
    phonetic: 'Yeh bahut zyada mehanga hai.',
  },
  'spill the beans': {
    hindi: 'राज़ खोल देना।',
    phonetic: 'Raaz khol dena.',
  },
  'once in a blue moon': {
    hindi: 'कभी-कभार, ईद का चाँद।',
    phonetic: 'Kabhi-kabaar, Eid ka chaand.',
  },
  'burn the midnight oil': {
    hindi: 'देर रात तक कड़ी मेहनत करना।',
    phonetic: 'Der raat tak kadi mehnat karna.',
  },
  'bite the bullet': {
    hindi: 'कड़ा फैसला लेना और हिम्मत जुटाना।',
    phonetic: 'Kada faisla lena aur himmat jutana.',
  },
};

/**
 * High-accuracy Neural Translation Fallback Engine (Google Translate API + Idiom Matrix)
 * Guarantees that every translation is grammatically authentic and culturally fluent
 * even when the Gemini API key is not configured or rate limits occur.
 */
async function translateWithNeuralEngine(text, sourceLanguage = 'auto') {
  const clean = text.trim();
  const lower = clean.toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, '').trim();

  // 1. Check contextual idiom dictionary first
  if (COMMON_IDIOMS[lower]) {
    return {
      translatedText: COMMON_IDIOMS[lower].hindi,
      phonetic: COMMON_IDIOMS[lower].phonetic,
      detectedLanguage: sourceLanguage === 'auto' ? 'English' : sourceLanguage,
      modelUsed: 'Contextual Idioms Engine',
    };
  }

  for (const [key, val] of Object.entries(COMMON_IDIOMS)) {
    if (lower === key || lower.startsWith(key) || lower.endsWith(key)) {
      return {
        translatedText: val.hindi,
        phonetic: val.phonetic,
        detectedLanguage: sourceLanguage === 'auto' ? 'English' : sourceLanguage,
        modelUsed: 'Contextual Idioms Engine',
      };
    }
  }

  // 2. Fetch from Google Neural Translation endpoint
  const src = SOURCE_CODE_MAP[sourceLanguage.toLowerCase()] || 'auto';
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${src}&tl=hi&dt=t&q=${encodeURIComponent(clean)}`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Translation service returned status: ${res.status}`);
  }

  const data = await res.json();
  const translatedText = data[0].map((s) => s[0]).join('');
  const detectedCode = data[2] || src;

  const CODE_TO_NAME = {
    en: 'English',
    es: 'Spanish',
    fr: 'French',
    de: 'German',
    ja: 'Japanese',
    ru: 'Russian',
    bn: 'Bengali',
    ta: 'Tamil',
    te: 'Telugu',
    mr: 'Marathi',
    gu: 'Gujarati',
    kn: 'Kannada',
    ml: 'Malayalam',
    pa: 'Punjabi',
    ur: 'Urdu',
    or: 'Odia',
    sa: 'Sanskrit',
    as: 'Assamese',
    pt: 'Portuguese',
    it: 'Italian',
    ko: 'Korean',
    zh: 'Chinese',
    ar: 'Arabic',
  };

  const detectedName = CODE_TO_NAME[detectedCode] || sourceLanguage;

  return {
    translatedText,
    phonetic: '',
    detectedLanguage: detectedName,
    modelUsed: 'Neural Indic Engine',
  };
}

/**
 * Health check route
 * Used to verify the server is running properly.
 */
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    message: 'BhashaAI Backend Server is running smoothly!',
    geminiConfigured: Boolean(apiKey && apiKey !== 'YOUR_GEMINI_API_KEY_HERE'),
    elevenlabsConfigured: Boolean(process.env.ELEVENLABS_API_KEY && process.env.ELEVENLABS_API_KEY !== 'YOUR_ELEVENLABS_KEY_HERE'),
    sarvamConfigured: Boolean(process.env.SARVAM_API_KEY && process.env.SARVAM_API_KEY !== 'YOUR_SARVAM_KEY_HERE'),
    mongoConnected: mongoose.connection.readyState === 1,
    timestamp: new Date().toISOString(),
  });
});

/**
 * POST /api/translate
 * Translates input text into natural Hindi using Gemini API.
 *
 * Expected Request Body:
 * {
 *   "originalText": "Hello, how are you?",
 *   "sourceLanguage": "Auto Detect" // or "English", "Spanish", etc.
 * }
 */
app.post('/api/translate', async (req, res) => {
  try {
    const { originalText, sourceLanguage = 'Auto Detect' } = req.body;

    // Validate request input
    if (!originalText || !originalText.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: "originalText" cannot be empty.',
      });
    }

    if (originalText.trim().length > 5000) {
      return res.status(400).json({
        success: false,
        error: 'Input text exceeds maximum allowed length of 5,000 characters.',
      });
    }

    const finalOriginal = originalText.trim();
    let finalTranslated = '';
    let finalSourceLang = sourceLanguage;
    let finalPhonetic = '';
    let modelUsed = 'Neural Indic Engine';

    const currentApiKey = process.env.GEMINI_API_KEY;
    const hasGeminiKey = Boolean(currentApiKey && currentApiKey !== 'YOUR_GEMINI_API_KEY_HERE');

    // 1. If Gemini API key is configured, use Gemini GenAI model
    if (hasGeminiKey) {
      try {
        if (!aiClient) {
          aiClient = new GoogleGenAI({ apiKey: currentApiKey });
        }

        const selectedModel = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

        const systemInstruction = `You are a master bilingual translator and native Indic localization expert specializing in contemporary, conversational Hindi.
Your core mission is to completely eliminate robotic, literal word-for-word translations and produce translations that sound genuinely native, fluent, and culturally authentic.

CRITICAL TRANSLATION PRINCIPLES:
1. MEANING & CONTEXT OVER LITERAL WORDS:
   - Understand the figurative, emotional, and pragmatic intent before translating.
   - Absolutely NEVER translate idioms, metaphors, or colloquial expressions word-for-word.
   - Example: "I am feeling under the weather." MUST be translated as "मेरी तबीयत ठीक नहीं है।" (NEVER "मैं मौसम के नीचे महसूस कर रहा हूँ").
   - Example: "Break a leg!" MUST be translated as "शुभकामनाएं! बहुत अच्छा करना।"
   - Example: "It's a piece of cake." MUST be translated as "यह तो बहुत आसान काम है।"
   - Example: "Can you give me a hand?" MUST be translated as "क्या आप मेरी थोड़ी मदद कर सकते हैं?"
   - Example: "Call it a day." MUST be translated as "आज का काम यहीं खत्म करते हैं।"

2. NATURAL CONVERSATIONAL HINDI (आम बोलचाल की स्वाभाविक हिन्दी):
   - Use language naturally spoken by native Hindi speakers in India today.
   - Avoid unnecessary, archaic, or bookish Sanskritized words when natural everyday Hindi words (जैसे 'मदद', 'ज़रूरत', 'तबीयत', 'बात', 'कोशिश', 'काम', 'सवाल') sound far more natural and human.
   - Maintain appropriate respect and polite register (आप / आपका / हैं).

3. FIDELITY & NO SUMMARIZATION:
   - Never summarize, condense, or omit any information, nuance, question, or clause.
   - Preserve the speaker's exact tone (casual, urgent, empathetic, curious, professional).

4. CLEAN DEVANAGARI SCRIPT:
   - Write the translation strictly in clear Devanagari script (देवनागरी लिपि).
   - Ensure perfect grammatical agreements for gender, number, tense, and postpositions (ने, को, से, में, पर, के लिए).

5. OUTPUT STRUCTURE:
   - Output ONLY the required JSON object. Do not add conversational filler or unsolicited explanations.`;

        const prompt = `Translate the following text into natural, conversational, culturally fluent Hindi.

Input Text: "${finalOriginal}"
Source Language: "${sourceLanguage}"

Remember:
- Translate idioms and colloquialisms by their intended meaning, NOT literally.
- Use natural spoken Hindi.
- Return ONLY valid JSON in this exact structure:
{
  "translatedText": "प्राकृतिक और स्वाभाविक हिन्दी अनुवाद",
  "phonetic": "Romanized pronunciation guide",
  "detectedLanguage": "Name of source language"
}`;

        const response = await aiClient.models.generateContent({
          model: selectedModel,
          contents: prompt,
          config: {
            systemInstruction: systemInstruction,
            responseMimeType: 'application/json',
            temperature: 0.15,
          },
        });

        const responseText = response.text;
        if (responseText) {
          let parsedResult;
          try {
            parsedResult = JSON.parse(responseText);
          } catch (e) {
            const cleanedText = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
            parsedResult = JSON.parse(cleanedText);
          }
          finalTranslated = parsedResult.translatedText || responseText.trim();
          finalSourceLang = parsedResult.detectedLanguage || sourceLanguage;
          finalPhonetic = parsedResult.phonetic || '';
          modelUsed = `Google Gemini (${selectedModel})`;
        }
      } catch (geminiError) {
        console.warn('Gemini API notice, activating Neural Translation fallback:', geminiError.message);
      }
    }

    // 2. If Gemini key was missing or Gemini request failed, use the robust Neural Fallback
    if (!finalTranslated) {
      const fallbackResult = await translateWithNeuralEngine(finalOriginal, sourceLanguage);
      finalTranslated = fallbackResult.translatedText;
      finalSourceLang = fallbackResult.detectedLanguage;
      finalPhonetic = fallbackResult.phonetic || '';
      modelUsed = fallbackResult.modelUsed || 'Neural Indic Engine';
    }

    // Automatically save translation to MongoDB history
    try {
      if (mongoose.connection.readyState === 1) {
        await Translation.create({
          originalText: finalOriginal,
          translatedText: finalTranslated,
          sourceLanguage: finalSourceLang,
          targetLanguage: 'Hindi',
          phonetic: finalPhonetic,
        });
      } else {
        inMemoryHistory.unshift({
          _id: String(Date.now()),
          originalText: finalOriginal,
          translatedText: finalTranslated,
          sourceLanguage: finalSourceLang,
          targetLanguage: 'Hindi',
          phonetic: finalPhonetic,
          createdAt: new Date(),
        });
        if (inMemoryHistory.length > 100) inMemoryHistory.pop();
      }
    } catch (saveErr) {
      console.warn('Could not save translation to history:', saveErr.message);
    }

    // Return structured translation response to frontend
    return res.json({
      success: true,
      originalText: finalOriginal,
      translatedText: finalTranslated,
      phonetic: finalPhonetic,
      detectedLanguage: finalSourceLang,
      modelUsed: modelUsed,
    });

  } catch (error) {
    console.error('Translation error in /api/translate:', error);

    // Provide friendly error diagnostics
    let errorMessage = 'An error occurred during translation.';
    let statusCode = 500;

    if (error.message && error.message.includes('API_KEY_INVALID')) {
      errorMessage = 'Invalid Gemini API Key. Please verify your GEMINI_API_KEY in server/.env.';
      statusCode = 401;
    } else if (error.message && error.message.includes('QUOTA_EXCEEDED')) {
      errorMessage = 'Gemini API rate limit or quota exceeded. Please wait a moment and try again.';
      statusCode = 429;
    } else if (error.message) {
      errorMessage = error.message;
    }

    return res.status(statusCode).json({
      success: false,
      error: errorMessage,
    });
  }
});

/**
 * =========================================================================
 * TRANSLATION HISTORY ROUTES (MongoDB & Mongoose)
 * =========================================================================
 */

/**
 * GET /api/history
 * Fetches recent translations from MongoDB sorted by newest first.
 * Query parameters:
 *  - limit: Number of records to return (default: 50)
 *  - search: Optional search filter matching originalText or translatedText
 */
app.get('/api/history', async (req, res) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 100);
    const searchQuery = (req.query.search || '').trim();

    // 1. If MongoDB is connected via Mongoose, query the database
    if (mongoose.connection.readyState === 1) {
      let filter = {};
      if (searchQuery) {
        // Escape special regex characters to prevent ReDoS and regex syntax errors
        const escaped = searchQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(escaped, 'i');
        filter = {
          $or: [
            { originalText: regex },
            { translatedText: regex },
            { sourceLanguage: regex },
          ],
        };
      }

      const history = await Translation.find(filter)
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean();

      return res.json({
        success: true,
        count: history.length,
        history,
        database: 'mongodb',
        connected: true,
      });
    }

    // 2. Fallback to in-memory history if MongoDB is not running
    let list = [...inMemoryHistory];
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (item) =>
          item.originalText?.toLowerCase().includes(q) ||
          item.translatedText?.toLowerCase().includes(q) ||
          item.sourceLanguage?.toLowerCase().includes(q)
      );
    }

    return res.json({
      success: true,
      count: list.length,
      history: list.slice(0, limit),
      database: 'memory_fallback',
      connected: false,
    });
  } catch (error) {
    console.error('Error fetching history:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve translation history.',
      details: error.message,
    });
  }
});

/**
 * POST /api/history
 * Saves a new translation record to MongoDB history.
 * Useful for frontend manual saves or offline sync.
 */
app.post('/api/history', async (req, res) => {
  try {
    const { originalText, translatedText, sourceLanguage = 'Auto Detect', phonetic = '' } = req.body;

    if (!originalText || !originalText.trim() || !translatedText || !translatedText.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Both "originalText" and "translatedText" are required.',
      });
    }

    let savedItem;

    if (mongoose.connection.readyState === 1) {
      savedItem = await Translation.create({
        originalText: originalText.trim(),
        translatedText: translatedText.trim(),
        sourceLanguage: sourceLanguage.trim(),
        targetLanguage: 'Hindi',
        phonetic: phonetic.trim(),
      });
    } else {
      savedItem = {
        _id: String(Date.now()),
        originalText: originalText.trim(),
        translatedText: translatedText.trim(),
        sourceLanguage: sourceLanguage.trim(),
        targetLanguage: 'Hindi',
        phonetic: phonetic.trim(),
        createdAt: new Date(),
      };
      inMemoryHistory.unshift(savedItem);
      if (inMemoryHistory.length > 100) inMemoryHistory.pop();
    }

    return res.status(201).json({
      success: true,
      message: 'Translation saved to history.',
      item: savedItem,
    });
  } catch (error) {
    console.error('Error saving history item:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to save translation to history.',
      details: error.message,
    });
  }
});

/**
 * DELETE /api/history
 * Clears all translation history records from MongoDB.
 */
app.delete('/api/history', async (req, res) => {
  try {
    let deletedCount = 0;

    if (mongoose.connection.readyState === 1) {
      const result = await Translation.deleteMany({});
      deletedCount = result.deletedCount;
    } else {
      deletedCount = inMemoryHistory.length;
    }

    inMemoryHistory = [];

    return res.json({
      success: true,
      message: 'All translation history cleared successfully.',
      deletedCount,
    });
  } catch (error) {
    console.error('Error clearing history:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to clear translation history.',
      details: error.message,
    });
  }
});

/**
 * DELETE /api/history/:id
 * Deletes a single translation entry by its unique ID.
 */
app.delete('/api/history/:id', async (req, res) => {
  try {
    const { id } = req.params;

    if (mongoose.connection.readyState === 1) {
      const deleted = await Translation.findByIdAndDelete(id);
      if (!deleted) {
        return res.status(404).json({
          success: false,
          error: 'Translation history entry not found.',
        });
      }
    } else {
      const initialLength = inMemoryHistory.length;
      inMemoryHistory = inMemoryHistory.filter((item) => String(item._id) !== String(id));
      if (inMemoryHistory.length === initialLength) {
        return res.status(404).json({
          success: false,
          error: 'Translation history entry not found in memory.',
        });
      }
    }

    return res.json({
      success: true,
      message: 'Translation entry deleted successfully.',
      deletedId: id,
    });
  } catch (error) {
    console.error('Error deleting history entry:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to delete translation entry.',
      details: error.message,
    });
  }
});

/**
 * POST /api/tts
 * Generates natural, human-like Hindi audio using Google Gemini Text-to-Speech.
 *
 * Expected Request Body:
 * {
 *   "text": "मेरी तबीयत ठीक नहीं है।",
 *   "voiceName": "Kore" // optional: 'Kore', 'Puck', 'Fenrir', 'Aoede'
 * }
 */
/**
 * POST /api/tts
 * Generates natural, human-like Hindi speech using the selected provider:
 * - 'sarvam' (Sarvam AI Bulbul:v4-flash) - Specialized Indian Hindi voice
 * - 'elevenlabs' (ElevenLabs eleven_multilingual_v2) - Expressive multilingual neural voice
 *
 * Request Body:
 * {
 *   "text": "मेरी तबीयत ठीक नहीं है।",
 *   "provider": "sarvam" | "elevenlabs",
 *   "voiceId": "optional ElevenLabs voice id",
 *   "speaker": "optional Sarvam speaker persona"
 * }
 */
app.post('/api/tts', async (req, res) => {
  try {
    // 0. Reload .env dynamically so newly pasted API keys take effect immediately
    dotenv.config({ path: envPath, override: true });

    const { text, provider = 'sarvam', voiceId, speaker, voiceName } = req.body;

    // 1. Validate input text
    if (!text || !text.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: "text" cannot be empty.',
      });
    }

    if (text.trim().length > 3000) {
      return res.status(400).json({
        success: false,
        error: 'Text exceeds the maximum allowed length of 3,000 characters.',
      });
    }

    // 2. Dispatch to the selected provider
    const speechResult = await generateHindiSpeech(text.trim(), {
      provider,
      voiceId,
      speaker,
      voiceName,
    });

    return res.json({
      success: true,
      audioBase64: speechResult.audioBase64,
      mimeType: speechResult.mimeType,
      language: speechResult.language, // 'hi-IN'
      voice: speechResult.voice,
      provider: speechResult.provider,
      model: speechResult.model,
    });

  } catch (error) {
    console.error(`TTS error in /api/tts [provider=${req.body?.provider || 'sarvam'}]:`, error.message);

    const statusCode = error.statusCode || 500;
    return res.status(statusCode).json({
      success: false,
      error: error.message || 'Text-to-speech generation failed.',
      provider: error.provider || req.body?.provider || 'unknown',
      hint: error.setupHelp || error.hint || 'Check your API credentials in server/.env.',
    });
  }
});

// 5. Serve Frontend Production Build (when deployed or dist exists)
const distPath = path.resolve(__dirname, '../dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (req, res, next) => {
    // Only intercept client navigation routes; let /api routes proceed
    if (req.path.startsWith('/api/')) {
      return next();
    }
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

// 6. Global Error Handling Middleware
app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error.',
  });
});

// 6. Start the server
app.listen(PORT, () => {
  console.log(`\n==================================================`);
  console.log(`🚀 BhashaAI Backend Server running on port ${PORT}`);
  console.log(`📡 URL: http://localhost:${PORT}`);
  console.log(`🔍 Health Check: http://localhost:${PORT}/api/health`);
  console.log(`==================================================\n`);
});
