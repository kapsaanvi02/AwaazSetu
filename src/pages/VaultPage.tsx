import React, { useEffect, useState } from 'react';
import { CheckCircle2, Eye, EyeOff, Info, RotateCcw, Save, ShieldCheck, Trash2 } from 'lucide-react';
import { useAwaaz } from '../context/AwaazContext';
import type { VaultProfile } from '../types/forms';
import { AppShell } from '../components/AppShell';

const EMPTY_PROFILE: VaultProfile = {
  fullName: '',
  dob: '',
  gender: '',
  mobile: '',
  email: '',
  parentName: '',
  currentAddress: '',
  permanentAddress: '',
  pincode: '',
  panNumber: '',
  aadhaarNumber: '',
  occupation: '',
  annualIncome: '',
  education: '',
  bankName: '',
  bankAccountLast4: '',
  ifscCode: '',
};

export const VaultPage: React.FC = () => {
  const { vaultProfile, saveVaultProfile, deleteVaultProfile, resetDemoVault } = useAwaaz();

  const [draft, setDraft] = useState<VaultProfile>(vaultProfile || EMPTY_PROFILE);
  const [revealSensitive, setRevealSensitive] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showOverwriteConfirm, setShowOverwriteConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setDraft(vaultProfile || EMPTY_PROFILE);
  }, [vaultProfile]);

  const maskDigits = (val: string, visibleTail = 4) => {
    if (!val) return '';
    if (val.length <= visibleTail) return '••••';
    return `${'•'.repeat(Math.max(4, val.length - visibleTail))}${val.slice(-visibleTail)}`;
  };

  const handleSaveRequest = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    if (vaultProfile?.verifiedAt) {
      setShowOverwriteConfirm(true);
    } else {
      executeSave();
    }
  };

  const executeSave = async () => {
    setSaving(true);
    setShowOverwriteConfirm(false);
    try {
      await saveVaultProfile(draft);
      setStatusMsg('Demonstration profile updated successfully.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setShowDeleteConfirm(false);
    setStatusMsg(null);
    try {
      await deleteVaultProfile();
      setDraft(EMPTY_PROFILE);
      setStatusMsg('Saved demonstration profile data deleted.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not delete profile.');
    }
  };

  const handleResetDemo = async () => {
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      await resetDemoVault();
      setStatusMsg('Restored fictional sample citizen profile (Saanvi Kapoor).');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not restore demo profile.');
    }
  };

  const updateField = (key: keyof VaultProfile, value: string) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <AppShell title="Personal Information Vault (Demo)">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Personal Information Vault
            </h1>
            <p className="text-sm text-slate-300 mt-1">
              Save reusable demonstration details for consent-based autofill across AwaazSetu forms.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setRevealSensitive((r) => !r)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-200 cursor-pointer"
            >
              {revealSensitive ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{revealSensitive ? 'Mask Sensitive IDs' : 'Reveal Masked IDs'}</span>
            </button>
            <button
              type="button"
              onClick={handleResetDemo}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 border border-purple-400/30 text-xs font-medium text-purple-100 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restore Fictional Sample</span>
            </button>
          </div>
        </div>

        <div className="rounded-2xl bg-[#161632] border border-white/10 px-4 py-3 flex items-start gap-2.5 text-xs text-slate-300">
          <Info className="w-4 h-4 text-orange-400 shrink-0 mt-0.5" />
          <p>
            <strong>Prototype Notice:</strong> For your safety, do not enter real Aadhaar, PAN, or confidential banking credentials here. This prototype stores only non-sensitive demonstration data on the demo server and never stores real documents in browser localStorage.
          </p>
        </div>

        {statusMsg && (
          <div className="rounded-2xl bg-emerald-500/12 border border-emerald-400/35 px-4 py-3 flex items-center gap-2 text-xs text-emerald-200">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-2xl bg-rose-500/12 border border-rose-400/35 px-4 py-3 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSaveRequest} className="rounded-3xl bg-[#15152F] border border-white/12 p-6 space-y-6">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="v-fullName" className="block text-xs font-medium text-slate-300 mb-1.5">
                Full Name
              </label>
              <input
                id="v-fullName"
                type="text"
                value={draft.fullName}
                onChange={(e) => updateField('fullName', e.target.value)}
                className="w-full rounded-xl bg-[#0D0D20] border border-white/15 focus:border-orange-400 px-3.5 py-2.5 text-sm text-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="v-dob" className="block text-xs font-medium text-slate-300 mb-1.5">
                Date of Birth
              </label>
              <input
                id="v-dob"
                type="date"
                value={draft.dob}
                onChange={(e) => updateField('dob', e.target.value)}
                className="w-full rounded-xl bg-[#0D0D20] border border-white/15 focus:border-orange-400 px-3.5 py-2.5 text-sm text-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="v-gender" className="block text-xs font-medium text-slate-300 mb-1.5">
                Gender
              </label>
              <select
                id="v-gender"
                value={draft.gender}
                onChange={(e) => updateField('gender', e.target.value)}
                className="w-full rounded-xl bg-[#0D0D20] border border-white/15 focus:border-orange-400 px-3.5 py-2.5 text-sm text-white focus:outline-none"
              >
                <option value="">Select gender</option>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Non-Binary / Other">Non-Binary / Other</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </select>
            </div>

            <div>
              <label htmlFor="v-parentName" className="block text-xs font-medium text-slate-300 mb-1.5">
                Father&apos;s / Mother&apos;s Name
              </label>
              <input
                id="v-parentName"
                type="text"
                value={draft.parentName}
                onChange={(e) => updateField('parentName', e.target.value)}
                className="w-full rounded-xl bg-[#0D0D20] border border-white/15 focus:border-orange-400 px-3.5 py-2.5 text-sm text-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="v-mobile" className="block text-xs font-medium text-slate-300 mb-1.5">
                Mobile Number
              </label>
              <input
                id="v-mobile"
                type="tel"
                value={draft.mobile}
                onChange={(e) => updateField('mobile', e.target.value)}
                className="w-full rounded-xl bg-[#0D0D20] border border-white/15 focus:border-orange-400 px-3.5 py-2.5 text-sm text-white font-mono focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="v-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                Email Address
              </label>
              <input
                id="v-email"
                type="email"
                value={draft.email}
                onChange={(e) => updateField('email', e.target.value)}
                className="w-full rounded-xl bg-[#0D0D20] border border-white/15 focus:border-orange-400 px-3.5 py-2.5 text-sm text-white focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="v-currentAddress" className="block text-xs font-medium text-slate-300 mb-1.5">
                Current Address
              </label>
              <textarea
                id="v-currentAddress"
                rows={2}
                value={draft.currentAddress}
                onChange={(e) => updateField('currentAddress', e.target.value)}
                className="w-full rounded-xl bg-[#0D0D20] border border-white/15 focus:border-orange-400 px-3.5 py-2.5 text-sm text-white focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="v-permanentAddress" className="block text-xs font-medium text-slate-300 mb-1.5">
                Permanent Address
              </label>
              <textarea
                id="v-permanentAddress"
                rows={2}
                value={draft.permanentAddress}
                onChange={(e) => updateField('permanentAddress', e.target.value)}
                className="w-full rounded-xl bg-[#0D0D20] border border-white/15 focus:border-orange-400 px-3.5 py-2.5 text-sm text-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="v-pincode" className="block text-xs font-medium text-slate-300 mb-1.5">
                PIN Code
              </label>
              <input
                id="v-pincode"
                type="text"
                value={draft.pincode}
                onChange={(e) => updateField('pincode', e.target.value)}
                className="w-full rounded-xl bg-[#0D0D20] border border-white/15 focus:border-orange-400 px-3.5 py-2.5 text-sm text-white font-mono focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="v-panNumber" className="block text-xs font-medium text-slate-300 mb-1.5">
                PAN Number (Demo Masked)
              </label>
              <input
                id="v-panNumber"
                type="text"
                value={revealSensitive ? draft.panNumber : maskDigits(draft.panNumber, 2)}
                readOnly={!revealSensitive}
                onChange={(e) => updateField('panNumber', e.target.value.toUpperCase())}
                className={`w-full rounded-xl bg-[#0D0D20] border border-white/15 px-3.5 py-2.5 text-sm font-mono focus:outline-none ${
                  revealSensitive ? 'text-white focus:border-orange-400' : 'text-slate-400 cursor-not-allowed'
                }`}
              />
            </div>

            <div>
              <label htmlFor="v-aadhaarNumber" className="block text-xs font-medium text-slate-300 mb-1.5">
                Aadhaar Number (Demo Masked)
              </label>
              <input
                id="v-aadhaarNumber"
                type="text"
                value={revealSensitive ? draft.aadhaarNumber : maskDigits(draft.aadhaarNumber, 4)}
                readOnly={!revealSensitive}
                onChange={(e) => updateField('aadhaarNumber', e.target.value)}
                className={`w-full rounded-xl bg-[#0D0D20] border border-white/15 px-3.5 py-2.5 text-sm font-mono focus:outline-none ${
                  revealSensitive ? 'text-white focus:border-orange-400' : 'text-slate-400 cursor-not-allowed'
                }`}
              />
            </div>

            <div>
              <label htmlFor="v-occupation" className="block text-xs font-medium text-slate-300 mb-1.5">
                Occupation
              </label>
              <input
                id="v-occupation"
                type="text"
                value={draft.occupation}
                onChange={(e) => updateField('occupation', e.target.value)}
                className="w-full rounded-xl bg-[#0D0D20] border border-white/15 focus:border-orange-400 px-3.5 py-2.5 text-sm text-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="v-annualIncome" className="block text-xs font-medium text-slate-300 mb-1.5">
                Annual Income (INR)
              </label>
              <input
                id="v-annualIncome"
                type="text"
                value={draft.annualIncome}
                onChange={(e) => updateField('annualIncome', e.target.value)}
                className="w-full rounded-xl bg-[#0D0D20] border border-white/15 focus:border-orange-400 px-3.5 py-2.5 text-sm text-white font-mono focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="v-education" className="block text-xs font-medium text-slate-300 mb-1.5">
                Education
              </label>
              <input
                id="v-education"
                type="text"
                value={draft.education}
                onChange={(e) => updateField('education', e.target.value)}
                className="w-full rounded-xl bg-[#0D0D20] border border-white/15 focus:border-orange-400 px-3.5 py-2.5 text-sm text-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="v-bankName" className="block text-xs font-medium text-slate-300 mb-1.5">
                Bank Name (Demo)
              </label>
              <input
                id="v-bankName"
                type="text"
                value={draft.bankName}
                onChange={(e) => updateField('bankName', e.target.value)}
                className="w-full rounded-xl bg-[#0D0D20] border border-white/15 focus:border-orange-400 px-3.5 py-2.5 text-sm text-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="v-ifscCode" className="block text-xs font-medium text-slate-300 mb-1.5">
                IFSC Code (Demo)
              </label>
              <input
                id="v-ifscCode"
                type="text"
                value={draft.ifscCode}
                onChange={(e) => updateField('ifscCode', e.target.value.toUpperCase())}
                className="w-full rounded-xl bg-[#0D0D20] border border-white/15 focus:border-orange-400 px-3.5 py-2.5 text-sm text-white font-mono focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-400/25 text-xs font-semibold text-rose-200 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete Saved Profile Data</span>
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-[#F97316] to-[#EA580C] hover:brightness-110 text-white text-sm font-semibold shadow-lg shadow-orange-500/25 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Demo Profile'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Update Verification Confirmation Modal */}
      {showOverwriteConfirm && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#161632] border border-white/15 p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-orange-300">
              <ShieldCheck className="w-5 h-5" />
              <h2 className="font-display text-lg font-bold text-white">Confirm Profile Update</h2>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              You are about to overwrite existing saved information ({vaultProfile?.verifiedAt}). Confirm you want to save these changes.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowOverwriteConfirm(false)}
                className="px-4 py-2 rounded-xl bg-white/5 text-xs text-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeSave}
                className="px-4 py-2 rounded-xl bg-orange-500 text-xs font-semibold text-white cursor-pointer"
              >
                Confirm &amp; Update
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#161632] border border-white/15 p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-white">Delete Saved Profile Data?</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              This will clear all demonstration personal details from your Vault. You can restore the fictional sample citizen anytime.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 rounded-xl bg-white/5 text-xs text-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="px-4 py-2 rounded-xl bg-rose-600 text-xs font-semibold text-white cursor-pointer"
              >
                Delete Data
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
};
