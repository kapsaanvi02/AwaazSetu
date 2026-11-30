# 🇮🇳 AwaazSetu — Your Voice. Your Paperwork. Simplified.

### Breaking language and paperwork barriers with AI-powered voice assistance.

<p align="center">
  <strong>Speak naturally. Understand forms. Fill them with confidence.</strong>
</p>

<p align="center">
  <img src="public/assets/AwaazSetu_Government_Forms_Journey_38f50516.png" alt="AwaazSetu — Government Forms Journey" width="850"/>
</p>

<p align="center">
  <strong>Scaler × Wispr Flow — Build for Bharat | Round 2</strong>
</p>

---

## 🌟 What is AwaazSetu?

Filling out a form should not require understanding complicated language, navigating confusing fields, or asking someone else for help.

**AwaazSetu** is an AI-powered, voice-first form-filling assistant designed to make paperwork simpler and more accessible for people across India.

It allows users to interact with forms through natural conversations in **English, Hindi and Hinglish**, instead of struggling with complex instructions and unfamiliar terminology.

Whether someone wants assistance with a bank account application, a PAN-related form, a scholarship application, or an unfamiliar physical document, AwaazSetu guides them through the process one question at a time.

The idea is simple:

**Enter your information once. Reuse it whenever you need it. Let your voice do the talking.**

### 💡 Why AwaazSetu?

- **Awaaz (आवाज़):** Your voice.
- **Setu (सेतु):** A bridge.

AwaazSetu acts as a bridge between people and paperwork by making form-filling more conversational, understandable and accessible.

---

## 🚀 Key Features

### 1. 🎙️ Voice-First Interaction
- Answer questions naturally using your voice.
- Interact in English, Hindi and Hinglish.
- Listen to questions through browser-based text-to-speech.
- Use speech recognition or type your answers manually.
- Compatible with Wispr Flow desktop dictation through standard text fields.

### 2. 📄 Intelligent Physical Form Reader
- Upload existing forms in PDF, JPG, PNG or WEBP format.
- Process multi-page documents.
- Extract document text using OCR.
- Identify form fields and guide users through the information required.
- Generate a completed document preview while preserving the original form layout where supported.

### 3. 🔐 Personal Information Vault
- Save personal information for future applications.
- Reuse previously entered information across forms.
- Avoid repeatedly entering the same details.
- Keep sensitive information masked in the interface.
- Review and confirm information before using it.

### 4. 🤖 Guided AI Form Filling
- Follow a conversational, one-question-at-a-time workflow.
- Understand what each field requires.
- Ask for missing information instead of inventing answers.
- Skip optional fields when appropriate.
- Review information before completing the form.

### 5. 🌐 Multiple Form Categories
Designed to assist with different types of everyday paperwork:

- Aadhaar-related assistance
- PAN-related forms
- Bank account applications
- Post Office forms
- Scholarship and government scheme applications
- Educational forms
- Other unfamiliar physical forms

### 6. 📑 Review and Document Export
- Review entered information before finalisation.
- Generate completed PDF documents.
- Save drafts.
- Print completed documents.
- View simulated submission status in the demonstration workflow.

---

## 🔄 How It Works

AwaazSetu follows a simple, guided journey:

| Step | What happens |
|---|---|
| 01 — Start | Open AwaazSetu and explore available services. |
| 02 — Choose | Select a form category or upload a physical document. |
| 03 — Understand | The assistant analyses the document and identifies relevant fields. |
| 04 — Speak | Answer questions naturally using voice or text. |
| 05 — Reuse | Retrieve previously saved information from your Personal Information Vault. |
| 06 — Review | Verify every answer before completing the document. |
| 07 — Export | Generate, save or print the completed document. |

**No complicated instructions. No unnecessary repetition. Just a guided conversation.**

---

## 🛠️ Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Backend | Node.js, Express.js |
| Styling | Tailwind CSS |
| Voice Input | Web Speech API, Wispr Flow compatibility |
| Voice Output | Browser Speech Synthesis API |
| OCR | Tesseract.js |
| PDF Processing | pdfjs-dist, pdf-lib |
| Document Processing | JSZip, Multer |
| AI Integration | Google Gemini API (optional) |
| Validation | Zod |
| Containerisation | Docker, Docker Compose |

---

## ⚡ Getting Started

The easiest way to run AwaazSetu is using Docker Compose.

### Prerequisites

For the recommended Docker setup:

- Docker Desktop
- Docker Compose

For local development without Docker:

- Node.js 22 or later
- npm

### 🐳 Option 1: Run with Docker (Recommended)

You do not need a Gemini API key, `.env` file or external database to run the demonstration version.

**Step 1 — Clone the repository**

```bash
git clone https://github.com/kapsaanvi02/AwaazSetu.git
```

**Step 2 — Navigate into the project**

```bash
cd AwaazSetu
```

**Step 3 — Start the application**

```bash
docker compose up --build
```

Docker will automatically:

- Install the required dependencies.
- Build the frontend application.
- Prepare the backend server.
- Start the application in demonstration mode.

**Step 4 — Open AwaazSetu**

Visit:

[http://localhost:3000](http://localhost:3000)

Health check:

[http://localhost:3000/api/health](http://localhost:3000/api/health)

**That's it! AwaazSetu is ready to use.**

To stop the application:

```bash
docker compose down
```

To stop it and remove the associated Docker volume:

```bash
docker compose down -v
```

Note: The second command also removes persisted demonstration data.

---

### 💻 Option 2: Run Locally Without Docker

**Step 1 — Clone the repository**

```bash
git clone https://github.com/kapsaanvi02/AwaazSetu.git
```

**Step 2 — Navigate into the project**

```bash
cd AwaazSetu
```

**Step 3 — Install dependencies**

```bash
npm install
```

**Step 4 — Start the development server**

```bash
npm run dev
```

**Step 5 — Open the application**

Visit:

[http://localhost:3000](http://localhost:3000)

The Express API server and Vite-powered React frontend run together.

---

## 🤖 Optional: Enable Google Gemini AI

AwaazSetu works out of the box in **Local Demonstration Mode**.

For optional AI-powered document analysis and natural-language extraction, you can configure Google Gemini.

**Step 1 — Create an environment file**

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Linux/macOS:

```bash
cp .env.example .env
```

**Step 2 — Configure your API key**

Open `.env` and add:

```env
GEMINI_API_KEY=your_gemini_api_key
ENABLE_AI_ANALYSIS=true
```

**Step 3 — Restart the application**

With Docker:

```bash
docker compose up --build
```

With local development:

```bash
npm run dev
```

### Important

- Gemini integration is optional.
- The application can run without an API key.
- API keys must remain server-side.
- Never commit your `.env` file or expose API credentials in frontend code.
- Gemini model availability, pricing and API limits depend on Google's current service terms.

---

## 🎤 Voice Interaction and Wispr Flow

AwaazSetu supports multiple ways of interacting with the assistant.

**Browser-based voice input**
- Use the microphone button to dictate answers.
- Speech recognition depends on browser support and microphone permissions.
- If speech recognition is unavailable, users can type their answers.

**Assistant voice**
- Browser Speech Synthesis reads questions aloud.
- Users can replay, pause, resume, stop or mute speech using the available controls.

**Wispr Flow compatibility**

AwaazSetu supports desktop dictation workflows through standard HTML input and textarea elements.

1. Open an answer field.
2. Activate Wispr Flow on your desktop.
3. Speak naturally.
4. Review the inserted text.
5. Confirm the answer before proceeding.

Wispr Flow is an external dictation tool; AwaazSetu does not require a proprietary Wispr Flow API integration for this workflow.

---

## 🌍 Language Support

AwaazSetu is designed around India's multilingual environment.

| Language | Interaction |
|---|---|
| English | Voice and text |
| Hindi | Voice and text |
| Hinglish | Voice and text |

The goal is to allow users to communicate in a language they are comfortable with instead of forcing them to understand complex form instructions in English.

---

## 🔒 Privacy, Security and Responsible Usage

Personal information deserves careful handling.

AwaazSetu follows these principles:

- Users should review and confirm information before it is used.
- The assistant should never fabricate missing personal information.
- Sensitive information should be masked where appropriate.
- API credentials must not be exposed to the frontend.
- Users should be able to review information before document finalisation.

**Important:** This is a hackathon demonstration, not a production-grade secure document management platform. The demonstration storage and simulated workflows should not be used for real sensitive personal information.

---

## ⚠️ Current Limitations

AwaazSetu is an evolving prototype. Some functionality is simulated or subject to browser and document compatibility.

- OTP verification is simulated using the demo OTP `123456`.
- Form submissions and tracking IDs are simulated.
- No real Aadhaar authentication, PAN issuance, banking transactions or government portal submissions are performed.
- OCR and document-field detection may require manual correction for complex or low-quality documents.
- Speech recognition availability depends on browser support and permissions.
- PDF export has font limitations, particularly for Devanagari text.
- Demonstration profile storage is not a production encrypted database.
- Optional Gemini functionality requires a valid API key and available API access.

---

## 🗺️ Future Roadmap

Our vision is to make AwaazSetu a dependable digital paperwork companion.

Potential improvements include:

- Expanded Indian language support.
- Improved multilingual speech recognition and pronunciation.
- More accurate field detection for unfamiliar documents.
- Stronger document layout preservation.
- Secure, encrypted personal information storage.
- Accessibility improvements for elderly and first-time digital users.
- Integration with authorised services where permitted.
- More robust validation and document verification workflows.

---

## 👥 Project Information

**Project:** AwaazSetu — Voice-First AI Form Filling Assistant

**Hackathon:** Scaler × Wispr Flow — Build for Bharat, Round 2

**Tagline:** Your Voice. Your Paperwork. Simplified.

**GitHub:** https://github.com/kapsaanvi02/AwaazSetu

---

## ⚖️ Disclaimer

AwaazSetu is an independent citizen-assistance prototype developed for demonstration and educational purposes.

It is not affiliated with, endorsed by or operated by UIDAI, the Income Tax Department, NSDL, UTIITSL, India Post, any bank or any government authority.

All sample citizen details, OTPs, form submissions and tracking information used in the demonstration are fictional or simulated.

Users must verify information and submit actual applications through the appropriate authorised channels.

---

<p align="center">
  <strong>🇮🇳 AwaazSetu</strong>
  <br/>
  Your Voice. Your Paperwork. Simplified.
  <br/>
  <em>Making paperwork more human, one conversation at a time.</em>
</p>
