import type {
  AppSettings,
  AvatarStyleId,
  ConversationStyle,
  ResponseLength,
  VoicePresetId,
} from "@/types/domain";

export const APP_NAME = "AI GF Simulation";
export const APP_TAGLINE = "Your imagination. Your characters. Your conversations.";

export const MAX_CHARACTERS = 3;
export const MAX_CHARACTER_NAME_LENGTH = 40;
export const MAX_CUSTOM_PERSONALITY_LENGTH = 280;
export const MAX_MESSAGE_INPUT_LENGTH = 2000;
export const MAX_MEMORY_CONTENT_LENGTH = 280;

export const DEFAULT_DAILY_MESSAGE_LIMIT = 20;
export const DEFAULT_DAILY_VOICE_MINUTES = 15;
export const REQUEST_TIMEOUT_MS = 35_000;

export const CONTEXT_BUDGET_CHARS = 7_500;
export const MAX_RECENT_MESSAGES_FOR_CONTEXT = 14;
export const MAX_MEMORIES_FOR_CONTEXT = 12;

export const RESPONSE_LENGTH_CONFIG: Record<
  ResponseLength,
  { label: string; description: string; maxOutputTokens: number; guidance: string }
> = {
  concise: {
    label: "Concise",
    description: "Short, crisp replies of 1 to 3 sentences.",
    maxOutputTokens: 800,
    guidance: "Keep replies brief and conversational (1-3 sentences unless asked for detail).",
  },
  balanced: {
    label: "Balanced",
    description: "Natural conversational depth with room for warmth.",
    maxOutputTokens: 1400,
    guidance: "Write natural, moderately paced replies (2-5 sentences) that invite dialogue.",
  },
  detailed: {
    label: "Detailed",
    description: "Expressive, immersive responses with vivid scene cues.",
    maxOutputTokens: 2200,
    guidance: "Offer rich, expressive replies with thoughtful nuance while staying conversational.",
  },
};

export const CONVERSATION_STYLES: Array<{
  id: ConversationStyle;
  label: string;
  description: string;
}> = [
  { id: "warm", label: "Warm", description: "Gentle, attentive, and emotionally present." },
  { id: "balanced", label: "Balanced", description: "Natural everyday tone that adapts to context." },
  { id: "witty", label: "Witty", description: "Quick banter, clever remarks, and light teasing." },
  { id: "poetic", label: "Poetic", description: "Reflective, evocative phrasing with quiet imagery." },
];

export const VOICE_PRESETS: Array<{
  id: VoicePresetId;
  label: string;
  description: string;
  geminiVoiceName: string;
  speechPitch: number;
  speechRateOffset: number;
  preferredBrowserVoiceHints: string[];
}> = [
  {
    id: "soft",
    label: "Soft",
    description: "Gentle, airy young-woman tone for quiet late-evening chats.",
    geminiVoiceName: "Aoede",
    speechPitch: 1.08,
    speechRateOffset: -0.04,
    preferredBrowserVoiceHints: ["samantha", "ava", "aria", "jenny", "victoria", "google us english"],
  },
  {
    id: "calm",
    label: "Calm",
    description: "Steady, unhurried tone with measured warmth.",
    geminiVoiceName: "Kore",
    speechPitch: 1.02,
    speechRateOffset: -0.06,
    preferredBrowserVoiceHints: ["serena", "moira", "martha", "libby", "natural"],
  },
  {
    id: "cheerful",
    label: "Cheerful",
    description: "Bright, expressive delivery with playful upbeat energy.",
    geminiVoiceName: "Zephyr",
    speechPitch: 1.12,
    speechRateOffset: 0.04,
    preferredBrowserVoiceHints: ["tessa", "emma", "zira", "susan", "ava"],
  },
  {
    id: "confident",
    label: "Confident",
    description: "Clear, poised articulation with relaxed charm.",
    geminiVoiceName: "Callirrhoe",
    speechPitch: 1.02,
    speechRateOffset: 0,
    preferredBrowserVoiceHints: ["fiona", "kate", "sonia", "allison", "google uk english female"],
  },
  {
    id: "natural",
    label: "Natural",
    description: "Sweet, youthful, natural conversational voice.",
    geminiVoiceName: "Leda",
    speechPitch: 1.08,
    speechRateOffset: 0,
    preferredBrowserVoiceHints: ["ava", "samantha", "aria", "jenny", "google us english", "female", "natural"],
  },
];

export const SUPPORTED_LANGUAGES: Array<{ code: string; label: string; bcp47: string }> = [
  { code: "English", label: "English", bcp47: "en-US" },
  { code: "Spanish", label: "Spanish", bcp47: "es-ES" },
  { code: "French", label: "French", bcp47: "fr-FR" },
  { code: "Japanese", label: "Japanese", bcp47: "ja-JP" },
  { code: "Korean", label: "Korean", bcp47: "ko-KR" },
  { code: "German", label: "German", bcp47: "de-DE" },
  { code: "Hindi", label: "Hindi", bcp47: "hi-IN" },
  { code: "Portuguese", label: "Portuguese", bcp47: "pt-BR" },
];

export const AVATAR_STYLES: Record<
  AvatarStyleId,
  { label: string; bg: string; fg: string; ring: string }
> = {
  "salmon-teal": {
    label: "Salmon & Teal",
    bg: "#FCB5AC",
    fg: "#263D3B",
    ring: "rgba(61, 91, 89, 0.25)",
  },
  "teal-salmon": {
    label: "Teal & Salmon",
    bg: "#3D5B59",
    fg: "#FCB5AC",
    ring: "rgba(252, 181, 172, 0.35)",
  },
  "linen-teal": {
    label: "Ivory & Forest",
    bg: "#F3E1DA",
    fg: "#263D3B",
    ring: "rgba(38, 61, 59, 0.2)",
  },
  "clay-ivory": {
    label: "Terracotta & Cream",
    bg: "#C97C72",
    fg: "#FFF7F4",
    ring: "rgba(255, 247, 244, 0.3)",
  },
  "slate-blush": {
    label: "Deep Slate & Blush",
    bg: "#263D3B",
    fg: "#F8EAE6",
    ring: "rgba(252, 181, 172, 0.25)",
  },
  "sage-cream": {
    label: "Sage & Cream",
    bg: "#577673",
    fg: "#FFF7F4",
    ring: "rgba(255, 247, 244, 0.25)",
  },
};

export const DEFAULT_APP_SETTINGS: AppSettings = {
  id: "app-settings",
  theme: "system",
  animationsEnabled: true,
  reducedMotion: false,
  defaultVoice: "natural",
  volume: 0.9,
  speechSpeed: 1.0,
  autoVoicePlayback: false,
  micAutoSend: false,
  defaultLanguage: "English",
  defaultResponseLength: "balanced",
  memoryEnabledByDefault: true,
  updatedAt: 0,
};
