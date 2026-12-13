"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { MAX_CHARACTERS } from "@/config/constants";
import { getDb } from "@/lib/database/db";
import type { Character, ChatMessage } from "@/types/domain";

export interface CharacterWithPreview {
  character: Character;
  lastMessage?: ChatMessage;
}

export function useCharacters() {
  const data = useLiveQuery(async () => {
    const db = getDb();
    const chars = await db.characters
      .orderBy("lastInteractionAt")
      .reverse()
      .toArray();

    const previews = await Promise.all(
      chars.map(async (character) => {
        const lastList = await db.messages
          .where("[characterId+createdAt]")
          .between([character.id, -Infinity], [character.id, Infinity])
          .reverse()
          .limit(1)
          .toArray();
        return {
          character,
          lastMessage: lastList[0],
        } satisfies CharacterWithPreview;
      })
    );

    return previews;
  }, []);

  const items = data ?? [];
  const count = items.length;
  const isLoaded = data !== undefined;
  const canCreateMore = count < MAX_CHARACTERS;

  return {
    items,
    characters: items.map((i) => i.character),
    count,
    maxCharacters: MAX_CHARACTERS,
    canCreateMore,
    isLoaded,
  };
}
