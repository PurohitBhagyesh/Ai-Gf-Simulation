import { NextRequest, NextResponse } from "next/server";
import { consumeVoiceSeconds } from "@/lib/rate-limit/limiter";
import {
  attachSessionCookie,
  resolveAnonymousSession,
  validateSameOrigin,
} from "@/lib/rate-limit/session";
import { voiceSessionReportSchema } from "@/lib/validation/schemas";

export async function POST(request: NextRequest) {
  if (!validateSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const { sessionId, cookieValueToSet, ipHash } = resolveAnonymousSession(request);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Malformed JSON body." }, { status: 400 });
  }

  const parsed = voiceSessionReportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid voice duration report." },
      { status: 400 }
    );
  }

  const { allowed, quota } = await consumeVoiceSeconds({
    sessionId,
    ipHash,
    seconds: parsed.data.secondsElapsed,
  });

  const response = NextResponse.json(
    { allowed, quota },
    {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    }
  );
  attachSessionCookie(response, cookieValueToSet);
  return response;
}
