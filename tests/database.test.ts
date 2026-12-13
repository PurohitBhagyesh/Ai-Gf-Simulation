import { beforeEach, describe, expect, it } from "vitest";
import { resetDbInstanceForTests } from "@/lib/database/db";
import {
  addCharacterMemory,
  addMessage,
  clearConversationForCharacter,
  createCharacter,
  deleteCharacterAndData,
  exportAllData,
  getCharacterCount,
  getMemoriesForCharacter,
  getMessagesForCharacter,
  getWizardDraft,
  importAllData,
  listCharacters,
  saveAppSettings,
  getAppSettings,
  saveWizardDraft,
  updateCharacter,
} from "@/lib/database/repository";

describe("Local IndexedDB Repository", () => {
  beforeEach(() => {
    resetDbInstanceForTests(`test-db-${Math.random().toString(36).slice(2)}`);
  });

  it("creates, edits, deletes, and enforces the 3-character maximum", async () => {
    const c1 = await createCharacter({
      name: "Aria",
      partnerType: "girlfriend",
      personality: "caring",
      voicePreference: "soft",
      language: "English",
      conversationStyle: "warm",
      responseLength: "balanced",
    });
    const c2 = await createCharacter({
      name: "Elena",
      partnerType: "detective",
      personality: "mysterious",
      voicePreference: "calm",
      language: "English",
      conversationStyle: "witty",
      responseLength: "concise",
    });
    await createCharacter({
      name: "Sora",
      partnerType: "space-explorer",
      personality: "adventurous",
      voicePreference: "cheerful",
      language: "English",
      conversationStyle: "balanced",
      responseLength: "detailed",
    });

    expect(await getCharacterCount()).toBe(3);

    await expect(
      createCharacter({
        name: "Fourth",
        partnerType: "crush",
        personality: "playful",
        voicePreference: "natural",
        language: "English",
        conversationStyle: "warm",
        responseLength: "balanced",
      })
    ).rejects.toThrow(/Maximum of 3 characters/);

    // Edit & rename updates initials
    const updated = await updateCharacter(c1.id, { name: "Maya Lin" });
    expect(updated.name).toBe("Maya Lin");
    expect(updated.avatar.initials).toBe("ML");

    // Delete allows creating replacement
    await deleteCharacterAndData(c2.id);
    expect(await getCharacterCount()).toBe(2);

    const replacement = await createCharacter({
      name: "Nadia",
      partnerType: "elf",
      personality: "kuudere",
      voicePreference: "calm",
      language: "English",
      conversationStyle: "poetic",
      responseLength: "balanced",
    });
    expect(replacement.name).toBe("Nadia");
    expect(await getCharacterCount()).toBe(3);
  });

  it("isolates chat histories and memories per character", async () => {
    const a = await createCharacter({
      name: "Aria",
      partnerType: "girlfriend",
      personality: "caring",
      voicePreference: "soft",
      language: "English",
      conversationStyle: "warm",
      responseLength: "balanced",
    });
    const b = await createCharacter({
      name: "Kira",
      partnerType: "cyberpunk-character",
      personality: "sarcastic",
      voicePreference: "confident",
      language: "English",
      conversationStyle: "witty",
      responseLength: "concise",
    });

    await addMessage({
      characterId: a.id,
      role: "user",
      content: "Hello Aria",
      status: "complete",
      createdAt: 1000,
    });
    await addMessage({
      characterId: b.id,
      role: "user",
      content: "Hello Kira",
      status: "complete",
      createdAt: 1001,
    });

    await addCharacterMemory({
      characterId: a.id,
      content: "Likes chamomile tea",
      category: "preference",
      source: "user",
    });

    expect(await getMessagesForCharacter(a.id)).toHaveLength(1);
    expect(await getMessagesForCharacter(b.id)).toHaveLength(1);
    expect(await getMemoriesForCharacter(a.id)).toHaveLength(1);
    expect(await getMemoriesForCharacter(b.id)).toHaveLength(0);

    await clearConversationForCharacter(a.id);
    expect(await getMessagesForCharacter(a.id)).toHaveLength(0);
    expect(await getMessagesForCharacter(b.id)).toHaveLength(1);
  });

  it("exports and re-imports validated JSON bundles, drafts, and settings", async () => {
    const c = await createCharacter({
      name: "Hana",
      partnerType: "best-friend",
      personality: "deredere",
      voicePreference: "cheerful",
      language: "English",
      conversationStyle: "warm",
      responseLength: "balanced",
    });
    await addMessage({
      characterId: c.id,
      role: "user",
      content: "Saved message",
      status: "complete",
      createdAt: 2000,
    });
    await saveAppSettings({ theme: "dark", speechSpeed: 1.15 });
    await saveWizardDraft({
      step: 2,
      name: "DraftChar",
      partnerType: "crush",
      personality: "",
      customPersonality: "",
      avatarStyleId: "salmon-teal",
      language: "English",
      voicePreference: "natural",
      conversationStyle: "warm",
      responseLength: "balanced",
    });

    const draft = await getWizardDraft();
    expect(draft?.name).toBe("DraftChar");

    const bundle = await exportAllData();
    resetDbInstanceForTests(`test-db-${Math.random().toString(36).slice(2)}`);
    expect(await listCharacters()).toHaveLength(0);

    const imported = await importAllData(bundle);
    expect(imported.charactersImported).toBe(1);
    expect(imported.messagesImported).toBe(1);
    expect((await getAppSettings()).theme).toBe("dark");
    expect((await getAppSettings()).speechSpeed).toBe(1.15);
  });
});
