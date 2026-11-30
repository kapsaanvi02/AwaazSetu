import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Edit3,
  ExternalLink,
  FileText,
  Lock,
  Plus,
  RotateCw,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { useAwaaz } from '../context/AwaazContext';
import type { FieldType, FormFieldSchema, FormSchema, PageImagePreview, UploadedPage } from '../types/forms';
import { AppShell } from '../components/AppShell';
import { speechService } from '../services/speechService';
import { PHYSICAL_READER_SCRIPTS } from '../services/speechScripts';
import {
  normalizeImageDataUrl,
  renderPdfBytesInBrowser,
  renderPdfFileInBrowser,
} from '../utils/clientDocumentRenderer';

const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.pdf', '.docx'];

function getSourceBadgeText(source: FormSchema['analysisSource']): string {
  switch (source) {
    case 'gemini':
      return 'Gemini Multimodal AI Extraction';
    case 'local_pdf_parser':
      return 'Local PDF Layout & AcroForm Extraction';
    case 'local_ocr':
      return 'Local OCR Document Extraction';
    case 'local_docx_parser':
      return 'Local Word (.docx) Structure Extraction';
    case 'demo_schema':
      return 'Sample Bank Demonstration Form';
    default:
      return 'Local Heuristic Extraction';
  }
}

export const PhysicalReaderPage: React.FC = () => {
  const navigate = useNavigate();
  const { health, language, uploadedPages, setUploadedPages, startFormWorkflow } = useAwaaz();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isSampleLoaded, setIsSampleLoaded] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [preparingFiles, setPreparingFiles] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analyzedSchema, setAnalyzedSchema] = useState<FormSchema | null>(null);
  const [analyzedPageImages, setAnalyzedPageImages] = useState<PageImagePreview[]>([]);
  const [extractedPreviewText, setExtractedPreviewText] = useState<string>('');
  const [editingFieldId, setEditingFieldId] = useState<string | null>(null);
  const [editingFieldLabel, setEditingFieldLabel] = useState<string>('');
  const [showAddField, setShowAddField] = useState(false);
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldSection, setNewFieldSection] = useState('Additional Details');
  const [newFieldType, setNewFieldType] = useState<FieldType>('text');
  const [newFieldRequired, setNewFieldRequired] = useState(true);
  const [assistantBanner, setAssistantBanner] = useState<string>(
    () => PHYSICAL_READER_SCRIPTS.open[language] || PHYSICAL_READER_SCRIPTS.open.hinglish
  );

  const maxPages = health?.maxDocumentPages ?? 10;
  const maxSizeMb = health?.maxUploadSizeMb ?? 15;

  // Speak Physical Form Reader greeting automatically on open (deduplicated)
  useEffect(() => {
    const msg = PHYSICAL_READER_SCRIPTS.open[language] || PHYSICAL_READER_SCRIPTS.open.hinglish;
    setAssistantBanner(msg);
    speechService.speak(msg, language, { dedupeKey: `physical-reader-open-${language}` });
  }, [language]);

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    setAnalyzedSchema(null);
    setAnalyzedPageImages([]);
    setIsSampleLoaded(false);

    const incoming = Array.from(fileList);
    if (uploadedPages.length + incoming.length > maxPages) {
      setError(`You can upload up to ${maxPages} pages in one session.`);
      return;
    }

    for (const file of incoming) {
      const lower = file.name.toLowerCase();
      const validExt = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
      if (!validExt) {
        setError(`Unsupported file "${file.name}". Please upload PDF, DOCX, JPG, JPEG, PNG, or WEBP.`);
        return;
      }
      if (file.size > maxSizeMb * 1024 * 1024) {
        setError(`File "${file.name}" exceeds the ${maxSizeMb} MB per-file limit.`);
        return;
      }
    }

    setPreparingFiles(true);
    try {
      const nextPages: UploadedPage[] = [];
      const nextFiles: File[] = [];

      for (const file of incoming) {
        const lower = file.name.toLowerCase();
        const isPdf = lower.endsWith('.pdf') || file.type === 'application/pdf';
        const isDocx =
          lower.endsWith('.docx') ||
          file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

        if (isPdf) {
          let renderedPages: PageImagePreview[] = [];
          let totalPages = 1;
          try {
            const rendered = await renderPdfFileInBrowser(file, maxPages);
            renderedPages = rendered.pages;
            totalPages = rendered.totalPages;
            if (totalPages > maxPages) {
              setError(`PDF "${file.name}" has ${totalPages} pages, exceeding the ${maxPages}-page limit.`);
              return;
            }
          } catch (pdfErr) {
            const msg = pdfErr instanceof Error ? pdfErr.message : '';
            if (/password|encrypt/i.test(msg)) {
              setError(`"${file.name}" is password-protected or encrypted. Please upload an unlocked PDF.`);
              return;
            }
            // Allow server pdfService to attempt extraction even if browser worker couldn't render preview
          }

          nextPages.push({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: file.name,
            mimeType: 'application/pdf',
            size: file.size,
            previewUrl: renderedPages[0]?.dataUrl,
            rotation: 0,
            pageCount: totalPages,
            pageImages: renderedPages,
          });
          nextFiles.push(file);
        } else if (isDocx) {
          nextPages.push({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: file.name,
            mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            size: file.size,
            rotation: 0,
          });
          nextFiles.push(file);
        } else {
          const objectUrl = URL.createObjectURL(file);
          nextPages.push({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: file.name,
            mimeType: file.type || 'image/jpeg',
            size: file.size,
            previewUrl: objectUrl,
            rotation: 0,
          });
          nextFiles.push(file);
        }
      }

      // If switching to PDF or DOCX, keep session clean as single-document upload
      const hasContainerDoc = nextPages.some(
        (p) =>
          p.mimeType === 'application/pdf' ||
          p.mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      );
      if (hasContainerDoc) {
        uploadedPages.forEach((p) => {
          if (p.previewUrl && p.previewUrl.startsWith('blob:')) URL.revokeObjectURL(p.previewUrl);
        });
        setUploadedPages(nextPages.slice(0, 1));
        setSelectedFiles(nextFiles.slice(0, 1));
      } else {
        setUploadedPages((prev) => [
          ...prev.filter((p) => p.mimeType.startsWith('image/') && !p.isSample),
          ...nextPages,
        ]);
        setSelectedFiles((prev) => [...prev, ...nextFiles]);
      }

      if (nextPages.length > 0) {
        speechService.unlock();
        const loadedMsg = PHYSICAL_READER_SCRIPTS.loaded[language] || PHYSICAL_READER_SCRIPTS.loaded.hinglish;
        setAssistantBanner(loadedMsg);
        speechService.speak(loadedMsg, language, { force: true });
      }
    } finally {
      setPreparingFiles(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRotatePage = (id: string) => {
    setUploadedPages((prev) =>
      prev.map((p) => (p.id === id ? { ...p, rotation: (p.rotation + 90) % 360 } : p))
    );
    setAnalyzedSchema(null);
  };

  const handleRemovePage = (id: string) => {
    const idx = uploadedPages.findIndex((p) => p.id === id);
    if (idx === -1) return;
    const removed = uploadedPages[idx];
    if (removed.previewUrl && removed.previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(removed.previewUrl);
    }

    setUploadedPages((prev) => prev.filter((p) => p.id !== id));
    if (!removed.isSample) {
      setSelectedFiles((prev) => prev.filter((_, i) => i !== idx));
    } else {
      setIsSampleLoaded(false);
    }
    setAnalyzedSchema(null);
    setAnalyzedPageImages([]);
  };

  const handleLoadSampleBankForm = async () => {
    speechService.unlock();
    setError(null);
    setAnalyzedSchema(null);
    setAnalyzedPageImages([]);
    setSelectedFiles([]);
    setIsSampleLoaded(true);

    let samplePages: PageImagePreview[] = [];
    try {
      const pdfRes = await fetch('/api/forms/sample-bank-pdf');
      if (pdfRes.ok) {
        const buf = await pdfRes.arrayBuffer();
        const rendered = await renderPdfBytesInBrowser(buf, maxPages);
        samplePages = rendered.pages;
      }
    } catch {
      // Non-fatal: iframe preview still works
    }

    setUploadedPages([
      {
        id: 'sample-bcsw-page-1',
        name: 'Bharat_Citizen_Bank_Savings_Form_Blank.pdf',
        mimeType: 'application/pdf',
        size: 48200,
        previewUrl: samplePages[0]?.dataUrl || '/api/forms/sample-bank-pdf',
        rotation: 0,
        pageCount: samplePages.length || 1,
        isSample: true,
        pageImages: samplePages,
      },
    ]);
    const loadedMsg = PHYSICAL_READER_SCRIPTS.loaded[language] || PHYSICAL_READER_SCRIPTS.loaded.hinglish;
    setAssistantBanner(loadedMsg);
    speechService.speak(loadedMsg, language, { force: true });
  };

  const handleAnalyze = async () => {
    speechService.unlock();
    speechService.stop();

    if (uploadedPages.length === 0) {
      setError('Please upload at least one form file or load the sample bank application form.');
      return;
    }

    setError(null);
    setAnalyzing(true);

    try {
      let res: Response;
      let preparedClientPages: PageImagePreview[] = [];

      if (isSampleLoaded && selectedFiles.length === 0) {
        preparedClientPages = uploadedPages[0]?.pageImages || [];
        res = await fetch('/api/forms/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sampleId: 'sample-bank-form' }),
        });
      } else {
        const firstPage = uploadedPages[0];
        if (firstPage?.mimeType === 'application/pdf' && firstPage.pageImages?.length) {
          preparedClientPages = firstPage.pageImages;
        } else if (firstPage?.mimeType.startsWith('image/')) {
          const normalizedImgs: PageImagePreview[] = [];
          for (let i = 0; i < uploadedPages.length; i++) {
            const p = uploadedPages[i];
            if (!p.previewUrl) continue;
            const normalized = await normalizeImageDataUrl(p.previewUrl, p.rotation, true);
            normalizedImgs.push({
              page: i + 1,
              dataUrl: normalized.dataUrl,
              width: normalized.width,
              height: normalized.height,
              rotation: p.rotation,
            });
          }
          preparedClientPages = normalizedImgs;
        }

        const formData = new FormData();
        for (const file of selectedFiles) {
          formData.append('files', file);
        }
        if (preparedClientPages.length > 0) {
          formData.append('renderedPages', JSON.stringify(preparedClientPages));
        }
        res = await fetch('/api/forms/analyze', {
          method: 'POST',
          body: formData,
        });
      }

      const data = (await res.json()) as {
        schema?: FormSchema;
        pageImages?: PageImagePreview[];
        extractedPreviewText?: string;
        error?: string;
      };

      if (!res.ok || !data.schema) {
        throw new Error(data.error || 'Form analysis failed.');
      }

      const finalPages =
        data.pageImages && data.pageImages.length > 0 ? data.pageImages : preparedClientPages;

      setAnalyzedSchema(data.schema);
      setAnalyzedPageImages(finalPages);
      setExtractedPreviewText(data.extractedPreviewText || '');

      const analyzedMsg =
        PHYSICAL_READER_SCRIPTS.analyzed[language] || PHYSICAL_READER_SCRIPTS.analyzed.hinglish;
      setAssistantBanner(analyzedMsg);
      speechService.speak(analyzedMsg, language, { force: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze uploaded form.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveFieldLabelEdit = (fieldId: string) => {
    if (!analyzedSchema) return;
    const clean = editingFieldLabel.trim();
    if (!clean) {
      setEditingFieldId(null);
      return;
    }
    setAnalyzedSchema({
      ...analyzedSchema,
      fields: analyzedSchema.fields.map((f) =>
        f.id === fieldId
          ? {
              ...f,
              label: clean,
              needsReview: false,
              questionPrompt: {
                en: `Please provide your ${clean}.`,
                hi: `कृपया ${clean} बताइए।`,
                hinglish: `Kripya apna ${clean} bataiye.`,
              },
            }
          : f
      ),
    });
    setEditingFieldId(null);
  };

  const handleToggleRequired = (fieldId: string) => {
    if (!analyzedSchema) return;
    setAnalyzedSchema({
      ...analyzedSchema,
      fields: analyzedSchema.fields.map((f) =>
        f.id === fieldId && !f.officialOnly ? { ...f, required: !f.required } : f
      ),
    });
  };

  const handleDeleteField = (fieldId: string) => {
    if (!analyzedSchema) return;
    setAnalyzedSchema({
      ...analyzedSchema,
      fields: analyzedSchema.fields.filter((f) => f.id !== fieldId),
    });
  };

  const handleAddManualField = (e: React.FormEvent) => {
    e.preventDefault();
    if (!analyzedSchema) return;
    const clean = newFieldLabel.trim();
    if (!clean) return;

    const id = `manual_${clean.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 24)}_${Date.now().toString(36).slice(-4)}`;
    const newField: FormFieldSchema = {
      id,
      section: newFieldSection.trim() || 'Additional Details',
      label: clean,
      originalLabel: clean,
      type: newFieldType,
      required: newFieldRequired,
      confidence: 1,
      needsReview: false,
      helpText: {
        en: `Enter the ${clean} requested by this form.`,
        hi: `कृपया फॉर्म के अनुसार ${clean} भरें।`,
        hinglish: `Form ke hisaab se apna ${clean} bharein.`,
      },
      questionPrompt: {
        en: `Please share your ${clean}.`,
        hi: `कृपया ${clean} बताइए।`,
        hinglish: `Kripya apna ${clean} bataiye.`,
      },
    };

    setAnalyzedSchema({
      ...analyzedSchema,
      fields: [...analyzedSchema.fields, newField],
    });
    setNewFieldLabel('');
    setShowAddField(false);
  };

  const handleStartFilling = () => {
    if (!analyzedSchema) return;
    speechService.unlock();
    startFormWorkflow(analyzedSchema, {}, 'extracted', {
      fromPhysicalReader: true,
      pageImages: analyzedPageImages,
    });
    navigate('/choose-method');
  };

  return (
    <AppShell title="Physical Form Reader & Analysis">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Physical Form Reader
            </h1>
            <p className="text-sm text-slate-300 mt-1">
              Upload PDF, Word (.docx), or photo scans (up to {maxPages} pages, {maxSizeMb} MB each) to extract real fields and fill your original document directly.
            </p>
          </div>
          <a
            href="/api/forms/sample-bank-pdf"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-orange-300 hover:text-orange-200 whitespace-nowrap"
          >
            <span>View Blank Sample Bank PDF</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Visible Spoken Guidance Banner */}
        <div className="rounded-2xl bg-gradient-to-r from-[#2A194E] to-[#181634] border border-purple-400/25 px-4 py-3 flex items-center gap-3 text-xs sm:text-sm text-purple-100">
          <Volume2 className="w-4 h-4 text-orange-400 shrink-0" />
          <span className="leading-relaxed">{assistantBanner}</span>
        </div>

        {/* Upload Dropzone & Sample Loader */}
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 rounded-3xl bg-[#15152F] border border-white/12 p-6 space-y-5">
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                void handleFilesSelected(e.dataTransfer.files);
              }}
              className="rounded-2xl border-2 border-dashed border-purple-400/35 bg-[#101024] hover:border-orange-400/60 transition-colors p-6 sm:p-8 text-center space-y-3"
            >
              <div className="w-12 h-12 rounded-2xl bg-orange-500/15 border border-orange-500/30 flex items-center justify-center mx-auto">
                <Upload className="w-6 h-6 text-orange-400" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">
                  Drag &amp; drop form files here, or click to browse
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Supports PDF, DOCX, JPG, JPEG, PNG, and WEBP · Max {maxPages} pages
                </p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".jpg,.jpeg,.png,.webp,.pdf,.docx,image/jpeg,image/png,image/webp,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={(e) => void handleFilesSelected(e.target.files)}
                className="hidden"
                aria-label="Upload physical form pages"
              />
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  disabled={preparingFiles}
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                >
                  {preparingFiles ? 'Reading File...' : 'Choose Files'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleLoadSampleBankForm()}
                  className="px-4 py-2.5 rounded-xl bg-purple-600/25 hover:bg-purple-600/35 border border-purple-400/35 text-xs font-semibold text-purple-100 cursor-pointer"
                >
                  Load Sample Blank Bank Form
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-2xl bg-rose-500/10 border border-rose-400/35 px-4 py-3 flex items-start gap-2.5 text-xs text-rose-200">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Page Previews */}
            {uploadedPages.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span className="font-medium">
                    Uploaded Document ({uploadedPages.length} item{uploadedPages.length > 1 ? 's' : ''})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      uploadedPages.forEach((p) => {
                        if (p.previewUrl && p.previewUrl.startsWith('blob:')) {
                          URL.revokeObjectURL(p.previewUrl);
                        }
                      });
                      setUploadedPages([]);
                      setSelectedFiles([]);
                      setIsSampleLoaded(false);
                      setAnalyzedSchema(null);
                      setAnalyzedPageImages([]);
                    }}
                    className="text-slate-400 hover:text-rose-300 cursor-pointer"
                  >
                    Clear All
                  </button>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  {uploadedPages.map((page, index) => (
                    <div
                      key={page.id}
                      className="rounded-2xl bg-[#0E0E22] border border-white/10 p-3 space-y-2.5"
                    >
                      <div className="h-44 rounded-xl bg-[#181834] overflow-hidden flex items-center justify-center relative">
                        {page.mimeType.startsWith('image/') && page.previewUrl ? (
                          <img
                            src={page.previewUrl}
                            alt={`Uploaded page ${index + 1}`}
                            style={{ transform: `rotate(${page.rotation}deg)` }}
                            className="max-h-full max-w-full object-contain transition-transform duration-200"
                          />
                        ) : page.pageImages && page.pageImages.length > 0 ? (
                          <img
                            src={page.pageImages[0].dataUrl}
                            alt={`Rendered PDF page 1 of ${page.name}`}
                            className="max-h-full max-w-full object-contain bg-white"
                          />
                        ) : page.isSample ? (
                          <iframe
                            src="/api/forms/sample-bank-pdf"
                            title="Sample Blank Bank Form PDF"
                            className="w-full h-full border-0"
                          />
                        ) : (
                          <div className="text-center px-3 space-y-1.5">
                            <FileText className="w-8 h-8 text-orange-400 mx-auto" />
                            <p className="text-xs font-medium text-slate-200 truncate max-w-[180px]">
                              {page.name}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {page.mimeType.includes('wordprocessingml')
                                ? 'Word (.docx) Document Ready'
                                : 'PDF Document Ready'}
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-white truncate">
                            {page.pageCount ? `${page.pageCount} pg` : `Page ${index + 1}`} · {page.name}
                          </p>
                          <p className="text-[11px] text-slate-400 tabular-nums">
                            {Math.max(1, Math.round(page.size / 1024))} KB
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {page.mimeType.startsWith('image/') && (
                            <button
                              type="button"
                              onClick={() => handleRotatePage(page.id)}
                              className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 cursor-pointer"
                              aria-label={`Rotate page ${index + 1}`}
                            >
                              <RotateCw className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemovePage(page.id)}
                            className="p-2 rounded-lg bg-white/5 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 cursor-pointer"
                            aria-label={`Remove page ${index + 1}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => void handleAnalyze()}
              disabled={analyzing || preparingFiles || uploadedPages.length === 0}
              className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#F97316] to-[#EA580C] hover:brightness-110 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-orange-500/25 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>{analyzing ? 'Extracting Document Fields...' : 'Analyze Form with AwaazSetu AI'}</span>
            </button>
          </div>

          {/* Right Panel: Form Analysis Result */}
          <div className="lg:col-span-6 rounded-3xl bg-[#15152F] border border-white/12 p-6 space-y-4">
            {!analyzedSchema ? (
              <div className="h-full flex flex-col justify-center items-center text-center py-10 space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-purple-500/15 border border-purple-400/25 flex items-center justify-center">
                  <FileText className="w-6 h-6 text-purple-300" />
                </div>
                <h2 className="font-display text-lg font-bold text-white">Form Analysis Panel</h2>
                <p className="text-xs text-slate-300 max-w-sm leading-relaxed">
                  Upload any PDF, Word (.docx), or scanned image form — or click <strong>Load Sample Blank Bank Form</strong> — then tap <strong>Analyze Form with AwaazSetu AI</strong> to extract its exact title, sections, and fillable fields.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div
                  className={`rounded-2xl border p-4 flex items-start gap-3 ${
                    analyzedSchema.incompleteExtraction
                      ? 'bg-amber-500/12 border-amber-400/35'
                      : 'bg-emerald-500/12 border-emerald-400/35'
                  }`}
                >
                  {analyzedSchema.incompleteExtraction ? (
                    <AlertTriangle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p
                      className={`text-sm font-bold ${
                        analyzedSchema.incompleteExtraction ? 'text-amber-200' : 'text-emerald-200'
                      }`}
                    >
                      {analyzedSchema.incompleteExtraction
                        ? 'Partial extraction — please review or add fields below'
                        : 'Your form has been successfully analysed!'}
                    </p>
                    <p className="text-xs text-slate-200/85 mt-0.5">{analyzedSchema.analysisNote}</p>
                  </div>
                </div>

                {analyzedSchema.extractionWarnings && analyzedSchema.extractionWarnings.length > 0 && (
                  <div className="rounded-xl bg-amber-500/10 border border-amber-400/25 p-3 space-y-1 text-xs text-amber-200">
                    {analyzedSchema.extractionWarnings.map((w, idx) => (
                      <p key={idx}>• {w}</p>
                    ))}
                  </div>
                )}

                <div className="space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-orange-300 font-medium">
                      {getSourceBadgeText(analyzedSchema.analysisSource)}
                    </span>
                    <span className="text-slate-400 tabular-nums">
                      {analyzedSchema.pageCount || 1} page(s) · {analyzedSchema.fields.length} field(s)
                    </span>
                  </div>
                  <h2 className="font-display text-lg font-bold text-white">{analyzedSchema.title}</h2>
                  <p className="text-xs text-slate-400">
                    {analyzedSchema.issuerLabel}
                    {analyzedSchema.documentType ? ` · ${analyzedSchema.documentType}` : ''}
                  </p>
                  {analyzedSchema.documentPurpose && (
                    <p className="text-xs text-slate-300 pt-1">{analyzedSchema.documentPurpose}</p>
                  )}
                </div>

                {extractedPreviewText && (
                  <div className="rounded-xl bg-[#0D0D20] border border-white/10 p-3">
                    <p className="text-[11px] font-medium text-slate-400 mb-1">Extracted Document Text Snippet</p>
                    <p className="text-xs text-slate-300 line-clamp-3 font-mono whitespace-pre-line">
                      {extractedPreviewText}
                    </p>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-200">
                    Detected Form Fields (Click pencil to edit)
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowAddField((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-orange-300 hover:text-orange-200 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Field Manually</span>
                  </button>
                </div>

                {showAddField && (
                  <form
                    onSubmit={handleAddManualField}
                    className="rounded-xl bg-[#0D0D20] border border-orange-400/35 p-3 space-y-2.5 text-xs"
                  >
                    <div className="grid sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={newFieldLabel}
                        onChange={(e) => setNewFieldLabel(e.target.value)}
                        placeholder="Field label (e.g. Father Name)"
                        required
                        className="rounded-lg bg-[#15152F] border border-white/15 px-2.5 py-1.5 text-white focus:outline-none focus:border-orange-400"
                      />
                      <input
                        type="text"
                        value={newFieldSection}
                        onChange={(e) => setNewFieldSection(e.target.value)}
                        placeholder="Section"
                        className="rounded-lg bg-[#15152F] border border-white/15 px-2.5 py-1.5 text-white focus:outline-none focus:border-orange-400"
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <select
                          value={newFieldType}
                          onChange={(e) => setNewFieldType(e.target.value as FieldType)}
                          className="rounded-lg bg-[#15152F] border border-white/15 px-2 py-1 text-white"
                        >
                          <option value="text">Text</option>
                          <option value="date">Date</option>
                          <option value="phone">Phone</option>
                          <option value="email">Email</option>
                          <option value="textarea">Address / Long Text</option>
                          <option value="pan">PAN</option>
                          <option value="aadhaar">Aadhaar</option>
                          <option value="pincode">PIN Code</option>
                          <option value="number">Number</option>
                        </select>
                        <label className="inline-flex items-center gap-1.5 text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={newFieldRequired}
                            onChange={(e) => setNewFieldRequired(e.target.checked)}
                            className="accent-orange-500"
                          />
                          <span>Required</span>
                        </label>
                      </div>
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded-lg bg-orange-500 text-white font-semibold cursor-pointer"
                      >
                        Add Field
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {analyzedSchema.fields.map((field) => {
                    const isEditing = editingFieldId === field.id;
                    const confPct =
                      typeof field.confidence === 'number' ? Math.round(field.confidence * 100) : null;

                    return (
                      <div
                        key={field.id}
                        className={`rounded-xl border px-3 py-2 space-y-1.5 text-xs ${
                          field.needsReview
                            ? 'bg-amber-500/10 border-amber-400/35'
                            : 'bg-[#0F0F24] border-white/10'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            {isEditing ? (
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  value={editingFieldLabel}
                                  onChange={(e) => setEditingFieldLabel(e.target.value)}
                                  className="flex-1 rounded bg-[#0B0B1A] border border-orange-400/60 px-2 py-1 text-xs text-white focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleSaveFieldLabelEdit(field.id)}
                                  className="px-2 py-1 rounded bg-emerald-600 text-white font-semibold cursor-pointer"
                                >
                                  Save
                                </button>
                              </div>
                            ) : (
                              <p className="text-white font-medium truncate">
                                {field.label}
                                {field.needsReview && (
                                  <span className="ml-1.5 text-[10px] text-amber-300">(Needs Review)</span>
                                )}
                              </p>
                            )}
                            <p className="text-[11px] text-slate-400 truncate">
                              {field.section} · {field.type}
                              {field.page ? ` · Pg ${field.page}` : ''}
                              {confPct !== null ? ` · ${confPct}%` : ''}
                            </p>
                          </div>

                          {field.officialOnly ? (
                            <span className="inline-flex items-center gap-1 text-[11px] text-amber-300 shrink-0">
                              <Lock className="w-3 h-3" />
                              Official Only
                            </span>
                          ) : (
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleToggleRequired(field.id)}
                                className={`text-[11px] px-2 py-0.5 rounded border cursor-pointer ${
                                  field.required
                                    ? 'text-orange-200 border-orange-400/35 bg-orange-500/10'
                                    : 'text-slate-300 border-white/15 bg-white/5'
                                }`}
                              >
                                {field.required ? 'Required' : 'Optional'}
                              </button>
                              {!isEditing && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingFieldId(field.id);
                                    setEditingFieldLabel(field.label);
                                  }}
                                  className="p-1 rounded bg-white/5 hover:bg-white/10 text-slate-300 cursor-pointer"
                                  aria-label={`Edit ${field.label}`}
                                >
                                  <Edit3 className="w-3 h-3" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDeleteField(field.id)}
                                className="p-1 rounded bg-white/5 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 cursor-pointer"
                                aria-label={`Remove ${field.label}`}
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={handleStartFilling}
                  disabled={analyzedSchema.fields.filter((f) => !f.officialOnly).length === 0}
                  className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#F97316] to-[#EA580C] hover:brightness-110 disabled:opacity-45 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-orange-500/25 cursor-pointer"
                >
                  <span>Let&apos;s Start Filling</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
};

