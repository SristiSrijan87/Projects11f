import React, { useState, useEffect, useRef } from 'react';
import { SOURCE_LANGUAGES, TARGET_LANGUAGE } from '../../data/mockTranslations';
import './LanguageSelector.css';

/**
 * Searchable LanguageSelector Component
 * Features:
 * - Searchable dropdown with real-time filtering
 * - Regional filtering tabs (All, Indian Languages, Global)
 * - Clear badges for Voice Recognition support vs Text Only
 * - Auto Detect with live detected language tag
 * - Fixed Hindi target display
 * - Clear unsupported language feedback
 */
export default function LanguageSelector({
  sourceLang,
  onSourceLangChange,
  detectedLabel,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'indian' | 'global'

  const dropdownRef = useRef(null);
  const searchInputRef = useRef(null);

  // Currently selected language object
  const currentLang =
    SOURCE_LANGUAGES.find((lang) => lang.code === sourceLang) || SOURCE_LANGUAGES[0];

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Close on Escape key
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 100);
    } else {
      setSearchQuery('');
      setActiveTab('all');
    }
  }, [isOpen]);

  // Filter languages based on search query and region tab
  const filteredLanguages = SOURCE_LANGUAGES.filter((lang) => {
    // Tab filter
    if (activeTab === 'indian' && lang.region !== 'indian' && lang.code !== 'auto') {
      return false;
    }
    if (activeTab === 'global' && lang.region !== 'global' && lang.code !== 'auto') {
      return false;
    }

    // Search query filter
    if (!searchQuery.trim()) return true;

    const query = searchQuery.toLowerCase().trim();
    return (
      lang.name.toLowerCase().includes(query) ||
      (lang.nativeName && lang.nativeName.toLowerCase().includes(query)) ||
      lang.code.toLowerCase().includes(query)
    );
  });

  // Handle language selection
  const handleSelectLanguage = (langCode) => {
    onSourceLangChange(langCode);
    setIsOpen(false);
  };

  return (
    <div className="lang-selector-bar" ref={dropdownRef}>
      {/* Source Language Searchable Selector */}
      <div className="lang-box source-box">
        <div className="lang-label-row">
          <span className="lang-label">Input Language</span>

          {/* Show detected language tag when in Auto Detect mode */}
          {sourceLang === 'auto' && detectedLabel && (
            <span className="detected-pill" title="Auto-detected input language">
              <span className="sparkle-dot">✦</span>
              {detectedLabel}
            </span>
          )}
        </div>

        {/* Dropdown Trigger Button */}
        <div className="dropdown-container">
          <button
            type="button"
            className={`searchable-dropdown-trigger ${isOpen ? 'open' : ''}`}
            onClick={() => setIsOpen(!isOpen)}
            aria-expanded={isOpen}
            aria-label="Select source language"
          >
            <div className="trigger-lang-info">
              <span className="trigger-flag">{currentLang.flag}</span>
              <div className="trigger-names">
                <span className="trigger-primary-name">{currentLang.name}</span>
                {currentLang.nativeName && currentLang.code !== 'auto' && (
                  <span className="trigger-native-name">({currentLang.nativeName})</span>
                )}
              </div>
            </div>

            <div className="trigger-right-tags">
              {currentLang.speechSupported ? (
                <span className="voice-support-badge voice" title="Voice dictation and text translation supported">
                  🎙️ Voice + Text
                </span>
              ) : (
                <span className="voice-support-badge text-only" title="Text translation supported (browser voice limited)">
                  ⌨️ Text Only
                </span>
              )}
              <span className={`trigger-chevron ${isOpen ? 'rotated' : ''}`}>▾</span>
            </div>
          </button>

          {/* Searchable Dropdown Popover */}
          {isOpen && (
            <div className="searchable-popover fade-in">
              {/* Search Bar */}
              <div className="popover-search-box">
                <div className="search-icon-wrap">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                </div>
                <input
                  ref={searchInputRef}
                  type="text"
                  className="popover-search-input"
                  placeholder="Search language or dialect (e.g. Tamil, French)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Filter languages"
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="search-clear-btn"
                    onClick={() => setSearchQuery('')}
                    title="Clear search"
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* Regional Category Filter Tabs */}
              <div className="popover-tabs">
                <button
                  type="button"
                  className={`tab-btn ${activeTab === 'all' ? 'active' : ''}`}
                  onClick={() => setActiveTab('all')}
                >
                  All ({SOURCE_LANGUAGES.length})
                </button>
                <button
                  type="button"
                  className={`tab-btn ${activeTab === 'indian' ? 'active' : ''}`}
                  onClick={() => setActiveTab('indian')}
                >
                  🇮🇳 Indian Languages
                </button>
                <button
                  type="button"
                  className={`tab-btn ${activeTab === 'global' ? 'active' : ''}`}
                  onClick={() => setActiveTab('global')}
                >
                  🌍 Global Languages
                </button>
              </div>

              {/* Languages List */}
              <div className="popover-list-container">
                {filteredLanguages.length > 0 ? (
                  <div className="languages-grid-list">
                    {filteredLanguages.map((lang) => {
                      const isSelected = lang.code === sourceLang;
                      return (
                        <button
                          key={lang.code}
                          type="button"
                          className={`lang-option-item ${isSelected ? 'selected' : ''}`}
                          onClick={() => handleSelectLanguage(lang.code)}
                        >
                          <div className="option-left">
                            <span className="option-flag">{lang.flag}</span>
                            <div className="option-labels">
                              <span className="option-name">{lang.name}</span>
                              {lang.nativeName && (
                                <span className="option-native">{lang.nativeName}</span>
                              )}
                            </div>
                          </div>

                          <div className="option-right">
                            {lang.speechSupported ? (
                              <span className="speech-tag speech-ok" title="Voice dictation supported">
                                🎙️ Voice
                              </span>
                            ) : (
                              <span className="speech-tag speech-limited" title="Voice not supported by browser SpeechRecognition — text input supported">
                                ⌨️ Text Only
                              </span>
                            )}
                            {isSelected && <span className="option-check">✓</span>}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  /* Unsupported Language State */
                  <div className="unsupported-language-state">
                    <div className="unsupported-icon">🔍</div>
                    <h5 className="unsupported-title">
                      No matching language for "{searchQuery}"
                    </h5>
                    <p className="unsupported-desc">
                      BhashaAI currently supports 24+ major Indian official languages and global languages into Hindi.
                    </p>
                    <button
                      type="button"
                      className="reset-search-btn"
                      onClick={() => setSearchQuery('')}
                    >
                      View All Supported Languages
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Center Directional Flow Indicator */}
      <div className="lang-swap-container" title="Translates directly into Hindi">
        <div className="swap-icon-circle">
          <svg
            className="swap-arrow"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 12h14" />
            <path d="m12 5 7 7-7 7" />
          </svg>
        </div>
      </div>

      {/* Target Language (Fixed to Hindi) */}
      <div className="lang-box target-box">
        <div className="lang-label-row">
          <span className="lang-label">To Language</span>
          <span className="target-lock-pill">Target Fixed</span>
        </div>

        <div className="target-fixed-card">
          <span className="target-flag">{TARGET_LANGUAGE.flag}</span>
          <div className="target-title-wrap">
            <span className="target-primary-name">{TARGET_LANGUAGE.name}</span>
            <span className="target-devanagari-badge">{TARGET_LANGUAGE.nativeName}</span>
          </div>
          <div className="target-status-indicator" title="Engine optimized for Hindi">
            <span className="status-ping"></span>
            <span className="status-tag">Ready</span>
          </div>
        </div>
      </div>
    </div>
  );
}
