# AwaazSetu — Voice-First AI Form Filling Assistant (Web Demo)

**Your Voice. Your Paperwork. Simplified.**

AwaazSetu is a voice-first web prototype built for the **Scaler × Wispr Flow – Build for Bharat** hackathon (Round 2). It helps Indian citizens understand and complete government, banking, and financial forms through simple one-question-at-a-time voice and text conversations in **English**, **Hindi**, and **Hinglish**.

> **Disclaimer:** AwaazSetu is an independent citizen-assistance prototype, not an official government portal, UIDAI, Income Tax/NSDL/UTIITSL, India Post, or bank authority. All forms, sample citizen records, OTPs, and submissions in this web demo are fictional and simulated.

---

## Quick Start with Docker Compose (Recommended)

No `.env` file, no Gemini API key, and no external database are required.

```bash
docker compose up --build
```

Then open **http://localhost:3000** in your browser.

Health endpoint: **http://localhost:3000/api/health**

---

## Local Development (Without Docker)

```bash
npm install
npm run dev
```

The Express API server and Vite React frontend run together on **http://localhost:3000**.

---

## Optional AI Configuration

By default, AwaazSetu starts in **Local Demonstration Mode** with transparent rule-based PDF/field detection and structured demo form schemas.

To enable optional server-side Google Gemini document analysis and natural-language extraction:

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Set `GEMINI_API_KEY=<your-key>` and `ENABLE_AI_ANALYSIS=true`.
3. Restart the server or run `docker compose up --build`.

API keys are strictly server-side and never exposed to browser code.

---

## Testing Voice & Wispr Flow Functionality

1. **Browser Speech Synthesis (Assistant Voice):**
   - AwaazSetu speaks questions aloud using the browser `window.speechSynthesis` API (`hi-IN` / `en-IN`).
   - Use **Pause / Resume**, **Replay**, **Stop**, and **Mute** controls directly inside the Guided Assistant view.
2. **Browser Speech Recognition (Mic Button):**
   - Click the glowing orange microphone button in supported browsers (Chrome, Edge, Safari) to dictate your answer.
   - Assistant speech stops automatically before microphone recording starts.
   - If browser `SpeechRecognition` is unavailable or permission is denied, AwaazSetu displays a clear fallback prompt and lets you type or use Wispr Flow.
3. **Wispr Flow Desktop Compatibility:**
   - AwaazSetu uses standard, accessible HTML `<input>` and `<textarea>` controls synced with React state (`onChange` / `onInput`).
   - Click inside any answer box, activate **Wispr Flow** on your desktop, and speak — your recognized text is inserted directly into the answer field for confirmation before saving.

---

## Implemented Features

- **10-Screen End-to-End Citizen Journey:** App Launch, Demo Mobile OTP Login, Home Services Dashboard, Supported Categories & Speak-Your-Requirement Voice Router, Physical Form Reader (multi-page JPG/PNG/WEBP/PDF up to 10 pages + sample blank bank PDF), Form Analysis, Choose Filling Method, Guided Voice State Machine + Live Split Form Preview, Personal Information Vault (masked sensitive fields + consent modal), Supporting Document Upload, Review & Export (`pdf-lib` completed PDF + Save Draft + Print), and Demo Submission Tracking.
- **Fictional Sample Bank Form:** *Bharat Citizen Savings & Welfare Bank* sample blank PDF generator and analyzer, including locked *For Bank Official Use Only* fields and non-fabricated manual signature blocks.
- **Backend API (`server.ts`):** Express + Multer + Zod + `pdfjs-dist` + `pdf-lib` + optional `@google/genai`.

## Known Limitations (Hackathon Prototype)

- Simulated OTP (`123456`) and simulated form submission IDs — no real SMS, Aadhaar e-KYC, or official portal submission.
- Non-sensitive demo profile data is stored in server memory / optional `/app/data/demo-profile.json` volume rather than a production encrypted database.
- Standard `pdf-lib` fonts render ASCII/Latin characters cleanly in exported PDFs; Devanagari answers typed in Hindi script are preserved in the UI and represented safely in PDF exports.
