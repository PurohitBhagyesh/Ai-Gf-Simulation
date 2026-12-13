import { MAX_MEMORY_CONTENT_LENGTH } from "@/config/constants";
import { containsSensitivePersonalInfo, sanitizeUserText } from "@/lib/security/sanitize";
import type { CharacterMemory, ChatMessage } from "@/types/domain";

export interface ExtractedMemoryCandidate {
  content: string;
  category: CharacterMemory["category"];
}

const PREFERENCE_PATTERNS: Array<{ regex: RegExp; category: CharacterMemory["category"] }> = [
  {
    regex: /\b(?:my favorite|i really love|i love|i enjoy|i adore)\s+([^.!?\n]{3,80})/i,
    category: "preference",
  },
  {
    regex: /\b(?:i prefer|i usually drink|i listen to|my go-to)\s+([^.!?\n]{3,80})/i,
    category: "preference",
  },
  {
    regex: /\b(?:call me|my name is|you can call me)\s+([A-Za-z][A-Za-z\s'-]{1,30})/i,
    category: "fact",
  },
  {
    regex: /\b(?:i work as|i study|i am learning|i'm learning|my hobby is)\s+([^.!?\n]{3,80})/i,
    category: "fact",
  },
  {
    regex: /\b(?:please don't|i dislike|i hate|not a fan of)\s+([^.!?\n]{3,80})/i,
    category: "boundary",
  },
];

/**
 * Extracts safe, non-sensitive preference/fact candidates from a user message.
 * Sensitive personal information (emails, phone numbers, addresses, credentials)
 * is strictly ignored.
 */
export function extractSafeMemoryCandidates(
  userMessage: string,
  existingMemories: CharacterMemory[]
): ExtractedMemoryCandidate[] {
  const cleaned = sanitizeUserText(userMessage);
  if (!cleaned || containsSensitivePersonalInfo(cleaned)) {
    return [];
  }

  const existingNormalized = new Set(
    existingMemories.map((m) => m.content.toLowerCase().trim())
  );
  const candidates: ExtractedMemoryCandidate[] = [];

  for (const { regex, category } of PREFERENCE_PATTERNS) {
    const match = cleaned.match(regex);
    if (!match) continue;

    const fullPhrase = sanitizeUserText(match[0]).slice(0, MAX_MEMORY_CONTENT_LENGTH);
    if (!fullPhrase || containsSensitivePersonalInfo(fullPhrase)) {
      continue;
    }

    const normalized = fullPhrase.toLowerCase();
    if (!existingNormalized.has(normalized)) {
      existingNormalized.add(normalized);
      candidates.push({
        content: fullPhrase,
        category,
      });
    }
  }

  return candidates.slice(0, 2);
}

/**
 * Builds a concise rolling summary from older messages that fall outside the
 * active recent-message window, avoiding unbounded token growth.
 */
export function buildRollingSummary(
  olderMessages: ChatMessage[],
  previousSummary?: string
): string {
  if (olderMessages.length === 0) {
    return previousSummary?.trim() ?? "";
  }

  const snippets: string[] = [];
  if (previousSummary?.trim()) {
    snippets.push(previousSummary.trim().slice(0, 700));
  }

  const recentOlder = olderMessages
    .filter((m) => m.status === "complete" && m.content.trim().length > 0)
    .slice(-6);

  for (const msg of recentOlder) {
    if (containsSensitivePersonalInfo(msg.content)) continue;
    const speaker = msg.role === "user" ? "User" : "Character";
    const line = sanitizeUserText(msg.content).replace(/\n+/g, " ").slice(0, 140);
    if (line) {
      snippets.push(`${speaker}: ${line}`);
    }
  }

  return snippets.join(" | ").slice(0, 1600);
}
