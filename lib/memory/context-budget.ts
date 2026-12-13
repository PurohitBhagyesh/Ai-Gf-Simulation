import {
  CONTEXT_BUDGET_CHARS,
  MAX_MEMORIES_FOR_CONTEXT,
  MAX_RECENT_MESSAGES_FOR_CONTEXT,
} from "@/config/constants";
import type { Character, CharacterMemory, ChatMessage } from "@/types/domain";

export interface BudgetedContext {
  selectedMemories: Array<{
    content: string;
    category: CharacterMemory["category"];
  }>;
  recentHistory: Array<{
    role: "user" | "assistant";
    content: string;
  }>;
  rollingSummary?: string;
  estimatedChars: number;
}

function tokenizeKeywords(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((word) => word.length >= 3)
  );
}

function scoreMemoryRelevance(
  memory: CharacterMemory,
  queryKeywords: Set<string>
): number {
  let score = memory.category === "preference" || memory.category === "boundary" ? 2 : 1;
  if (queryKeywords.size === 0) return score;

  const memWords = tokenizeKeywords(memory.content);
  for (const kw of queryKeywords) {
    if (memWords.has(kw)) {
      score += 4;
    }
  }
  // Slight recency tie-breaker
  score += Math.min(1, (Date.now() - memory.updatedAt < 86_400_000 ? 0.5 : 0));
  return score;
}

/**
 * Selects a bounded subset of approved character memories, rolling summary,
 * and recent conversation messages within the configured character budget.
 */
export function buildBudgetedContext(params: {
  character: Character;
  memories: CharacterMemory[];
  messages: ChatMessage[];
  userMessage: string;
  budgetChars?: number;
}): BudgetedContext {
  const budget = params.budgetChars ?? CONTEXT_BUDGET_CHARS;
  let remaining = Math.max(1200, budget - params.userMessage.length);

  let rollingSummary: string | undefined;
  const selectedMemories: BudgetedContext["selectedMemories"] = [];

  if (params.character.memoryEnabled) {
    if (params.character.rollingSummary?.trim()) {
      const cappedSummary = params.character.rollingSummary.trim().slice(0, 1600);
      if (cappedSummary.length < remaining * 0.35) {
        rollingSummary = cappedSummary;
        remaining -= cappedSummary.length;
      }
    }

    const queryKeywords = tokenizeKeywords(params.userMessage);
    const eligibleMemories = params.memories
      .filter((m) => m.characterId === params.character.id && m.approved)
      .map((m) => ({ memory: m, score: scoreMemoryRelevance(m, queryKeywords) }))
      .sort((a, b) => b.score - a.score || b.memory.updatedAt - a.memory.updatedAt)
      .slice(0, MAX_MEMORIES_FOR_CONTEXT);

    const memoryBudget = Math.floor(budget * 0.25);
    let usedByMemory = 0;

    for (const { memory } of eligibleMemories) {
      const len = memory.content.length + 24;
      if (usedByMemory + len > memoryBudget || remaining - len < 800) {
        break;
      }
      selectedMemories.push({
        content: memory.content,
        category: memory.category,
      });
      usedByMemory += len;
      remaining -= len;
    }
  }

  const completed = params.messages.filter(
    (m) =>
      m.characterId === params.character.id &&
      m.status === "complete" &&
      m.content.trim().length > 0
  );

  const recentReversed: BudgetedContext["recentHistory"] = [];
  for (
    let i = completed.length - 1;
    i >= 0 && recentReversed.length < MAX_RECENT_MESSAGES_FOR_CONTEXT;
    i -= 1
  ) {
    const msg = completed[i];
    const cappedContent = msg.content.trim().slice(0, 2200);
    if (remaining - cappedContent.length < 0 && recentReversed.length >= 2) {
      break;
    }
    recentReversed.push({
      role: msg.role,
      content: cappedContent,
    });
    remaining -= cappedContent.length;
  }

  const recentHistory = recentReversed.reverse();
  const estimatedChars =
    params.userMessage.length +
    (rollingSummary?.length ?? 0) +
    selectedMemories.reduce((acc, m) => acc + m.content.length, 0) +
    recentHistory.reduce((acc, m) => acc + m.content.length, 0);

  return {
    selectedMemories,
    recentHistory,
    rollingSummary,
    estimatedChars,
  };
}
