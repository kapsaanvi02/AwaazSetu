import React, { useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  FileScan,
  FileText,
  FolderKanban,
  HelpCircle,
  Home,
  Mic,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useAwaaz } from '../context/AwaazContext';
import { useVoiceEngine } from '../hooks/useVoiceEngine';
import { speechService } from '../services/speechService';
import type { LanguageCode } from '../types/forms';
import { AwaazSetuLogo } from './BrandMark';

const LANGUAGES: Array<{ code: LanguageCode; label: string }> = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'hinglish', label: 'Hinglish' },
];

export const AppShell: React.FC<{
  children: React.ReactNode;
  title?: string;
  hideGlobalVoiceBar?: boolean;
}> = ({ children, title = 'Citizen Assistance', hideGlobalVoiceBar = false }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { language, setLanguage, health, demoUser } = useAwaaz();
  const {
    isSpeaking,
    isPaused,
    isMuted,
    speechWarning,
    lastSpokenText,
    pauseSpeaking,
    resumeSpeaking,
    replayLast,
    stopSpeaking,
    toggleMute,
    unlockSpeech,
  } = useVoiceEngine();

  // Stop previous screen's speech cleanly whenever leaving a screen
  useEffect(() => {
    return () => {
      speechService.stopForNavigation();
    };
  }, []);

  const navItems = [
    { path: '/home', label: 'Home', icon: Home },
    { path: '/reader', label: 'Physical Reader', icon: FileScan },
    { path: '/forms', label: 'Online Forms', icon: FileText },
    { path: '/vault', label: 'Vault', icon: ShieldCheck },
    { path: '/my-forms', label: 'My Forms', icon: FolderKanban },
    { path: '/help', label: 'Help', icon: HelpCircle },
    { path: '/profile', label: 'Profile', icon: User },
  ];

  const mobileNavItems = [
    { path: '/home', label: 'Home', icon: Home },
    { path: '/forms', label: 'Forms', icon: FileText },
    { path: '/vault', label: 'Vault', icon: ShieldCheck },
    { path: '/help', label: 'Help', icon: HelpCircle },
    { path: '/profile', label: 'Profile', icon: User },
  ];

  const isActive = (path: string) => location.pathname === path;

  const showVoiceStatusBar =
    !hideGlobalVoiceBar && (Boolean(speechWarning) || isSpeaking || isPaused || Boolean(lastSpokenText));

  return (
    <div className="min-h-screen bg-[#0B0B1A] text-white flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#0F0F24] border-r border-white/10 z-30 no-print">
        <div className="px-5 py-5 border-b border-white/10 flex items-center gap-3">
          <Link to="/home" className="flex items-center gap-2.5 focus-visible:outline-none">
            <AwaazSetuLogo size="md" />
            <span className="font-display font-bold text-lg tracking-tight text-white whitespace-nowrap">
              AwaazSetu
            </span>
          </Link>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => unlockSpeech()}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-gradient-to-r from-orange-500/20 to-purple-600/20 text-orange-300 border border-orange-500/30'
                    : 'text-slate-300 hover:text-white hover:bg-white/5 border border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-orange-400' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3">
          <div>
            <p className="text-xs text-slate-400 mb-2">Voice &amp; Prompt Language</p>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#161630] border border-white/10">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => {
                    unlockSpeech();
                    setLanguage(lang.code);
                  }}
                  className={`py-1.5 px-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    language === lang.code
                      ? 'bg-orange-500 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-[#161630] border border-white/10 p-3 text-xs text-slate-300 space-y-1">
            <div className="flex items-center gap-1.5 text-slate-200 font-medium">
              <Sparkles className="w-3.5 h-3.5 text-orange-400 shrink-0" />
              <span>{health?.aiConfigured ? 'Gemini AI Active' : 'Sample Demo Mode'}</span>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-400">
              {health?.aiConfigured
                ? 'Server-side document understanding enabled.'
                : 'AI service is not configured. Continue using the sample demonstration.'}
            </p>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Top Bar (3-zone contract) */}
        <header className="sticky top-0 z-20 h-14 lg:h-16 bg-[#0B0B1A]/90 backdrop-blur-md border-b border-white/10 px-4 lg:px-8 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <Link to="/home" className="lg:hidden flex items-center gap-2 shrink-0">
              <AwaazSetuLogo size="sm" />
              <span className="font-display font-bold text-base text-white whitespace-nowrap">
                AwaazSetu
              </span>
            </Link>
            <span className="hidden lg:inline text-sm font-medium text-slate-300 truncate">
              {title}
            </span>
          </div>

          <div className="hidden md:flex items-center gap-4 text-xs text-slate-400 whitespace-nowrap">
            <span>{demoUser.name}</span>
            <span aria-hidden="true">·</span>
            <span>{health?.aiConfigured ? 'AI Connected' : 'Demo Prototype'}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="lg:hidden flex items-center bg-[#161630] border border-white/10 rounded-lg p-0.5">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => {
                    unlockSpeech();
                    setLanguage(lang.code);
                  }}
                  className={`px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer ${
                    language === lang.code ? 'bg-orange-500 text-white' : 'text-slate-300'
                  }`}
                >
                  {lang.code === 'en' ? 'EN' : lang.code === 'hi' ? 'हि' : 'Hi-En'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                unlockSpeech();
                navigate('/speak');
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#F97316] to-[#EA580C] hover:brightness-110 text-white text-xs font-semibold shadow-sm shadow-orange-500/25 transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <Mic className="w-3.5 h-3.5" />
              <span>Speak Request</span>
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 pb-24 lg:pb-10 space-y-4">
          {/* Global Assistant Voice Controls & Autoplay Fallback Banner */}
          {showVoiceStatusBar && (
            <div
              className={`rounded-2xl border px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs no-print ${
                speechWarning
                  ? 'bg-amber-500/12 border-amber-400/35 text-amber-100'
                  : 'bg-[#14142E] border-white/10 text-slate-200'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0 flex-1">
                {speechWarning ? (
                  <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
                ) : (
                  <Volume2
                    className={`w-4 h-4 shrink-0 ${
                      isSpeaking ? 'text-orange-400' : isMuted ? 'text-rose-300' : 'text-slate-400'
                    }`}
                  />
                )}
                <span className="truncate">
                  {speechWarning
                    ? speechWarning
                    : isMuted
                      ? 'Assistant voice is muted.'
                      : isPaused
                        ? 'Assistant voice paused.'
                        : isSpeaking
                          ? `Speaking: "${lastSpokenText}"`
                          : lastSpokenText
                            ? `Last spoken: "${lastSpokenText}"`
                            : 'Voice assistant ready.'}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => (isPaused ? resumeSpeaking() : pauseSpeaking())}
                  disabled={!isSpeaking && !isPaused}
                  className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
                >
                  {isPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                  <span>{isPaused ? 'Resume' : 'Pause'}</span>
                </button>
                <button
                  type="button"
                  onClick={replayLast}
                  disabled={!lastSpokenText}
                  className="px-2.5 py-1 rounded-lg bg-orange-500/20 hover:bg-orange-500/30 text-orange-200 inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Replay</span>
                </button>
                <button
                  type="button"
                  onClick={stopSpeaking}
                  disabled={!isSpeaking && !isPaused}
                  className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
                >
                  <Square className="w-3 h-3" />
                  <span>Stop</span>
                </button>
                <button
                  type="button"
                  onClick={toggleMute}
                  className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 cursor-pointer"
                  aria-label={isMuted ? 'Unmute assistant' : 'Mute assistant'}
                >
                  {isMuted ? (
                    <VolumeX className="w-3.5 h-3.5 text-rose-300" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 text-orange-300" />
                  )}
                </button>
              </div>
            </div>
          )}

          {children}
        </main>

        {/* Mobile Bottom Tab Bar (5 tabs, <= 15% viewport height) */}
        <nav
          className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-[#0F0F24]/95 backdrop-blur-md border-t border-white/10 grid grid-cols-5 items-center no-print"
          aria-label="Mobile navigation"
        >
          {mobileNavItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => unlockSpeech()}
                className={`flex flex-col items-center justify-center min-h-[44px] text-[10px] font-medium transition-colors ${
                  active ? 'text-orange-400' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5 mb-0.5" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
