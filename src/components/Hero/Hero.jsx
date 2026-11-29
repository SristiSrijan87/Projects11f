import React from 'react';
import './Hero.css';

/**
 * Hero Component - SaaS Edition
 * Highlights "Break Language Barriers with AI" & "Speak naturally. Understand instantly."
 * Designed with refined typography and seamless flow into the Translator Card.
 */
export default function Hero() {
  return (
    <section id="home" className="hero-section">
      <div className="container hero-container">
        {/* Top Floating SaaS Badge */}
        <div className="hero-pill-badge">
          <span className="live-indicator-dot"></span>
          <span className="pill-text">BhashaAI v2.0 • Indic Neural Translation Engine</span>
          <span className="pill-arrow">→</span>
        </div>

        {/* Hero Heading (Required by Prompt) */}
        <h1 className="hero-title">
          Break Language Barriers <br className="hero-title-break" />
          <span className="hero-title-gradient">with AI</span>
        </h1>

        {/* Subtitle (Required by Prompt) */}
        <p className="hero-subtitle">
          Speak naturally. Understand instantly.
        </p>

        {/* Supporting SaaS text */}
        <p className="hero-description">
          Convert spoken and written multi-language conversations into authentic, culturally fluent Hindi in real-time.
        </p>

        {/* Micro Feature Pills for quick confidence */}
        <div className="hero-meta-bar">
          <div className="meta-item">
            <span className="meta-icon">⚡</span>
            <span>Zero Latency</span>
          </div>
          <span className="meta-divider">•</span>
          <div className="meta-item">
            <span className="meta-icon">🎙️</span>
            <span>Live Voice Dictation</span>
          </div>
          <span className="meta-divider">•</span>
          <div className="meta-item">
            <span className="meta-icon">🇮🇳</span>
            <span>Native Devanagari Speech</span>
          </div>
        </div>
      </div>
    </section>
  );
}
