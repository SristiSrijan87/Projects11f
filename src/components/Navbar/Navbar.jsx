import React from 'react';
import './Navbar.css';

/**
 * Navbar Component
 * Displays the BhashaAI logo, navigation links, History page toggle, and placement project badge.
 */
export default function Navbar({ currentView = 'translator', onNavigateView }) {
  const handleNavClick = (view, anchor = null) => {
    if (onNavigateView) {
      onNavigateView(view);
    }
    if (anchor) {
      window.location.hash = anchor;
    } else {
      window.location.hash = view === 'history' ? '#history' : '#translator';
    }
  };

  return (
    <header className="navbar-container">
      <div className="container navbar-content">
        {/* Brand Logo & Title */}
        <a
          href="#home"
          className="navbar-brand"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('translator', '#home');
          }}
        >
          <div className="logo-icon-wrap">
            <img src="/logo.svg" alt="BhashaAI Logo" className="navbar-logo" />
          </div>
          <div className="brand-text-wrap">
            <span className="brand-name">
              Bhasha<span className="brand-highlight">AI</span>
            </span>
            <span className="brand-subtext">Indic Translation Engine</span>
          </div>
        </a>

        {/* Navigation Links */}
        <nav className="navbar-links">
          <button
            type="button"
            className={`nav-link-btn ${currentView === 'translator' ? 'active' : ''}`}
            onClick={() => handleNavClick('translator', '#translator')}
          >
            Translator
          </button>

          <button
            type="button"
            className={`nav-link-btn history-tab-btn ${currentView === 'history' ? 'active' : ''}`}
            onClick={() => handleNavClick('history', '#history')}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <polyline points="12 6 12 12 16 14"></polyline>
            </svg>
            <span>History</span>
          </button>

          <a
            href="#how-it-works"
            className="nav-link"
            onClick={(e) => {
              if (currentView !== 'translator') {
                e.preventDefault();
                handleNavClick('translator', '#how-it-works');
                setTimeout(() => {
                  const el = document.getElementById('how-it-works');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }, 100);
              }
            }}
          >
            How It Works
          </a>

          <a
            href="#features"
            className="nav-link"
            onClick={(e) => {
              if (currentView !== 'translator') {
                e.preventDefault();
                handleNavClick('translator', '#features');
                setTimeout(() => {
                  const el = document.getElementById('features');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }, 100);
              }
            }}
          >
            Features
          </a>
        </nav>

        {/* Right CTA / Placement Badge */}
        <div className="navbar-actions">
          <button
            type="button"
            className={`nav-history-icon-btn ${currentView === 'history' ? 'active' : ''}`}
            onClick={() => handleNavClick(currentView === 'history' ? 'translator' : 'history')}
            title={currentView === 'history' ? 'Back to Translator' : 'View Translation History (MongoDB)'}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <polyline points="12 6 12 12 16 14"></polyline>
            </svg>
            <span className="btn-label">{currentView === 'history' ? 'Translator' : 'History'}</span>
          </button>

          <span className="project-badge">
            <span className="badge-dot"></span>
            MongoDB + Gemini AI
          </span>
        </div>
      </div>
    </header>
  );
}
