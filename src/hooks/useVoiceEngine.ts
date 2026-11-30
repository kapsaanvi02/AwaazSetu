import { useCallback, useEffect, useRef, useState } from 'react';
import type { LanguageCode } from '../types/forms';
import { speechService, type SpeechStateSnapshot } from '../services/speechService';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionInstanceLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstanceLike;
  }
}

export function useVoiceEngine() {
  const [speechSupported] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  });

  const [speechState, setSpeechState] = useState<SpeechStateSnapshot>(() =>
    speechService.getSnapshot()
  );

  const [isListening, setIsListening] = useState(false);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [liveTranscript, setLiveTranscript] = useState('');

  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);

  useEffect(() => {
    return speechService.subscribe(setSpeechState);
  }, []);

  const unlockSpeech = useCallback(() => {
    speechService.unlock();
  }, []);

  const speak = useCallback(
    (text: string, lang: LanguageCode, options?: { dedupeKey?: string; force?: boolean }) => {
      speechService.speak(text, lang, options);
    },
    []
  );

  const stopSpeaking = useCallback(() => {
    speechService.stop();
  }, []);

  const pauseSpeaking = useCallback(() => {
    speechService.pause();
  }, []);

  const resumeSpeaking = useCallback(() => {
    speechService.resume();
  }, []);

  const replayLast = useCallback(() => {
    speechService.replay();
  }, []);

  const toggleMute = useCallback(() => {
    speechService.toggleMute();
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
    }
    setIsListening(false);
  }, []);

  const startListening = useCallback(
    (lang: LanguageCode, onFinalResult: (text: string) => void) => {
      setPermissionError(null);
      setLiveTranscript('');

      // CRITICAL: Stop assistant TTS immediately before microphone recording starts
      speechService.stop();
      speechService.unlock();

      if (!speechSupported) {
        setPermissionError(
          'Browser speech recognition is unavailable in this browser. You can type your answer below or dictate using Wispr Flow.'
        );
        return;
      }

      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRec) return;

      try {
        if (recognitionRef.current) {
          recognitionRef.current.abort();
        }
        const rec = new SpeechRec();
        rec.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
        rec.interimResults = true;
        rec.continuous = false;
        rec.maxAlternatives = 1;

        rec.onstart = () => {
          setIsListening(true);
        };

        rec.onresult = (event) => {
          let interim = '';
          let finalText = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const res = event.results[i];
            const chunk = res[0]?.transcript || '';
            if (res.isFinal) {
              finalText += chunk;
            } else {
              interim += chunk;
            }
          }
          setLiveTranscript(finalText || interim);
          if (finalText.trim()) {
            onFinalResult(finalText.trim());
          }
        };

        rec.onerror = (event) => {
          setIsListening(false);
          if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
            setPermissionError(
              'Microphone permission was denied. Please enable mic access or type / dictate with Wispr Flow in the answer box.'
            );
          } else if (event.error === 'no-speech') {
            setPermissionError('No speech was detected. Tap the microphone again or type your answer.');
          } else if (event.error !== 'aborted') {
            setPermissionError(`Voice capture paused (${event.error}). You can type or use Wispr Flow anytime.`);
          }
        };

        rec.onend = () => {
          setIsListening(false);
        };

        recognitionRef.current = rec;
        rec.start();
      } catch {
        setIsListening(false);
        setPermissionError('Could not start browser voice recognition. Please type or use Wispr Flow.');
      }
    },
    [speechSupported]
  );

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  return {
    speechSupported,
    ttsSupported: speechState.ttsSupported,
    isListening,
    isSpeaking: speechState.speaking,
    isPaused: speechState.paused,
    isMuted: speechState.muted,
    speechUnlocked: speechState.unlocked,
    hindiVoiceAvailable: speechState.hindiVoiceAvailable,
    speechWarning: speechState.speechWarning,
    lastSpokenText: speechState.lastSpokenText,
    activeVoiceLabel: speechState.activeVoiceLabel,
    permissionError,
    setPermissionError,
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
  };
}
