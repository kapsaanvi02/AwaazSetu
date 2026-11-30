import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowRight, CheckCircle2, Mic, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import { useAwaaz } from '../context/AwaazContext';
import type { FormFieldSchema, VaultProfile } from '../types/forms';
import { AppShell } from '../components/AppShell';
import { speechService } from '../services/speechService';
import { getFormWelcomeMessage } from '../services/speechScripts';

function findFuzzyVaultMatch(
  field: FormFieldSchema,
  profile: VaultProfile
): { key: keyof VaultProfile; value: string } | null {
  const txt = `${field.label} ${field.originalLabel || ''}`.toLowerCase();
  const candidates: Array<{ re: RegExp; key: keyof VaultProfile }> = [
    { re: /\b(applicant|candidate|student|beneficiary|holder|your)\b.*\bname\b/, key: 'fullName' },
    { re: /\b(father|mother|husband|guardian|spouse)\b/, key: 'parentName' },
    { re: /\b(birth|dob)\b/, key: 'dob' },
    { re: /\b(gender|sex)\b/, key: 'gender' },
    { re: /\b(mobile|phone|contact|tel)\b/, key: 'mobile' },
    { re: /\b(email|e-mail)\b/, key: 'email' },
    { re: /\b(pin\s*code|pincode|postal\s*code|zip)\b/, key: 'pincode' },
    { re: /\b(permanent)\b.*\baddress\b/, key: 'permanentAddress' },
    { re: /\b(address|residence|correspondence)\b/, key: 'currentAddress' },
    { re: /\b(pan\b|permanent account)\b/, key: 'panNumber' },
    { re: /\b(aadhaar|aadhar|uid)\b/, key: 'aadhaarNumber' },
    { re: /\b(occupation|profession)\b/, key: 'occupation' },
    { re: /\b(income|salary)\b/, key: 'annualIncome' },
    { re: /\b(qualification|education|degree|course)\b/, key: 'education' },
    { re: /\b(ifsc)\b/, key: 'ifscCode' },
  ];

  for (const c of candidates) {
    if (c.re.test(txt)) {
      const val = profile[c.key];
      if (val && String(val).trim()) {
        return { key: c.key, value: String(val) };
      }
    }
  }
  return null;
}

export const ChooseMethodPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    activeSchema,
    fromPhysicalReader,
    activePageImages,
    language,
    vaultProfile,
    formValues,
    startFormWorkflow,
  } = useAwaaz();

  const [showConsentModal, setShowConsentModal] = useState(false);
  const [optedInUncertainIds, setOptedInUncertainIds] = useState<Record<string, boolean>>({});

  const welcomeMessage = useMemo(() => {
    if (!activeSchema) return '';
    return getFormWelcomeMessage(activeSchema.category, language, fromPhysicalReader);
  }, [activeSchema, fromPhysicalReader, language]);

  useEffect(() => {
    if (!activeSchema || !welcomeMessage) return;
    speechService.speak(welcomeMessage, language, {
      dedupeKey: `choose-method-${activeSchema.id}-${fromPhysicalReader ? 'phys' : 'cat'}-${language}`,
    });
  }, [activeSchema, fromPhysicalReader, language, welcomeMessage]);

  const fillableFields = useMemo(
    () =>
      (activeSchema?.fields || []).filter(
        (f) => !f.officialOnly && f.type !== 'official_use' && f.type !== 'signature_area'
      ),
    [activeSchema]
  );

  const vaultAnalysis = useMemo(() => {
    const matched: Array<{ field: FormFieldSchema; value: string; isSensitive: boolean }> = [];
    const uncertain: Array<{ field: FormFieldSchema; value: string; isSensitive: boolean }> = [];
    const missing: FormFieldSchema[] = [];

    for (const field of fillableFields) {
      const isSensitive =
        field.type === 'pan' || field.type === 'aadhaar' || field.id.toLowerCase().includes('ifsc');

      if (vaultProfile && field.vaultKey && vaultProfile[field.vaultKey]) {
        matched.push({
          field,
          value: String(vaultProfile[field.vaultKey]),
          isSensitive,
        });
      } else if (vaultProfile) {
        const fuzzy = findFuzzyVaultMatch(field, vaultProfile);
        if (fuzzy) {
          uncertain.push({ field, value: fuzzy.value, isSensitive });
        } else {
          missing.push(field);
        }
      } else {
        missing.push(field);
      }
    }

    return { matched, uncertain, missing };
  }, [fillableFields, vaultProfile]);

  const matchedVaultFields = vaultAnalysis.matched;
  const uncertainVaultFields = vaultAnalysis.uncertain;
  const missingVaultFields = vaultAnalysis.missing;

  if (!activeSchema) {
    return (
      <AppShell title="Choose Filling Method">
        <div className="max-w-xl mx-auto rounded-3xl bg-[#15152F] border border-white/12 p-8 text-center space-y-4">
          <h1 className="font-display text-xl font-bold text-white">No Form Selected Yet</h1>
          <p className="text-sm text-slate-300">
            Select a form from Supported Categories or upload a paper form first.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/forms')}
              className="px-5 py-2.5 rounded-xl bg-orange-500 text-white text-sm font-semibold cursor-pointer"
            >
              Browse Forms
            </button>
            <button
              type="button"
              onClick={() => navigate('/reader')}
              className="px-5 py-2.5 rounded-xl bg-white/10 text-white text-sm font-medium cursor-pointer"
            >
              Physical Form Reader
            </button>
          </div>
        </div>
      </AppShell>
    );
  }

  const maskValue = (fieldId: string, val: string) => {
    if (fieldId.toLowerCase().includes('aadhaar') && val.length >= 8) {
      return `XXXX-XXXX-${val.slice(-4)}`;
    }
    if (fieldId.toLowerCase().includes('pan') && val.length >= 6) {
      return `${val.slice(0, 3)}XXXX${val.slice(-2)}`;
    }
    return val;
  };

  const handleConfirmVaultAutofill = () => {
    speechService.unlock();
    speechService.stop();
    const merged: Record<string, string> = { ...formValues };
    for (const m of matchedVaultFields) {
      merged[m.field.id] = m.value;
    }
    for (const u of uncertainVaultFields) {
      if (optedInUncertainIds[u.field.id]) {
        merged[u.field.id] = u.value;
      }
    }
    startFormWorkflow(activeSchema, merged, 'vault', {
      fromPhysicalReader,
      pageImages: activePageImages,
    });
    setShowConsentModal(false);
    navigate('/assistant');
  };

  return (
    <AppShell title="Choose Filling Method">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Form Banner */}
        <div className="rounded-2xl bg-[#161632] border border-white/10 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <p className="text-xs text-orange-300 font-medium">{activeSchema.issuerLabel}</p>
            <h1 className="font-display text-xl font-bold text-white">{activeSchema.title}</h1>
          </div>
          <span className="text-xs text-slate-400 tabular-nums">
            {fillableFields.length} citizen fields · Official fields locked
          </span>
        </div>

        {/* Assistant Intro Message (Visible and Spoken) */}
        <div className="rounded-3xl bg-gradient-to-br from-[#2A194E] to-[#191538] border border-purple-400/25 p-6 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-orange-300">
            <Sparkles className="w-4 h-4" />
            <span>AwaazSetu Assistant</span>
          </div>
          <p className="text-base sm:text-lg text-white leading-relaxed">
            &ldquo;{welcomeMessage}&rdquo;
          </p>
        </div>

        {/* Two Large Method Cards */}
        <div className="grid md:grid-cols-2 gap-5">
          {/* Card 1: Autofill from My Profile */}
          <div className="rounded-3xl bg-[#15152F] border border-white/12 p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center">
                <UserCheck className="w-6 h-6 text-emerald-400" />
              </div>
              <h2 className="font-display text-xl font-bold text-white">Autofill from My Profile</h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Retrieve your saved demonstration profile, preview matched fields with your consent, and answer only the remaining questions by voice or typing.
              </p>

              {vaultProfile ? (
                <div className="rounded-2xl bg-[#0E0E22] border border-white/10 p-3.5 text-xs space-y-1.5">
                  <p className="text-emerald-300 font-medium">
                    Matched {matchedVaultFields.length} of {fillableFields.length} fields from Vault
                    {uncertainVaultFields.length > 0 ? ` · ${uncertainVaultFields.length} uncertain` : ''}
                    {missingVaultFields.length > 0 ? ` · ${missingVaultFields.length} missing` : ''}
                  </p>
                  {matchedVaultFields.length > 0 && (
                    <p className="text-slate-300 truncate">
                      Matched: {matchedVaultFields.slice(0, 4).map((m) => m.field.label).join(', ')}
                      {matchedVaultFields.length > 4 ? ` +${matchedVaultFields.length - 4} more` : ''}
                    </p>
                  )}
                  {missingVaultFields.length > 0 && (
                    <p className="text-slate-400 truncate">
                      Remaining to answer: {missingVaultFields.slice(0, 3).map((m) => m.label).join(', ')}
                      {missingVaultFields.length > 3 ? ` +${missingVaultFields.length - 3} more` : ''}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-amber-300">
                  No profile saved in Vault yet. Save one in Vault or start manual assistance.
                </p>
              )}
            </div>

            <button
              type="button"
              disabled={!vaultProfile || (matchedVaultFields.length === 0 && uncertainVaultFields.length === 0)}
              onClick={() => setShowConsentModal(true)}
              className="w-full py-3.5 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 disabled:cursor-not-allowed text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <span>
                Review &amp; Autofill ({matchedVaultFields.length} matched
                {uncertainVaultFields.length > 0 ? ` + ${uncertainVaultFields.length} review` : ''})
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Card 2: Fill with My Assistance */}
          <div className="rounded-3xl bg-[#15152F] border border-orange-400/35 p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-orange-500/15 border border-orange-400/35 flex items-center justify-center">
                <Mic className="w-6 h-6 text-orange-400" />
              </div>
              <h2 className="font-display text-xl font-bold text-white">Fill with My Assistance</h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Answer one simple question at a time in Hindi, English, or Hinglish using your voice, Wispr Flow dictation, or keyboard — confirming each value before it enters the form.
              </p>

              <div className="rounded-2xl bg-[#0E0E22] border border-white/10 p-3.5 text-xs text-slate-300">
                Live split form preview updates immediately after every confirmed answer.
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                speechService.unlock();
                speechService.stop();
                navigate('/assistant');
              }}
              className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-[#F97316] to-[#EA580C] hover:brightness-110 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-orange-500/25 cursor-pointer"
            >
              <span>Start Guided Voice Filling</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Explicit Consent Modal before using Vault details */}
      {showConsentModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl bg-[#161632] border border-white/15 p-6 space-y-5 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-white">
                  Confirm Autofill Consent
                </h3>
                <p className="text-xs text-slate-300 mt-1">
                  Review matched fields for <strong>{activeSchema.title}</strong>. Sensitive values stay masked below. Unmatched fields will still be asked one by one.
                </p>
              </div>
            </div>

            <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
              {matchedVaultFields.map(({ field, value, isSensitive }) => (
                <div
                  key={field.id}
                  className="rounded-xl bg-[#0E0E22] border border-emerald-500/25 px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <span className="text-slate-200">{field.label}</span>
                  <span className="font-medium text-emerald-300 font-mono">
                    {isSensitive ? maskValue(field.id, value) : value}
                  </span>
                </div>
              ))}

              {uncertainVaultFields.map(({ field, value, isSensitive }) => (
                <label
                  key={field.id}
                  className="rounded-xl bg-amber-500/10 border border-amber-400/35 px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={Boolean(optedInUncertainIds[field.id])}
                      onChange={(e) =>
                        setOptedInUncertainIds((prev) => ({
                          ...prev,
                          [field.id]: e.target.checked,
                        }))
                      }
                      className="accent-orange-500 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-amber-100 truncate">{field.label}</p>
                      <p className="text-[10px] text-amber-300 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        <span>Uncertain match — check box to autofill</span>
                      </p>
                    </div>
                  </div>
                  <span className="font-medium text-amber-200 font-mono shrink-0">
                    {isSensitive ? maskValue(field.id, value) : value}
                  </span>
                </label>
              ))}

              {missingVaultFields.length > 0 && (
                <div className="rounded-xl bg-[#0B0B1B] border border-white/10 px-3.5 py-2.5 text-[11px] text-slate-400">
                  Not in Vault ({missingVaultFields.length}):{' '}
                  {missingVaultFields.map((f) => f.label).join(', ')}
                </div>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowConsentModal(false)}
                className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-medium text-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmVaultAutofill}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>I Consent · Autofill &amp; Continue</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
};

