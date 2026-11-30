import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Info, Mail, ShieldCheck } from 'lucide-react';
import { useAwaaz } from '../context/AwaazContext';
import { AwaazSetuLogo } from '../components/BrandMark';
import { speechService } from '../services/speechService';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { loginDemoUser } = useAwaaz();

  const [mobile, setMobile] = useState('9876543210');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [otp, setOtp] = useState('123456');
  const [error, setError] = useState<string | null>(null);

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    speechService.unlock();
    setError(null);
    const cleaned = mobile.replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(cleaned)) {
      setError('Please enter a valid 10-digit Indian mobile number (e.g., 9876543210).');
      return;
    }
    setMobile(cleaned);
    setStep('otp');
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    speechService.unlock();
    setError(null);
    if (otp.trim() !== '123456') {
      setError('For this prototype demo, please enter the demo OTP code 123456.');
      return;
    }
    loginDemoUser(mobile, 'Saanvi Kapoor');
    navigate('/home');
  };

  return (
    <div className="min-h-screen bg-[#0B0B1A] text-white relative overflow-hidden flex flex-col">
      {/* Ambient horizon glow at bottom matching Screen 2 */}
      <div className="absolute inset-x-0 bottom-0 h-56 pointer-events-none bg-gradient-to-t from-purple-900/35 via-orange-900/10 to-transparent" />

      <header className="relative z-10 max-w-4xl w-full mx-auto px-6 py-5 flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 text-sm text-slate-300 hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <div className="flex items-center gap-2">
          <AwaazSetuLogo size="sm" />
          <span className="font-display font-bold text-base">AwaazSetu</span>
        </div>

        <button
          type="button"
          onClick={() => {
            speechService.unlock();
            loginDemoUser('9876543210', 'Saanvi Kapoor');
            navigate('/home');
          }}
          className="text-xs font-medium text-orange-300 hover:text-orange-200 cursor-pointer"
        >
          Skip to Demo →
        </button>
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md rounded-3xl bg-[#14142E] border border-white/12 p-7 sm:p-8 shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-orange-500/15 border border-orange-500/30 flex items-center justify-center mx-auto">
              <Mail className="w-6 h-6 text-orange-400" />
            </div>
            <h1 className="font-display text-2xl font-bold text-white">Get Started</h1>
            <p className="text-sm text-slate-300">
              Enter your mobile number to access the AwaazSetu citizen demonstration
            </p>
          </div>

          <div className="rounded-2xl bg-purple-950/50 border border-purple-400/25 p-3.5 flex items-start gap-2.5 text-xs text-purple-100">
            <Info className="w-4 h-4 text-orange-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>DEMO OTP Flow:</strong> No real SMS is sent. Use sample number{' '}
              <span className="font-mono text-orange-300">9876543210</span> and demo OTP{' '}
              <span className="font-mono text-orange-300">123456</span>.
            </p>
          </div>

          {step === 'phone' ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label htmlFor="demo-mobile-input" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Mobile Number
                </label>
                <div className="flex items-center rounded-2xl bg-[#0D0D20] border border-white/15 focus-within:border-orange-400 px-4 py-3 gap-3">
                  <span className="text-sm font-medium text-slate-200 whitespace-nowrap">🇮🇳 +91</span>
                  <input
                    id="demo-mobile-input"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="9876543210"
                    className="w-full bg-transparent text-white font-mono text-base focus:outline-none"
                  />
                </div>
              </div>

              {error && <p className="text-xs text-rose-400">{error}</p>}

              <button
                type="submit"
                className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#F97316] to-[#EA580C] hover:brightness-110 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-orange-500/25 cursor-pointer"
              >
                <span>Send Demo OTP</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="demo-otp-input" className="text-xs font-medium text-slate-300">
                    Enter Demo OTP (sent to +91 {mobile})
                  </label>
                  <button
                    type="button"
                    onClick={() => setStep('phone')}
                    className="text-xs text-orange-300 hover:underline cursor-pointer"
                  >
                    Change
                  </button>
                </div>
                <input
                  id="demo-otp-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  className="w-full rounded-2xl bg-[#0D0D20] border border-white/15 focus:border-orange-400 px-4 py-3 text-center font-mono text-lg tracking-[0.35em] text-white focus:outline-none"
                />
              </div>

              {error && <p className="text-xs text-rose-400">{error}</p>}

              <button
                type="submit"
                className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#F97316] to-[#EA580C] hover:brightness-110 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-orange-500/25 cursor-pointer"
              >
                <span>Verify &amp; Enter AwaazSetu</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          <div className="pt-2 flex items-center justify-center gap-2 text-xs text-slate-400">
            <ShieldCheck className="w-4 h-4 text-orange-400" />
            <span>Secure · Private · Citizen-Friendly Demo</span>
          </div>
        </div>
      </main>
    </div>
  );
};
