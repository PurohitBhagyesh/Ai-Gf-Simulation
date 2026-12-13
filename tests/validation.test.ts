import { describe, expect, it } from "vitest";
import { PARTNER_TYPES, PERSONALITIES } from "@/config/characters";
import { MAX_MESSAGE_INPUT_LENGTH } from "@/config/constants";
import { containsSensitivePersonalInfo } from "@/lib/security/sanitize";
import {
  characterNameSchema,
  chatRequestSchema,
  exportBundleSchema,
} from "@/lib/validation/schemas";

describe("Validation & Sanitization", () => {
  it("trims whitespace and rejects empty character names", () => {
    expect(characterNameSchema.parse("  Aria   Lin  ")).toBe("Aria Lin");
    expect(characterNameSchema.safeParse("   ").success).toBe(false);
    expect(characterNameSchema.safeParse("A".repeat(45)).success).toBe(false);
  });

  it("covers all 11 realistic and 16 fantasy partner types and 17 personalities", () => {
    const realistic = PARTNER_TYPES.filter((p) => p.category === "realistic");
    const fantasy = PARTNER_TYPES.filter((p) => p.category === "fantasy");
    expect(realistic).toHaveLength(11);
    expect(fantasy).toHaveLength(16);
    expect(PERSONALITIES).toHaveLength(17);
  });

  it("enforces message length limits in chat requests", () => {
    const valid = chatRequestSchema.safeParse({
      character: {
        id: "c1",
        name: "Aria",
        partnerType: "girlfriend",
        personality: "caring",
        language: "English",
        conversationStyle: "warm",
        responseLength: "balanced",
        memoryEnabled: true,
      },
      memories: [],
      history: [],
      userMessage: "  Hello there  ",
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.userMessage).toBe("Hello there");
    }

    const tooLong = chatRequestSchema.safeParse({
      character: {
        id: "c1",
        name: "Aria",
        partnerType: "girlfriend",
        personality: "caring",
        language: "English",
        conversationStyle: "warm",
        responseLength: "balanced",
        memoryEnabled: true,
      },
      userMessage: "x".repeat(MAX_MESSAGE_INPUT_LENGTH + 1),
    });
    expect(tooLong.success).toBe(false);
  });

  it("flags sensitive personal information", () => {
    expect(containsSensitivePersonalInfo("My email is alice@example.com")).toBe(true);
    expect(containsSensitivePersonalInfo("Call me at 555-234-5678")).toBe(true);
    expect(containsSensitivePersonalInfo("My password is hunter2")).toBe(true);
    expect(containsSensitivePersonalInfo("I enjoy matcha tea and jazz")).toBe(false);
  });

  it("rejects malformed import bundles", () => {
    expect(exportBundleSchema.safeParse({ version: 99, characters: [] }).success).toBe(false);
  });
});
