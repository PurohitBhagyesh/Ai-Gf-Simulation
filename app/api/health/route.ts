import { type NextRequest, NextResponse } from "next/server";
import { getGeminiConfigStatus } from "@/lib/ai/gemini";
import { getRateLimitConfig } from "@/lib/rate-limit/limiter";

export async function GET(_request: NextRequest) {
  void _request.headers;
  const gemini = getGeminiConfigStatus();
  const rateLimit = getRateLimitConfig();
  const redisConfigured = Boolean(
    process.env.RATE_LIMIT_REDIS_URL?.trim() &&
      process.env.RATE_LIMIT_REDIS_TOKEN?.trim()
  );

  return NextResponse.json(
    {
      status: "ok",
      geminiConfigured: gemini.configured,
      chatModel: gemini.chatModel,
      liveModel: gemini.liveModel,
      rateLimitStorage: redisConfigured ? "redis" : "memory",
      dailyMessageLimit: rateLimit.dailyMessageLimit,
      dailyVoiceMinutesLimit: Math.round(rateLimit.dailyVoiceLimitSeconds / 60),
    },
    {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    }
  );
}
