import {
  DEFAULT_APP_SETTINGS,
  MAX_CHARACTERS,
  MAX_MEMORY_CONTENT_LENGTH,
} from "@/config/constants";
import { computeInitials, pickDefaultAvatarStyle } from "@/config/characters";
import { getDb } from "@/lib/database/db";
import { sanitizeUserText } from "@/lib/security/sanitize";
import {
  appSettingsSchema,
  characterNameSchema,
  exportBundleSchema,
} from "@/lib/validation/schemas";
import type {
  AppSettings,
  AvatarStyleId,
  Character,
  CharacterMemory,
  ChatMessage,
  ConversationStyle,
  PartnerTypeId,
  PersonalityId,
  ResponseLength,
  UsageMetaRecord,
  VoicePresetId,
  WizardDraft,
} from "@/types/domain";

export function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export interface CreateCharacterInput {
  name: string;
  partnerType: PartnerTypeId;
  personality: PersonalityId;
  customPersonality?: string;
  avatarStyleId?: AvatarStyleId;
  voicePreference: VoicePresetId;
  language: string;
  conversationStyle: ConversationStyle;
  responseLength: ResponseLength;
  memoryEnabled?: boolean;
}

export async function listCharacters(): Promise<Character[]> {
  const db = getDb();
  return db.characters.orderBy("lastInteractionAt").reverse().toArray();
}

export async function getCharacterById(id: string): Promise<Character | undefined> {
  const db = getDb();
  return db.characters.get(id);
}

export async function getCharacterCount(): Promise<number> {
  const db = getDb();
  return db.characters.count();
}

export async function createCharacter(input: CreateCharacterInput): Promise<Character> {
  const db = getDb();
  const parsedName = characterNameSchema.parse(input.name);
  const now = Date.now();

  const character: Character = {
    id: generateId(),
    name: parsedName,
    partnerType: input.partnerType,
    personality: input.personality,
    customPersonality:
      input.personality === "custom" && input.customPersonality
        ? sanitizeUserText(input.customPersonality).slice(0, 280)
        : undefined,
    avatar: {
      styleId: input.avatarStyleId ?? pickDefaultAvatarStyle(parsedName),
      initials: computeInitials(parsedName),
    },
    voicePreference: input.voicePreference,
    language: input.language,
    conversationStyle: input.conversationStyle,
    responseLength: input.responseLength,
    rollingSummary: "",
    memoryEnabled: input.memoryEnabled ?? true,
    createdAt: now,
    lastInteractionAt: now,
  };

  await db.transaction("rw", db.characters, async () => {
    const existingCount = await db.characters.count();
    if (existingCount >= MAX_CHARACTERS) {
      throw new Error(
        `Maximum of ${MAX_CHARACTERS} characters reached. Delete an existing character before creating a new one.`
      );
    }
    await db.characters.add(character);
  });

  return character;
}

export async function updateCharacter(
  id: string,
  updates: Partial<
    Pick<
      Character,
      | "name"
      | "partnerType"
      | "personality"
      | "customPersonality"
      | "avatar"
      | "voicePreference"
      | "language"
      | "conversationStyle"
      | "responseLength"
      | "rollingSummary"
      | "memoryEnabled"
      | "lastInteractionAt"
    >
  >
): Promise<Character> {
  const db = getDb();
  const existing = await db.characters.get(id);
  if (!existing) {
    throw new Error("Character not found.");
  }

  let nextName = existing.name;
  let nextAvatar = updates.avatar ?? existing.avatar;
  if (typeof updates.name === "string") {
    nextName = characterNameSchema.parse(updates.name);
    nextAvatar = {
      ...nextAvatar,
      initials: computeInitials(nextName),
    };
  }

  const next: Character = {
    ...existing,
    ...updates,
    name: nextName,
    avatar: nextAvatar,
    customPersonality:
      updates.personality === "custom" || existing.personality === "custom"
        ? (updates.customPersonality ?? existing.customPersonality)?.slice(0, 280)
        : undefined,
  };

  await db.characters.put(next);
  return next;
}

export async function deleteCharacterAndData(characterId: string): Promise<void> {
  const db = getDb();
  await db.transaction("rw", db.characters, db.messages, db.memories, async () => {
    await db.messages.where("characterId").equals(characterId).delete();
    await db.memories.where("characterId").equals(characterId).delete();
    await db.characters.delete(characterId);
  });
}

// Messages

export async function getMessagesForCharacter(characterId: string): Promise<ChatMessage[]> {
  const db = getDb();
  return db.messages
    .where("[characterId+createdAt]")
    .between([characterId, -Infinity], [characterId, Infinity])
    .toArray();
}

export async function getLastMessageForCharacter(
  characterId: string
): Promise<ChatMessage | undefined> {
  const db = getDb();
  const list = await db.messages
    .where("[characterId+createdAt]")
    .between([characterId, -Infinity], [characterId, Infinity])
    .reverse()
    .limit(1)
    .toArray();
  return list[0];
}

export async function addMessage(
  message: Omit<ChatMessage, "id"> & { id?: string }
): Promise<ChatMessage> {
  const db = getDb();
  const record: ChatMessage = {
    ...message,
    id: message.id ?? generateId(),
  };
  await db.transaction("rw", db.messages, db.characters, async () => {
    await db.messages.put(record);
    await db.characters.update(record.characterId, {
      lastInteractionAt: record.createdAt,
    });
  });
  return record;
}

export async function updateMessage(
  id: string,
  changes: Partial<Pick<ChatMessage, "content" | "status" | "errorMessage" | "updatedAt">>
): Promise<void> {
  const db = getDb();
  await db.messages.update(id, {
    ...changes,
    updatedAt: changes.updatedAt ?? Date.now(),
  });
}

export async function deleteMessagesFromTimestamp(
  characterId: string,
  fromCreatedAtInclusive: number
): Promise<void> {
  const db = getDb();
  await db.messages
    .where("[characterId+createdAt]")
    .between([characterId, fromCreatedAtInclusive], [characterId, Infinity])
    .delete();
}

export async function clearConversationForCharacter(characterId: string): Promise<void> {
  const db = getDb();
  await db.transaction("rw", db.messages, db.characters, async () => {
    await db.messages.where("characterId").equals(characterId).delete();
    await db.characters.update(characterId, { rollingSummary: "" });
  });
}

export async function clearAllConversations(): Promise<void> {
  const db = getDb();
  await db.transaction("rw", db.messages, db.characters, async () => {
    await db.messages.clear();
    const chars = await db.characters.toArray();
    await Promise.all(
      chars.map((char) => db.characters.update(char.id, { rollingSummary: "" }))
    );
  });
}

// Memories

export async function getMemoriesForCharacter(
  characterId: string
): Promise<CharacterMemory[]> {
  const db = getDb();
  return db.memories
    .where("[characterId+createdAt]")
    .between([characterId, -Infinity], [characterId, Infinity])
    .reverse()
    .toArray();
}

export async function addCharacterMemory(input: {
  characterId: string;
  content: string;
  category: CharacterMemory["category"];
  source: CharacterMemory["source"];
  approved?: boolean;
}): Promise<CharacterMemory> {
  const db = getDb();
  const cleaned = sanitizeUserText(input.content).slice(0, MAX_MEMORY_CONTENT_LENGTH);
  if (!cleaned) {
    throw new Error("Memory content cannot be empty.");
  }
  const now = Date.now();
  const memory: CharacterMemory = {
    id: generateId(),
    characterId: input.characterId,
    content: cleaned,
    category: input.category,
    source: input.source,
    approved: input.approved ?? true,
    createdAt: now,
    updatedAt: now,
  };
  await db.memories.add(memory);
  return memory;
}

export async function updateCharacterMemory(
  id: string,
  changes: Partial<Pick<CharacterMemory, "content" | "category" | "approved">>
): Promise<void> {
  const db = getDb();
  await db.memories.update(id, {
    ...changes,
    content:
      typeof changes.content === "string"
        ? sanitizeUserText(changes.content).slice(0, MAX_MEMORY_CONTENT_LENGTH)
        : undefined,
    updatedAt: Date.now(),
  });
}

export async function deleteCharacterMemory(id: string): Promise<void> {
  const db = getDb();
  await db.memories.delete(id);
}

export async function clearMemoriesForCharacter(characterId: string): Promise<void> {
  const db = getDb();
  await db.transaction("rw", db.memories, db.characters, async () => {
    await db.memories.where("characterId").equals(characterId).delete();
    await db.characters.update(characterId, { rollingSummary: "" });
  });
}

// Settings

export async function getAppSettings(): Promise<AppSettings> {
  const db = getDb();
  const saved = await db.settings.get("app-settings");
  if (!saved) {
    return { ...DEFAULT_APP_SETTINGS, updatedAt: Date.now() };
  }
  return { ...DEFAULT_APP_SETTINGS, ...saved };
}

export async function saveAppSettings(
  updates: Partial<Omit<AppSettings, "id">>
): Promise<AppSettings> {
  const db = getDb();
  const current = await getAppSettings();
  const merged: AppSettings = {
    ...current,
    ...updates,
    id: "app-settings",
    updatedAt: Date.now(),
  };
  const validated = appSettingsSchema.parse(merged);
  await db.settings.put(validated);
  return validated;
}

// Wizard Drafts

export async function getWizardDraft(): Promise<WizardDraft | undefined> {
  const db = getDb();
  return db.drafts.get("wizard-draft");
}

export async function saveWizardDraft(
  draft: Omit<WizardDraft, "id" | "updatedAt">
): Promise<WizardDraft> {
  const db = getDb();
  const record: WizardDraft = {
    ...draft,
    id: "wizard-draft",
    updatedAt: Date.now(),
  };
  await db.drafts.put(record);
  return record;
}

export async function clearWizardDraft(): Promise<void> {
  const db = getDb();
  await db.drafts.delete("wizard-draft");
}

// Usage Meta

export async function getLocalUsageMeta(dateKey: string): Promise<UsageMetaRecord> {
  const db = getDb();
  const id = `usage-${dateKey}`;
  const existing = await db.usageMeta.get(id);
  if (existing) return existing;
  const fresh: UsageMetaRecord = {
    id,
    dateKey,
    messagesUsedLocal: 0,
    voiceSecondsUsedLocal: 0,
    updatedAt: Date.now(),
  };
  await db.usageMeta.put(fresh);
  return fresh;
}

export async function updateLocalUsageMeta(
  dateKey: string,
  changes: Partial<Omit<UsageMetaRecord, "id" | "dateKey">>
): Promise<void> {
  const db = getDb();
  const current = await getLocalUsageMeta(dateKey);
  await db.usageMeta.put({
    ...current,
    ...changes,
    updatedAt: Date.now(),
  });
}

// Export / Import / Delete All

export interface ExportBundle {
  version: 1;
  exportedAt: number;
  app: "ai-gf-simulation";
  characters: Character[];
  messages: ChatMessage[];
  memories: CharacterMemory[];
  settings: AppSettings;
}

export async function exportAllData(): Promise<ExportBundle> {
  const db = getDb();
  const [characters, messages, memories, settings] = await Promise.all([
    db.characters.toArray(),
    db.messages.toArray(),
    db.memories.toArray(),
    getAppSettings(),
  ]);

  return {
    version: 1,
    exportedAt: Date.now(),
    app: "ai-gf-simulation",
    characters,
    messages,
    memories,
    settings,
  };
}

export async function importAllData(rawJson: unknown): Promise<{
  charactersImported: number;
  messagesImported: number;
  memoriesImported: number;
}> {
  const parsed = exportBundleSchema.parse(rawJson);
  const db = getDb();
  const validCharacterIds = new Set(parsed.characters.map((c) => c.id));
  const safeMessages = parsed.messages.filter((m) => validCharacterIds.has(m.characterId));
  const safeMemories = parsed.memories.filter((m) => validCharacterIds.has(m.characterId));

  await db.transaction(
    "rw",
    [db.characters, db.messages, db.memories, db.settings],
    async () => {
      await db.characters.clear();
      await db.messages.clear();
      await db.memories.clear();

      if (parsed.characters.length > 0) {
        await db.characters.bulkPut(parsed.characters.slice(0, MAX_CHARACTERS));
      }
      if (safeMessages.length > 0) {
        await db.messages.bulkPut(safeMessages);
      }
      if (safeMemories.length > 0) {
        await db.memories.bulkPut(safeMemories);
      }
      if (parsed.settings) {
        await db.settings.put(parsed.settings);
      }
    }
  );

  return {
    charactersImported: parsed.characters.length,
    messagesImported: safeMessages.length,
    memoriesImported: safeMemories.length,
  };
}

export async function deleteAllCharactersAndData(): Promise<void> {
  const db = getDb();
  await db.transaction("rw", [db.characters, db.messages, db.memories], async () => {
    await db.characters.clear();
    await db.messages.clear();
    await db.memories.clear();
  });
}

export async function resetEntireApplication(): Promise<void> {
  const db = getDb();
  await db.transaction(
    "rw",
    [db.characters, db.messages, db.memories, db.settings, db.drafts, db.usageMeta],
    async () => {
      await db.characters.clear();
      await db.messages.clear();
      await db.memories.clear();
      await db.settings.clear();
      await db.drafts.clear();
      await db.usageMeta.clear();
    }
  );
}

export async function getStorageSummary(): Promise<{
  characterCount: number;
  messageCount: number;
  memoryCount: number;
  usageBytes?: number;
  quotaBytes?: number;
}> {
  const db = getDb();
  const [characterCount, messageCount, memoryCount] = await Promise.all([
    db.characters.count(),
    db.messages.count(),
    db.memories.count(),
  ]);

  let usageBytes: number | undefined;
  let quotaBytes: number | undefined;
  if (typeof navigator !== "undefined" && navigator.storage?.estimate) {
    try {
      const est = await navigator.storage.estimate();
      usageBytes = est.usage;
      quotaBytes = est.quota;
    } catch {
      // Ignore storage estimate failure on restricted browsers
    }
  }

  return { characterCount, messageCount, memoryCount, usageBytes, quotaBytes };
}
