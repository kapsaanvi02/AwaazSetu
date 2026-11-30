import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Building2, CreditCard, FileScan, Landmark, MailCheck, Mic } from 'lucide-react';
import { AwaazSetuLogo } from '../components/BrandMark';
import { speechService } from '../services/speechService';

export const WelcomePage: React.FC = () => {
  const navigate = useNavigate();

  const handleGo = (path: string) => {
    speechService.unlock();
    navigate(path);
  };

  const categories = [
    { label: 'Aadhaar Assistance', sub: 'Demographic prep', icon: MailCheck, color: 'text-amber-300' },
    { label: 'PAN Services', sub: 'Form 49A demo', icon: CreditCard, color: 'text-indigo-300' },
    { label: 'Bank Account', sub: 'Savings KYC form', icon: Landmark, color: 'text-sky-300' },
    { label: 'Post Office', sub: 'SB-3 & schemes', icon: Building2, color: 'text-orange-300' },
  ];

  return (
    <div className="min-h-screen bg-[#0B0B1A] text-white relative overflow-hidden flex flex-col justify-between">
      {/* Indian-inspired illustrated horizon backdrop */}
      <div className="absolute inset-0 pointer-events-none">
        <img
          src="/src/assets/images/awaazsetu_india_horizon_1796015709812.jpg"
          alt="Indian heritage skyline illuminated at dusk"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-bottom opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0B0B1A]/95 via-[#14102B]/75 to-[#0B0B1A]/95" />
      </div>

      {/* Top minimal bar */}
      <header className="relative z-10 max-w-6xl w-full mx-auto px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <AwaazSetuLogo size="md" />
          <span className="font-display font-bold text-xl tracking-tight text-white">AwaazSetu</span>
        </div>
        <button
          type="button"
          onClick={() => handleGo('/home')}
          className="text-sm font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
        >
          Open Dashboard →
        </button>
      </header>

      {/* Main Hero */}
      <main className="relative z-10 max-w-6xl w-full mx-auto px-6 py-8 lg:py-14 grid lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-7 space-y-6">
          <p className="text-sm font-medium text-orange-300">
            Independent Citizen Form Assistant · Hindi, English &amp; Hinglish
          </p>

          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.1] text-white">
            Your Voice. Your Paperwork. Simplified.
          </h1>

          <p className="text-base sm:text-lg text-slate-200 max-w-2xl leading-relaxed">
            AwaazSetu acts as a bridge between Indian citizens and complicated forms. Speak naturally or upload unfamiliar physical paper forms to fill them one simple question at a time.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => handleGo('/login')}
              className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-2xl bg-gradient-to-r from-[#F97316] to-[#EA580C] hover:brightness-110 text-white font-semibold text-base shadow-[0_0_28px_rgba(249,115,22,0.45)] transition-all cursor-pointer"
            >
              <span>Continue</span>
              <ArrowRight className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => handleGo('/reader')}
              className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-[#181834]/90 hover:bg-[#222248] border border-white/15 text-slate-100 font-medium text-sm transition-colors cursor-pointer"
            >
              <FileScan className="w-4 h-4 text-orange-400" />
              <span>Try Physical Form Reader</span>
            </button>

            <button
              type="button"
              onClick={() => handleGo('/speak')}
              className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-[#2A194E]/85 hover:bg-[#362064] border border-purple-400/25 text-purple-100 font-medium text-sm transition-colors cursor-pointer"
            >
              <Mic className="w-4 h-4 text-orange-400" />
              <span>Voice Demo</span>
            </button>
          </div>
        </div>

        {/* Right visual summary card matching reference categories */}
        <div className="lg:col-span-5">
          <div className="rounded-3xl bg-[#14142E]/90 backdrop-blur-xl border border-white/15 p-6 shadow-2xl space-y-5">
            <div className="flex items-center gap-3">
              <AwaazSetuLogo size="lg" />
              <div>
                <h2 className="font-display text-xl font-bold text-white">AwaazSetu</h2>
                <p className="text-xs text-slate-300">
                  Your Voice Assistant for Government &amp; Financial Forms
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {categories.map((cat) => {
                const Icon = cat.icon;
                return (
                  <button
                    key={cat.label}
                    type="button"
                    onClick={() => navigate('/forms')}
                    className="text-left rounded-2xl bg-[#1C1C3D]/90 hover:bg-[#25254E] border border-white/10 p-3.5 transition-colors cursor-pointer"
                  >
                    <Icon className={`w-5 h-5 mb-2 ${cat.color}`} />
                    <p className="text-sm font-semibold text-white leading-tight">{cat.label}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{cat.sub}</p>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-white/10 text-xs text-slate-300 leading-relaxed">
              Compatible with browser voice recognition, spoken Hindi/English/Hinglish prompts, manual typing, and <strong className="text-orange-300">Wispr Flow</strong> desktop dictation.
            </div>
          </div>
        </div>
      </main>

      {/* Citizen-friendly footer disclaimer */}
      <footer className="relative z-10 max-w-6xl w-full mx-auto px-6 py-5 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
        <p>
          AwaazSetu Web Prototype · Build for Bharat Hackathon Demo
        </p>
        <p className="text-center sm:text-right">
          Independent assistance tool — not an official government, UIDAI, PAN, or bank authority.
        </p>
      </footer>
    </div>
  );
};
