import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Edit3,
  FileText,
  HelpCircle,
  Lock,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useAwaaz } from '../context/AwaazContext';
import { useVoiceEngine } from '../hooks/useVoiceEngine';
import { speechService } from '../services/speechService';
import type { FormFieldSchema } from '../types/forms';
import { AppShell } from '../components/AppShell';
import { GlowingMicButton, WaveformVisualizer } from '../components/BrandMark';
import { OriginalDocumentOverlayPreview } from '../components/OriginalDocumentOverlayPreview';

type MachineState = 'awaiting_input' | 'confirming' | 'clarifying' | 'paused' | 'completed';

const AFFIRMATIVE_RE = /^(yes|yeah|yep|yup|ok|okay|confirm|correct|right|haan|han|ha|ji|sahi|sahi hai|theek|theek hai)$/i;
const NEGATIVE_RE = /^(no|nope|nahi|galat|wrong|change|edit|retry|badlo)$/i;

export const GuidedFillingPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    activeSchema,
    language,
    formValues,
    fieldSources,
    setFieldValue,
    uploadedPages,
    activePageImages,
    lastEditedFieldId,
  } = useAwaaz();

  const {
    speechSupported,
    ttsSupported,
    isListening,
    isSpeaking,
    isPaused: ttsPaused,
    isMuted,
    speechWarning,
    permissionError,
    liveTranscript,
    unlockSpeech,
    speak,
    stopSpeaking,
    pauseSpeaking,
    resumeSpeaking,
    replayLast,
    toggleMute,
    startListening,
    stopListening,
  } = useVoiceEngine();

  const fillableFields = useMemo(
    () =>
      (activeSchema?.fields || []).filter(
        (f) => !f.officialOnly && f.type !== 'official_use' && f.type !== 'signature_area'
      ),
    [activeSchema]
  );

  const initialIndex = useMemo(() => {
    const firstEmpty = fillableFields.findIndex((f) => !(formValues[f.id] || '').trim());
    return firstEmpty >= 0 ? firstEmpty : 0;
  }, [fillableFields]); // intentionally compute on mount/schema change

  const [currentIndex, setCurrentIndex] = useState<number>(initialIndex);
  const [machineState, setMachineState] = useState<MachineState>(() => {
    const allFilled =
      fillableFields.length > 0 && fillableFields.every((f) => Boolean((formValues[f.id] || '').trim()));
    return allFilled ? 'completed' : 'awaiting_input';
  });

  const effectivePageImages = useMemo(() => {
    if (activePageImages.length > 0) return activePageImages;
    return uploadedPages
      .filter((p) => p.mimeType.startsWith('image/') && p.previewUrl)
      .map((p, i) => ({
        page: i + 1,
        dataUrl: p.previewUrl!,
        width: 1000,
        height: 1400,
        rotation: p.rotation,
      }));
  }, [activePageImages, uploadedPages]);

  const hasOriginalPreview =
    effectivePageImages.length > 0 || activeSchema?.sourceKind === 'uploaded_docx';

  const [draftAnswer, setDraftAnswer] = useState<string>(
    () => (fillableFields[initialIndex] ? formValues[fillableFields[initialIndex].id] || '' : '')
  );
  const [lastInputSource, setLastInputSource] = useState<'voice' | 'typed'>('typed');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [showHelpExplanation, setShowHelpExplanation] = useState(false);
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);
  const [previewTab, setPreviewTab] = useState<'filled' | 'original'>(() =>
    hasOriginalPreview ? 'original' : 'filled'
  );
  const [editingPreviewFieldId, setEditingPreviewFieldId] = useState<string | null>(null);
  const [editingPreviewValue, setEditingPreviewValue] = useState('');

  useEffect(() => {
    setPreviewTab(hasOriginalPreview ? 'original' : 'filled');
  }, [activeSchema?.id, hasOriginalPreview]);

  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null>(null);
  const skipNextAutoSpeakRef = useRef(false);

  const currentField: FormFieldSchema | undefined = fillableFields[currentIndex];

  const completedCount = useMemo(
    () => fillableFields.filter((f) => Boolean((formValues[f.id] || '').trim())).length,
    [fillableFields, formValues]
  );

  const missingRequiredFields = useMemo(
    () => fillableFields.filter((f) => f.required && !(formValues[f.id] || '').trim()),
    [fillableFields, formValues]
  );

  // Speak question automatically when advancing to a new field (deduplicated against re-renders)
  useEffect(() => {
    if (!activeSchema) return;
    if (machineState === 'completed') {
      const doneMsg =
        language === 'hi'
          ? 'सभी आवश्यक फ़ील्ड आपकी प्रोफ़ाइल से भर दिए गए हैं। कृपया विवरण जांचें और दस्तावेज़ या समीक्षा पर आगे बढ़ें।'
          : language === 'hinglish'
            ? 'Maine aapki profile details form mein bhar di hain. Saare zaroori fields fill ho gaye hain, ab aap documents ya review check kar sakte hain.'
            : 'I have autofilled your matched profile details. All required fields are complete—please review or proceed to documents.';
      speak(doneMsg, language, {
        dedupeKey: `completed-${activeSchema.id}-${language}`,
      });
      return;
    }
    if (!currentField || machineState === 'paused') return;
    if (machineState === 'awaiting_input') {
      setShowHelpExplanation(false);
      if (skipNextAutoSpeakRef.current) {
        skipNextAutoSpeakRef.current = false;
        return;
      }
      const prompt = currentField.questionPrompt[language] || currentField.questionPrompt.en;
      speak(prompt, language, {
        dedupeKey: `question-${activeSchema.id}-${currentField.id}-${language}`,
      });
    }
  }, [activeSchema, currentIndex, currentField, language, machineState, speak]);

  if (!activeSchema) {
    return (
      <AppShell title="Guided Voice Assistant">
        <div className="max-w-xl mx-auto rounded-3xl bg-[#15152F] border border-white/12 p-8 text-center space-y-4">
          <h1 className="font-display text-xl font-bold text-white">No Active Form</h1>
          <p className="text-sm text-slate-300">
            Choose a form from Online Forms or upload a paper form in Physical Form Reader to start guided filling.
          </p>
          <div className="flex justify-center gap-3">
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
              Upload Form
            </button>
          </div>
        </div>
      </AppShell>
    );
  }

  const validateFieldAnswer = (field: FormFieldSchema, rawVal: string): string | null => {
    const val = rawVal.trim();
    if (field.required && !val) {
      return language === 'hi'
        ? 'यह जानकारी अनिवार्य है। कृपया उत्तर बोलें या टाइप करें।'
        : language === 'hinglish'
          ? 'Ye field zaroori hai. Kripya apna answer bolein ya type karein.'
          : 'This field is required and cannot be skipped. Please speak or type your answer.';
    }
    if (val && field.validationPattern) {
      const normalized =
        field.type === 'pan' ? val.toUpperCase().replace(/\s+/g, '') : field.type === 'phone' || field.type === 'pincode' || field.type === 'aadhaar' ? val.replace(/[\s-]+/g, '') : val;
      const re = new RegExp(field.validationPattern);
      if (!re.test(normalized)) {
        return field.validationMessage || 'Please check the format of this answer.';
      }
    }
    return null;
  };

  const buildConfirmationText = (field: FormFieldSchema, val: string): string => {
    if (language === 'hi') {
      return `आपकी जानकारी "${val}" है। क्या आपने दी गई जानकारी जाँच ली है? क्या यह सही है?`;
    }
    if (language === 'hinglish') {
      return `Aapka ${field.label} "${val}" hai. Kya ye sahi hai?`;
    }
    return `Your ${field.label} is "${val}". Is this correct?`;
  };

  const normalizeValueForField = (field: FormFieldSchema, rawVal: string): string => {
    const trimmed = rawVal.trim();
    if (field.type === 'pan') return trimmed.toUpperCase().replace(/\s+/g, '');
    if (field.type === 'phone' || field.type === 'pincode' || field.type === 'aadhaar') {
      return trimmed.replace(/[\s-]+/g, '');
    }
    return trimmed;
  };

  const handleProposeAnswer = (rawInput: string, source: 'voice' | 'typed') => {
    if (!currentField) return;
    unlockSpeech();
    stopSpeaking();
    const normalized = normalizeValueForField(currentField, rawInput);
    const err = validateFieldAnswer(currentField, normalized);

    if (err) {
      setValidationError(err);
      setMachineState('clarifying');
      speak(err, language, { force: true });
      return;
    }

    setValidationError(null);
    setDraftAnswer(normalized);
    setLastInputSource(source);
    setMachineState('confirming');
    speak(buildConfirmationText(currentField, normalized), language, { force: true });
  };

  const moveToNextField = (updatedValues: Record<string, string>) => {
    // Look ahead for next unanswered field first; otherwise increment or complete
    let nextIdx = -1;
    for (let i = currentIndex + 1; i < fillableFields.length; i++) {
      if (!(updatedValues[fillableFields[i].id] || '').trim()) {
        nextIdx = i;
        break;
      }
    }
    if (nextIdx === -1) {
      // Check if any earlier required field was left unanswered
      const earlierMissing = fillableFields.findIndex(
        (f) => f.required && !(updatedValues[f.id] || '').trim()
      );
      if (earlierMissing >= 0) {
        nextIdx = earlierMissing;
      }
    }

    if (nextIdx >= 0) {
      speechService.resetDedupe();
      setCurrentIndex(nextIdx);
      setDraftAnswer(updatedValues[fillableFields[nextIdx].id] || '');
      setValidationError(null);
      setMachineState('awaiting_input');
    } else {
      setMachineState('completed');
      const doneMsg =
        language === 'hi'
          ? 'बहुत बढ़िया! सभी आवश्यक फ़ील्ड भर दिए गए हैं। अब दस्तावेज़ अपलोड करें या समीक्षा करें।'
          : language === 'hinglish'
            ? 'Bahut badhiya! Saare zaroori fields fill ho gaye hain. Ab documents ya review par chalte hain.'
            : 'Great! All required fields are now filled. You can proceed to supporting documents and final review.';
      speak(doneMsg, language, {
        dedupeKey: `completed-${activeSchema?.id || 'form'}-${language}`,
        force: true,
      });
    }
  };

  const handleConfirmAndSave = () => {
    if (!currentField) return;
    unlockSpeech();
    const finalVal = normalizeValueForField(currentField, draftAnswer);
    const err = validateFieldAnswer(currentField, finalVal);
    if (err) {
      setValidationError(err);
      setMachineState('clarifying');
      speak(err, language, { force: true });
      return;
    }

    setFieldValue(currentField.id, finalVal, lastInputSource);
    const nextValues = { ...formValues, [currentField.id]: finalVal };
    moveToNextField(nextValues);
  };

  const handleRejectConfirmation = () => {
    unlockSpeech();
    skipNextAutoSpeakRef.current = true;
    setMachineState('awaiting_input');
    setValidationError(null);
    const retryMsg =
      language === 'hi'
        ? 'ठीक है, कृपया सही उत्तर फिर से बोलें या लिखें।'
        : language === 'hinglish'
          ? 'Theek hai, kripya sahi jawab dobara bolein ya type karein.'
          : 'No problem. Please speak or type the corrected answer.';
    speak(retryMsg, language, { force: true });
    setTimeout(() => inputRef.current?.focus(), 60);
  };

  const handleSkipOptional = () => {
    if (!currentField || currentField.required) return;
    unlockSpeech();
    setValidationError(null);
    const nextValues = { ...formValues, [currentField.id]: '' };
    setFieldValue(currentField.id, '', 'typed');
    moveToNextField(nextValues);
  };

  const handleMicAction = () => {
    if (isListening) {
      stopListening();
      return;
    }
    startListening(language, (spoken) => {
      const cleaned = spoken.trim();
      if (machineState === 'confirming') {
        if (AFFIRMATIVE_RE.test(cleaned)) {
          handleConfirmAndSave();
          return;
        }
        if (NEGATIVE_RE.test(cleaned)) {
          handleRejectConfirmation();
          return;
        }
      }
      setDraftAnswer(cleaned);
      handleProposeAnswer(cleaned, 'voice');
    });
  };

  const handleJumpToField = (index: number) => {
    unlockSpeech();
    speechService.resetDedupe();
    stopSpeaking();
    stopListening();
    setCurrentIndex(index);
    const target = fillableFields[index];
    setDraftAnswer(formValues[target.id] || '');
    setValidationError(null);
    setMachineState('awaiting_input');
  };

  const handleTogglePauseAssistant = () => {
    unlockSpeech();
    if (machineState === 'paused') {
      if (ttsPaused) {
        skipNextAutoSpeakRef.current = true;
        resumeSpeaking();
      }
      setMachineState('awaiting_input');
    } else {
      stopListening();
      if (isSpeaking) pauseSpeaking();
      setMachineState('paused');
    }
  };

  const handleSaveInlinePreviewEdit = (field: FormFieldSchema) => {
    const normalized = normalizeValueForField(field, editingPreviewValue);
    const err = validateFieldAnswer(field, normalized);
    if (err) {
      setValidationError(err);
      return;
    }
    setFieldValue(field.id, normalized, 'typed');
    if (currentField?.id === field.id) {
      setDraftAnswer(normalized);
    }
    setEditingPreviewFieldId(null);
    setValidationError(null);
  };

  const PreviewPanel = (
    <div className="rounded-3xl bg-[#14142E] border border-white/12 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-bold text-white">Live Form Preview</h2>
          <p className="text-xs text-slate-400 tabular-nums">
            Document progress: {completedCount} of {fillableFields.length} fields completed
          </p>
        </div>

        <div className="flex items-center p-1 rounded-xl bg-[#0D0D20] border border-white/10">
          <button
            type="button"
            onClick={() => setPreviewTab('original')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              previewTab === 'original' ? 'bg-orange-500 text-white' : 'text-slate-300'
            }`}
          >
            Original Form
          </button>
          <button
            type="button"
            onClick={() => setPreviewTab('filled')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              previewTab === 'filled' ? 'bg-orange-500 text-white' : 'text-slate-300'
            }`}
          >
            Filled Fields
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-orange-500 to-emerald-400 transition-all duration-300"
          style={{
            width: `${fillableFields.length ? Math.round((completedCount / fillableFields.length) * 100) : 0}%`,
          }}
        />
      </div>

      {previewTab === 'original' ? (
        <OriginalDocumentOverlayPreview
          schema={activeSchema}
          formValues={formValues}
          pageImages={effectivePageImages}
          currentFieldId={currentField?.id}
          lastEditedFieldId={lastEditedFieldId}
          onSelectField={(fieldId) => {
            const idx = fillableFields.findIndex((f) => f.id === fieldId);
            if (idx >= 0) handleJumpToField(idx);
          }}
        />
      ) : (
        <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
          {activeSchema.fields.map((field) => {
            const val = formValues[field.id] || '';
            const isCurrent = currentField?.id === field.id && machineState !== 'completed';
            const fillableIdx = fillableFields.findIndex((f) => f.id === field.id);
            const isFilled = Boolean(val.trim());
            const isEditingHere = editingPreviewFieldId === field.id;

            if (field.officialOnly || field.type === 'official_use') {
              return (
                <div
                  key={field.id}
                  className="rounded-xl bg-[#0D0D20]/70 border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-2 opacity-75"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-300 truncate">{field.label}</p>
                    <p className="text-[11px] text-amber-300/90">
                      For Official Use Only — Not filled by applicant
                    </p>
                  </div>
                  <Lock className="w-4 h-4 text-amber-300 shrink-0" />
                </div>
              );
            }

            if (field.type === 'signature_area') {
              return (
                <div
                  key={field.id}
                  className="rounded-xl bg-[#0D0D20]/70 border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-300">{field.label}</p>
                    <p className="text-[11px] text-slate-400">
                      Reserved for manual signature on printed PDF
                    </p>
                  </div>
                  <span className="text-[11px] text-slate-400 shrink-0">Manual</span>
                </div>
              );
            }

            return (
              <div
                key={field.id}
                className={`rounded-xl border px-3.5 py-2.5 transition-colors ${
                  isCurrent
                    ? 'bg-orange-500/12 border-orange-400/60'
                    : isFilled
                      ? 'bg-[#10162B] border-emerald-500/30'
                      : 'bg-[#0E0E22] border-white/10'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => fillableIdx >= 0 && handleJumpToField(fillableIdx)}
                    className="text-left min-w-0 flex-1 cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-medium text-slate-300 truncate">
                        {field.label}
                        {field.required && <span className="text-orange-400 ml-0.5">*</span>}
                      </p>
                    </div>

                    {!isEditingHere && (
                      <p
                        className={`text-sm mt-0.5 break-words ${
                          isFilled ? 'text-white font-medium' : 'text-slate-500 italic'
                        }`}
                      >
                        {isFilled ? val : isCurrent ? 'Currently answering...' : 'Pending'}
                      </p>
                    )}
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {isFilled && !isEditingHere && (
                      <>
                        {fieldSources[field.id] && (
                          <span className="text-[10px] text-slate-400">
                            {fieldSources[field.id]}
                          </span>
                        )}
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPreviewFieldId(field.id);
                            setEditingPreviewValue(val);
                          }}
                          className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 cursor-pointer"
                          aria-label={`Edit ${field.label}`}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {isEditingHere && (
                  <div className="mt-2 flex items-center gap-2">
                    <input
                      type="text"
                      value={editingPreviewValue}
                      onChange={(e) => setEditingPreviewValue(e.target.value)}
                      className="flex-1 rounded-lg bg-[#0B0B1A] border border-orange-400/50 px-2.5 py-1.5 text-xs text-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveInlinePreviewEdit(field)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-xs font-semibold text-white cursor-pointer"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingPreviewFieldId(null)}
                      className="px-2 py-1.5 rounded-lg bg-white/10 text-xs text-slate-300 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <AppShell title={`Guided Assistant · ${activeSchema.title}`} hideGlobalVoiceBar>
      <div className="space-y-4">
        {/* Top Context Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              stopListening();
              navigate('/choose-method');
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Filling Options</span>
          </button>

          <div className="text-xs text-slate-300 tabular-nums">
            Field {Math.min(currentIndex + 1, fillableFields.length)} of {fillableFields.length} ·{' '}
            <span className="text-emerald-300">{completedCount} completed</span>
          </div>
        </div>

        {/* Mobile Collapsible Preview Toggle */}
        <div className="lg:hidden">
          <button
            type="button"
            onClick={() => setMobilePreviewOpen((o) => !o)}
            className="w-full rounded-2xl bg-[#161632] border border-white/12 px-4 py-3 flex items-center justify-between text-sm font-semibold text-white cursor-pointer"
          >
            <span>
              Live Form Preview ({completedCount}/{fillableFields.length})
            </span>
            {mobilePreviewOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          {mobilePreviewOpen && <div className="mt-3">{PreviewPanel}</div>}
        </div>

        {/* Desktop Split Layout */}
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Conversational State Machine */}
          <div className="lg:col-span-6 space-y-4">
            {/* Voice Playback Control Strip */}
            <div className="rounded-2xl bg-[#15152F] border border-white/12 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-300">
                {machineState === 'paused'
                  ? 'Assistant Paused'
                  : isListening
                    ? 'Listening to you...'
                    : isSpeaking
                      ? 'Speaking question...'
                      : machineState === 'confirming'
                        ? 'Awaiting confirmation'
                        : machineState === 'completed'
                          ? 'All questions answered'
                          : 'Ready for your answer'}
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleTogglePauseAssistant}
                  className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                  title={machineState === 'paused' ? 'Resume assistant' : 'Pause assistant'}
                >
                  {machineState === 'paused' ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  <span>{machineState === 'paused' ? 'Resume' : 'Pause'}</span>
                </button>
                <button
                  type="button"
                  onClick={replayLast}
                  disabled={!ttsSupported}
                  className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-slate-200 inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
                  title="Replay question"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Replay</span>
                </button>
                <button
                  type="button"
                  onClick={stopSpeaking}
                  disabled={!isSpeaking && !ttsPaused}
                  className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-slate-200 inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
                  title="Stop speaking"
                >
                  <Square className="w-3.5 h-3.5" />
                  <span>Stop</span>
                </button>
                <button
                  type="button"
                  onClick={toggleMute}
                  className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 cursor-pointer"
                  aria-label={isMuted ? 'Unmute assistant voice' : 'Mute assistant voice'}
                >
                  {isMuted ? <VolumeX className="w-4 h-4 text-rose-300" /> : <Volume2 className="w-4 h-4 text-orange-300" />}
                </button>
              </div>
            </div>

            {speechWarning && (
              <div className="rounded-2xl bg-amber-500/12 border border-amber-400/35 px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-amber-100">
                <div className="flex items-center gap-2 min-w-0">
                  <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
                  <span>{speechWarning}</span>
                </div>
                <button
                  type="button"
                  onClick={replayLast}
                  className="px-3 py-1 rounded-lg bg-orange-500 hover:bg-orange-400 text-white font-semibold shrink-0 cursor-pointer"
                >
                  Replay
                </button>
              </div>
            )}

            {machineState === 'completed' ? (
              <div className="rounded-3xl bg-gradient-to-br from-[#1C2A24] to-[#14142E] border border-emerald-400/35 p-6 sm:p-8 space-y-5">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                </div>
                <div className="space-y-2">
                  <h2 className="font-display text-2xl font-bold text-white">
                    Form Questions Complete!
                  </h2>
                  <p className="text-sm text-slate-200 leading-relaxed">
                    All required citizen fields for <strong>{activeSchema.title}</strong> are filled. Next, attach supporting documents (or use demo sample docs) and review your downloadable PDF.
                  </p>
                </div>

                {missingRequiredFields.length > 0 && (
                  <div className="rounded-xl bg-amber-500/15 border border-amber-400/35 p-3 text-xs text-amber-200">
                    Some required fields still need attention: {missingRequiredFields.map((f) => f.label).join(', ')}
                  </div>
                )}

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('/documents')}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-[#F97316] to-[#EA580C] text-white text-sm font-semibold shadow-lg shadow-orange-500/25 cursor-pointer"
                  >
                    <span>Continue to Documents</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/review')}
                    className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-white/10 hover:bg-white/15 text-white text-sm font-medium cursor-pointer"
                  >
                    <span>Jump to Review &amp; PDF</span>
                  </button>
                </div>
              </div>
            ) : (
              currentField && (
                <div className="rounded-3xl bg-gradient-to-b from-[#231842] to-[#14142E] border border-purple-400/25 p-6 space-y-5 shadow-xl">
                  {/* Question Header */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-orange-300 font-medium">{currentField.section}</span>
                      <span className="text-slate-300">
                        {currentField.required ? 'Required Field' : 'Optional Field'}
                      </span>
                    </div>

                    <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-snug">
                      {currentField.questionPrompt[language] || currentField.questionPrompt.en}
                    </h2>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-xs text-slate-300">
                        Field: <strong className="text-white">{currentField.label}</strong>
                        {currentField.needsReview && (
                          <span className="ml-1.5 text-[11px] text-amber-300">(Uncertain OCR — verify)</span>
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          unlockSpeech();
                          const nextOpen = !showHelpExplanation;
                          setShowHelpExplanation(nextOpen);
                          if (nextOpen) {
                            speak(currentField.helpText[language] || currentField.helpText.en, language, {
                              force: true,
                            });
                          }
                        }}
                        className="inline-flex items-center gap-1 text-xs text-purple-200 hover:text-white cursor-pointer"
                      >
                        <HelpCircle className="w-3.5 h-3.5 text-orange-400" />
                        <span>What does this mean?</span>
                      </button>
                    </div>

                    {currentField.instructions && (
                      <p className="text-[11px] text-purple-200/80">
                        Note from document: {currentField.instructions}
                      </p>
                    )}

                    {showHelpExplanation && (
                      <div className="rounded-xl bg-[#101024]/90 border border-purple-400/25 p-3 text-xs text-purple-100 leading-relaxed">
                        {currentField.helpText[language] || currentField.helpText.en}
                      </div>
                    )}
                  </div>

                  {/* Confirmation Prompt State */}
                  {machineState === 'confirming' ? (
                    <div className="rounded-2xl bg-[#10152B] border border-orange-400/45 p-5 space-y-4">
                      <p className="text-sm text-orange-200 font-medium">
                        {buildConfirmationText(currentField, draftAnswer)}
                      </p>
                      <div className="rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-base font-semibold text-white">
                        {draftAnswer}
                      </div>
                      <div className="flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={handleConfirmAndSave}
                          className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                          <span>Yes, Save Answer</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleRejectConfirmation}
                          className="px-4 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 text-sm font-medium cursor-pointer"
                        >
                          Edit / Retry
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Voice + Wispr Flow + Typing Input State */
                    <div className="space-y-4">
                      <div className="flex flex-col items-center gap-2 py-2">
                        <div className="flex items-center gap-3">
                          <WaveformVisualizer active={isListening || isSpeaking} barCount={10} />
                          <GlowingMicButton
                            listening={isListening}
                            size="md"
                            onClick={handleMicAction}
                            label={isListening ? 'Stop recording' : 'Tap to answer by voice'}
                          />
                          <WaveformVisualizer active={isListening || isSpeaking} barCount={10} />
                        </div>
                        <p className="text-xs text-slate-300">
                          {isListening
                            ? 'Listening... Speak your answer'
                            : speechSupported
                              ? 'Tap mic to speak, or type / use Wispr Flow below'
                              : 'Browser mic unsupported — type or dictate with Wispr Flow below'}
                        </p>
                        {liveTranscript && isListening && (
                          <p className="text-xs text-orange-200 bg-white/5 rounded-lg px-3 py-1.5">
                            “{liveTranscript}”
                          </p>
                        )}
                      </div>

                      {permissionError && (
                        <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 px-3.5 py-2.5 flex items-start gap-2 text-xs text-amber-200">
                          <MicOff className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{permissionError}</span>
                        </div>
                      )}

                      {/* Accessible HTML Input/Textarea/Select for Manual Typing & Wispr Flow */}
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleProposeAnswer(draftAnswer, 'typed');
                        }}
                        className="space-y-2.5"
                      >
                        <label htmlFor={`field-input-${currentField.id}`} className="block text-xs font-medium text-slate-300">
                          Your Answer ({currentField.label})
                        </label>

                        {currentField.type === 'select' && currentField.options ? (
                          <div className="space-y-2">
                            <div className="flex flex-wrap gap-2">
                              {currentField.options.map((opt) => (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() => {
                                    setDraftAnswer(opt);
                                    handleProposeAnswer(opt, 'typed');
                                  }}
                                  className={`px-3.5 py-2 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                                    draftAnswer === opt
                                      ? 'bg-orange-500 border-orange-400 text-white'
                                      : 'bg-[#0D0D20] border-white/15 text-slate-200 hover:border-orange-400/50'
                                  }`}
                                >
                                  {opt}
                                </button>
                              ))}
                            </div>
                            <input
                              ref={inputRef as React.RefObject<HTMLInputElement>}
                              id={`field-input-${currentField.id}`}
                              type="text"
                              value={draftAnswer}
                              onChange={(e) => setDraftAnswer(e.target.value)}
                              onInput={(e) => setDraftAnswer((e.target as HTMLInputElement).value)}
                              placeholder="Or type / dictate option..."
                              className="w-full rounded-xl bg-[#0B0B1A] border border-white/15 focus:border-orange-400 px-4 py-2.5 text-sm text-white focus:outline-none"
                            />
                          </div>
                        ) : currentField.type === 'textarea' ? (
                          <textarea
                            ref={inputRef as React.RefObject<HTMLTextAreaElement>}
                            id={`field-input-${currentField.id}`}
                            rows={3}
                            value={draftAnswer}
                            onChange={(e) => setDraftAnswer(e.target.value)}
                            onInput={(e) => setDraftAnswer((e.target as HTMLTextAreaElement).value)}
                            placeholder={currentField.placeholder || 'Speak, dictate with Wispr Flow, or type here...'}
                            className="w-full rounded-2xl bg-[#0B0B1A] border border-white/15 focus:border-orange-400 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:outline-none"
                          />
                        ) : (
                          <input
                            ref={inputRef as React.RefObject<HTMLInputElement>}
                            id={`field-input-${currentField.id}`}
                            type={currentField.type === 'date' ? 'date' : currentField.type === 'email' ? 'email' : 'text'}
                            value={draftAnswer}
                            onChange={(e) => setDraftAnswer(e.target.value)}
                            onInput={(e) => setDraftAnswer((e.target as HTMLInputElement).value)}
                            placeholder={currentField.placeholder || 'Speak, dictate with Wispr Flow, or type here...'}
                            className="w-full rounded-2xl bg-[#0B0B1A] border border-white/15 focus:border-orange-400 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:outline-none"
                          />
                        )}

                        <p className="text-[11px] text-slate-400">
                          Using Wispr Flow? Click the answer box, activate Wispr Flow and speak. Your recognised words will appear here.
                        </p>

                        {validationError && (
                          <div className="rounded-xl bg-rose-500/12 border border-rose-400/35 px-3.5 py-2.5 flex items-start gap-2 text-xs text-rose-200">
                            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                            <span>{validationError}</span>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                          <div className="flex items-center gap-2">
                            {currentIndex > 0 && (
                              <button
                                type="button"
                                onClick={() => handleJumpToField(currentIndex - 1)}
                                className="px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-medium text-slate-200 cursor-pointer"
                              >
                                ← Previous
                              </button>
                            )}
                            {!currentField.required && (
                              <button
                                type="button"
                                onClick={handleSkipOptional}
                                className="inline-flex items-center gap-1 px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-medium text-slate-300 cursor-pointer"
                              >
                                <SkipForward className="w-3.5 h-3.5" />
                                <span>Skip Optional</span>
                              </button>
                            )}
                          </div>

                          <button
                            type="submit"
                            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#F97316] to-[#EA580C] hover:brightness-110 text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <span>Check Answer</span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        </div>
                      </form>
                    </div>
                  )}
                </div>
              )
            )}

            {/* Quick Finish Link if all required are done */}
            {machineState !== 'completed' && missingRequiredFields.length === 0 && (
              <div className="rounded-2xl bg-emerald-500/10 border border-emerald-400/30 px-4 py-3 flex items-center justify-between gap-3">
                <p className="text-xs text-emerald-200">
                  All required fields have values. Ready whenever you want to proceed.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/documents')}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
                >
                  Next: Documents →
                </button>
              </div>
            )}
          </div>

          {/* Right Column: Live Split Form Preview (Desktop) */}
          <div className="hidden lg:block lg:col-span-6 sticky top-20">{PreviewPanel}</div>
        </div>
      </div>
    </AppShell>
  );
};
