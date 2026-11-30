import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  FileCheck2,
  Lock,
  Printer,
  Save,
  Send,
} from 'lucide-react';
import { useAwaaz } from '../context/AwaazContext';
import type { DemoSubmission } from '../types/forms';
import { AppShell } from '../components/AppShell';
import { OriginalDocumentOverlayPreview } from '../components/OriginalDocumentOverlayPreview';

export const ReviewSubmitPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    activeSchema,
    formValues,
    setFieldValue,
    documents,
    activePageImages,
    submitOrSaveDraft,
    lastSubmission,
    setLastSubmission,
  } = useAwaaz();

  const [confirmedCheckbox, setConfirmedCheckbox] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadingDocx, setDownloadingDocx] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [editingFieldId, setEditingFieldId] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState('');
  const [submittedRecord, setSubmittedRecord] = useState<DemoSubmission | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  const missingRequired = useMemo(() => {
    if (!activeSchema) return [];
    return activeSchema.fields.filter(
      (f) => f.required && !f.officialOnly && !(formValues[f.id] || '').trim()
    );
  }, [activeSchema, formValues]);

  const handleDownloadPdf = async (submissionId = 'DRAFT-DEMO') => {
    if (!activeSchema) return;
    setDownloadingPdf(true);
    setError(null);
    try {
      const res = await fetch('/api/pdf/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schema: activeSchema,
          values: formValues,
          documentSessionId: activeSchema.documentSessionId,
          sourcePageImages: activePageImages,
          documents,
          submissionId,
        }),
      });
      if (!res.ok) {
        throw new Error('Could not generate PDF.');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `awaazsetu-${activeSchema.id}-${submissionId}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF download failed.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDownloadDocx = async (submissionId = 'DRAFT-DEMO') => {
    if (!activeSchema) return;
    setDownloadingDocx(true);
    setError(null);
    try {
      const res = await fetch('/api/docx/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schema: activeSchema,
          values: formValues,
          documentSessionId: activeSchema.documentSessionId,
          documents,
          submissionId,
        }),
      });
      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errData.error || 'Could not generate completed DOCX.');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `awaazsetu-${activeSchema.id}-${submissionId}.docx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'DOCX download failed.');
    } finally {
      setDownloadingDocx(false);
    }
  };

  const handleSaveDraft = async () => {
    setError(null);
    setStatusMessage(null);
    setSubmitting(true);
    try {
      const draft = await submitOrSaveDraft('draft', false);
      setStatusMessage(`Draft saved to My Forms (Reference: ${draft.id}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save draft.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDemoSubmit = async () => {
    setShowConfirmDialog(false);
    setError(null);
    setSubmitting(true);
    try {
      const sub = await submitOrSaveDraft('submitted_demo', true);
      setSubmittedRecord(sub);
      setLastSubmission(sub);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!activeSchema) {
    return (
      <AppShell title="Review & Export">
        <div className="max-w-xl mx-auto rounded-3xl bg-[#15152F] border border-white/12 p-8 text-center space-y-4">
          <h1 className="font-display text-xl font-bold text-white">No Form to Review</h1>
          <p className="text-sm text-slate-300">
            Select a form or upload a physical document first.
          </p>
          <button
            type="button"
            onClick={() => navigate('/forms')}
            className="px-5 py-2.5 rounded-xl bg-orange-500 text-white text-sm font-semibold cursor-pointer"
          >
            Browse Forms
          </button>
        </div>
      </AppShell>
    );
  }

  // Screen 10: Application Submitted & Tracking (Demo)
  if (submittedRecord) {
    return (
      <AppShell title="Demo Application Submitted">
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="rounded-3xl bg-gradient-to-b from-[#172824] via-[#15152F] to-[#121228] border border-emerald-400/35 p-6 sm:p-8 text-center space-y-5 shadow-2xl">
            <div className="w-16 h-16 rounded-full bg-emerald-500 flex items-center justify-center mx-auto shadow-[0_0_28px_rgba(34,197,94,0.45)]">
              <Check className="w-8 h-8 text-white stroke-[3]" />
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-medium text-emerald-300">
                Simulated Demonstration Submission · Not Sent to Official Authority
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                Application Submitted!
              </h1>
              <p className="text-sm text-slate-300">
                Your demo summary for <strong>{submittedRecord.formTitle}</strong> is ready.
              </p>
            </div>

            {/* Application ID + Copy */}
            <div className="rounded-2xl bg-[#0D0D20] border border-white/12 px-5 py-4 flex items-center justify-between gap-3 text-left">
              <div>
                <p className="text-xs text-slate-400">Demo Application ID</p>
                <p className="font-mono text-lg font-bold text-white mt-0.5">
                  {submittedRecord.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(submittedRecord.id);
                  setCopiedId(true);
                  setTimeout(() => setCopiedId(false), 1800);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-white cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedId ? 'Copied' : 'Copy ID'}</span>
              </button>
            </div>

            {/* Track Application Card */}
            <div className="rounded-2xl bg-[#1A1636] border border-orange-400/25 p-4 text-left space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-orange-300">Track Application (Demo Timeline)</p>
                <span className="text-xs text-emerald-300 font-medium">Completed</span>
              </div>
              <div className="space-y-2 text-xs text-slate-200">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Voice &amp; field review completed ({Object.keys(submittedRecord.values).length} fields)</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{submittedRecord.documentsCount} supporting document slots attached</span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-orange-300 shrink-0" />
                  <span>Ready for PDF download, manual signature, and physical/official submission</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => void handleDownloadPdf(submittedRecord.id)}
                disabled={downloadingPdf}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-[#F97316] to-[#EA580C] text-white text-sm font-semibold shadow-lg shadow-orange-500/25 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{downloadingPdf ? 'Generating PDF...' : 'Download Completed PDF'}</span>
              </button>
              {activeSchema.sourceKind === 'uploaded_docx' && (
                <button
                  type="button"
                  onClick={() => void handleDownloadDocx(submittedRecord.id)}
                  disabled={downloadingDocx}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-purple-600/35 hover:bg-purple-600/45 border border-purple-400/35 text-white text-sm font-semibold cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>{downloadingDocx ? 'Generating DOCX...' : 'Download Completed DOCX'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate('/my-forms')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/15 text-white text-sm font-medium cursor-pointer"
              >
                <span>Go to My Forms</span>
              </button>
            </div>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell title="Review, Export & Demo Submit">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 no-print">
          <button
            type="button"
            onClick={() => navigate('/documents')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Documents</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSaveDraft}
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-200 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Draft</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-200 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>
            <button
              type="button"
              onClick={() => void handleDownloadPdf(lastSubmission?.id || 'DRAFT-DEMO')}
              disabled={downloadingPdf}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600/30 hover:bg-purple-600/40 border border-purple-400/35 text-xs font-semibold text-white cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{downloadingPdf ? 'Generating...' : 'Download Completed PDF'}</span>
            </button>
            {activeSchema.sourceKind === 'uploaded_docx' && (
              <button
                type="button"
                onClick={() => void handleDownloadDocx(lastSubmission?.id || 'DRAFT-DEMO')}
                disabled={downloadingDocx}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600/30 hover:bg-emerald-600/40 border border-emerald-400/35 text-xs font-semibold text-white cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{downloadingDocx ? 'Generating DOCX...' : 'Download Completed DOCX'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Summary Header */}
        <div className="rounded-3xl bg-gradient-to-br from-[#27184A] to-[#15152F] border border-purple-400/25 p-6 space-y-2">
          <p className="text-xs font-medium text-orange-300">{activeSchema.issuerLabel}</p>
          <h1 className="font-display text-2xl font-bold text-white">Review &amp; Export: {activeSchema.title}</h1>
          <p className="text-xs text-purple-100/80">
            Verify every field before generating your PDF or running the simulated submission. Official-use fields remain blank for authorized staff.
          </p>
        </div>

        {statusMessage && (
          <div className="rounded-2xl bg-emerald-500/12 border border-emerald-400/35 px-4 py-3 text-xs text-emerald-200">
            {statusMessage}
          </div>
        )}

        {error && (
          <div className="rounded-2xl bg-rose-500/12 border border-rose-400/35 px-4 py-3 flex items-start gap-2 text-xs text-rose-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {missingRequired.length > 0 && (
          <div className="rounded-2xl bg-amber-500/12 border border-amber-400/35 p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-200">
              <AlertCircle className="w-4 h-4" />
              <span>{missingRequired.length} required field(s) still incomplete</span>
            </div>
            <p className="text-xs text-amber-100/80">
              Missing: {missingRequired.map((f) => f.label).join(', ')}. Click Edit below or return to Voice Assistant.
            </p>
          </div>
        )}

        {/* Completed Original Document Preview (when uploaded PDF/Image/DOCX or sample PDF) */}
        {(activePageImages.length > 0 || activeSchema.sourceKind === 'uploaded_docx') && (
          <div className="rounded-3xl bg-[#15152F] border border-white/12 p-6 space-y-4 no-print">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-white">
                  Completed Original Document Preview
                </h2>
                <p className="text-xs text-slate-400">
                  Preview your confirmed answers placed directly into your uploaded document before downloading.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/assistant')}
                className="text-xs text-orange-300 hover:underline cursor-pointer"
              >
                Edit Answers in Assistant
              </button>
            </div>
            <OriginalDocumentOverlayPreview
              schema={activeSchema}
              formValues={formValues}
              pageImages={activePageImages}
              onSelectField={(fieldId) => {
                const f = activeSchema.fields.find((item) => item.id === fieldId);
                if (f) {
                  setEditingFieldId(f.id);
                  setEditingValue(formValues[f.id] || '');
                }
              }}
            />
          </div>
        )}

        {/* All Fields Table / Cards */}
        <div className="rounded-3xl bg-[#15152F] border border-white/12 p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-white mb-2">Form Answers Summary</h2>

          {activeSchema.fields.map((field) => {
            const val = formValues[field.id] || '';
            const isMissing = field.required && !field.officialOnly && !val.trim();
            const isEditing = editingFieldId === field.id;

            return (
              <div
                key={field.id}
                className={`rounded-2xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  field.officialOnly
                    ? 'bg-[#0E0E20]/70 border-white/10 opacity-75'
                    : isMissing
                      ? 'bg-amber-500/10 border-amber-400/40'
                      : 'bg-[#0F0F24] border-white/10'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-slate-400">
                    {field.section} · <strong className="text-slate-200">{field.label}</strong>
                  </p>

                  {isEditing ? (
                    <div className="mt-2 flex items-center gap-2">
                      <input
                        type="text"
                        value={editingValue}
                        onChange={(e) => setEditingValue(e.target.value)}
                        className="flex-1 rounded-lg bg-[#0B0B1A] border border-orange-400/50 px-3 py-1.5 text-sm text-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setFieldValue(field.id, editingValue.trim(), 'typed');
                          setEditingFieldId(null);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-xs font-semibold text-white cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  ) : (
                    <p className="text-sm text-white font-medium mt-0.5 break-words">
                      {field.officialOnly ? (
                        <span className="text-amber-300 text-xs inline-flex items-center gap-1">
                          <Lock className="w-3.5 h-3.5" />
                          Reserved for Official Use Only (Left Blank)
                        </span>
                      ) : field.type === 'signature_area' ? (
                        <span className="text-slate-300 text-xs">
                          Manual signature area on exported PDF (not fabricated)
                        </span>
                      ) : val.trim() ? (
                        val
                      ) : (
                        <span className="text-slate-500 italic">
                          {field.required ? 'Missing required answer' : 'Optional — skipped'}
                        </span>
                      )}
                    </p>
                  )}
                </div>

                {!field.officialOnly && field.type !== 'signature_area' && !isEditing && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingFieldId(field.id);
                      setEditingValue(val);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-slate-200 shrink-0 cursor-pointer no-print"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Supporting Documents Summary */}
        <div className="rounded-3xl bg-[#15152F] border border-white/12 p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-white">Supporting Documents</h2>
            <button
              type="button"
              onClick={() => navigate('/documents')}
              className="text-xs text-orange-300 hover:underline cursor-pointer no-print"
            >
              Manage Documents
            </button>
          </div>
          <div className="grid sm:grid-cols-2 gap-2.5">
            {documents.map((d) => (
              <div
                key={d.docId}
                className="rounded-xl bg-[#0F0F24] border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <FileCheck2
                    className={`w-4 h-4 shrink-0 ${d.status === 'pending' ? 'text-slate-500' : 'text-emerald-400'}`}
                  />
                  <span className="text-slate-200 truncate">{d.label}</span>
                </div>
                <span className="text-slate-400 shrink-0">
                  {d.status === 'pending' ? 'Not attached' : d.isSampleDemo ? 'Sample Demo' : 'Uploaded'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Declaration Checkbox & Submit Demo Button */}
        <div className="rounded-3xl bg-[#15152F] border border-white/12 p-6 space-y-4 no-print">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={confirmedCheckbox}
              onChange={(e) => setConfirmedCheckbox(e.target.checked)}
              className="mt-1 w-4 h-4 accent-orange-500 rounded cursor-pointer"
            />
            <span className="text-sm text-slate-200 leading-relaxed">
              I confirm that the above information is accurate to my knowledge, and I understand this is a simulated demonstration (not an official government or bank submission).
            </span>
          </label>

          <button
            type="button"
            disabled={!confirmedCheckbox || missingRequired.length > 0 || submitting}
            onClick={() => setShowConfirmDialog(true)}
            className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#F97316] to-[#EA580C] hover:brightness-110 disabled:opacity-45 disabled:cursor-not-allowed text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-orange-500/25 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>Submit Demo Application</span>
          </button>
        </div>
      </div>

      {/* Pre-Submission Confirmation Dialog */}
      {showConfirmDialog && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#161632] border border-white/15 p-6 space-y-4 shadow-2xl">
            <h2 className="font-display text-lg font-bold text-white">
              Confirm Demo Submission
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              You are submitting a simulated demonstration application for <strong>{activeSchema.title}</strong>. No real government or banking record will be created; you will receive a demo tracking ID and downloadable PDF.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmDialog(false)}
                className="px-4 py-2 rounded-xl bg-white/5 text-xs text-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDemoSubmit}
                className="px-5 py-2 rounded-xl bg-orange-500 hover:bg-orange-400 text-xs font-semibold text-white cursor-pointer"
              >
                Confirm &amp; Submit Demo
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
};
