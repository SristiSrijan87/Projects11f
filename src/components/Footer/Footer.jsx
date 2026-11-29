import React from 'react';
import './Footer.css';

/**
 * Footer Component
 * Professional footer with branding, tech stack overview,
 * quick navigation, and college placement project credit.
 */
export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer-container">
      <div className="container footer-content">
        {/* Top Footer Section */}
        <div className="footer-top">
          {/* Brand & Mission */}
          <div className="footer-brand-col">
            <div className="footer-logo-row">
              <img src="/logo.svg" alt="BhashaAI Logo" className="footer-logo" />
              <span className="footer-brand-name">
                Bhasha<span className="brand-highlight">AI</span>
              </span>
            </div>
            <p className="footer-tagline">
              Break language barriers with AI. Empowering communication through intelligent,
              contextual translation into natural Hindi.
            </p>
            <div className="tech-pills-list">
              <span className="tech-pill">React</span>
              <span className="tech-pill">Vite</span>
              <span className="tech-pill">JavaScript</span>
              <span className="tech-pill">CSS3</span>
            </div>
          </div>

          {/* Quick Links Column */}
          <div className="footer-links-col">
            <h4 className="footer-heading">Navigation</h4>
            <ul className="footer-links">
              <li><a href="#home">Home</a></li>
              <li><a href="#translator">AI Translator</a></li>
              <li><a href="#how-it-works">How It Works</a></li>
              <li><a href="#features">Features</a></li>
            </ul>
          </div>

          {/* Project Details Column */}
          <div className="footer-links-col">
            <h4 className="footer-heading">Project Highlights</h4>
            <ul className="footer-links">
              <li><span>Speech-to-Speech Engine</span></li>
              <li><span>Dual-Mode Language Detection</span></li>
              <li><span>Devanagari Typography</span></li>
              <li><span>Accessible Color System</span></li>
            </ul>
          </div>

          {/* Academic / Placement Badge */}
          <div className="footer-academic-col">
            <div className="academic-card">
              <span className="academic-badge">Academic Project</span>
              <h5 className="academic-title">College Placement Portfolio</h5>
              <p className="academic-desc">
                Developed as a showcase frontend engineering project demonstrating modern React architecture,
                reusable components, and clean UI/UX standards.
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="footer-bottom">
          <p className="copyright-text">
            © {currentYear} <strong>BhashaAI</strong>. All rights reserved. Crafted for campus recruitment & evaluation.
          </p>
          <div className="footer-bottom-links">
            <a href="#home">Back to top ↑</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
