import React, { useState, useEffect, useRef } from 'react';
import { API_BASE_URL } from '../../utils/apiConfig';
import './History.css';

/**
 * History Component for BhashaAI
 * Displays translation history stored in MongoDB via Mongoose.
 * 
 * Requirements:
 * - Save original text, Hindi translation, source language, translation date.
 * - Show recent translations.
 * - History page view with search, filter, and sound playback.
 * - Clear History button with confirmation dialog.
 * - Individual item deletion.
 * - Simple, clean, and beginner-friendly React code.
 */
export default function History({ onSelectHistoryItem, onBackToTranslator }) {
  const [historyList, setHistoryList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [playingId, setPlayingId] = useState(null);
  const [isGeneratingAudioId, setIsGeneratingAudioId] = useState(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [storageSource, setStorageSource] = useState('mongodb');
  const [isDbConnected, setIsDbConnected] = useState(true);

  // Audio element reference for sound playback
  const audioElementRef = useRef(null);
  const audioCacheRef = useRef({});

  // Fetch history on initial component mount and when search changes
  useEffect(() => {
    fetchHistory(searchQuery);
    return () => {
      if (audioElementRef.current) {
        audioElementRef.current.pause();
        audioElementRef.current = null;
      }
    };
  }, []);

  // Fetch translation history from backend API (MongoDB via Mongoose)
  const fetchHistory = async (query = '') => {
    setIsLoading(true);
    setError('');

    try {
      const url = query
        ? `${API_BASE_URL}/api/history?search=${encodeURIComponent(query)}&limit=50`
        : `${API_BASE_URL}/api/history?limit=50`;

      const response = await fetch(url);
      const data = await response.json();

      if (response.ok && data.success) {
        setHistoryList(data.history || []);
        setStorageSource(data.database || 'mongodb');
        setIsDbConnected(Boolean(data.connected));

        // Sync with browser localStorage as an offline safety backup
        try {
          localStorage.setItem('bhasha_ai_history_cache', JSON.stringify(data.history || []));
        } catch (e) {
          // Ignore localStorage errors
        }
      } else {
        throw new Error(data.error || 'Failed to fetch history from server.');
      }
    } catch (err) {
      console.warn('Backend history unreachable, checking local cache:', err.message);

      // Offline fallback: load from localStorage
      try {
        const cached = localStorage.getItem('bhasha_ai_history_cache');
        if (cached) {
          let list = JSON.parse(cached);
          if (query) {
            const q = query.toLowerCase();
            list = list.filter(
              (item) =>
                item.originalText.toLowerCase().includes(q) ||
                item.translatedText.toLowerCase().includes(q) ||
                (item.sourceLanguage && item.sourceLanguage.toLowerCase().includes(q))
            );
          }
          setHistoryList(list);
          setStorageSource('local_cache');
          setIsDbConnected(false);
        } else {
          setHistoryList([]);
          setError('Backend server is not running. Please start the backend with: npm run server');
        }
      } catch (cacheErr) {
        setHistoryList([]);
        setError('Could not connect to translation history server.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Search input handler with auto-submit or manual enter
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchHistory(searchQuery);
  };

  // Clear search input
  const handleClearSearch = () => {
    setSearchQuery('');
    fetchHistory('');
  };

  // Clear all history records (calls DELETE /api/history)
  const handleClearAllHistory = async () => {
    setIsClearing(true);
    setError('');

    try {
      const response = await fetch(`${API_BASE_URL}/api/history`, {
        method: 'DELETE',
      });
      const data = await response.json();

      if (response.ok && data.success) {
        setHistoryList([]);
        setShowClearConfirm(false);
        try {
          localStorage.removeItem('bhasha_ai_history_cache');
        } catch (e) {}
      } else {
        throw new Error(data.error || 'Failed to clear history.');
      }
    } catch (err) {
      console.warn('Backend clear failed, clearing local state:', err.message);
      // Fallback local clear
      setHistoryList([]);
      setShowClearConfirm(false);
      try {
        localStorage.removeItem('bhasha_ai_history_cache');
      } catch (e) {}
    } finally {
      setIsClearing(false);
    }
  };

  // Delete a single history item (calls DELETE /api/history/:id)
  const handleDeleteItem = async (id, e) => {
    e.stopPropagation();

    try {
      await fetch(`${API_BASE_URL}/api/history/${id}`, {
        method: 'DELETE',
      });
    } catch (err) {
      console.warn('Backend delete failed, removing locally:', err.message);
    }

    // Update UI immediately
    setHistoryList((prev) => {
      const updated = prev.filter((item) => item._id !== id);
      try {
        localStorage.setItem('bhasha_ai_history_cache', JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
  };

  // Copy Hindi translation to clipboard
  const handleCopyText = async (text, id, e) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error('Clipboard copy failed:', err);
    }
  };

  // Play audio for a specific Hindi translation item
  const handlePlayAudio = async (item, e) => {
    e.stopPropagation();

    // If this item is already playing, stop it
    if (playingId === item._id) {
      if (audioElementRef.current) {
        audioElementRef.current.pause();
        audioElementRef.current = null;
      }
      setPlayingId(null);
      return;
    }

    // Stop any other currently playing audio
    if (audioElementRef.current) {
      audioElementRef.current.pause();
      audioElementRef.current = null;
    }

    const textToSpeak = item.translatedText;
    if (!textToSpeak) return;

    // Check cache
    if (audioCacheRef.current[textToSpeak]) {
      playAudioUri(audioCacheRef.current[textToSpeak], item._id);
      return;
    }

    setIsGeneratingAudioId(item._id);

    try {
      const activeProvider = localStorage.getItem('bhasha_tts_provider') || 'sarvam';
      const response = await fetch(`${API_BASE_URL}/api/tts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: textToSpeak, provider: activeProvider }),
      });
      const data = await response.json();

      if (response.ok && data.success && data.audioBase64) {
        const audioUri = `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`;
        audioCacheRef.current[textToSpeak] = audioUri;
        playAudioUri(audioUri, item._id);
      } else {
        throw new Error('TTS server unavailable');
      }
    } catch (err) {
      // Fallback to browser Web Speech API
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(textToSpeak);
        utterance.lang = 'hi-IN';
        utterance.rate = 0.95;
        utterance.onstart = () => {
          setPlayingId(item._id);
          setIsGeneratingAudioId(null);
        };
        utterance.onend = () => setPlayingId(null);
        utterance.onerror = () => setPlayingId(null);
        window.speechSynthesis.speak(utterance);
      } else {
        setIsGeneratingAudioId(null);
      }
    }
  };

  const playAudioUri = (uri, id) => {
    const audio = new Audio(uri);
    audioElementRef.current = audio;
    audio.onplay = () => {
      setPlayingId(id);
      setIsGeneratingAudioId(null);
    };
    audio.onended = () => {
      setPlayingId(null);
      audioElementRef.current = null;
    };
    audio.onerror = () => {
      setPlayingId(null);
      setIsGeneratingAudioId(null);
      audioElementRef.current = null;
    };
    audio.play().catch(() => {
      setPlayingId(null);
      setIsGeneratingAudioId(null);
    });
  };

  // Format date helper: shows friendly relative time or standard date
  const formatTimestamp = (dateString) => {
    if (!dateString) return 'Just now';
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffMs = now - date;
      const diffMinutes = Math.floor(diffMs / (1000 * 60));
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

      if (diffMinutes < 1) return 'Just now';
      if (diffMinutes < 60) return `${diffMinutes}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays === 1) return 'Yesterday';
      if (diffDays < 7) return `${diffDays}d ago`;

      return date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch (e) {
      return 'Recent';
    }
  };

  return (
    <section className="history-page-section" id="history">
      <div className="container">
        {/* Top Header Card */}
        <div className="history-header-card">
          <div className="history-header-main">
            <div className="history-title-group">
              <button
                type="button"
                className="history-back-btn"
                onClick={onBackToTranslator}
                title="Return to Translator"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="19" y1="12" x2="5" y2="12"></line>
                  <polyline points="12 19 5 12 12 5"></polyline>
                </svg>
                <span>Back to Translator</span>
              </button>

              <div className="history-heading-wrap">
                <div className="history-icon-badge">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10"></circle>
                    <polyline points="12 6 12 12 16 14"></polyline>
                  </svg>
                </div>
                <div>
                  <h1 className="history-title">Translation History</h1>
                  <p className="history-subtitle">
                    Saved translations powered by <span className="highlight-tag">MongoDB & Mongoose</span>
                  </p>
                </div>
              </div>
            </div>

            {/* Storage & Record Counters */}
            <div className="history-meta-badges">
              <div className={`db-status-badge ${isDbConnected ? 'connected' : 'offline'}`}>
                <span className="status-dot"></span>
                <span>{isDbConnected ? 'MongoDB Connected' : 'Memory / Local Cache'}</span>
              </div>
              <div className="history-count-badge">
                <strong>{historyList.length}</strong> {historyList.length === 1 ? 'Record' : 'Records'}
              </div>
            </div>
          </div>

          {/* Action Row: Search and Clear History */}
          <div className="history-toolbar">
            <form onSubmit={handleSearchSubmit} className="history-search-form">
              <div className="search-input-wrapper">
                <svg className="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8"></circle>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                </svg>
                <input
                  type="text"
                  placeholder="Search translations by text, Hindi, or language..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (!e.target.value) fetchHistory('');
                  }}
                  className="history-search-input"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    className="search-clear-btn"
                    title="Clear search"
                  >
                    ×
                  </button>
                )}
              </div>
              <button type="submit" className="history-search-btn">
                Search
              </button>
            </form>

            <div className="history-action-buttons">
              <button
                type="button"
                className="history-refresh-btn"
                onClick={() => fetchHistory(searchQuery)}
                title="Refresh history from MongoDB"
                disabled={isLoading}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={isLoading ? 'spin-icon' : ''}>
                  <path d="M23 4v6h-6"></path>
                  <path d="M1 20v-6h6"></path>
                  <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
                </svg>
                <span>Refresh</span>
              </button>

              {historyList.length > 0 && (
                <button
                  type="button"
                  className="history-clear-btn"
                  onClick={() => setShowClearConfirm(true)}
                  title="Clear all translations"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 6 5 6 21 6"></polyline>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                    <line x1="10" y1="11" x2="10" y2="17"></line>
                    <line x1="14" y1="11" x2="14" y2="17"></line>
                  </svg>
                  <span>Clear History</span>
                </button>
              )}
            </div>
          </div>

          {/* Clear History Confirmation Banner */}
          {showClearConfirm && (
            <div className="clear-confirm-banner">
              <div className="clear-confirm-message">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#EF4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="12" y1="8" x2="12" y2="12"></line>
                  <line x1="12" y1="16" x2="12.01" y2="16"></line>
                </svg>
                <span>
                  Are you sure you want to delete all <strong>{historyList.length}</strong> history records from MongoDB? This action cannot be undone.
                </span>
              </div>
              <div className="clear-confirm-actions">
                <button
                  type="button"
                  className="confirm-yes-btn"
                  onClick={handleClearAllHistory}
                  disabled={isClearing}
                >
                  {isClearing ? 'Clearing...' : 'Yes, Clear All'}
                </button>
                <button
                  type="button"
                  className="confirm-cancel-btn"
                  onClick={() => setShowClearConfirm(false)}
                  disabled={isClearing}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Loading Spinner */}
        {isLoading && (
          <div className="history-loading-wrap">
            <div className="history-spinner"></div>
            <p>Loading translations from MongoDB...</p>
          </div>
        )}

        {/* Error Notice */}
        {error && !isLoading && (
          <div className="history-error-card">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth="2">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="12"></line>
              <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
            <div className="error-text">
              <strong>Connection Notice:</strong> {error}
            </div>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && historyList.length === 0 && (
          <div className="history-empty-state">
            <div className="empty-icon-wrap">
              <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                <polyline points="14 2 14 8 20 8"></polyline>
                <line x1="16" y1="13" x2="8" y2="13"></line>
                <line x1="16" y1="17" x2="8" y2="17"></line>
                <polyline points="10 9 9 9 8 9"></polyline>
              </svg>
            </div>
            <h3 className="empty-title">
              {searchQuery ? 'No matching translations found' : 'No translation history yet'}
            </h3>
            <p className="empty-desc">
              {searchQuery
                ? `No translations match "${searchQuery}". Try a different keyword or clear the search.`
                : 'Every translation you make with BhashaAI is automatically saved to MongoDB with date and language tags.'}
            </p>
            {searchQuery ? (
              <button
                type="button"
                className="empty-action-btn"
                onClick={handleClearSearch}
              >
                Clear Search
              </button>
            ) : (
              <button
                type="button"
                className="empty-action-btn"
                onClick={onBackToTranslator}
              >
                Start Translating Now
              </button>
            )}
          </div>
        )}

        {/* Translation History Cards List */}
        {!isLoading && historyList.length > 0 && (
          <div className="history-cards-grid">
            {historyList.map((item, index) => {
              const isItemPlaying = playingId === item._id;
              const isItemGenerating = isGeneratingAudioId === item._id;
              const isItemCopied = copiedId === item._id;

              return (
                <div
                  key={item._id || index}
                  className="history-card"
                  onClick={() => onSelectHistoryItem && onSelectHistoryItem(item)}
                  title="Click to load into Translator"
                >
                  {/* Top Metadata Row */}
                  <div className="history-card-header">
                    <div className="language-badge-pair">
                      <span className="lang-pill source">
                        {item.sourceLanguage || 'Auto Detect'}
                      </span>
                      <span className="lang-arrow">→</span>
                      <span className="lang-pill target">
                        {item.targetLanguage || 'Hindi'}
                      </span>
                    </div>

                    <div className="card-right-meta">
                      <time className="history-time" dateTime={item.createdAt}>
                        {formatTimestamp(item.createdAt)}
                      </time>
                      <button
                        type="button"
                        className="item-delete-btn"
                        onClick={(e) => handleDeleteItem(item._id, e)}
                        title="Delete from history"
                        aria-label="Delete this translation"
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="3 6 5 6 21 6"></polyline>
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        </svg>
                      </button>
                    </div>
                  </div>

                  {/* Original Text Section */}
                  <div className="history-original-section">
                    <span className="section-label">ORIGINAL</span>
                    <p className="original-text-content">{item.originalText}</p>
                  </div>

                  {/* Hindi Translation Section */}
                  <div className="history-translated-section">
                    <span className="section-label hindi-label">HINDI TRANSLATION</span>
                    <p className="translated-hindi-text devanagari-font">
                      {item.translatedText}
                    </p>
                    {item.phonetic && (
                      <p className="history-phonetic-text">
                        🗣️ <em>{item.phonetic}</em>
                      </p>
                    )}
                  </div>

                  {/* Action Bar for each Card */}
                  <div className="history-card-actions">
                    <button
                      type="button"
                      className="card-action-btn load-btn"
                      onClick={() => onSelectHistoryItem && onSelectHistoryItem(item)}
                      title="Load this translation into the Translator"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                        <polyline points="14 2 14 8 20 8"></polyline>
                        <line x1="12" y1="18" x2="12" y2="12"></line>
                        <line x1="9" y1="15" x2="15" y2="15"></line>
                      </svg>
                      <span>Use in Translator</span>
                    </button>

                    <button
                      type="button"
                      className={`card-action-btn copy-btn ${isItemCopied ? 'copied' : ''}`}
                      onClick={(e) => handleCopyText(item.translatedText, item._id, e)}
                      title="Copy Hindi translation"
                    >
                      {isItemCopied ? (
                        <>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="20 6 9 17 4 12"></polyline>
                          </svg>
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                          </svg>
                          <span>Copy</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      className={`card-action-btn play-btn ${isItemPlaying ? 'playing' : ''}`}
                      onClick={(e) => handlePlayAudio(item, e)}
                      disabled={isItemGenerating}
                      title={isItemPlaying ? 'Stop audio' : 'Listen to Hindi translation'}
                    >
                      {isItemGenerating ? (
                        <>
                          <div className="mini-spinner"></div>
                          <span>Voice AI...</span>
                        </>
                      ) : isItemPlaying ? (
                        <>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="6" y="4" width="4" height="16"></rect>
                            <rect x="14" y="4" width="4" height="16"></rect>
                          </svg>
                          <span>Stop</span>
                        </>
                      ) : (
                        <>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
                            <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>
                          </svg>
                          <span>Listen</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
