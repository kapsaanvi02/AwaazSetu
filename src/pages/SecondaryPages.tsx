import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Download,
  FileText,
  HelpCircle,
  Keyboard,
  LogOut,
  Mic,
  ShieldCheck,
  User,
  Volume2,
} from 'lucide-react';
import { useAwaaz } from '../context/AwaazContext';
import type { DemoSubmission } from '../types/forms';
import { AppShell } from '../components/AppShell';

export const MyFormsPage: React.FC = () => {
  const navigate = useNavigate();
  const { submissions, startFormWorkflow, setFormValues, setDocuments } = useAwaaz();

  const handleDownloadSubmissionPdf = async (sub: DemoSubmission) => {
    const res = await fetch('/api/pdf/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        schema: sub.schemaSnapshot,
        values: sub.values,
        documents: sub.documents,
        submissionId: sub.id,
      }),
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `awaazsetu-${sub.id}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleResumeDraft = (sub: DemoSubmission) => {
    startFormWorkflow(sub.schemaSnapshot, sub.values, 'extracted');
    setFormValues(sub.values);
    setDocuments(sub.documents);
    navigate('/assistant');
  };

  return (
    <AppShell title="My Forms & Demo Tracking">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">My Forms</h1>
            <p className="text-sm text-slate-300 mt-1">
              Saved drafts and simulated demonstration submissions from this session.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/forms')}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#F97316] to-[#EA580C] text-xs font-semibold text-white cursor-pointer"
          >
            + New Form
          </button>
        </div>

        {submissions.length === 0 ? (
          <div className="rounded-3xl bg-[#15152F] border border-white/12 p-8 text-center space-y-4">
            <FileText className="w-10 h-10 text-orange-400 mx-auto" />
            <h2 className="font-display text-lg font-bold text-white">No Saved Forms Yet</h2>
            <p className="text-sm text-slate-300 max-w-md mx-auto">
              Upload a physical paper form or complete one of the online demonstration forms to see your drafts and PDF exports here.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/reader')}
                className="px-5 py-2.5 rounded-xl bg-orange-500 text-xs font-semibold text-white cursor-pointer"
              >
                Open Physical Reader
              </button>
              <button
                type="button"
                onClick={() => navigate('/forms')}
                className="px-5 py-2.5 rounded-xl bg-white/10 text-xs font-medium text-white cursor-pointer"
              >
                Browse Online Forms
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {submissions.map((sub) => (
              <div
                key={sub.id}
                className="rounded-2xl bg-[#15152F] border border-white/12 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono text-orange-300 font-semibold">{sub.id}</span>
                    <span className="text-slate-500">·</span>
                    <span className={sub.status === 'submitted_demo' ? 'text-emerald-300' : 'text-amber-300'}>
                      {sub.status === 'submitted_demo' ? 'Demo Submitted' : 'Draft'}
                    </span>
                    <span className="text-slate-500">·</span>
                    <span className="text-slate-400">{new Date(sub.submittedAt).toLocaleString()}</span>
                  </div>
                  <h2 className="font-display text-base font-bold text-white">{sub.formTitle}</h2>
                  <p className="text-xs text-slate-400">
                    Applicant: {sub.applicantName} · {sub.documentsCount} documents
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleResumeDraft(sub)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-white cursor-pointer"
                  >
                    <span>Edit / Reopen</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadSubmissionPdf(sub)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-500/20 hover:bg-orange-500/30 border border-orange-400/30 text-xs font-semibold text-orange-200 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>PDF</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
};

export const HelpPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <AppShell title="Help & Voice Testing Guide">
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            How to Use AwaazSetu &amp; Voice Features
          </h1>
          <p className="text-sm text-slate-300 mt-1">
            Step-by-step guide for voice guidance, browser speech recognition, and Wispr Flow desktop dictation.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-[#15152F] border border-white/12 p-5 space-y-2.5">
            <Volume2 className="w-6 h-6 text-orange-400" />
            <h2 className="font-display text-base font-bold text-white">1. Assistant Speech (TTS)</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              AwaazSetu reads every form question aloud in English, Hindi, or Hinglish using your browser&apos;s SpeechSynthesis engine. Use Pause, Replay, Stop, or Mute anytime.
            </p>
          </div>

          <div className="rounded-2xl bg-[#15152F] border border-white/12 p-5 space-y-2.5">
            <Mic className="w-6 h-6 text-purple-300" />
            <h2 className="font-display text-base font-bold text-white">2. Browser Microphone</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              In Chrome, Edge, or Safari, tap the glowing orange microphone button to answer aloud. Assistant speech stops automatically before listening starts.
            </p>
          </div>

          <div className="rounded-2xl bg-[#15152F] border border-white/12 p-5 space-y-2.5">
            <Keyboard className="w-6 h-6 text-emerald-400" />
            <h2 className="font-display text-base font-bold text-white">3. Wispr Flow Compatibility</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Using Wispr Flow on desktop? Click inside any answer box, activate Wispr Flow, and speak. Your recognized words populate directly into the React input for confirmation.
            </p>
          </div>
        </div>

        <div className="rounded-3xl bg-[#15152F] border border-white/12 p-6 space-y-3">
          <div className="flex items-center gap-2 text-orange-300">
            <HelpCircle className="w-5 h-5" />
            <h2 className="font-display text-lg font-bold text-white">Quick Hackathon Walkthrough</h2>
          </div>
          <ol className="list-decimal list-inside space-y-2 text-sm text-slate-300">
            <li>Open <strong>Physical Form Reader</strong> and click <strong>Load Sample Blank Bank Form</strong>.</li>
            <li>Tap <strong>Analyze Form with AwaazSetu AI</strong> to inspect the extracted Bharat Citizen Bank schema.</li>
            <li>Choose <strong>Fill with My Assistance</strong> (or <strong>Autofill from My Profile</strong>) and answer questions by voice or typing.</li>
            <li>Watch the <strong>Live Form Preview</strong> update in real time, then attach sample docs and download your completed PDF.</li>
          </ol>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => navigate('/reader')}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#F97316] to-[#EA580C] text-xs font-semibold text-white cursor-pointer"
            >
              Launch Sample Form Demo →
            </button>
          </div>
        </div>
      </div>
    </AppShell>
  );
};

export const ProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const { demoUser, health, logoutDemoUser, language, setLanguage } = useAwaaz();

  return (
    <AppShell title="Citizen Profile">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="rounded-3xl bg-[#15152F] border border-white/12 p-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-500 to-purple-600 flex items-center justify-center text-white font-display font-bold text-xl">
              {demoUser.name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-white">{demoUser.name}</h1>
              <p className="text-xs text-slate-400 font-mono">+91 {demoUser.mobile} · Demo Session</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              logoutDemoUser();
              navigate('/login');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-slate-200 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Switch Demo User</span>
          </button>
        </div>

        <div className="rounded-3xl bg-[#15152F] border border-white/12 p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-white">Voice &amp; Language Preference</h2>
          <div className="grid grid-cols-3 gap-2">
            {(['en', 'hi', 'hinglish'] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLanguage(code)}
                className={`py-2.5 px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                  language === code
                    ? 'bg-orange-500 border-orange-400 text-white'
                    : 'bg-[#0D0D20] border-white/10 text-slate-300'
                }`}
              >
                {code === 'en' ? 'English' : code === 'hi' ? 'हिन्दी (Hindi)' : 'Hinglish'}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-3xl bg-[#15152F] border border-white/12 p-6 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
              <h2 className="font-display text-base font-bold text-white">Personal Information Vault</h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/vault')}
              className="text-xs font-semibold text-orange-300 hover:underline cursor-pointer"
            >
              Open Vault →
            </button>
          </div>
          <p className="text-xs text-slate-300">
            AI Service Status: {health?.aiConfigured ? `Connected (${health.aiModel})` : 'Demo Mode (no API key required)'}
          </p>
        </div>

        <div className="rounded-2xl bg-[#121228] border border-white/10 p-4 flex items-center gap-3 text-xs text-slate-400">
          <User className="w-4 h-4 text-orange-400 shrink-0" />
          <p>
            AwaazSetu is an independent citizen-assistance prototype and does not represent any government agency or bank.
          </p>
        </div>
      </div>
    </AppShell>
  );
};
