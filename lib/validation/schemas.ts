import { z } from "zod";
import {
  MAX_CHARACTER_NAME_LENGTH,
  MAX_CUSTOM_PERSONALITY_LENGTH,
  MAX_MEMORY_CONTENT_LENGTH,
  MAX_MESSAGE_INPUT_LENGTH,
} from "@/config/constants";

export const partnerTypeSchema = z.enum([
  "girlfriend",
  "ex-girlfriend",
  "wife",
  "fiancee",
  "childhood-friend",
  "best-friend",
  "crush",
  "long-distance-partner",
  "classmate",
  "neighbour",
  "travel-companion",
  "teacher",
  "boss",
  "ceo",
  "princess",
  "queen",
  "vampire",
  "elf",
  "goddess",
  "witch",
  "knight",
  "detective",
  "anime-character",
  "cyberpunk-character",
  "time-traveller",
  "space-explorer",
  "superhero",
]);

export const personalitySchema = z.enum([
  "tsundere",
  "yandere-inspired",
  "kuudere",
  "dandere",
  "deredere",
  "himedere",
  "kamidere",
  "caring",
  "playful",
  "mature",
  "mysterious",
  "introverted",
  "extroverted",
  "intellectual",
  "sarcastic",
  "adventurous",
  "custom",
]);

export const voicePresetSchema = z.enum([
  "soft",
  "calm",
  "cheerful",
  "confident",
  "natural",
]);

export const conversationStyleSchema = z.enum([
  "warm",
  "balanced",
  "witty",
  "poetic",
]);

export const responseLengthSchema = z.enum(["concise", "balanced", "detailed"]);

export const avatarStyleSchema = z.enum([
  "salmon-teal",
  "teal-salmon",
  "linen-teal",
  "clay-ivory",
  "slate-blush",
  "sage-cream",
]);

export const themePreferenceSchema = z.enum(["light", "dark", "system"]);

export const characterNameSchema = z
  .string()
  .transform((val) => val.trim().replace(/\s+/g, " "))
  .pipe(
    z
      .string()
      .min(1, "Please enter a name for your character.")
      .max(
        MAX_CHARACTER_NAME_LENGTH,
        `Name must be ${MAX_CHARACTER_NAME_LENGTH} characters or fewer.`
      )
  );

export const characterAvatarSchema = z.object({
  styleId: avatarStyleSchema,
  initials: z.string().min(1).max(3),
});

export const characterSchema = z.object({
  id: z.string().min(1).max(100),
  name: z.string().min(1).max(MAX_CHARACTER_NAME_LENGTH),
  partnerType: partnerTypeSchema,
  personality: personalitySchema,
  customPersonality: z.string().max(MAX_CUSTOM_PERSONALITY_LENGTH).optional(),
  avatar: characterAvatarSchema,
  voicePreference: voicePresetSchema,
  language: z.string().min(2).max(40),
  conversationStyle: conversationStyleSchema,
  responseLength: responseLengthSchema,
  rollingSummary: z.string().max(4000).optional(),
  memoryEnabled: z.boolean(),
  createdAt: z.number().finite(),
  lastInteractionAt: z.number().finite(),
});

export const chatMessageSchema = z.object({
  id: z.string().min(1).max(100),
  characterId: z.string().min(1).max(100),
  role: z.enum(["user", "assistant"]),
  content: z.string().max(16000),
  status: z.enum(["streaming", "complete", "error", "stopped"]),
  errorMessage: z.string().max(500).optional(),
  createdAt: z.number().finite(),
  updatedAt: z.number().finite().optional(),
});

export const characterMemorySchema = z.object({
  id: z.string().min(1).max(100),
  characterId: z.string().min(1).max(100),
  content: z.string().min(1).max(MAX_MEMORY_CONTENT_LENGTH),
  category: z.enum(["preference", "fact", "shared-moment", "boundary"]),
  source: z.enum(["user", "extracted"]),
  approved: z.boolean(),
  createdAt: z.number().finite(),
  updatedAt: z.number().finite(),
});

export const appSettingsSchema = z.object({
  id: z.literal("app-settings"),
  theme: themePreferenceSchema,
  animationsEnabled: z.boolean(),
  reducedMotion: z.boolean(),
  defaultVoice: voicePresetSchema,
  volume: z.number().min(0).max(1),
  speechSpeed: z.number().min(0.7).max(1.6),
  autoVoicePlayback: z.boolean(),
  micAutoSend: z.boolean(),
  defaultLanguage: z.string().min(2).max(40),
  defaultResponseLength: responseLengthSchema,
  memoryEnabledByDefault: z.boolean(),
  updatedAt: z.number().finite(),
});

export const exportBundleSchema = z.object({
  version: z.literal(1),
  exportedAt: z.number().finite(),
  app: z.literal("ai-gf-simulation"),
  characters: z.array(characterSchema).max(3),
  messages: z.array(chatMessageSchema).max(5000),
  memories: z.array(characterMemorySchema).max(500),
  settings: appSettingsSchema.optional(),
});

export const chatRequestSchema = z.object({
  character: z.object({
    id: z.string().min(1).max(100),
    name: z.string().min(1).max(MAX_CHARACTER_NAME_LENGTH),
    partnerType: partnerTypeSchema,
    personality: personalitySchema,
    customPersonality: z.string().max(MAX_CUSTOM_PERSONALITY_LENGTH).optional(),
    language: z.string().min(2).max(40),
    conversationStyle: conversationStyleSchema,
    responseLength: responseLengthSchema,
    memoryEnabled: z.boolean(),
    rollingSummary: z.string().max(2500).optional(),
  }),
  memories: z
    .array(
      z.object({
        content: z.string().min(1).max(MAX_MEMORY_CONTENT_LENGTH),
        category: z.enum(["preference", "fact", "shared-moment", "boundary"]),
      })
    )
    .max(20)
    .default([]),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().min(1).max(4000),
      })
    )
    .max(24)
    .default([]),
  userMessage: z
    .string()
    .transform((v) => v.trim())
    .pipe(
      z
        .string()
        .min(1, "Message cannot be empty.")
        .max(
          MAX_MESSAGE_INPUT_LENGTH,
          `Message cannot exceed ${MAX_MESSAGE_INPUT_LENGTH} characters.`
        )
    ),
});

export const voiceTokenRequestSchema = z.object({
  character: z.object({
    id: z.string().min(1).max(100),
    name: z.string().min(1).max(MAX_CHARACTER_NAME_LENGTH),
    partnerType: partnerTypeSchema,
    personality: personalitySchema,
    customPersonality: z.string().max(MAX_CUSTOM_PERSONALITY_LENGTH).optional(),
    language: z.string().min(2).max(40),
    conversationStyle: conversationStyleSchema,
    responseLength: responseLengthSchema,
    voicePreference: voicePresetSchema,
    memoryEnabled: z.boolean(),
    rollingSummary: z.string().max(2000).optional(),
  }),
  memories: z
    .array(
      z.object({
        content: z.string().min(1).max(MAX_MEMORY_CONTENT_LENGTH),
        category: z.enum(["preference", "fact", "shared-moment", "boundary"]),
      })
    )
    .max(12)
    .default([]),
});

export const voiceSessionReportSchema = z.object({
  secondsElapsed: z.number().int().min(1).max(1800),
});
