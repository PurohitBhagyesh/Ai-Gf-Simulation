import { beforeEach, describe, expect, it } from "vitest";
import {
  acquireConcurrentLock,
  consumeMessageQuota,
  consumeVoiceSeconds,
  getUsageQuota,
  getUtcDateWindow,
  releaseConcurrentLock,
  resetRateLimitMemoryForTests,
} from "@/lib/rate-limit/limiter";

describe("Server-side Rate Limiter", () => {
  beforeEach(() => {
    resetRateLimitMemoryForTests();
  });

  it("enforces 20 daily messages across session and IP hashes", async () => {
    const ipHash = "ip-hash-1";
    for (let i = 0; i < 20; i += 1) {
      const res = await consumeMessageQuota({ sessionId: "sid-1", ipHash });
      expect(res.allowed).toBe(true);
      expect(res.quota.remaining).toBe(19 - i);
    }

    // 21st request fails even if user clears cookies and gets a brand-new sessionId
    const blocked = await consumeMessageQuota({ sessionId: "sid-new", ipHash });
    expect(blocked.allowed).toBe(false);
    expect(blocked.quota.remaining).toBe(0);
  });

  it("protects against concurrent duplicate requests", async () => {
    expect(await acquireConcurrentLock("sid-lock")).toBe(true);
    expect(await acquireConcurrentLock("sid-lock")).toBe(false);
    await releaseConcurrentLock("sid-lock");
    expect(await acquireConcurrentLock("sid-lock")).toBe(true);
  });

  it("tracks voice allowance seconds and UTC reset window", async () => {
    const res = await consumeVoiceSeconds({
      sessionId: "sid-v",
      ipHash: "ip-v",
      seconds: 120,
    });
    expect(res.allowed).toBe(true);
    const usage = await getUsageQuota({ sessionId: "sid-v", ipHash: "ip-v" });
    expect(usage.voiceUsedSeconds).toBe(120);

    const win = getUtcDateWindow(Date.UTC(2026, 11, 13, 18, 0, 0));
    expect(win.dateKey).toBe("2026-12-13");
    expect(win.resetAt).toBe(Date.UTC(2026, 11, 14, 0, 0, 0));
  });
});
