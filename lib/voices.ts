// Voice catalog shared by the API and the UI.
// Smooth neural voices are the default everywhere; the robotic espeak
// engine is exposed only as an explicit offline option for Bengali and
// used as an automatic last-resort fallback — never as a Nepali default.

export type Engine = "edge" | "gtts" | "espeak";

export interface Voice {
  id: string;
  label: string;
  engine: Engine;
  /** edge voice name, gTTS language code, or espeak voice */
  voice: string;
  detail: string;
  default?: boolean;
}

export interface Language {
  code: string;
  name: string;
  native: string;
  sample: string;
  voices: Voice[];
}

export const LANGUAGES: Language[] = [
  {
    code: "ne",
    name: "Nepali",
    native: "नेपाली",
    sample:
      "नमस्ते! यो नेपाली टेक्स्ट-टु-स्पिच सेवा हो। तपाईं कस्तो हुनुहुन्छ?",
    voices: [
      {
        id: "ne-sagar",
        label: "Sagar",
        engine: "edge",
        voice: "ne-NP-SagarNeural",
        detail: "Male · Microsoft neural · natural",
        default: true,
      },
      {
        id: "ne-hemkala",
        label: "Hemkala",
        engine: "edge",
        voice: "ne-NP-HemkalaNeural",
        detail: "Female · Microsoft neural · natural",
      },
      {
        id: "ne-google",
        label: "Google Nepali",
        engine: "gtts",
        voice: "ne",
        detail: "Female · Google voice · the voice used by the Sukuna robot",
      },
    ],
  },
  {
    code: "hi",
    name: "Hindi",
    native: "हिन्दी",
    sample: "नमस्ते! यह हिंदी टेक्स्ट-टू-स्पीच सेवा है। आप कैसे हैं?",
    voices: [
      {
        id: "hi-madhur",
        label: "Madhur",
        engine: "edge",
        voice: "hi-IN-MadhurNeural",
        detail: "Male · Microsoft neural · natural",
        default: true,
      },
      {
        id: "hi-swara",
        label: "Swara",
        engine: "edge",
        voice: "hi-IN-SwaraNeural",
        detail: "Female · Microsoft neural · natural",
      },
      {
        id: "hi-google",
        label: "Google Hindi",
        engine: "gtts",
        voice: "hi",
        detail: "Female · Google voice",
      },
    ],
  },
  {
    code: "en",
    name: "English",
    native: "English",
    sample:
      "Hello! This is the English text-to-speech service. How are you today?",
    voices: [
      {
        id: "en-christopher",
        label: "Christopher",
        engine: "edge",
        voice: "en-US-ChristopherNeural",
        detail: "Male · Microsoft neural · natural",
        default: true,
      },
      {
        id: "en-google",
        label: "Google English",
        engine: "gtts",
        voice: "en",
        detail: "Female · Google voice",
      },
    ],
  },
  {
    code: "bn",
    name: "Bengali",
    native: "বাংলা",
    sample: "নমস্কার! এটি বাংলা টেক্সট-টু-স্পিচ সেবা। আপনি কেমন আছেন?",
    voices: [
      {
        id: "bn-nabanita",
        label: "Nabanita",
        engine: "edge",
        voice: "bn-BD-NabanitaNeural",
        detail: "Female · Microsoft neural · natural",
        default: true,
      },
      {
        id: "bn-bashkar",
        label: "Bashkar",
        engine: "edge",
        voice: "bn-IN-BashkarNeural",
        detail: "Male · Microsoft neural · natural",
      },
      {
        id: "bn-google",
        label: "Google Bengali",
        engine: "gtts",
        voice: "bn",
        detail: "Female · Google voice",
      },
      {
        id: "bn-classic",
        label: "Classic (offline)",
        engine: "espeak",
        voice: "bn",
        detail: "Offline fallback · robotic · works without internet",
      },
    ],
  },
];

export function getLanguage(code: string): Language | undefined {
  return LANGUAGES.find((l) => l.code === code);
}

export function resolveVoice(
  languageCode: string,
  voiceId?: string | null,
): { language: Language; voice: Voice } | null {
  const language = getLanguage(languageCode);
  if (!language) return null;
  const voice =
    language.voices.find((v) => v.id === voiceId) ??
    language.voices.find((v) => v.default) ??
    language.voices[0];
  return { language, voice };
}

/** The edge fallback voice per language (used when the primary engine fails). */
export const EDGE_FALLBACK: Record<string, string> = {
  ne: "ne-NP-SagarNeural",
  hi: "hi-IN-MadhurNeural",
  en: "en-US-ChristopherNeural",
  bn: "bn-BD-NabanitaNeural",
};
