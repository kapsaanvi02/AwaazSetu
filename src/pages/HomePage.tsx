import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CreditCard,
  FileScan,
  FileText,
  GraduationCap,
  Info,
  Landmark,
  MailCheck,
  ShieldCheck,
} from 'lucide-react';
import { useAwaaz } from '../context/AwaazContext';
import { AppShell } from '../components/AppShell';
import { GlowingMicButton, WaveformVisualizer } from '../components/BrandMark';
import { speechService } from '../services/speechService';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { demoUser, health, formsCatalog, startFormWorkflow, language } = useAwaaz();

  const firstName = demoUser.name.split(' ')[0] || 'Citizen';

  const greetingSub =
    language === 'hi'
      ? 'आज मैं आपके किस फॉर्म में मदद कर सकती हूँ?'
      : language === 'hinglish'
        ? 'Aaj main aapke kis form mein madad kar sakti hoon?'
        : 'How can I help you with your paperwork today?';

  const popularServices = [
    {
      id: 'aadhaar-assist',
      title: 'Aadhaar Services',
      sub: 'Demographic update prep',
      icon: MailCheck,
      accent: 'text-amber-300',
    },
    {
      id: 'pan-49a',
      title: 'PAN Services',
      sub: 'Form 49A · New & Correction',
      icon: CreditCard,
      accent: 'text-indigo-300',
    },
    {
      id: 'bank-savings',
      title: 'Bank Account Opening',
      sub: 'Bharat Citizen Bank (Demo)',
      icon: Landmark,
      accent: 'text-sky-300',
    },
    {
      id: 'post-office-sb3',
      title: 'Post Office Services',
      sub: 'SB-3 & Citizen Schemes',
      icon: Building2,
      accent: 'text-orange-300',
    },
    {
      id: 'scholarship-demo',
      title: 'Scholarship & Income',
      sub: 'Student & Merit Assistance',
      icon: GraduationCap,
      accent: 'text-emerald-300',
    },
  ];

  const handleOpenService = (formId: string) => {
    speechService.unlock();
    const schema = formsCatalog.find((f) => f.id === formId);
    if (schema) {
      startFormWorkflow(schema);
      navigate('/choose-method');
    } else {
      navigate('/forms');
    }
  };

  return (
    <AppShell title="Citizen Services Home">
      <div className="space-y-6">
        {/* AI Missing Notice (honest fallback banner) */}
        {health && !health.aiConfigured && (
          <div className="rounded-2xl bg-[#181834] border border-orange-400/25 px-4 py-3 flex items-start sm:items-center gap-3 text-xs sm:text-sm text-slate-200">
            <Info className="w-4 h-4 text-orange-400 shrink-0 mt-0.5 sm:mt-0" />
            <span>
              AI service is not configured. You can continue using the sample demonstration with full voice, form analysis, and PDF export features.
            </span>
          </div>
        )}

        {/* Greeting Header */}
        <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Namaste, {firstName}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 mt-1">{greetingSub}</p>
          </div>
          <p className="text-xs text-slate-400">
            Demo Citizen Workspace · Voice, Typing &amp; Wispr Flow Ready
          </p>
        </section>

        {/* Hero Voice Assistant Card — Purple-Maroon gradient + Glowing Orange Mic matching Screen 3 */}
        <section className="rounded-3xl bg-gradient-to-br from-[#2B1B52] via-[#3A1B4A] to-[#1D1538] border border-purple-400/25 p-6 sm:p-8 shadow-xl">
          <div className="grid lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-3">
              <p className="text-xs font-medium text-orange-300">
                Speak to AwaazSetu with Wispr Flow or Browser Mic
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-snug">
                Tell me what form you need help with
              </h2>
              <p className="text-sm text-purple-100/80 max-w-xl">
                Say something like &ldquo;Mujhe naya PAN card banwana hai&rdquo; or &ldquo;Open a savings bank account&rdquo;. AwaazSetu guides you one question at a time.
              </p>
              <div className="pt-2 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    speechService.unlock();
                    navigate('/speak');
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#F97316] to-[#EA580C] hover:brightness-110 text-white text-sm font-semibold shadow-md shadow-orange-500/25 cursor-pointer"
                >
                  <span>Start Voice Assistant</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    speechService.unlock();
                    navigate('/reader');
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-sm font-medium cursor-pointer"
                >
                  <FileScan className="w-4 h-4 text-orange-300" />
                  <span>Upload Paper Form</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col items-center justify-center gap-3 py-2">
              <div className="flex items-center gap-4">
                <WaveformVisualizer active={false} barCount={10} />
                <GlowingMicButton
                  listening={false}
                  size="lg"
                  label="Open voice assistant"
                  onClick={() => {
                    speechService.unlock();
                    navigate('/speak');
                  }}
                />
                <WaveformVisualizer active={false} barCount={10} />
              </div>
              <p className="text-xs text-purple-200/80 text-center">
                Tap microphone to speak your requirement
              </p>
            </div>
          </div>
        </section>

        {/* Primary 3 Action Cards: Physical Form Reader, Online Form Portal, Personal Info Vault */}
        <section className="grid md:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => {
              speechService.unlock();
              navigate('/reader');
            }}
            className="text-left rounded-2xl bg-[#15152F] hover:bg-[#1B1B3B] border border-white/10 hover:border-orange-400/40 p-5 transition-all cursor-pointer flex flex-col justify-between gap-4"
          >
            <div className="space-y-2">
              <div className="w-11 h-11 rounded-xl bg-orange-500/15 border border-orange-500/30 flex items-center justify-center">
                <FileScan className="w-5 h-5 text-orange-400" />
              </div>
              <h3 className="font-display text-base font-bold text-white">Upload a Physical Form</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Upload PDF or photo pages (up to 10 pages), or load our sample Bharat Citizen Bank form to analyse and fill by voice.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-400">
              <span>Open Physical Form Reader</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/forms')}
            className="text-left rounded-2xl bg-[#15152F] hover:bg-[#1B1B3B] border border-white/10 hover:border-purple-400/40 p-5 transition-all cursor-pointer flex flex-col justify-between gap-4"
          >
            <div className="space-y-2">
              <div className="w-11 h-11 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center">
                <FileText className="w-5 h-5 text-purple-300" />
              </div>
              <h3 className="font-display text-base font-bold text-white">Fill an Online Form</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Explore interactive demo workflows for PAN 49A, Bank Savings, Post Office SB-3, Scholarship, and Aadhaar prep.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-300">
              <span>Browse Online Forms (Demo)</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/vault')}
            className="text-left rounded-2xl bg-[#15152F] hover:bg-[#1B1B3B] border border-white/10 hover:border-emerald-400/40 p-5 transition-all cursor-pointer flex flex-col justify-between gap-4"
          >
            <div className="space-y-2">
              <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
              </div>
              <h3 className="font-display text-base font-bold text-white">Personal Information Vault</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Review or edit your fictional demo citizen details for one-click verified autofill across forms with masked sensitive fields.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
              <span>Manage Demo Vault</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>
        </section>

        {/* Popular Services Grid */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-white">Popular Services (Demo)</h2>
            <button
              type="button"
              onClick={() => navigate('/forms')}
              className="text-xs font-medium text-orange-300 hover:text-orange-200 cursor-pointer"
            >
              View all categories →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {popularServices.map((srv) => {
              const Icon = srv.icon;
              return (
                <button
                  key={srv.id}
                  type="button"
                  onClick={() => handleOpenService(srv.id)}
                  className="text-left rounded-2xl bg-[#15152F] hover:bg-[#1D1D3E] border border-white/10 p-4 flex items-center gap-4 transition-colors cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-xl bg-[#202044] flex items-center justify-center shrink-0">
                    <Icon className={`w-5 h-5 ${srv.accent}`} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-white truncate">{srv.title}</p>
                    <p className="text-xs text-slate-400 truncate mt-0.5">{srv.sub}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-500 shrink-0" />
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </AppShell>
  );
};
