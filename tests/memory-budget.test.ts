import { describe, expect, it } from "vitest";
import {
  buildRollingSummary,
  extractSafeMemoryCandidates,
} from "@/lib/ai/memory-extractor";
import { buildBudgetedContext } from "@/lib/memory/context-budget";
import type { Character, CharacterMemory, ChatMessage } from "@/types/domain";

const sampleCharacter: Character = {
  id: "char-1",
  name: "Aria",
  partnerType: "girlfriend",
  personality: "caring",
  avatar: { styleId: "salmon-teal", initials: "AR" },
  voicePreference: "soft",
  language: "English",
  conversationStyle: "warm",
  responseLength: "balanced",
  rollingSummary: "Earlier we talked about autumn reading.",
  memoryEnabled: true,
  createdAt: 1000,
  lastInteractionAt: 2000,
};

describe("Conversation Memory & Context Budget", () => {
  it("isolates memories by character and enforces character budget", () => {
    const memories: CharacterMemory[] = [
      {
        id: "m1",
        characterId: "char-1",
        content: "User enjoys jasmine green tea in the evening",
        category: "preference",
        source: "user",
        approved: true,
        createdAt: 100,
        updatedAt: 100,
      },
      {
        id: "m2",
        characterId: "char-other",
        content: "Belongs to another character",
        category: "fact",
        source: "user",
        approved: true,
        createdAt: 100,
        updatedAt: 100,
      },
      {
        id: "m3",
        characterId: "char-1",
        content: "Unapproved item",
        category: "fact",
        source: "extracted",
        approved: false,
        createdAt: 100,
        updatedAt: 100,
      },
    ];

    const messages: ChatMessage[] = Array.from({ length: 20 }, (_, i) => ({
      id: `msg-${i}`,
      characterId: "char-1",
      role: i % 2 === 0 ? "user" : "assistant",
      content: `Turn ${i}: ${"conversation text ".repeat(18)}`,
      status: "complete",
      createdAt: i * 1000,
    }));

    const budgeted = buildBudgetedContext({
      character: sampleCharacter,
      memories,
      messages,
      userMessage: "Any jasmine tea recommendations?",
      budgetChars: 2500,
    });

    expect(budgeted.selectedMemories).toHaveLength(1);
    expect(budgeted.selectedMemories[0]?.content).toContain("jasmine green tea");
    expect(budgeted.estimatedChars).toBeLessThanOrEqual(2600);
    expect(budgeted.recentHistory.length).toBeLessThan(20);
  });

  it("extracts safe preferences while blocking sensitive PII", () => {
    const safe = extractSafeMemoryCandidates(
      "My favorite drink is iced matcha latte.",
      []
    );
    expect(safe).toHaveLength(1);
    expect(safe[0]?.category).toBe("preference");

    const blocked = extractSafeMemoryCandidates(
      "My favorite address is 42 Oak Street and email me at test@example.com",
      []
    );
    expect(blocked).toHaveLength(0);
  });

  it("builds bounded rolling summary", () => {
    const older: ChatMessage[] = [
      {
        id: "1",
        characterId: "char-1",
        role: "user",
        content: "We talked about rainy hikes.",
        status: "complete",
        createdAt: 1,
      },
    ];
    const summary = buildRollingSummary(older, "Initial note");
    expect(summary).toContain("Initial note");
    expect(summary).toContain("rainy hikes");
  });
});
