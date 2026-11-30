import type { LanguageCode } from '../types/forms';

interface PronunciationRule {
  pattern: RegExp;
  replacement: string;
}

const HINDI_PRONUNCIATION_RULES: PronunciationRule[] = [
  { pattern: /\bAwaazSetu\b/gi, replacement: 'आवाज़सेतु' },
  { pattern: /\bAwaaz Setu\b/gi, replacement: 'आवाज़ सेतु' },
  { pattern: /\bWispr Flow\b/gi, replacement: 'विस्पर फ्लो' },
  { pattern: /\be-PAN\b/gi, replacement: 'ई पैन' },
  { pattern: /\bePAN\b/gi, replacement: 'ई पैन' },
  { pattern: /\bForm\s*49A\b/gi, replacement: 'फॉर्म उनचास ए' },
  { pattern: /\b49A\b/gi, replacement: 'उनचास ए' },
  { pattern: /\bSB-3\b/gi, replacement: 'एस बी तीन' },
  { pattern: /\bPOSB\b/gi, replacement: 'पोस्ट ऑफिस सेविंग्स बैंक' },
  { pattern: /\bUIDAI\b/gi, replacement: 'यू आई डी ए आई' },
  { pattern: /\bNSDL\b/gi, replacement: 'एन एस डी एल' },
  { pattern: /\bIFSC\b/gi, replacement: 'आई एफ एस सी' },
  { pattern: /\bPIN\b/g, replacement: 'पिन' },
  { pattern: /\bPDF\b/gi, replacement: 'पी डी एफ' },
  { pattern: /\bDOCX\b/gi, replacement: 'डॉक्स' },
  { pattern: /\bOCR\b/gi, replacement: 'ओ सी आर' },
  { pattern: /\bOTP\b/gi, replacement: 'ओ टी पी' },
  { pattern: /\bKYC\b/gi, replacement: 'के वाई सी' },
  { pattern: /\bPAN\b/g, replacement: 'पैन' },
  { pattern: /\bAadhaar\b/gi, replacement: 'आधार' },
  { pattern: /\bNamaste\b/gi, replacement: 'नमस्ते' },
  { pattern: /\bDemo\b/gi, replacement: 'डेमो' },
  { pattern: /\bAnalyze Form\b/gi, replacement: 'फॉर्म विश्लेषण' },
  { pattern: /\bLet'?s Start Filling\b/gi, replacement: 'भरना शुरू करें' },
];

const ENGLISH_PRONUNCIATION_RULES: PronunciationRule[] = [
  { pattern: /\bAwaazSetu\b/gi, replacement: 'Aa-waaz Setu' },
  { pattern: /\bAadhaar\b/gi, replacement: 'Aa-dhaar' },
  { pattern: /\bNamaste\b/gi, replacement: 'Na-mas-tay' },
  { pattern: /\bSB-3\b/gi, replacement: 'S B 3' },
  { pattern: /\be-PAN\b/gi, replacement: 'e PAN' },
];

const HINGLISH_PRONUNCIATION_RULES: PronunciationRule[] = [
  { pattern: /\bAwaazSetu\b/gi, replacement: 'आवाज़सेतु' },
  { pattern: /\bSB-3\b/gi, replacement: 'S B 3' },
  { pattern: /\be-PAN\b/gi, replacement: 'e PAN' },
  { pattern: /\b49A\b/gi, replacement: '49 A' },
  { pattern: /\bhoon\b/gi, replacement: 'हूँ' },
  { pattern: /\bmadad\b/gi, replacement: 'मदद' },
  { pattern: /\bkarungi\b/gi, replacement: 'करूँगी' },
  { pattern: /\bpoochungi\b/gi, replacement: 'पूछूँगी' },
  { pattern: /\bchaliye\b/gi, replacement: 'चलिए' },
  { pattern: /\bnamaste\b/gi, replacement: 'नमस्ते' },
  { pattern: /\bzaroori\b/gi, replacement: 'ज़रूरी' },
  { pattern: /\bjaankari\b/gi, replacement: 'जानकारी' },
  { pattern: /\bsamajhne\b/gi, replacement: 'समझने' },
  { pattern: /\bbharne\b/gi, replacement: 'भरने' },
  { pattern: /\bbolkar\b/gi, replacement: 'बोलकर' },
  { pattern: /\bjawab\b/gi, replacement: 'जवाब' },
  { pattern: /\bsahi\b/gi, replacement: 'सही' },
  { pattern: /\baapka\b/gi, replacement: 'आपका' },
  { pattern: /\baapki\b/gi, replacement: 'आपकी' },
];

/**
 * Applies pronunciation normalization ONLY to TTS speech output.
 * Never mutates the original UI text displayed on screen.
 */
export function applyPronunciationFixes(text: string, language: LanguageCode): string {
  let out = text.trim();
  if (!out) return out;

  const rules =
    language === 'hi'
      ? HINDI_PRONUNCIATION_RULES
      : language === 'en'
        ? ENGLISH_PRONUNCIATION_RULES
        : HINGLISH_PRONUNCIATION_RULES;

  for (const rule of rules) {
    out = out.replace(rule.pattern, rule.replacement);
  }

  // Collapse excess whitespace and clean punctuation spacing for natural breathing pauses
  out = out
    .replace(/\s+/g, ' ')
    .replace(/\s+([।,.!?])/g, '$1')
    .trim();

  return out;
}
