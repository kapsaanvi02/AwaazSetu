import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, FileCheck2, Info, Sparkles, Upload } from 'lucide-react';
import { useAwaaz } from '../context/AwaazContext';
import { AppShell } from '../components/AppShell';

export const DocumentsPage: React.FC = () => {
  const navigate = useNavigate();
  const { activeSchema, documents, setDocuments } = useAwaaz();

  if (!activeSchema) {
    return (
      <AppShell title="Upload Required Documents">
        <div className="max-w-xl mx-auto rounded-3xl bg-[#15152F] border border-white/12 p-8 text-center space-y-4">
          <h1 className="font-display text-xl font-bold text-white">No Active Form</h1>
          <p className="text-sm text-slate-300">Start a form workflow first to attach supporting documents.</p>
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

  const handleFileUpload = (docId: string, file: File | undefined) => {
    if (!file) return;
    const previewUrl = file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined;
    setDocuments((prev) =>
      prev.map((d) =>
        d.docId === docId
          ? {
              ...d,
              fileName: file.name,
              mimeType: file.type || 'application/octet-stream',
              previewUrl,
              isSampleDemo: false,
              status: 'uploaded',
            }
          : d
      )
    );
  };

  const handleUseFictionalSample = (docId: string) => {
    setDocuments((prev) =>
      prev.map((d) =>
        d.docId === docId
          ? {
              ...d,
              fileName: `fictional-sample-${docId}.png`,
              mimeType: 'image/png',
              isSampleDemo: true,
              status: 'verified_demo',
            }
          : d
      )
    );
  };

  const handleUseAllFictionalSamples = () => {
    setDocuments((prev) =>
      prev.map((d) => ({
        ...d,
        fileName: `fictional-sample-${d.docId}.png`,
        mimeType: 'image/png',
        isSampleDemo: true,
        status: 'verified_demo',
      }))
    );
  };

  const uploadedCount = documents.filter((d) => d.status !== 'pending').length;

  return (
    <AppShell title="Upload Required Documents">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('/assistant')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Voice Assistant</span>
          </button>
          <span className="text-xs text-slate-300 tabular-nums">
            {uploadedCount} of {documents.length} documents ready
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Upload Required Documents
            </h1>
            <p className="text-sm text-slate-300 mt-1">
              For {activeSchema.title}. Select real test files or attach fictional demo placeholders.
            </p>
          </div>
          <button
            type="button"
            onClick={handleUseAllFictionalSamples}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600/25 hover:bg-purple-600/35 border border-purple-400/30 text-xs font-semibold text-purple-100 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-orange-300" />
            <span>Attach Fictional Demo Docs</span>
          </button>
        </div>

        <div className="rounded-2xl bg-[#161632] border border-white/10 px-4 py-3 flex items-start gap-2.5 text-xs text-slate-300">
          <Info className="w-4 h-4 text-orange-400 shrink-0 mt-0.5" />
          <p>
            You do not need to upload real Aadhaar or PAN documents to try this demonstration. Use the fictional demo buttons below if you prefer.
          </p>
        </div>

        <div className="space-y-3.5">
          {documents.map((doc) => {
            const spec = activeSchema.requiredDocuments.find((s) => s.id === doc.docId);
            const isReady = doc.status !== 'pending';
            return (
              <div
                key={doc.docId}
                className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  isReady
                    ? 'bg-[#131C2B] border-emerald-500/35'
                    : 'bg-[#15152F] border-white/12'
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                      isReady ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white/5 text-slate-400'
                    }`}
                  >
                    {isReady ? <CheckCircle2 className="w-5 h-5" /> : <FileCheck2 className="w-5 h-5" />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white">{doc.label}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{spec?.hint || 'Supporting proof'}</p>
                    {isReady && (
                      <p className="text-xs text-emerald-300 mt-1 truncate">
                        Attached: {doc.fileName} ({doc.isSampleDemo ? 'Fictional Demo Sample' : 'Uploaded'})
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {doc.previewUrl && (
                    <img
                      src={doc.previewUrl}
                      alt={doc.label}
                      className="w-10 h-10 rounded-lg object-cover border border-white/15"
                    />
                  )}
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-white cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload File</span>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,.pdf"
                      className="hidden"
                      onChange={(e) => handleFileUpload(doc.docId, e.target.files?.[0])}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => handleUseFictionalSample(doc.docId)}
                    className="px-3.5 py-2 rounded-xl bg-orange-500/15 hover:bg-orange-500/25 border border-orange-400/30 text-xs font-medium text-orange-200 cursor-pointer"
                  >
                    Use Sample
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={() => navigate('/review')}
            className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-gradient-to-r from-[#F97316] to-[#EA580C] hover:brightness-110 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 shadow-lg shadow-orange-500/25 cursor-pointer"
          >
            <span>Continue to Review &amp; Export</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </AppShell>
  );
};
