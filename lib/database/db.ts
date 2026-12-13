import Dexie, { type Table } from "dexie";
import type {
  AppSettings,
  Character,
  CharacterMemory,
  ChatMessage,
  UsageMetaRecord,
  WizardDraft,
} from "@/types/domain";

export const DB_NAME = "ai-gf-simulation-db";
export const DB_VERSION = 1;

export class SimulationDatabase extends Dexie {
  characters!: Table<Character, string>;
  messages!: Table<ChatMessage, string>;
  memories!: Table<CharacterMemory, string>;
  settings!: Table<AppSettings, string>;
  drafts!: Table<WizardDraft, string>;
  usageMeta!: Table<UsageMetaRecord, string>;

  constructor(name: string = DB_NAME) {
    super(name);

    this.version(1).stores({
      characters: "id, createdAt, lastInteractionAt, name",
      messages: "id, characterId, createdAt, [characterId+createdAt]",
      memories: "id, characterId, category, approved, createdAt, [characterId+createdAt]",
      settings: "id",
      drafts: "id, updatedAt",
      usageMeta: "id, dateKey",
    });
  }
}

let dbInstance: SimulationDatabase | null = null;

export function getDb(): SimulationDatabase {
  if (!dbInstance) {
    dbInstance = new SimulationDatabase();
  }
  return dbInstance;
}

export function resetDbInstanceForTests(customName?: string): SimulationDatabase {
  if (dbInstance) {
    dbInstance.close();
  }
  dbInstance = new SimulationDatabase(customName ?? DB_NAME);
  return dbInstance;
}
