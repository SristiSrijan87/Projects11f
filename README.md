# BhashaAI - Break Language Barriers with AI 🌐

> **College Placement Project**  
> A modern, responsive AI translation web application built with **React**, **Vite**, **JavaScript**, and **Modular CSS**.

---

## 🎨 Design Philosophy & Theme
- **Aesthetic**: White and soft purple theme (`#7C3AED`, `#8B5CF6`, `#F5F3FF`)
- **Look & Feel**: Clean, premium AI startup aesthetic with rounded cards, subtle purple glow shadows, and smooth micro-animations.
- **Typography**: Dual-font design combining **Plus Jakarta Sans** for modern UI and **Noto Sans Devanagari** for clear, authentic Hindi rendering.
- **Responsiveness**: Mobile-first and desktop-optimized layout with adaptive flex and grid containers.

---

## 🚀 Key Website Sections & Features

1. **Navbar**:
   - Modern BhashaAI logo with neural wave motif
   - Smooth navigation links (`Translator`, `How It Works`, `Features`)
   - College Placement Project status badge and "Try Demo" CTA
2. **Hero Section**:
   - Primary Heading: **"Break Language Barriers with AI"**
   - Subtitle: **"Speak naturally. Understand instantly."**
   - Live AI status pill and highlight badges
3. **Main Translator Card**:
   - **Searchable Source Language Selector**: Includes **Auto Detect** ✨ along with 24+ languages across Indian (Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi, Urdu, Odia, Sanskrit, Assamese) and global categories (Spanish, French, German, Japanese, Russian, Arabic, Portuguese, Italian, Korean, Chinese). Features instant search, regional filter tabs, and clear labels for voice recognition vs text-only compatibility.
   - **Target Language Indicator**: Fixed to **Hindi (हिन्दी)** with native flag and locked status tag
   - **Text Input Area**: Clean textarea with a 1000-character counter, clear button (✕), and 1-click sample prompts for instant presentation
   - **Microphone Button**: Voice-to-text dictation utilizing the browser's Web Speech Recognition API with pulse recording animation and user-friendly fallback
   - **Translate Button**: Gradient action button with dual-engine neural translation (Google Neural Indic Engine + Contextual Idioms Matrix + Gemini AI)
   - **Original Text Display**: Shows the recognized input and source language
   - **Hindi Translation Display**: Large, high-contrast Devanagari text display
   - **Pronunciation Guide**: Romanized Hindi transliteration (e.g., *"Aap kaise hain?"*)
   - **Copy Translation Button**: Copies the Hindi text with instant visual *"Copied! ✓"* feedback
   - **Dual Voice Engine Selector**: Allows toggling between **Sarvam Bulbul** (`bulbul:v4-flash`, native Indian persona `ishita_enhi_companion`) and **ElevenLabs** (`eleven_multilingual_v2`, expressive voice `Sarah`)
   - **Listen to Hindi Translation Button**: Audio playback powered by authentic neural TTS with browser voice fallback
   - **Stop Audio Button**: Immediate audio cancellation with an animated equalizer visualizer
   - **Quick History Status Bar**: Real-time MongoDB auto-save indicator with one-click shortcut to the History page
4. **Translation History Page (MongoDB & Mongoose)**:
   - **Full-page Dedicated View**: Complete history management with clean cards, language badges, and relative timestamps
   - **MongoDB & Mongoose Persistence**: Stores `originalText`, `translatedText`, `sourceLanguage`, `targetLanguage`, and `createdAt`
   - **Live Search & Filter**: Real-time search across original text, Hindi translations, and language names
   - **Card Actions**: One-click **"Use in Translator"** to load any past translation back into the translator, **"Copy"**, **"Listen"** (natural Hindi TTS), and **"Delete"** individual records
   - **Clear History**: Confirmation-protected button to wipe history from MongoDB
   - **Offline Resilience**: Automatically switches between MongoDB database storage and in-memory/browser cache fallback so the UI never crashes if MongoDB is offline
5. **How It Works Section**:
   - 3-step structured cards (`01 Input Voice/Text`, `02 Neural Indic NLP Processing`, `03 Instant Hindi Audio & Text`)
6. **Features Section**:
   - 6 AI startup capability cards (Context-Aware, Live Dictation, Natural Speech Synthesis, Smart Auto-Detection, Instant Copy, Privacy-First Architecture)
7. **Footer**:
   - Branding, mission statement, tech stack badges, project highlights, navigation links, and placement project copyright credits.

---

## 📁 Project Architecture & Components

```
bhasha-ai/
├── public/
│   └── logo.svg                     # Custom BhashaAI SVG logo
├── server/                          # Backend (Node.js, Express, MongoDB, Gemini)
│   ├── models/
│   │   └── Translation.js           # Mongoose Schema & Model for History
│   ├── server.js                    # Express API with Gemini & Mongoose routes
│   ├── ttsService.js                # Neural Hindi Text-to-Speech service
│   ├── test-history.js              # Automated test suite for History endpoints
│   ├── package.json                 # Backend dependencies (mongoose, express, etc.)
│   ├── .env                         # Server environment variables (API keys & Mongo URI)
│   └── .env.example                 # Environment variables template
├── src/
│   ├── components/
│   │   ├── Navbar/
│   │   │   ├── Navbar.jsx           # Top navigation bar with History toggle
│   │   │   └── Navbar.css           # Navbar styling
│   │   ├── Hero/
│   │   │   ├── Hero.jsx             # Hero headline & subtitle
│   │   │   └── Hero.css             # Hero layout & badges
│   │   ├── Translator/
│   │   │   ├── TranslatorCard.jsx   # Core translation controller
│   │   │   ├── TranslatorCard.css   # Dual-panel card & history link bar
│   │   │   ├── LanguageSelector.jsx # Source dropdown & Hindi badge
│   │   │   ├── LanguageSelector.css # Selector styling
│   │   │   ├── AudioControls.jsx    # Listen & Stop speech synthesis
│   │   │   └── AudioControls.css    # Audio buttons & equalizer
│   │   ├── History/
│   │   │   ├── History.jsx          # Translation History page (MongoDB)
│   │   │   └── History.css          # History cards, search, and modal styling
│   │   ├── HowItWorks/
│   │   │   ├── HowItWorks.jsx       # 3-step workflow
│   │   │   └── HowItWorks.css       # Step card styling
│   │   ├── Features/
│   │   │   ├── Features.jsx         # 6 feature cards
│   │   │   └── Features.css         # Grid styling
│   │   └── Footer/
│   │       ├── Footer.jsx           # Footer layout & credits
│   │       └── Footer.css           # Footer styling
│   ├── data/
│   │   └── mockTranslations.js      # Dictionary, sample prompts & translator logic
│   ├── styles/
│   │   ├── index.css                # Global design system, theme variables & resets
│   │   └── App.css                  # Page layout & ambient background glows
│   ├── App.jsx                      # Main application orchestrator & router
│   └── main.jsx                     # React DOM entry point
├── index.html                       # HTML template with Google Fonts
├── package.json                     # Frontend scripts & dependencies
├── vite.config.js                   # Vite configuration
└── README.md                        # Documentation
```

---

## 💻 How to Run the Project Locally

### 1. Configure the Gemini API Key & MongoDB (Backend)
1. Open the [server/.env](file:///Users/sristisrijan/Downloads/project1_1f/server/.env) file.
2. Get your free API key from Google AI Studio: [https://aistudio.google.com/](https://aistudio.google.com/).
3. Paste your key and MongoDB URI:
```env
GEMINI_API_KEY=your_actual_gemini_api_key_here
MONGODB_URI=mongodb://127.0.0.1:27017/bhasha-ai
PORT=5000
```
> 🔒 **Security Guarantee**: The API key is stored strictly on the server and is **never** bundled or exposed in client-side React code.

---

### 2. Start the Backend Server (Express + Gemini API)
From the project root:
```bash
npm run server
```
Or navigate into the `server/` directory:
```bash
cd server
npm start
```
The backend server will run on `http://localhost:5000`.  
- **Health Check**: `GET http://localhost:5000/api/health`
- **Translation API**: `POST http://localhost:5000/api/translate` (Translates text & auto-saves to MongoDB)
- **Gemini TTS API**: `POST http://localhost:5000/api/tts` (Generates natural, expressive Indian Hindi audio in `hi-IN`)
- **History API**:
  - `GET http://localhost:5000/api/history` (Retrieve recent translations, sorted by date)
  - `POST http://localhost:5000/api/history` (Save custom translation record)
  - `DELETE http://localhost:5000/api/history` (Clear all history from MongoDB)
  - `DELETE http://localhost:5000/api/history/:id` (Delete a single item by ID)

#### Run Automated Test Suites:
```bash
# Run full project verification (19 checks)
npm test

# Run dual TTS provider test suite (18 checks for Sarvam & ElevenLabs)
npm run test:tts
```

---

### 3. Start the Frontend (React + Vite)
In a separate terminal window from the project root:
```bash
npm run dev
```
Open your browser and navigate to `http://localhost:5173`.

---

### 4. Build for Production
```bash
npm run build
```
Creates an optimized production bundle in the `dist/` directory.

### 5. Preview Production Build
```bash
npm run preview
```

---

## 🎓 Tips for Your College Placement Presentation

When showcasing this project to interviewers:
1. **Explain the Full-Stack Architecture**:
   - **Frontend**: Modular React 18 with Vite, clean component tree, custom CSS modules (no heavyweight CSS framework), responsive design, and accessible Devanagari typography.
   - **Backend**: Node.js & Express REST API communicating with Google Gemini AI (`@google/genai`) for context-aware Indic translations and neural Text-to-Speech.
   - **Database**: MongoDB with Mongoose schema (`server/models/Translation.js`), indexation on `createdAt: -1` for instant retrieval, and resilient in-memory fallback.
2. **Demonstrate Live Interactivity**:
   - **Translate**: Type or click a sample chip (or use voice dictation) to translate English or regional Indian languages into natural conversational Hindi.
   - **History Navigation**: Click **"History"** in the Navbar or the bottom status bar to view all saved translations with timestamps and source language tags.
   - **Replay Audio**: In the History list, click **"Listen"** to hear human-like neural Hindi TTS for any previously translated sentence.
   - **Reuse**: Click **"Use in Translator"** on any past card to instantly load it back into the translation workspace.
   - **Manage**: Demonstrate deleting an individual item or clicking **"Clear History"** with confirmation protection.
3. **Key Viva / Interview Questions to Expect**:
   - *Why MongoDB & Mongoose?* MongoDB's document model allows flexible, schema-driven storage for multilingual text records and metadata, while Mongoose provides strict schema validation, type safety, and automatic timestamps.
   - *How do you prevent UI freezing if MongoDB is down?* The Express backend checks `mongoose.connection.readyState` and provides a transparent in-memory and local cache fallback so the website remains functional even during server or database maintenance.
   - *Where are API credentials stored?* Kept strictly in `server/.env` using `dotenv`, ensuring API keys and database connection strings are never leaked to client bundles.
