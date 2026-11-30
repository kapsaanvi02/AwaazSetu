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

AwaazSetu works out of the box in **Local
