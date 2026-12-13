import { Redis } from "@upstash/redis";
import {
  DEFAULT_DAILY_MESSAGE_LIMIT,
  DEFAULT_DAILY_VOICE_MINUTES,
} from "@/config/constants";
import type { UsageQuotaInfo } from "@/types/domain";

export function getRateLimitConfig() {
  const rawMsgLimit = Number.parseInt(process.env.DAILY_MESSAGE_LIMIT ?? "", 10);
  const rawVoiceMins = Number.parseInt(
    process.env.DAILY_VOICE_MINUTES_LIMIT ?? "",
    10
  );

  const dailyMessageLimit =
    Number.isFinite(rawMsgLimit) && rawMsgLimit > 0
      ? rawMsgLimit
      : DEFAULT_DAILY_MESSAGE_LIMIT;
  const dailyVoiceLimitSeconds =
    (Number.isFinite(rawVoiceMins) && rawVoiceMins > 0
      ? rawVoiceMins
      : DEFAULT_DAILY_VOICE_MINUTES) * 60;

  return {
    dailyMessageLimit,
    dailyVoiceLimitSeconds,
  };
}

export function getUtcDateWindow(nowMs = Date.now()): {
  dateKey: string;
  resetAt: number;
  ttlSeconds: number;
} {
  const d = new Date(nowMs);
  const dateKey = d.toISOString().slice(0, 10);
  const resetAt = Date.UTC(
    d.getUTCFullYear(),
    d.getUTCMonth(),
    d.getUTCDate() + 1,
    0,
    0,
    0,
    0
  );
  const ttlSeconds = Math.max(60, Math.ceil((resetAt - nowMs) / 1000));
  return { dateKey, resetAt, ttlSeconds };
}

interface MemoryStore {
  counters: Map<string, { value: number; expiresAt: number }>;
  locks: Map<string, number>;
}

const globalForRateLimit = globalThis as unknown as {
  __aigfRateLimitMemory?: MemoryStore;
};

function getMemoryStore(): MemoryStore {
  if (!globalForRateLimit.__aigfRateLimitMemory) {
    globalForRateLimit.__aigfRateLimitMemory = {
      counters: new Map(),
      locks: new Map(),
    };
  }
  return globalForRateLimit.__aigfRateLimitMemory;
}

let cachedRedisClient: Redis | null | undefined;

function getRedisClient(): Redis | null {
  if (cachedRedisClient !== undefined) {
    return cachedRedisClient;
  }
  const url = process.env.RATE_LIMIT_REDIS_URL?.trim();
  const token = process.env.RATE_LIMIT_REDIS_TOKEN?.trim();
  if (!url || !token) {
    cachedRedisClient = null;
    return null;
  }
  cachedRedisClient = new Redis({ url, token });
  return cachedRedisClient;
}

export function resetRateLimitMemoryForTests(): void {
  globalForRateLimit.__aigfRateLimitMemory = {
    counters: new Map(),
    locks: new Map(),
  };
}

async function getCounter(key: string): Promise<number> {
  const redis = getRedisClient();
  if (redis) {
    const val = await redis.get<number>(key);
    return typeof val === "number" && Number.isFinite(val) ? val : 0;
  }

  const store = getMemoryStore();
  const entry = store.counters.get(key);
  if (!entry) return 0;
  if (Date.now() > entry.expiresAt) {
    store.counters.delete(key);
    return 0;
  }
  return entry.value;
}

async function atomicIncrementWithinLimit(
  keys: string[],
  incrementBy: number,
  limit: number,
  ttlSeconds: number
): Promise<{ allowed: boolean; maxCount: number }> {
  const redis = getRedisClient();

  if (redis) {
    // Atomic increment using Lua script in Redis so concurrent requests cannot race past the limit
    const script = `
      local inc = tonumber(ARGV[1])
      local limit = tonumber(ARGV[2])
      local ttl = tonumber(ARGV[3])
      local maxAfter = 0
      for i = 1, #KEYS do
        local curr = tonumber(redis.call("GET", KEYS[i]) or "0")
        if curr + inc > limit then
          return {0, curr}
        end
        if curr + inc > maxAfter then
          maxAfter = curr + inc
        end
      end
      for i = 1, #KEYS do
        local nextVal = redis.call("INCRBY", KEYS[i], inc)
        if nextVal == inc then
          redis.call("EXPIRE", KEYS[i], ttl)
        end
      end
      return {1, maxAfter}
    `;
    const result = (await redis.eval(
      script,
      keys,
      [String(incrementBy), String(limit), String(ttlSeconds)]
    )) as [number, number];
    return {
      allowed: result[0] === 1,
      maxCount: Number(result[1] ?? 0),
    };
  }

  const store = getMemoryStore();
  const now = Date.now();
  let maxCurrent = 0;

  for (const key of keys) {
    const existing = store.counters.get(key);
    const val = existing && existing.expiresAt > now ? existing.value : 0;
    if (val + incrementBy > limit) {
      return { allowed: false, maxCount: val };
    }
    if (val + incrementBy > maxCurrent) {
      maxCurrent = val + incrementBy;
    }
  }

  const expiresAt = now + ttlSeconds * 1000;
  for (const key of keys) {
    const existing = store.counters.get(key);
    const val = existing && existing.expiresAt > now ? existing.value : 0;
    store.counters.set(key, { value: val + incrementBy, expiresAt });
  }

  return { allowed: true, maxCount: maxCurrent };
}

export async function getUsageQuota(params: {
  sessionId: string;
  ipHash: string;
  nowMs?: number;
}): Promise<UsageQuotaInfo> {
  const { dailyMessageLimit, dailyVoiceLimitSeconds } = getRateLimitConfig();
  const { dateKey, resetAt } = getUtcDateWindow(params.nowMs);
  const redis = getRedisClient();

  const msgSidKey = `aigf:msg:sid:${dateKey}:${params.sessionId}`;
  const msgIpKey = `aigf:msg:ip:${dateKey}:${params.ipHash}`;
  const voiceSidKey = `aigf:voice:sid:${dateKey}:${params.sessionId}`;
  const voiceIpKey = `aigf:voice:ip:${dateKey}:${params.ipHash}`;

  const [msgSid, msgIp, voiceSid, voiceIp] = await Promise.all([
    getCounter(msgSidKey),
    getCounter(msgIpKey),
    getCounter(voiceSidKey),
    getCounter(voiceIpKey),
  ]);

  const used = Math.max(msgSid, msgIp);
  const voiceUsedSeconds = Math.max(voiceSid, voiceIp);

  return {
    limit: dailyMessageLimit,
    used,
    remaining: Math.max(0, dailyMessageLimit - used),
    resetAt,
    voiceLimitSeconds: dailyVoiceLimitSeconds,
    voiceUsedSeconds,
    voiceRemainingSeconds: Math.max(0, dailyVoiceLimitSeconds - voiceUsedSeconds),
    storageMode: redis ? "redis" : "memory",
  };
}

export async function consumeMessageQuota(params: {
  sessionId: string;
  ipHash: string;
  nowMs?: number;
}): Promise<{ allowed: boolean; quota: UsageQuotaInfo }> {
  const { dailyMessageLimit } = getRateLimitConfig();
  const { dateKey, ttlSeconds } = getUtcDateWindow(params.nowMs);
  const msgSidKey = `aigf:msg:sid:${dateKey}:${params.sessionId}`;
  const msgIpKey = `aigf:msg:ip:${dateKey}:${params.ipHash}`;

  const { allowed } = await atomicIncrementWithinLimit(
    [msgSidKey, msgIpKey],
    1,
    dailyMessageLimit,
    ttlSeconds
  );

  const quota = await getUsageQuota(params);
  return { allowed, quota };
}

export async function consumeVoiceSeconds(params: {
  sessionId: string;
  ipHash: string;
  seconds: number;
  nowMs?: number;
}): Promise<{ allowed: boolean; quota: UsageQuotaInfo }> {
  const { dailyVoiceLimitSeconds } = getRateLimitConfig();
  const { dateKey, ttlSeconds } = getUtcDateWindow(params.nowMs);
  const voiceSidKey = `aigf:voice:sid:${dateKey}:${params.sessionId}`;
  const voiceIpKey = `aigf:voice:ip:${dateKey}:${params.ipHash}`;

  const { allowed } = await atomicIncrementWithinLimit(
    [voiceSidKey, voiceIpKey],
    Math.max(1, Math.round(params.seconds)),
    dailyVoiceLimitSeconds,
    ttlSeconds
  );

  const quota = await getUsageQuota(params);
  return { allowed, quota };
}

export async function acquireConcurrentLock(
  sessionId: string,
  ttlSeconds = 45
): Promise<boolean> {
  const lockKey = `aigf:lock:${sessionId}`;
  const redis = getRedisClient();

  if (redis) {
    const ok = await redis.set(lockKey, "1", { nx: true, ex: ttlSeconds });
    return ok === "OK";
  }

  const store = getMemoryStore();
  const now = Date.now();
  const existing = store.locks.get(lockKey);
  if (existing && existing > now) {
    return false;
  }
  store.locks.set(lockKey, now + ttlSeconds * 1000);
  return true;
}

export async function releaseConcurrentLock(sessionId: string): Promise<void> {
  const lockKey = `aigf:lock:${sessionId}`;
  const redis = getRedisClient();
  if (redis) {
    await redis.del(lockKey).catch(() => undefined);
    return;
  }
  getMemoryStore().locks.delete(lockKey);
}
