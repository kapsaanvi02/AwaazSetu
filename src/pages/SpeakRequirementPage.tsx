import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, MessageSquare, MicOff, Sparkles, Volume2 } from 'lucide-react';
import { useAwaaz } from '../context/AwaazContext';
import { useVoiceEngine } from '../hooks/useVoiceEngine';
import type { VoiceIntentResult } from '../types/forms';
import { AppShell } from '../components/AppShell';
import { GlowingMicButton, WaveformVisualizer } from '../components/BrandMark';

export const SpeakRequirementPage: React.FC = () => {
  const navigate = useNavigate();
  const { language, formsCatalog, startFormWorkflow } = useAwaaz();
  const {
    speechSupported,
    isListening,
    isSpeaking,
    permissionError,
    liveTranscript,
    unlockSpeech,
    speak,
    startListening,
    stopListening,
  } = useVoiceEngine();

  const [inputText, setInputText] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<VoiceIntentResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const examples = [
    'Mujhe naya PAN card banwana hai, mera naam Saanvi Kapoor hai',
    'I want to open a Savings Bank account',
    'Post office SB-3 account kholna hai',
    'Scholarship aur income assistance form bharna hai',
  ];

  const handleAnalyzeUtterance = async (textToSend?: string) => {
    unlockSpeech();
    const query = (textToSend ?? inputText).trim();
    if (!query) {
      setError('Please speak or type what form you need help with.');
      return;
    }
    setError(null);
    setAnalyzing(true);
    try {
      const res = await fetch('/api/ai/understand', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ utterance: query, language }),
      });
      const data = (await res.json()) as VoiceIntentResult & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Could not process your request.');
      }
      setResult(data);
      const replyText = data.assistantReply[language] || data.assistantReply.en;
      speak(replyText, language, { force: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleMicToggle = () => {
    if (isListening) {
      stopListening();
      return;
    }
    startListening(language, (spokenText) => {
      setInputText(spokenText);
      handleAnalyzeUtterance(spokenText);
    });
  };

  const handleContinueWithMatched = () => {
    if (!result?.matchedFormId) return;
    unlockSpeech();
    const schema = formsCatalog.find((f) => f.id === result.matchedFormId);
    if (!schema) return;
    startFormWorkflow(schema, result.extractedFields, 'extracted');
    navigate('/choose-method');
  };

  return (
    <AppShell title="Speak Your Requirement">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Tell me what you need
          </h1>
          <p className="text-sm text-slate-300">
            Speak in Hindi, English, or Hinglish — or dictate directly with Wispr Flow into the text box below.
          </p>
        </div>

        {/* Glowing Mic & Live Waveform Card matching Screen 5 */}
        <div className="rounded-3xl bg-gradient-to-b from-[#1A1638] to-[#111126] border border-white/12 p-6 sm:p-8 flex flex-col items-center gap-5 shadow-2xl">
          <GlowingMicButton
            listening={isListening}
            size="lg"
            onClick={handleMicToggle}
            label={isListening ? 'Stop listening' : 'Tap microphone to speak'}
          />

          <WaveformVisualizer active={isListening || isSpeaking} barCount={18} />

          <p className="text-sm font-medium text-orange-300">
            {isListening
              ? 'Listening... Speak now'
              : isSpeaking
                ? 'AwaazSetu is speaking...'
                : speechSupported
                  ? 'Tap microphone to speak'
                  : 'Browser voice mic unavailable — use Wispr Flow or type below'}
          </p>

          {liveTranscript && isListening && (
            <p className="text-sm text-slate-200 bg-white/5 rounded-xl px-4 py-2 border border-white/10">
              “{liveTranscript}”
            </p>
          )}

          {permissionError && (
            <div className="w-full rounded-xl bg-amber-500/10 border border-amber-400/30 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-200">
              <MicOff className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{permissionError}</span>
            </div>
          )}

          {/* Wispr Flow Compatible Accessible Textarea */}
          <div className="w-full space-y-2 pt-2">
            <label htmlFor="requirement-input" className="block text-xs font-medium text-slate-300">
              Your Requirement (Voice, Typed, or Wispr Flow)
            </label>
            <textarea
              id="requirement-input"
              rows={3}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onInput={(e) => setInputText((e.target as HTMLTextAreaElement).value)}
              placeholder='Example: "Mujhe naya PAN card banwana hai"'
              className="w-full rounded-2xl bg-[#0B0B1A] border border-white/15 focus:border-orange-400 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:outline-none"
            />
            <p className="text-xs text-slate-400">
              Using Wispr Flow? Click the answer box, activate Wispr Flow and speak. Your recognised words will appear here.
            </p>
          </div>

          {error && <p className="text-xs text-rose-400 w-full">{error}</p>}

          <div className="w-full flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => handleAnalyzeUtterance()}
              disabled={analyzing}
              className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-gradient-to-r from-[#F97316] to-[#EA580C] hover:brightness-110 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              <span>{analyzing ? 'Understanding...' : 'Understand My Request'}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/forms')}
              className="w-full sm:w-auto px-4 py-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-200 cursor-pointer"
            >
              Or Browse All Forms →
            </button>
          </div>
        </div>

        {/* Example Utterance Prompts */}
        <div className="rounded-2xl bg-[#14142E] border border-white/10 p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
            <MessageSquare className="w-4 h-4 text-orange-400" />
            <span>Try an example request</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {examples.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => {
                  setInputText(ex);
                  handleAnalyzeUtterance(ex);
                }}
                className="text-left text-xs px-3.5 py-2 rounded-xl bg-[#1D1D3E] hover:bg-[#272752] border border-white/10 text-slate-200 transition-colors cursor-pointer"
              >
                “{ex}”
              </button>
            ))}
          </div>
        </div>

        {/* Result Card */}
        {result && (
          <div className="rounded-3xl bg-[#161632] border border-orange-400/35 p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-orange-300 font-medium">{result.confidenceNote}</p>
                <h2 className="font-display text-lg font-bold text-white mt-1">
                  {result.matchedServiceTitle || 'Let’s pick the right form'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  unlockSpeech();
                  speak(result.assistantReply[language] || result.assistantReply.en, language, { force: true });
                }}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-orange-300 cursor-pointer"
                aria-label="Replay assistant reply"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-slate-200 leading-relaxed">
              {result.assistantReply[language] || result.assistantReply.en}
            </p>

            {Object.keys(result.extractedFields).length > 0 && (
              <div className="rounded-2xl bg-[#0D0D20] border border-white/10 p-4 space-y-2">
                <p className="text-xs font-medium text-emerald-300">Extracted from your speech:</p>
                <div className="grid sm:grid-cols-2 gap-2 text-xs">
                  {Object.entries(result.extractedFields).map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between bg-white/5 rounded-lg px-3 py-2">
                      <span className="text-slate-400">{k}</span>
                      <span className="text-white font-medium">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-3 pt-1">
              {result.matchedFormId ? (
                <button
                  type="button"
                  onClick={handleContinueWithMatched}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#F97316] to-[#EA580C] text-white text-sm font-semibold cursor-pointer"
                >
                  <span>Proceed with {result.matchedServiceTitle}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/forms')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-semibold cursor-pointer"
                >
                  <span>Select a Form Manually</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
};
