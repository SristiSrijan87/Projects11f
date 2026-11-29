import mongoose from 'mongoose';

/**
 * Translation Schema for BhashaAI
 * Stores translation history:
 * - Original input text
 * - Generated Hindi translation
 * - Source language
 * - Target language (fixed to Hindi)
 * - Phonetic pronunciation guide
 * - Timestamp of creation
 */
const TranslationSchema = new mongoose.Schema(
  {
    originalText: {
      type: String,
      required: [true, 'Original text is required'],
      trim: true,
      maxlength: [3000, 'Original text cannot exceed 3000 characters'],
    },
    translatedText: {
      type: String,
      required: [true, 'Hindi translation is required'],
      trim: true,
    },
    sourceLanguage: {
      type: String,
      default: 'Auto Detect',
      trim: true,
    },
    targetLanguage: {
      type: String,
      default: 'Hindi',
      trim: true,
    },
    phonetic: {
      type: String,
      default: '',
      trim: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Index for fast sorted queries by creation date
TranslationSchema.index({ createdAt: -1 });

export const Translation = mongoose.model('Translation', TranslationSchema);
