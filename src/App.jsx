import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar/Navbar';
import Hero from './components/Hero/Hero';
import TranslatorCard from './components/Translator/TranslatorCard';
import HowItWorks from './components/HowItWorks/HowItWorks';
import Features from './components/Features/Features';
import History from './components/History/History';
import Footer from './components/Footer/Footer';
import './styles/App.css';

/**
 * Main Application Component for BhashaAI
 * Premium AI SaaS Redesign with Translation History (MongoDB & Mongoose)
 */
function App() {
  const [currentView, setCurrentView] = useState('translator'); // 'translator' | 'history'
  const [preloadItem, setPreloadItem] = useState(null);

  // Sync state with URL hash (#history or #translator)
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash;
      if (hash === '#history') {
        setCurrentView('history');
      } else if (hash === '#translator' || hash === '#home') {
        setCurrentView('translator');
      }
    };

    // Check initial hash on load
    handleHashChange();

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Handle switching view
  const handleNavigateView = (view) => {
    setCurrentView(view);
    if (view === 'history') {
      window.location.hash = '#history';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      window.location.hash = '#translator';
    }
  };

  // Handle clicking "Use in Translator" on a history card
  const handleSelectHistoryItem = (item) => {
    setPreloadItem(item);
    setCurrentView('translator');
    window.location.hash = '#translator';
    setTimeout(() => {
      const el = document.getElementById('translator');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 120);
  };

  return (
    <div className="app-wrapper">
      {/* Decorative Ambient Purple Glow Backdrops & Card Spotlight */}
      <div className="ambient-glow-top" aria-hidden="true" />
      <div className="ambient-card-spotlight" aria-hidden="true" />
      <div className="ambient-glow-bottom" aria-hidden="true" />

      {/* 1. Navbar with History Navigation */}
      <Navbar currentView={currentView} onNavigateView={handleNavigateView} />

      {/* Main Content Area */}
      <main className="main-content">
        {currentView === 'history' ? (
          /* Dedicated History Page (MongoDB & Mongoose) */
          <History
            onSelectHistoryItem={handleSelectHistoryItem}
            onBackToTranslator={() => handleNavigateView('translator')}
          />
        ) : (
          /* Main Translator Suite */
          <>
            {/* 2 & 3. Hero Section */}
            <Hero />

            {/* 4 to 14. Main Translator Card with History Preload & Quick History Peek */}
            <TranslatorCard
              preloadItem={preloadItem}
              onOpenHistory={() => handleNavigateView('history')}
            />

            {/* 15. How It Works Section */}
            <HowItWorks />

            {/* 16. Features Section */}
            <Features />
          </>
        )}
      </main>

      {/* 17. Footer */}
      <Footer />
    </div>
  );
}

export default App;
