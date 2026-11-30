import type { FormCategory, LanguageCode, LocalizedText } from '../types/forms';

export const FORM_WELCOME_MESSAGES: Record<FormCategory, LocalizedText> = {
  pan: {
    hi: 'नमस्ते! मैं आवाज़सेतु हूँ। मैं आपका पैन कार्ड फॉर्म भरने में मदद करूँगी। हम एक-एक करके सारी जानकारी भरेंगे। आप बोलकर या लिखकर जवाब दे सकते हैं।',
    hinglish:
      'Namaste! Main AwaazSetu hoon. Main aapki PAN application bharne mein madad karungi. Hum ek-ek karke saari details bharenge. Aap bolkar ya type karke jawab de sakte hain.',
    en: 'Namaste! I am AwaazSetu. I will help you fill out your PAN application one detail at a time. You can answer by speaking or typing.',
  },
  bank: {
    hi: 'नमस्ते! मैं आवाज़सेतु हूँ। मैं आपकी बैंक अकाउंट एप्लिकेशन भरने में मदद करूँगी। मैं आपसे एक-एक करके ज़रूरी जानकारी पूछूँगी।',
    hinglish:
      'Namaste! Main AwaazSetu hoon. Main aapki bank account application bharne mein madad karungi. Main aapse ek-ek karke zaroori jaankari poochungi.',
    en: 'Namaste! I am AwaazSetu. I will help you fill out your bank account application and ask you for the required details one by one.',
  },
  post_office: {
    hi: 'नमस्ते! मैं आवाज़सेतु हूँ। मैं आपका पोस्ट ऑफिस फॉर्म भरने में मदद करूँगी। चलिए, इसे साथ में भरते हैं।',
    hinglish:
      'Namaste! Main AwaazSetu hoon. Main aapki Post Office application bharne mein madad karungi. Chaliye ise saath mein bharte hain.',
    en: 'Namaste! I am AwaazSetu. I will help you fill out your Post Office application. Let us complete it together.',
  },
  aadhaar: {
    hi: 'नमस्ते! मैं आवाज़सेतु हूँ। मैं आपको आधार से जुड़ा फॉर्म समझने और भरने में मदद करूँगी।',
    hinglish:
      'Namaste! Main AwaazSetu hoon. Main aapko Aadhaar-related form samajhne aur bharne mein madad karungi.',
    en: 'Namaste! I am AwaazSetu. I will help you understand and fill out your Aadhaar-related form.',
  },
  physical: {
    hi: 'नमस्ते! मैंने आपका फॉर्म समझने की कोशिश की है। चलिए, इसे एक-एक करके भरते हैं।',
    hinglish:
      'Namaste! Maine aapka form samajhne ki koshish ki hai. Chaliye ise ek-ek karke bharte hain.',
    en: 'Namaste! I have analysed your form. Let us fill it out one question at a time.',
  },
  scholarship: {
    hi: 'नमस्ते! मैंने आपका छात्रवृत्ति फॉर्म समझ लिया है। चलिए, इसे एक-एक करके भरते हैं।',
    hinglish:
      'Namaste! Maine aapka scholarship form samajh liya hai. Chaliye ise ek-ek karke bharte hain.',
    en: 'Namaste! I have reviewed your scholarship form. Let us fill it out one question at a time.',
  },
};

export const PHYSICAL_READER_SCRIPTS: Record<
  'open' | 'loaded' | 'analyzed' | 'startFilling' | 'autofillNext' | 'assistNext',
  LocalizedText
> = {
  open: {
    hi: 'नमस्ते! आप अपना फॉर्म यहाँ अपलोड कर सकते हैं। मैं इसे समझने और भरने में आपकी मदद करूँगी।',
    hinglish:
      'Namaste! Aap apna physical form upload kar sakte hain. Main use samajhne aur bharne mein aapki madad karungi.',
    en: 'Namaste! You can upload your physical form here. I will help you understand and fill it out.',
  },
  loaded: {
    hi: 'आपका फॉर्म लोड हो गया है। अब Analyze Form पर टैप कीजिए।',
    hinglish: 'Aapka form load ho gaya hai. Ab Analyze Form par tap kijiye.',
    en: 'Your form is loaded. Now tap Analyze Form.',
  },
  analyzed: {
    hi: 'आपका फॉर्म सफलतापूर्वक समझ लिया गया है। चलिए, अब इसे भरना शुरू करते हैं।',
    hinglish:
      "Aapka form successfully analyse ho gaya hai. Maine ismein zaroori fields identify kar li hain. Ab Let's Start Filling par tap kijiye.",
    en: "Your form has been successfully analysed! I have identified the required fields. Now tap Let's Start Filling.",
  },
  startFilling: {
    hi: 'आपका फॉर्म समझ लिया गया है। अब मैं इसमें दी गई जानकारी के बारे में आपसे एक-एक करके सवाल पूछूँगी। आपके जवाब सीधे आपके अपलोड किए गए फॉर्म में भरे जाएँगे।',
    hinglish:
      'Maine aapka form samajh liya hai. Ab chaliye ise saath mein bharte hain. Main aapse ek-ek karke details poochungi. Aap bolkar ya type karke jawab de sakte hain.',
    en: 'I have understood your form. Let us fill it together one detail at a time. Your confirmed answers will be placed directly into your uploaded document.',
  },
  autofillNext: {
    hi: 'मैंने आपकी प्रोफ़ाइल की जानकारी फॉर्म में भर दी है। अब बची हुई जानकारी जांच लेते हैं।',
    hinglish: 'Maine aapki profile details form mein bhar di hain. Ab bachi hui details check karte hain.',
    en: 'I have autofilled your matched profile details. Now let us review or complete the remaining fields.',
  },
  assistNext: {
    hi: 'बहुत बढ़िया! चलिए, पहले सवाल से शुरू करते हैं।',
    hinglish: 'Bahut achha. Chaliye pehle sawaal se shuru karte hain.',
    en: 'Great. Let us start with the first question.',
  },
};

export function getFormWelcomeMessage(
  category: FormCategory,
  language: LanguageCode,
  fromPhysicalReader?: boolean
): string {
  if (fromPhysicalReader) {
    return PHYSICAL_READER_SCRIPTS.startFilling[language] || PHYSICAL_READER_SCRIPTS.startFilling.hi;
  }
  const entry = FORM_WELCOME_MESSAGES[category] || FORM_WELCOME_MESSAGES.physical;
  return entry[language] || entry.hi;
}
