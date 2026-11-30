import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CreditCard,
  FileScan,
  GraduationCap,
  Info,
  Landmark,
  MailCheck,
} from 'lucide-react';
import { useAwaaz } from '../context/AwaazContext';
import type { FormSchema } from '../types/forms';
import { AppShell } from '../components/AppShell';
import { speechService } from '../services/speechService';

export const FormsCatalogPage: React.FC = () => {
  const navigate = useNavigate();
  const { formsCatalog, startFormWorkflow } = useAwaaz();

  const iconMap: Record<FormSchema['category'], React.ComponentType<{ className?: string }>> = {
    aadhaar: MailCheck,
    pan: CreditCard,
    bank: Landmark,
    post_office: Building2,
    scholarship: GraduationCap,
    physical: FileScan,
  };

  const colorMap: Record<FormSchema['category'], string> = {
    aadhaar: 'text-amber-300 bg-amber-500/15 border-amber-500/30',
    pan: 'text-indigo-300 bg-indigo-500/15 border-indigo-500/30',
    bank: 'text-sky-300 bg-sky-500/15 border-sky-500/30',
    post_office: 'text-orange-300 bg-orange-500/15 border-orange-500/30',
    scholarship: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
    physical: 'text-purple-300 bg-purple-500/15 border-purple-500/30',
  };

  const handleSelectForm = (schema: FormSchema) => {
    speechService.unlock();
    startFormWorkflow(schema);
    navigate('/choose-method');
  };

  return (
    <AppShell title="Supported Form Categories (Demo Portal)">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Which form do you want help with?
            </h1>
            <p className="text-sm text-slate-300 mt-1">
              Select a simulated online form below or upload any physical paper form.
            </p>
          </div>
          <p className="text-xs text-slate-400">All online portals here are simulated DEMO workflows</p>
        </div>

        <div className="rounded-2xl bg-[#161632] border border-white/10 px-4 py-3 flex items-start gap-2.5 text-xs text-slate-300">
          <Info className="w-4 h-4 text-orange-400 shrink-0 mt-0.5" />
          <p>
            <strong>Demonstration Notice:</strong> These forms are interactive local demonstrations. AwaazSetu does not connect directly to official government websites or bypass OTP, CAPTCHA, login, or payment controls.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {formsCatalog.map((schema) => {
            const Icon = iconMap[schema.category] || FileScan;
            const iconStyle = colorMap[schema.category] || colorMap.physical;
            const requiredCount = schema.fields.filter((f) => f.required && !f.officialOnly).length;

            return (
              <button
                key={schema.id}
                type="button"
                onClick={() => handleSelectForm(schema)}
                className="text-left rounded-2xl bg-[#15152F] hover:bg-[#1D1D3E] border border-white/10 hover:border-orange-400/45 p-5 flex flex-col justify-between gap-4 transition-all cursor-pointer"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className={`w-11 h-11 rounded-xl border flex items-center justify-center ${iconStyle}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-mono text-orange-300">DEMO</span>
                  </div>

                  <div>
                    <h2 className="font-display text-base font-bold text-white leading-snug">
                      {schema.title}
                    </h2>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">{schema.subtitle}</p>
                  </div>
                </div>

                <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                  <span className="text-slate-400 tabular-nums">
                    {requiredCount} required fields · {schema.requiredDocuments.length} docs
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-orange-400">
                    <span>Start</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </button>
            );
          })}

          {/* Upload Any Other Physical Form Card */}
          <button
            type="button"
            onClick={() => {
              speechService.unlock();
              navigate('/reader');
            }}
            className="text-left rounded-2xl bg-gradient-to-br from-[#27184A] to-[#171734] hover:brightness-110 border border-purple-400/30 p-5 flex flex-col justify-between gap-4 transition-all cursor-pointer"
          >
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-xl bg-orange-500/20 border border-orange-400/35 flex items-center justify-center">
                <FileScan className="w-5 h-5 text-orange-300" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-white">
                  Upload Any Other Physical Form
                </h2>
                <p className="text-xs text-purple-100/80 mt-1 leading-relaxed">
                  Scan or upload JPG, PNG, WEBP, or PDF pages up to 10 pages for automatic field detection.
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs">
              <span className="text-purple-200/80">Up to 10 pages</span>
              <span className="inline-flex items-center gap-1 font-semibold text-orange-300">
                <span>Open Reader</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </button>
        </div>
      </div>
    </AppShell>
  );
};
