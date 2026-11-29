import React from 'react';
import './Features.css';

/**
 * Features Component
 * Highlights the key features and capabilities of BhashaAI.
 */
export default function Features() {
  const featureList = [
    {
      icon: '🎯',
      title: 'Context-Aware Translation',
      description:
        'Translates entire concepts rather than literal words, ensuring natural sentence structure and culturally accurate Hindi phrases.',
      tag: 'Accuracy',
    },
    {
      icon: '🎙️',
      title: 'Voice-to-Text Dictation',
      description:
        'Hands-free speech recognition enables you to simply talk into your microphone and see your speech transcribed instantly.',
      tag: 'Speech-to-Text',
    },
    {
      icon: '🔊',
      title: 'Natural Hindi Audio Playback',
      description:
        'Listen to your translation spoken aloud in crisp, natural Hindi Devanagari pronunciation with playback control.',
      tag: 'Text-to-Speech',
    },
    {
      icon: '⚡',
      title: 'Smart Auto Language Detect',
      description:
        'Automatically identifies whether input is English, Spanish, French, German, or regional Indian dialects seamlessly.',
      tag: 'Intelligence',
    },
    {
      icon: '📋',
      title: 'One-Click Instant Copy',
      description:
        'Quickly copy Devanagari text to your clipboard with clear visual verification, ready for chat, documents, or messaging.',
      tag: 'Utility',
    },
    {
      icon: '🛡️',
      title: 'Privacy & Client-First Design',
      description:
        'No data tracking or external data mining. Your input remains private, local, and secure in the browser session.',
      tag: 'Security',
    },
  ];

  return (
    <section id="features" className="features-section">
      <div className="container">
        {/* Section Header */}
        <div className="section-header text-center">
          <div className="section-eyebrow">
            <span>🚀 Intelligent Capabilities</span>
          </div>
          <h2 className="section-title">Why Choose BhashaAI?</h2>
          <p className="section-subtitle">
            Engineered with modern AI principles to make language translation effortless, accurate, and accessible to everyone.
          </p>
        </div>

        {/* Feature Cards Grid */}
        <div className="features-grid">
          {featureList.map((feature, idx) => (
            <div key={idx} className="feature-card">
              <div className="feature-top">
                <div className="feature-icon-box">
                  <span className="feature-icon">{feature.icon}</span>
                </div>
                <span className="feature-tag">{feature.tag}</span>
              </div>
              <h3 className="feature-title">{feature.title}</h3>
              <p className="feature-description">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
