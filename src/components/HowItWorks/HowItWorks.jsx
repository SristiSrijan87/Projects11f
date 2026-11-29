import React from 'react';
import './HowItWorks.css';

/**
 * HowItWorks Component
 * Explains the 3-step translation process with modern startup cards.
 */
export default function HowItWorks() {
  const steps = [
    {
      stepNumber: '01',
      icon: '🎙️',
      title: 'Input Text or Voice',
      description:
        'Type your sentence in the input box or click the microphone button to dictate naturally in your preferred language.',
      badge: 'Step 1: Input',
    },
    {
      stepNumber: '02',
      icon: '🧠',
      title: 'Neural Indic AI Processing',
      description:
        'Our smart language engine analyzes grammatical structure, idioms, and contextual meaning rather than crude literal translation.',
      badge: 'Step 2: Analysis',
    },
    {
      stepNumber: '03',
      icon: '🇮🇳',
      title: 'Instant Hindi Text & Speech',
      description:
        'Receive precise Hindi Devanagari script, Romanized pronunciation, copy functionality, and crystal-clear audio playback.',
      badge: 'Step 3: Output',
    },
  ];

  return (
    <section id="how-it-works" className="how-it-works-section">
      <div className="container">
        {/* Section Heading */}
        <div className="section-header text-center">
          <div className="section-eyebrow">
            <span>✨ Seamless Workflow</span>
          </div>
          <h2 className="section-title">How BhashaAI Works</h2>
          <p className="section-subtitle">
            Three simple steps to translate your thoughts into fluent, natural Hindi.
          </p>
        </div>

        {/* Steps Grid */}
        <div className="steps-grid">
          {steps.map((item, index) => (
            <div key={index} className="step-card">
              <div className="step-card-header">
                <span className="step-number">{item.stepNumber}</span>
                <span className="step-badge">{item.badge}</span>
              </div>
              <div className="step-icon-wrapper">
                <span className="step-icon">{item.icon}</span>
              </div>
              <h3 className="step-title">{item.title}</h3>
              <p className="step-description">{item.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
