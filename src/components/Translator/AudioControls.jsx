import React, { useState, useEffect, useRef } from 'react';
import { API_BASE_URL } from '../../utils/apiConfig';
import './AudioControls.css';

/**
 * AudioControls Component
 * Provides high-fidelity natural Hindi speech generation using:
 * 1. Sarvam AI Bulbul (model: bulbul:v4-flash, speaker: ishita_enhi_companion)
 * 2. ElevenLabs Multilingual (model: eleven_multilingual_v2)
 *
 * Requirements:
 * - Provider selector (Sarvam Bulbul vs ElevenLabs)
 * - Play/Listen button and Stop controls
 * - Audio generation loading states & animated visualizer
 * - Graceful error messaging & hints
 * - Caches generated audio per provider to prevent redundant API calls
 */
export default function AudioControls({ textToSpeak, isDisabled }) {
  // Active TTS provider selection ('sarvam' or 'elevenlabs')
  const [selectedProvider, setSelectedProvider] = useState(() => {
    return localStorage.getItem('bhasha_tts_provider') || 'sarvam';
  });

  const [isPlaying, setIsPlaying] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [audioError, setAudioError] = useState('');
  const [audioHint, setAudioHint] = useState('');
  const [activeVoiceMeta, setActiveVoiceMeta] = useState('');

  // Audio element reference for playback control
  const audioElementRef = useRef(null);

  // In-memory cache keyed by `${provider}_${text}`
  const audioCacheRef = useRef({});

  // Persist provider selection
  const handleProviderChange = (provider) => {
    if (isPlaying) {
      handleStopAudio();
    }
    setSelectedProvider(provider);
    localStorage.setItem('bhasha_tts_provider', provider);
    setAudioError('');
    setAudioHint('');
  };

  // Stop audio when component unmounts
  useEffect(() => {
    return () => {
      if (audioElementRef.current) {
        audioElementRef.current.pause();
        audioElementRef.current = null;
      }
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Stop currently playing audio if the text being translated changes
  useEffect(() => {
    if (isPlaying) {
      handleStopAudio();
    }
    setAudioError('');
    setAudioHint('');
  }, [textToSpeak]);

  // Stop currently playing audio
  const handleStopAudio = () => {
    if (audioElementRef.current) {
      audioElementRef.current.pause();
      audioElementRef.current.currentTime = 0;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
    setIsGenerating(false);
  };

  // Play Hindi translation audio via the selected backend provider
  const handlePlayTranslation = async () => {
    if (!textToSpeak || isDisabled) return;

    // If currently playing, clicking acts as a toggle to stop playback
    if (isPlaying) {
      handleStopAudio();
      return;
    }

    setAudioError('');
    setAudioHint('');

    const trimmedText = textToSpeak.trim();
    const cacheKey = `${selectedProvider}:${trimmedText}`;

    // 1. Check in-memory audio cache for this specific provider + text
    if (audioCacheRef.current[cacheKey]) {
      const cached = audioCacheRef.current[cacheKey];
      setActiveVoiceMeta(cached.voiceMeta);
      playAudioUrl(cached.url);
      return;
    }

    // 2. Request Text-to-Speech synthesis from BhashaAI backend
    setIsGenerating(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/tts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: trimmedText,
          provider: selectedProvider,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success || !data.audioBase64) {
        const errorMsg = data.error || `Failed to synthesize audio with ${selectedProvider === 'sarvam' ? 'Sarvam Bulbul' : 'ElevenLabs'}.`;
        const hintMsg = data.hint || '';
        setAudioError(errorMsg);
        setAudioHint(hintMsg);

        // Fallback: Speak with browser Web Speech API so audio playback still works during testing
        if ('speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(trimmedText);
          utterance.lang = 'hi-IN';
          utterance.rate = 0.95;
          utterance.onstart = () => {
            setIsPlaying(true);
            setActiveVoiceMeta('Browser Hindi Voice (Preview)');
          };
          utterance.onend = () => setIsPlaying(false);
          utterance.onerror = () => setIsPlaying(false);
          window.speechSynthesis.speak(utterance);
        }
        return;
      }

      // 3. Construct playable audio data URI (WAV from Sarvam, MP3 from ElevenLabs)
      const mimeType = data.mimeType || (selectedProvider === 'sarvam' ? 'audio/wav' : 'audio/mpeg');
      const audioUrl = `data:${mimeType};base64,${data.audioBase64}`;
      const voiceLabel = data.voice || (selectedProvider === 'sarvam' ? 'Sarvam Bulbul (v4-flash)' : 'ElevenLabs Multilingual v2');

      // Save to memory cache
      audioCacheRef.current[cacheKey] = {
        url: audioUrl,
        voiceMeta: voiceLabel,
      };

      setActiveVoiceMeta(voiceLabel);
      playAudioUrl(audioUrl);

    } catch (err) {
      console.warn('TTS Backend request error:', err.message);
      setAudioError(
        'Could not reach the backend server on port 5000. Playing via browser voice preview.'
      );
      setAudioHint('Run "npm run server" in the terminal to connect neural voice engines.');
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(trimmedText);
        utterance.lang = 'hi-IN';
        utterance.rate = 0.95;
        utterance.onstart = () => {
          setIsPlaying(true);
          setActiveVoiceMeta('Browser Hindi Voice (Offline Preview)');
        };
        utterance.onend = () => setIsPlaying(false);
        utterance.onerror = () => setIsPlaying(false);
        window.speechSynthesis.speak(utterance);
      }
    } finally {
      setIsGenerating(false);
    }
  };

  // Helper to play an audio URL using HTMLAudioElement
  const playAudioUrl = (url) => {
    try {
      if (audioElementRef.current) {
        audioElementRef.current.pause();
      }

      const audio = new Audio(url);
      audioElementRef.current = audio;

      audio.onplay = () => {
        setIsPlaying(true);
      };

      audio.onended = () => {
        setIsPlaying(false);
      };

      audio.onerror = (e) => {
        console.error('Audio playback error:', e);
        setIsPlaying(false);
        setAudioError('Failed to play the generated audio format in your browser.');
      };

      audio.play().catch((playErr) => {
        console.warn('Audio play was interrupted:', playErr);
        setIsPlaying(false);
      });
    } catch (e) {
      console.error('Failed to create Audio instance:', e);
      setIsPlaying(false);
    }
  };

  const providerLabel = selectedProvider === 'sarvam' ? 'Sarvam Bulbul' : 'ElevenLabs';

  return (
    <div className="audio-controls-container">
      {/* Voice Provider Selector */}
      <div className="tts-provider-selector" role="group" aria-label="Select Voice Provider">
        <span className="provider-selector-label">Voice Engine:</span>
        <div className="provider-options">
          <button
            type="button"
            className={`provider-pill ${selectedProvider === 'sarvam' ? 'active' : ''}`}
            onClick={() => handleProviderChange('sarvam')}
            title="Sarvam AI Bulbul (v4-flash) - Authentic Indian Hindi voice with native cadence"
            aria-pressed={selectedProvider === 'sarvam'}
          >
            <span className="provider-badge-icon">🇮🇳</span>
            <span className="provider-name">Sarvam Bulbul</span>
            <span className="provider-model-tag">v4-flash</span>
          </button>
          <button
            type="button"
            className={`provider-pill ${selectedProvider === 'elevenlabs' ? 'active' : ''}`}
            onClick={() => handleProviderChange('elevenlabs')}
            title="ElevenLabs Multilingual v2 - Expressive, warm neural voice"
            aria-pressed={selectedProvider === 'elevenlabs'}
          >
            <span className="provider-badge-icon">🎙️</span>
            <span className="provider-name">ElevenLabs</span>
            <span className="provider-model-tag">Multi v2</span>
          </button>
        </div>
      </div>

      {/* Main Action Bar (Play & Stop Buttons + Visualizer) */}
      <div className="audio-action-row">
        <div className="audio-action-buttons">
          {/* Play/Listen Translation Button */}
          <button
            type="button"
            className={`saas-audio-btn play-translation-btn ${isPlaying ? 'playing' : ''} ${isGenerating ? 'generating' : ''}`}
            onClick={handlePlayTranslation}
            disabled={isDisabled || !textToSpeak || isGenerating}
            title={`Listen in Hindi with ${providerLabel}`}
            aria-label={`Listen Hindi translation with ${providerLabel}`}
          >
            <div className="audio-btn-icon-box">
              {isGenerating ? (
                <span className="tts-spinner"></span>
              ) : isPlaying ? (
                <span className="mini-soundwave-icon">
                  <span className="mini-bar"></span>
                  <span className="mini-bar"></span>
                  <span className="mini-bar"></span>
                </span>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
              )}
            </div>
            <span className="btn-label">
              {isGenerating
                ? `Synthesizing with ${selectedProvider === 'sarvam' ? 'Bulbul v4' : 'ElevenLabs'}...`
                : isPlaying
                ? 'Playing Hindi Audio...'
                : `Listen (${selectedProvider === 'sarvam' ? 'Sarvam' : 'ElevenLabs'})`}
            </span>
          </button>

          {/* Stop Audio Button */}
          <button
            type="button"
            className="saas-audio-btn stop-action-btn"
            onClick={handleStopAudio}
            disabled={!isPlaying && !isGenerating}
            title="Stop Hindi audio playback"
            aria-label="Stop audio"
          >
            <div className="audio-btn-icon-box stop-icon-box">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                <rect x="5" y="5" width="14" height="14" rx="2" />
              </svg>
            </div>
            <span className="btn-label">Stop Audio</span>
          </button>
        </div>

        {/* Animated Sound-Wave Visualizer & Voice Indicator */}
        <div
          className={`soundwave-visualizer ${isPlaying ? 'active' : ''} ${isGenerating ? 'generating' : ''}`}
          title={`${providerLabel} (hi-IN)`}
        >
          <div className="soundwave-track">
            <span className="wave-bar bar-1"></span>
            <span className="wave-bar bar-2"></span>
            <span className="wave-bar bar-3"></span>
            <span className="wave-bar bar-4"></span>
            <span className="wave-bar bar-5"></span>
            <span className="wave-bar bar-6"></span>
            <span className="wave-bar bar-7"></span>
            <span className="wave-bar bar-8"></span>
          </div>
          <span className="soundwave-caption">
            {isGenerating
              ? `Synthesizing ${selectedProvider === 'sarvam' ? 'Bulbul v4' : 'ElevenLabs'}...`
              : isPlaying
              ? activeVoiceMeta || `${providerLabel} Active`
              : `${selectedProvider === 'sarvam' ? 'Sarvam Bulbul (v4-flash)' : 'ElevenLabs (Multi v2)'} Ready`}
          </span>
        </div>
      </div>

      {/* Audio Error Handling Banner with Setup Hints */}
      {audioError && (
        <div className="tts-error-strip fade-in">
          <span className="error-icon">⚠️</span>
          <div className="error-content">
            <div className="error-text">{audioError}</div>
            {audioHint && <div className="error-hint">👉 {audioHint}</div>}
          </div>
          <button
            type="button"
            className="tts-error-close"
            onClick={() => {
              setAudioError('');
              setAudioHint('');
            }}
            title="Dismiss error"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
