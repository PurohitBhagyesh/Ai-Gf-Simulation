import { describe, expect, it } from "vitest";
import { classifyGeminiError } from "@/lib/ai/gemini";
import { buildCharacterSystemInstruction } from "@/lib/ai/prompts";

describe("Prompts & Gemini Error Classification", () => {
  it("builds character-specific prompt with safety and AI transparency", () => {
    const prompt = buildCharacterSystemInstruction({
      name: "Clara",
      partnerType: "witch",
      personality: "yandere-inspired",
      language: "Japanese",
      conversationStyle: "poetic",
      responseLength: "balanced",
      memoryEnabled: true,
      memories: [{ content: "Likes stargazing", category: "preference" }],
    });

    expect(prompt).toContain("Clara");
    expect(prompt).toContain("Witch");
    expect(prompt).toContain("Yandere-inspired");
    expect(prompt).toContain("Japanese");
    expect(prompt).toContain("Likes stargazing");
    expect(prompt).toContain("completely immersed as Clara");
    expect(prompt).toContain("Never volunteer disclaimers");
    expect(prompt).toContain("Never encourage emotional dependency");
  });

  it("classifies Gemini errors into user-friendly responses", () => {
    expect(classifyGeminiError(new Error("API_KEY_INVALID")).code).toBe(
      "INVALID_API_KEY"
    );
    expect(classifyGeminiError(new Error("429 RESOURCE_EXHAUSTED")).code).toBe(
      "QUOTA_EXCEEDED"
    );
    expect(classifyGeminiError(new Error("Model not found 404")).code).toBe(
      "MODEL_UNAVAILABLE"
    );
    const abortErr = new Error("Aborted");
    abortErr.name = "AbortError";
    expect(classifyGeminiError(abortErr).code).toBe("TIMEOUT");
  });
});
