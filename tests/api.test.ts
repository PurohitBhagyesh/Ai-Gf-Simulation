import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it } from "vitest";
import { POST as chatPost } from "@/app/api/chat/route";
import { GET as healthGet } from "@/app/api/health/route";
import { GET as usageGet } from "@/app/api/usage/route";
import { POST as voiceTokenPost } from "@/app/api/voice/token/route";
import { resetRateLimitMemoryForTests } from "@/lib/rate-limit/limiter";

describe("API Route Handlers", () => {
  beforeEach(() => {
    resetRateLimitMemoryForTests();
    delete process.env.GEMINI_API_KEY;
  });

  it("returns health status without exposing secrets", async () => {
    const req = new NextRequest("http://localhost:3000/api/health");
    const res = await healthGet(req);
    expect(res.status).toBe(200);
    const data = (await res.json()) as Record<string, unknown>;
    expect(data.status).toBe("ok");
    expect(data.geminiConfigured).toBe(false);
    expect(data).not.toHaveProperty("apiKey");
  });

  it("returns daily usage quota and sets signed anonymous session cookie", async () => {
    const req = new NextRequest("http://localhost:3000/api/usage");
    const res = await usageGet(req);
    expect(res.status).toBe(200);
    const data = (await res.json()) as { limit: number; remaining: number };
    expect(data.limit).toBe(20);
    expect(data.remaining).toBe(20);
    expect(res.cookies.get("aigf_anon_sid")?.value).toBeTruthy();
  });

  it("validates chat payloads and returns 503 when GEMINI_API_KEY is unset without consuming quota", async () => {
    const badReq = new NextRequest("http://localhost:3000/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ invalid: true }),
    });
    const badRes = await chatPost(badReq);
    expect(badRes.status).toBe(400);

    const validReq = new NextRequest("http://localhost:3000/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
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
        userMessage: "Hello Aria",
      }),
    });
    const missingKeyRes = await chatPost(validReq);
    expect(missingKeyRes.status).toBe(503);
    const errBody = (await missingKeyRes.json()) as {
      code: string;
      quota: { remaining: number };
    };
    expect(errBody.code).toBe("MISSING_API_KEY");
    expect(errBody.quota.remaining).toBe(20);
  });

  it("returns graceful fallback mode for voice token when GEMINI_API_KEY is unset", async () => {
    const req = new NextRequest("http://localhost:3000/api/voice/token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        character: {
          id: "c1",
          name: "Aria",
          partnerType: "girlfriend",
          personality: "caring",
          language: "English",
          conversationStyle: "warm",
          responseLength: "balanced",
          voicePreference: "soft",
          memoryEnabled: true,
        },
        memories: [],
      }),
    });
    const res = await voiceTokenPost(req);
    expect(res.status).toBe(200);
    const data = (await res.json()) as { mode: string };
    expect(data.mode).toBe("fallback");
  });
});
