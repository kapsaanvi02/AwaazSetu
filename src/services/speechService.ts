import type { LanguageCode } from '../types/forms';
import { applyPronunciationFixes } from './pronunciationDictionary';

export interface SpeechStateSnapshot {
  ttsSupported: boolean;
  speaking: boolean;
  paused: boolean;
  muted: boolean;
  unlocked: boolean;
  hindiVoiceAvailable: boolean;
  speechWarning: string | null;
  lastSpokenText: string;
  lastSpokenLang: LanguageCode;
  activeVoiceLabel: string | null;
}

type SpeechListener = (snapshot: SpeechStateSnapshot) => void;

interface SpeechChunk {
  text: string;
  langTag: string;
  voice: SpeechSynthesisVoice | null;
  rate: number;
}

const DEVANAGARI_RE = /[\u0900-\u097F]/;
const ENGLISH_WORD_RE = /^[A-Za-z0-9.,'"/&()-]+$/;

function scoreHindiVoice(voice: SpeechSynthesisVoice): number {
  const lang = voice.lang.toLowerCase();
  const name = voice.name.toLowerCase();
  if (!lang.startsWith('hi')) return -1;

  let score = 0;
  if (lang === 'hi-in') score += 50;
  if (name.includes('google')) score += 40;
  if (name.includes('natural') || name.includes('neural') || name.includes('online')) score += 30;
  if (name.includes('swara') || name.includes('madhur') || name.includes('lekha') || name.includes('हिन्दी')) score += 25;
  if (!voice.localService) score += 10;
  return score;
}

function scoreEnglishVoice(voice: SpeechSynthesisVoice): number {
  const lang = voice.lang.toLowerCase();
  const name = voice.name.toLowerCase();
  if (!lang.startsWith('en')) return -1;

  let score = 0;
  if (lang === 'en-in') score += 50;
  else if (lang === 'en-gb') score += 30;
  else if (lang === 'en-us') score += 20;
  if (name.includes('google')) score += 25;
  if (name.includes('natural') || name.includes('rishi') || name.includes('neerja') || name.includes('heera')) score += 20;
  return score;
}

function splitIntoNaturalSentences(text: string): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];

  // Split cleanly after Devanagari danda (।), period (when not inside decimals/abbreviations), ? or !
  const rawSegments = trimmed.split(/(?<=[।?!])\s+|(?<!\d)\.(?=\s|$)\s*/g);
  const sentences: string[] = [];

  for (const seg of rawSegments) {
    const clean = seg.trim();
    if (!clean) continue;

    if (clean.length <= 165) {
      sentences.push(clean);
      continue;
    }

    // Sub-split overly long sentences at comma / semicolon / dash boundaries without cutting words
    const clauses = clean.split(/(?<=[,;—–])\s+/g);
    let buffer = '';
    for (const clause of clauses) {
      const part = clause.trim();
      if (!part) continue;
      if (buffer && `${buffer} ${part}`.length > 165) {
        sentences.push(buffer);
        buffer = part;
      } else {
        buffer = buffer ? `${buffer} ${part}` : part;
      }
    }
    if (buffer) sentences.push(buffer);
  }

  return sentences.length > 0 ? sentences : [trimmed];
}

class AwaazSpeechService {
  private ttsSupported: boolean;
  private voices: SpeechSynthesisVoice[] = [];
  private voicesLoaded = false;
  private speaking = false;
  private paused = false;
  private muted = false;
  private unlocked = false;
  private speechWarning: string | null = null;
  private lastSpokenText = '';
  private lastSpokenLang: LanguageCode = 'hi';
  private activeVoiceLabel: string | null = null;
  private pendingQueue: { text: string; language: LanguageCode } | null = null;
  private lastDedupeKey: string | null = null;
  private listeners = new Set<SpeechListener>();
  private activeUtteranceId = 0;
  private pauseTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.ttsSupported =
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof SpeechSynthesisUtterance !== 'undefined';

    if (this.ttsSupported) {
      this.loadVoices();
      const onVoicesChanged = () => {
        this.loadVoices();
        this.notify();
      };
      if (typeof window.speechSynthesis.addEventListener === 'function') {
        window.speechSynthesis.addEventListener('voiceschanged', onVoicesChanged);
      } else {
        window.speechSynthesis.onvoiceschanged = onVoicesChanged;
      }

      if (typeof document !== 'undefined') {
        const onFirstGesture = () => {
          if (!this.unlocked) {
            this.unlock();
          }
        };
        document.addEventListener('pointerdown', onFirstGesture, { capture: true, passive: true });
        document.addEventListener('keydown', onFirstGesture, { capture: true, passive: true });
      }
    }
  }

  private loadVoices(): void {
    if (!this.ttsSupported) return;
    const loaded = window.speechSynthesis.getVoices();
    if (loaded && loaded.length > 0) {
      this.voices = loaded;
      this.voicesLoaded = true;
    }
  }

  private getBestHindiVoice(): SpeechSynthesisVoice | null {
    this.loadVoices();
    const candidates = this.voices
      .map((voice) => ({ voice, score: scoreHindiVoice(voice) }))
      .filter((entry) => entry.score >= 0)
      .sort((a, b) => b.score - a.score);
    return candidates[0]?.voice || null;
  }

  private getBestEnglishVoice(): SpeechSynthesisVoice | null {
    this.loadVoices();
    const candidates = this.voices
      .map((voice) => ({ voice, score: scoreEnglishVoice(voice) }))
      .filter((entry) => entry.score >= 0)
      .sort((a, b) => b.score - a.score);
    return candidates[0]?.voice || this.voices[0] || null;
  }

  public hasHindiVoice(): boolean {
    return Boolean(this.getBestHindiVoice());
  }

  public getSnapshot(): SpeechStateSnapshot {
    return {
      ttsSupported: this.ttsSupported,
      speaking: this.speaking,
      paused: this.paused,
      muted: this.muted,
      unlocked: this.unlocked,
      hindiVoiceAvailable: !this.voicesLoaded || this.hasHindiVoice(),
      speechWarning: this.speechWarning,
      lastSpokenText: this.lastSpokenText,
      lastSpokenLang: this.lastSpokenLang,
      activeVoiceLabel: this.activeVoiceLabel,
    };
  }

  public subscribe(listener: SpeechListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    const snap = this.getSnapshot();
    for (const listener of this.listeners) {
      listener(snap);
    }
  }

  public isSpeaking(): boolean {
    return this.speaking;
  }

  public selectVoice(language: LanguageCode): {
    langTag: string;
    voice: SpeechSynthesisVoice | null;
    missingRequiredHindiVoice: boolean;
  } {
    this.loadVoices();

    if (language === 'hi') {
      const hiVoice = this.getBestHindiVoice();
      if (hiVoice) {
        return { langTag: 'hi-IN', voice: hiVoice, missingRequiredHindiVoice: false };
      }
      // Strictly avoid selecting an English voice for Hindi sentences once voices have loaded
      return {
        langTag: 'hi-IN',
        voice: null,
        missingRequiredHindiVoice: this.voicesLoaded,
      };
    }

    if (language === 'en') {
      const enVoice = this.getBestEnglishVoice();
      return {
        langTag: enVoice?.lang || 'en-IN',
        voice: enVoice,
        missingRequiredHindiVoice: false,
      };
    }

    // Hinglish: prefer hi-IN voice, fallback to en-IN
    const hiVoice = this.getBestHindiVoice();
    if (hiVoice) {
      return { langTag: 'hi-IN', voice: hiVoice, missingRequiredHindiVoice: false };
    }
    const enVoice = this.getBestEnglishVoice();
    return {
      langTag: enVoice?.lang || 'en-IN',
      voice: enVoice,
      missingRequiredHindiVoice: false,
    };
  }

  private buildSpeechChunks(speechText: string, language: LanguageCode): SpeechChunk[] {
    const sentences = splitIntoNaturalSentences(speechText);
    const hiVoice = this.getBestHindiVoice();
    const enVoice = this.getBestEnglishVoice();

    if (language === 'hi') {
      return sentences.map((sentence) => ({
        text: sentence,
        langTag: 'hi-IN',
        voice: hiVoice,
        rate: 0.9,
      }));
    }

    if (language === 'en') {
      return sentences.map((sentence) => ({
        text: sentence,
        langTag: enVoice?.lang || 'en-IN',
        voice: enVoice,
        rate: 0.96,
      }));
    }

    // Hinglish: keep phrases natural; route pure English multi-word clauses to en-IN and Hindi/mixed clauses to hi-IN
    const chunks: SpeechChunk[] = [];
    for (const sentence of sentences) {
      if (hiVoice && enVoice && !DEVANAGARI_RE.test(sentence)) {
        const words = sentence.split(/\s+/);
        const allAscii = words.length >= 2 && words.every((w) => ENGLISH_WORD_RE.test(w));
        const hasCommonHindiWord = /\b(namaste|main|hoon|aapki|aapka|aapse|bharne|madad|karungi|poochungi|chaliye|saath|bharte|hain|bolkar|jawab|sakte|kijiye|batayein|bataiye|samajh|liya|pehle|sawaal|shuru|karte|kya|sahi|theek|galat|kripya)\b/i.test(
          sentence
        );
        if (allAscii && !hasCommonHindiWord) {
          chunks.push({
            text: sentence,
            langTag: enVoice.lang || 'en-IN',
            voice: enVoice,
            rate: 0.95,
          });
          continue;
        }
      }

      chunks.push({
        text: sentence,
        langTag: hiVoice ? 'hi-IN' : enVoice?.lang || 'en-IN',
        voice: hiVoice || enVoice,
        rate: hiVoice ? 0.91 : 0.95,
      });
    }

    return chunks;
  }

  public unlock(): void {
    if (!this.ttsSupported) return;
    this.unlocked = true;
    this.loadVoices();

    try {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
      if (!window.speechSynthesis.speaking && !this.pendingQueue) {
        const primer = new SpeechSynthesisUtterance('');
        primer.volume = 0;
        window.speechSynthesis.speak(primer);
      }
    } catch {
      // Non-fatal
    }

    if (this.pendingQueue && !this.muted) {
      const queued = this.pendingQueue;
      this.pendingQueue = null;
      this.speak(queued.text, queued.language, { force: true });
      return;
    }

    this.notify();
  }

  public speak(
    text: string,
    language: LanguageCode,
    options?: { dedupeKey?: string; force?: boolean }
  ): void {
    const cleanText = text.trim();
    if (!cleanText) return;

    if (options?.dedupeKey && !options?.force && this.lastDedupeKey === options.dedupeKey) {
      return;
    }

    if (options?.dedupeKey) {
      this.lastDedupeKey = options.dedupeKey;
    } else if (options?.force) {
      this.lastDedupeKey = null;
    }

    this.lastSpokenText = cleanText;
    this.lastSpokenLang = language;

    if (!this.ttsSupported) {
      this.speechWarning =
        'Voice playback is not supported by this browser. All assistant messages remain visible as text.';
      this.speaking = false;
      this.paused = false;
      this.notify();
      return;
    }

    if (this.muted) {
      this.speaking = false;
      this.paused = false;
      this.speechWarning = null;
      this.notify();
      return;
    }

    const selection = this.selectVoice(language);
    if (selection.missingRequiredHindiVoice) {
      this.stopSynthesisEngineOnly();
      this.speaking = false;
      this.paused = false;
      this.activeVoiceLabel = null;
      this.speechWarning =
        'इस डिवाइस पर हिन्दी (hi-IN) आवाज़ उपलब्ध नहीं है। स्पष्ट उच्चारण के लिए सिस्टम/ब्राउज़र में हिन्दी आवाज़ इंस्टॉल करें या ऊपर से English चुनें।';
      this.notify();
      return;
    }

    if (!this.unlocked) {
      this.pendingQueue = { text: cleanText, language };
    }

    this.clearPauseTimer();
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore cancel errors
    }

    const speechText = applyPronunciationFixes(cleanText, language);
    const chunks = this.buildSpeechChunks(speechText, language);
    if (chunks.length === 0) return;

    this.activeVoiceLabel = selection.voice
      ? `${selection.voice.name} (${selection.voice.lang})`
      : selection.langTag;

    const myId = ++this.activeUtteranceId;
    this.speakChunkAt(chunks, 0, myId, cleanText, language);
  }

  private speakChunkAt(
    chunks: SpeechChunk[],
    index: number,
    myId: number,
    originalFullText: string,
    language: LanguageCode
  ): void {
    if (myId !== this.activeUtteranceId) return;
    if (index >= chunks.length) {
      this.speaking = false;
      this.paused = false;
      this.notify();
      return;
    }

    const chunk = chunks[index];
    const utterance = new SpeechSynthesisUtterance(chunk.text);
    utterance.lang = chunk.langTag;
    if (chunk.voice) {
      utterance.voice = chunk.voice;
    }
    utterance.rate = chunk.rate;
    utterance.pitch = 1.0;

    utterance.onstart = () => {
      if (myId !== this.activeUtteranceId) return;
      this.unlocked = true;
      this.pendingQueue = null;
      this.speaking = true;
      this.paused = false;
      this.speechWarning = null;
      this.notify();
    };

    utterance.onend = () => {
      if (myId !== this.activeUtteranceId) return;
      if (index + 1 < chunks.length) {
        // Brief natural pause between sentence chunks
        this.pauseTimer = setTimeout(() => {
          this.pauseTimer = null;
          this.speakChunkAt(chunks, index + 1, myId, originalFullText, language);
        }, 170);
      } else {
        this.speaking = false;
        this.paused = false;
        this.notify();
      }
    };

    utterance.onerror = (event: SpeechSynthesisErrorEvent) => {
      if (myId !== this.activeUtteranceId) return;
      const errCode = event?.error || 'unknown';
      this.clearPauseTimer();
      this.speaking = false;
      this.paused = false;

      if (errCode === 'canceled' || errCode === 'interrupted') {
        this.notify();
        return;
      }

      if (errCode === 'not-allowed' || errCode === 'audio-busy') {
        this.pendingQueue = { text: originalFullText, language };
        this.speechWarning =
          language === 'hi'
            ? 'ब्राउज़र ने ऑटोमैटिक आवाज़ रोकी है। सुनने के लिए Replay पर क्लिक करें।'
            : 'Browser paused automatic speech until interaction. Click Replay to hear AwaazSetu.';
      } else {
        this.speechWarning =
          language === 'hi'
            ? 'अभी आवाज़ चलाने में समस्या आई है। कृपया Replay पर क्लिक करें।'
            : 'Unable to play voice audio right now. Click Replay to try again.';
      }
      this.notify();
    };

    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      this.pendingQueue = { text: originalFullText, language };
      this.speaking = false;
      this.speechWarning =
        'Browser paused automatic speech. Click Replay to hear AwaazSetu.';
      this.notify();
    }
  }

  private clearPauseTimer(): void {
    if (this.pauseTimer) {
      clearTimeout(this.pauseTimer);
      this.pauseTimer = null;
    }
  }

  private stopSynthesisEngineOnly(): void {
    this.activeUtteranceId++;
    this.clearPauseTimer();
    this.pendingQueue = null;
    if (this.ttsSupported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  public stop(): void {
    this.stopSynthesisEngineOnly();
    this.speaking = false;
    this.paused = false;
    this.notify();
  }

  public stopForNavigation(): void {
    this.lastDedupeKey = null;
    this.speechWarning = null;
    this.stop();
  }

  public resetDedupe(): void {
    this.lastDedupeKey = null;
  }

  public pause(): void {
    if (!this.ttsSupported || !this.speaking) return;
    try {
      window.speechSynthesis.pause();
      this.paused = true;
      this.notify();
    } catch {
      // ignore
    }
  }

  public resume(): void {
    if (!this.ttsSupported || !this.paused) return;
    try {
      window.speechSynthesis.resume();
      this.paused = false;
      this.notify();
    } catch {
      // ignore
    }
  }

  public replay(): void {
    this.unlocked = true;
    this.speechWarning = null;
    if (this.muted) {
      this.muted = false;
    }
    if (this.lastSpokenText) {
      this.speak(this.lastSpokenText, this.lastSpokenLang, { force: true });
    } else {
      this.notify();
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stop();
    } else {
      this.notify();
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }
}

export const speechService = new AwaazSpeechService();
