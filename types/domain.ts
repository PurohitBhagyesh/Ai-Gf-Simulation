export type ThemePreference = "light" | "dark" | "system";

export type PartnerCategory = "realistic" | "fantasy";

export type PartnerTypeId =
  | "girlfriend"
  | "ex-girlfriend"
  | "wife"
  | "fiancee"
  | "childhood-friend"
  | "best-friend"
  | "crush"
  | "long-distance-partner"
  | "classmate"
  | "neighbour"
  | "travel-companion"
  | "teacher"
  | "boss"
  | "ceo"
  | "princess"
  | "queen"
  | "vampire"
  | "elf"
  | "goddess"
  | "witch"
  | "knight"
  | "detective"
  | "anime-character"
  | "cyberpunk-character"
  | "time-traveller"
  | "space-explorer"
  | "superhero";

export type PersonalityId =
  | "tsundere"
  | "yandere-inspired"
  | "kuudere"
  | "dandere"
  | "deredere"
  | "himedere"
  | "kamidere"
  | "caring"
  | "playful"
  | "mature"
  | "mysterious"
  | "introverted"
  | "extroverted"
  | "intellectual"
  | "sarcastic"
  | "adventurous"
  | "custom";

export type VoicePresetId =
  | "soft"
  | "calm"
  | "cheerful"
  | "confident"
  | "natural";

export type ConversationStyle = "warm" | "balanced" | "witty" | "poetic";

export type ResponseLength = "concise" | "balanced" | "detailed";

export type AvatarStyleId =
  | "salmon-teal"
  | "teal-salmon"
  | "linen-teal"
  | "clay-ivory"
  | "slate-blush"
  | "sage-cream";

export interface CharacterAvatarConfig {
  styleId: AvatarStyleId;
  initials: string;
}

export interface Character {
  id: string;
  name: string;
  partnerType: PartnerTypeId;
  personality: PersonalityId;
  customPersonality?: string;
  avatar: CharacterAvatarConfig;
  voicePreference: VoicePresetId;
  language: string;
  conversationStyle: ConversationStyle;
  responseLength: ResponseLength;
  rollingSummary?: string;
  memoryEnabled: boolean;
  createdAt: number;
  lastInteractionAt: number;
}

export type MessageRole = "user" | "assistant";

export type MessageStatus = "streaming" | "complete" | "error" | "stopped";

export interface ChatMessage {
  id: string;
  characterId: string;
  role: MessageRole;
  content: string;
  status: MessageStatus;
  errorMessage?: string;
  createdAt: number;
  updatedAt?: number;
}

export type MemorySource = "user" | "extracted";

export interface CharacterMemory {
  id: string;
  characterId: string;
  content: string;
  category: "preference" | "fact" | "shared-moment" | "boundary";
  source: MemorySource;
  approved: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface AppSettings {
  id: "app-settings";
  theme: ThemePreference;
  animationsEnabled: boolean;
  reducedMotion: boolean;
  defaultVoice: VoicePresetId;
  volume: number; // 0 to 1
  speechSpeed: number; // 0.75 to 1.5
  autoVoicePlayback: boolean;
  micAutoSend: boolean;
  defaultLanguage: string;
  defaultResponseLength: ResponseLength;
  memoryEnabledByDefault: boolean;
  updatedAt: number;
}

export interface WizardDraft {
  id: "wizard-draft";
  step: 1 | 2 | 3;
  name: string;
  partnerType: PartnerTypeId | "";
  personality: PersonalityId | "";
  customPersonality: string;
  avatarStyleId: AvatarStyleId;
  language: string;
  voicePreference: VoicePresetId;
  conversationStyle: ConversationStyle;
  responseLength: ResponseLength;
  updatedAt: number;
}

export interface UsageMetaRecord {
  id: string;
  dateKey: string;
  messagesUsedLocal: number;
  voiceSecondsUsedLocal: number;
  lastSyncedRemaining?: number;
  lastSyncedResetAt?: number;
  updatedAt: number;
}

export interface UsageQuotaInfo {
  limit: number;
  used: number;
  remaining: number;
  resetAt: number;
  voiceLimitSeconds: number;
  voiceUsedSeconds: number;
  voiceRemainingSeconds: number;
  storageMode: "redis" | "memory";
}

export interface PartnerTypeOption {
  id: PartnerTypeId;
  label: string;
  category: PartnerCategory;
  description: string;
}

export interface PersonalityOption {
  id: PersonalityId;
  label: string;
  description: string;
  previewSample: string;
  guidance: string;
}
