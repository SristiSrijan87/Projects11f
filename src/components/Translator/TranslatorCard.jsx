import React, { useState, useEffect, useRef } from 'react';
import LanguageSelector from './LanguageSelector';
import AudioControls from './AudioControls';
  import {
  translateTextMock,
  SAMPLE_PROMPTS,
  SOURCE_LANGUAGES,
} from '../../data/mockTranslations';
import './TranslatorCard.css';

/**
 * Main Translator Card Component
 * Contains the complete interactive translation suite:
 * - Source language selection with Auto Detect
 * - Fixed Hindi target indicator
 * - Text input area with character counter
 * - Microphone button (Web Speech recognition + fallback)
 * - Translate button with loading state
 * - Original text display & Hindi translation display
 * - Copy translation button
 * - Listen to Hindi & Stop audio buttons
 */
export default function TranslatorCard({ preloadItem, onOpenHistory }) {
  // Input State
  const [inputText, setInputText] = useState('Break language barriers with AI');
  const [sourceLang, setSourceLang] = useState('auto');
  const [isTranslating, setIsTranslating] = useState(false);

  // Output State
  const [translatedText, setTranslatedText] = useState('एआई के साथ भाषा की बाधाओं को तोड़ें।');
  const [originalSummary, setOriginalSummary] = useState('Break language barriers with AI');
  const [phoneticText, setPhoneticText] = useState('AI ke saath bhasha ki badhaon ko todein.');
  const [detectedLangLabel, setDetectedLangLabel] = useState('English');
  const [confidenceScore, setConfidenceScore] = useState('99.4%');

  // UI Interactive States
  const [isCopied, setIsCopied] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speechError, setSpeechError] = useState('');

  const recognitionRef = useRef(null);
  const latestTranscriptRef = useRef('');

  // Maximum character length
  const MAX_CHARS = 1000;

  // Preload translation when selected from History page
  useEffect(() => {
    if (preloadItem) {
      setInputText(preloadItem.originalText || '');
      setTranslatedText(preloadItem.translatedText || '');
      setOriginalSummary(preloadItem.originalText || '');
      setPhoneticText(preloadItem.phonetic || '');
      if (preloadItem.sourceLanguage) {
        setDetectedLangLabel(preloadItem.sourceLanguage);
        const match = SOURCE_LANGUAGES.find(
          (l) =>
            l.name.toLowerCase() === preloadItem.sourceLanguage.toLowerCase() ||
            l.code === preloadItem.sourceLanguage
        );
        if (match) {
          setSourceLang(match.code);
        }
      }
    }
  }, [preloadItem]);

  // Perform translation
  const handleTranslate = async (textToProcess = inputText, langCode = sourceLang) => {
    if (!textToProcess.trim()) {
      setTranslatedText('');
      setOriginalSummary('');
      setPhoneticText('');
      return;
    }

    setIsTranslating(true);
    try {
      const result = await translateTextMock(textToProcess, langCode);
      setTranslatedText(result.translatedText);
      setOriginalSummary(result.originalText);
      setPhoneticText(result.phonetic);
      setDetectedLangLabel(result.detectedLanguage);
      setConfidenceScore(result.confidence);

      // Save to localStorage history cache as safety backup
      try {
        const existing = JSON.parse(localStorage.getItem('bhasha_ai_history_cache') || '[]');
        const newRecord = {
          _id: String(Date.now()),
          originalText: textToProcess.trim(),
          translatedText: result.translatedText,
          sourceLanguage: result.detectedLanguage || langCode,
          targetLanguage: 'Hindi',
          phonetic: result.phonetic || '',
          createdAt: new Date().toISOString(),
        };
        const updated = [newRecord, ...existing.filter((i) => i.originalText !== textToProcess.trim())].slice(0, 50);
        localStorage.setItem('bhasha_ai_history_cache', JSON.stringify(updated));
      } catch (cacheErr) {
        // Ignore cache storage error
      }
    } catch (err) {
      console.error('Translation error:', err);
    } finally {
      setIsTranslating(false);
    }
  };

  // Trigger translation when user changes source language
  const handleSourceLangChange = (newLangCode) => {
    setSourceLang(newLangCode);
    if (inputText.trim()) {
      handleTranslate(inputText, newLangCode);
    }
  };

  // Sample prompt click handler
  const handleSelectSample = (sample) => {
    setInputText(sample.text);
    handleTranslate(sample.text, sourceLang);
  };

  // Clear text handler
  const handleClearText = () => {
    setInputText('');
    setTranslatedText('');
    setOriginalSummary('');
    setPhoneticText('');
  };

  // Copy Hindi translation to clipboard
  const handleCopyTranslation = async () => {
    if (!translatedText) return;
    try {
      await navigator.clipboard.writeText(translatedText);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (err) {
      console.error('Clipboard copy failed:', err);
    }
  };

  // Selected language object from metadata
  const selectedLangObj =
    SOURCE_LANGUAGES.find((lang) => lang.code === sourceLang) || SOURCE_LANGUAGES[0];

  // Helper to map source language codes to BCP-47 speech recognition locales
  const getRecognitionLocale = (code) => {
    const lang = SOURCE_LANGUAGES.find((l) => l.code === code);
    return lang?.speechLocale || 'en-US';
  };

  // Start Speech Recognition (Voice Input)
  const startListening = () => {
    setSpeechError('');

    // Check if the selected language supports browser speech recognition
    if (selectedLangObj && selectedLangObj.speechSupported === false) {
      setSpeechError(
        `Voice dictation for ${selectedLangObj.name} (${selectedLangObj.nativeName}) is not supported by your browser's speech recognition engine. Please type your text directly in the box.`
      );
      setTimeout(() => setSpeechError(''), 7500);
      return;
    }

    // Check browser SpeechRecognition support
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSpeechError(
        'Speech recognition is not supported in this browser. Please use Google Chrome, Microsoft Edge, or Safari.'
      );
      setTimeout(() => setSpeechError(''), 6000);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true; // Record natural speech continuously
      recognition.interimResults = true; // Show live interim text as user speaks
      recognition.lang = getRecognitionLocale(sourceLang);

      recognition.onstart = () => {
        setIsListening(true);
        setSpeechError('');
      };

      recognition.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = 0; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript + ' ';
          } else {
            interimTranscript += transcript;
          }
        }

        const recognizedText = (finalTranscript + interimTranscript).trim();
        if (recognizedText) {
          latestTranscriptRef.current = recognizedText;
          // Show the recognized text in the input textarea
          setInputText(recognizedText);
        }
      };

      // Handle microphone permission & recording errors
      recognition.onerror = (event) => {
        console.warn('Speech recognition notice:', event.error);
        setIsListening(false);

        if (event.error === 'not-allowed' || event.error === 'permission-denied') {
          setSpeechError(
            'Microphone access denied. Please click the microphone icon in your browser address bar to allow permissions.'
          );
        } else if (event.error === 'no-speech') {
          setSpeechError('No speech detected. Please speak closer to your microphone.');
        } else if (event.error === 'audio-capture') {
          setSpeechError('No microphone found. Please ensure your microphone is connected and enabled.');
        } else if (event.error === 'network') {
          setSpeechError('Network error occurred during speech recognition. Please check your connection.');
        } else {
          setSpeechError(`Voice error: ${event.error}. You can also type directly in the box.`);
        }
        setTimeout(() => setSpeechError(''), 6000);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.error('Failed to start speech recognition:', err);
      setIsListening(false);
      setSpeechError('Could not start microphone. Please check permissions or type directly.');
      setTimeout(() => setSpeechError(''), 5000);
    }
  };

  // Stop Speech Recognition & Translate Recognized Speech into Hindi
  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // Recognition might already be stopped
      }
    }
    setIsListening(false);

    // Translate the recognized text into Hindi using the backend
    const textToTranslate = (latestTranscriptRef.current || inputText).trim();
    if (textToTranslate) {
      handleTranslate(textToTranslate, sourceLang);
    }
  };

  // Toggle listening helper
  const handleToggleListening = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  return (
    <section id="translator" className="translator-section">
      <div className="container">
        {/* Main Translator Card */}
        <div className="translator-card">
          {/* Top Language Selector Bar */}
          <LanguageSelector
            sourceLang={sourceLang}
            onSourceLangChange={handleSourceLangChange}
            detectedLabel={detectedLangLabel}
          />

          {/* Dual Panel Layout: Input Panel (Left) & Output Display Panel (Right) */}
          <div className="translator-body">
            {/* LEFT: Text Input Panel */}
            <div className="panel input-panel">
              <div className="panel-header">
                <span className="panel-title">Original Text</span>
                {inputText && (
                  <button
                    type="button"
                    className="clear-btn"
                    onClick={handleClearText}
                    title="Clear input text"
                  >
                    Clear text ✕
                  </button>
                )}
              </div>

              {/* Speech Error Feedback if any */}
              {speechError && (
                <div className="speech-error-notice fade-in">
                  <span className="error-icon">⚠️</span>
                  <span>{speechError}</span>
                  <button
                    type="button"
                    className="clear-btn"
                    onClick={() => setSpeechError('')}
                    style={{ marginLeft: 'auto', padding: '0 4px' }}
                  >
                    ✕
                  </button>
                </div>
              )}

              {/* 8 & 9. Active Listening Animation & Stop Listening Banner */}
              {isListening && (
                <div className="voice-listening-banner fade-in">
                  <div className="voice-listening-left">
                    <div className="voice-wave-animation">
                      <span className="v-bar v1"></span>
                      <span className="v-bar v2"></span>
                      <span className="v-bar v3"></span>
                      <span className="v-bar v4"></span>
                      <span className="v-bar v5"></span>
                      <span className="v-bar v6"></span>
                    </div>
                    <span className="voice-listening-text">
                      Listening... Speak clearly into your microphone
                    </span>
                  </div>
                  <button
                    type="button"
                    className="stop-listening-pill-btn"
                    onClick={stopListening}
                    title="Stop voice recording"
                  >
                    Stop Listening ⏹️
                  </button>
                </div>
              )}

              {/* 5 & 6. Text Area: Shows recognized text and allows user editing */}
              <div className="textarea-wrapper">
                <textarea
                  className="translator-textarea"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value.slice(0, MAX_CHARS))}
                  placeholder={
                    isListening
                      ? "Listening to your voice... Speak now..."
                      : "Type, paste, or speak something to translate into Hindi..."
                  }
                  rows={6}
                  aria-label="Text input area for translation"
                />
              </div>

              {/* Quick Sample Chips */}
              <div className="sample-prompts-row">
                <span className="sample-label">Try Samples:</span>
                <div className="sample-chips-list">
                  {SAMPLE_PROMPTS.map((sample, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className="sample-chip"
                      onClick={() => handleSelectSample(sample)}
                    >
                      {sample.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Input Action Toolbar: Microphone / Stop Listening button & Translate button */}
              <div className="panel-footer input-footer">
                <div className="input-footer-left">
                  {isListening ? (
                    /* Stop Listening Button (active recording state) */
                    <button
                      type="button"
                      className="saas-mic-button listening"
                      onClick={stopListening}
                      title="Click to stop listening"
                      aria-label="Stop voice recording"
                    >
                      <div className="mic-icon-halo stop-halo">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                          <rect x="5" y="5" width="14" height="14" rx="2" />
                        </svg>
                      </div>
                      <span className="mic-text">Stop Listening</span>
                      <span className="mic-concentric-wave"></span>
                    </button>
                  ) : (
                    /* Microphone Button (idle state) */
                    <button
                      type="button"
                      className="saas-mic-button"
                      onClick={startListening}
                      title="Click to dictate via microphone"
                      aria-label="Start voice input"
                    >
                      <div className="mic-icon-halo">
                        <svg
                          className="mic-svg"
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                          <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                          <line x1="12" x2="12" y1="19" y2="22" />
                        </svg>
                      </div>
                      <span className="mic-text">Voice Input</span>
                    </button>
                  )}

                  {/* Character Counter */}
                  <div className="input-stats">
                    <span className="stat-pill">
                      {inputText.length} / {MAX_CHARS}
                    </span>
                  </div>
                </div>

                {/* Primary Translate Button */}
                <button
                  type="button"
                  className="saas-translate-btn translate-btn"
                  onClick={() => handleTranslate()}
                  disabled={isTranslating || !inputText.trim()}
                >
                  {isTranslating ? (
                    <>
                      <span className="translate-spinner"></span>
                      <span>Translating...</span>
                    </>
                  ) : (
                    <>
                      <span className="btn-sparkle">✨</span>
                      <span>Translate</span>
                      <span className="btn-arrow">→</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* RIGHT: Output Display Panel */}
            <div className="panel output-panel">
              <div className="panel-header">
                <div className="output-header-info">
                  <span className="panel-title hindi-title">Hindi Translation</span>
                  {confidenceScore && translatedText && (
                    <span className="ai-confidence-tag">
                      Accuracy: {confidenceScore}
                    </span>
                  )}
                </div>

                {/* Copy Translation Button */}
                <button
                  type="button"
                  className={`saas-copy-btn copy-btn ${isCopied ? 'copied' : ''}`}
                  onClick={handleCopyTranslation}
                  disabled={!translatedText}
                  title="Copy Hindi translation to clipboard"
                >
                  {isCopied ? (
                    <>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                        <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                      </svg>
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              {/* Translation Display Content */}
              <div className="output-body">
                {isTranslating ? (
                  <div className="saas-loading-card">
                    <div className="loading-orbit-header">
                      <div className="ai-processing-icon">
                        <span className="ai-pulse-center"></span>
                      </div>
                      <div className="loading-text-stack">
                        <span className="loading-headline">Neural Indic Translation in Progress...</span>
                        <span className="loading-subline">Contextualizing conversational Hindi nuances</span>
                      </div>
                    </div>
                    <div className="loading-skeleton-lines">
                      <div className="skeleton-bar bar-long"></div>
                      <div className="skeleton-bar bar-mid"></div>
                      <div className="skeleton-bar bar-short"></div>
                    </div>
                  </div>
                ) : translatedText ? (
                  <div className="hindi-result-container translation-result fade-in">
                    {/* Background Devanagari Script Watermark */}
                    <div className="devanagari-watermark" aria-hidden="true">हिन्दी</div>

                    {/* Hindi Translation Display (Primary Typography Card) */}
                    <div className="hindi-typography-card">
                      <div className="hindi-text-main devanagari-font">
                        {translatedText}
                      </div>
                    </div>

                    {/* Phonetic Pronunciation Guide */}
                    {phoneticText && (
                      <div className="phonetic-audio-strip">
                        <div className="phonetic-icon-box">🗣️</div>
                        <div className="phonetic-content">
                          <span className="phonetic-title">Pronunciation:</span>
                          <span className="phonetic-phrase">"{phoneticText}"</span>
                        </div>
                      </div>
                    )}

                    {/* Original text display snippet */}
                    {originalSummary && (
                      <div className="original-source-snippet">
                        <span className="source-label">Original ({detectedLangLabel}):</span>
                        <span className="source-quote">"{originalSummary}"</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="output-empty-state">
                    <div className="empty-state-icon">
                      <span className="flag-circle">🇮🇳</span>
                    </div>
                    <div className="empty-state-title">Ready for Hindi Translation</div>
                    <p className="empty-state-desc">
                      Speak, type, or pick a sample prompt to generate natural Hindi text with instant speech synthesis.
                    </p>
                  </div>
                )}
              </div>

              {/* Output Action Toolbar (Audio Controls: Listen & Stop) */}
              <div className="panel-footer output-footer">
                <AudioControls
                  textToSpeak={translatedText}
                  isDisabled={!translatedText || isTranslating}
                />
              </div>
            </div>
          </div>

          {/* Quick Translation History Status Bar */}
          <div className="translator-history-bar">
            <div className="history-bar-left">
              <span className="history-pulse-dot"></span>
              <span className="history-bar-text">
                Translations saved to <strong>MongoDB</strong> database
              </span>
            </div>

            {onOpenHistory && (
              <button
                type="button"
                className="history-bar-action-btn"
                onClick={onOpenHistory}
                title="Open Translation History Page"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"></circle>
                  <polyline points="12 6 12 12 16 14"></polyline>
                </svg>
                <span>View Full History</span>
                <span className="bar-arrow">→</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
