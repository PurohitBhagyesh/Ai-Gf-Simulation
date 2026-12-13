import { Modality } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";
import { VOICE_PRESETS } from "@/config/constants";
import {
  classifyGeminiError,
  createGeminiServerClient,
  getGeminiConfigStatus,
} from "@/lib/ai/gemini";
import { buildCharacterSystemInstruction } from "@/lib/ai/prompts";
import { getUsageQuota } from "@/lib/rate-limit/limiter";
import {
  attachSessionCookie,
  resolveAnonymousSession,
  validateSameOrigin,
} from "@/lib/rate-limit/session";
import { voiceTokenRequestSchema } from "@/lib/validation/schemas";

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

  const parsed = voiceTokenRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid voice session request." },
      { status: 400 }
    );
  }

  const quota = await getUsageQuota({ sessionId, ipHash });
  if (quota.voiceRemainingSeconds <= 0) {
    const res = NextResponse.json(
      {
        error: "Daily voice conversation allowance reached. Resets at midnight UTC.",
        code: "VOICE_LIMIT_REACHED",
        quota,
      },
      { status: 429 }
    );
    attachSessionCookie(res, cookieValueToSet);
    return res;
  }

  const geminiStatus = getGeminiConfigStatus();
  if (!geminiStatus.configured) {
    const res = NextResponse.json(
      {
        mode: "fallback",
        reason: "Gemini API key is not configured; browser voice fallback is ready.",
        quota,
      },
      { status: 200 }
    );
    attachSessionCookie(res, cookieValueToSet);
    return res;
  }

  const { character, memories } = parsed.data;
  const preset =
    VOICE_PRESETS.find((v) => v.id === character.voicePreference) ?? VOICE_PRESETS[4];
  const systemInstruction = buildCharacterSystemInstruction({
    name: character.name,
    partnerType: character.partnerType,
    personality: character.personality,
    customPersonality: character.customPersonality,
    language: character.language,
    conversationStyle: character.conversationStyle,
    responseLength: character.responseLength,
    memoryEnabled: character.memoryEnabled,
    rollingSummary: character.rollingSummary,
    memories,
    voiceMode: true,
  });

  try {
    // Ephemeral tokens require v1alpha in @google/genai
    const ai = createGeminiServerClient("v1alpha");
    const now = Date.now();
    const expireTime = new Date(
      now + Math.min(quota.voiceRemainingSeconds, 900) * 1000
    ).toISOString();
    const newSessionExpireTime = new Date(now + 90_000).toISOString();

    const token = await ai.authTokens.create({
      config: {
        uses: 1,
        expireTime,
        newSessionExpireTime,
        liveConnectConstraints: {
          model: geminiStatus.liveModel,
          config: {
            responseModalities: [Modality.AUDIO],
            systemInstruction,
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: preset.geminiVoiceName,
                },
              },
            },
            inputAudioTranscription: {},
            outputAudioTranscription: {},
          },
        },
      },
    });

    if (!token.name) {
      throw new Error("Ephemeral token response did not contain a token name.");
    }

    const res = NextResponse.json(
      {
        mode: "gemini-live",
        token: token.name,
        model: geminiStatus.liveModel,
        voiceName: preset.geminiVoiceName,
        maxDurationSeconds: Math.min(quota.voiceRemainingSeconds, 600),
        quota,
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
    attachSessionCookie(res, cookieValueToSet);
    return res;
  } catch (err) {
    const classified = classifyGeminiError(err, geminiStatus.liveModel);
    const res = NextResponse.json(
      {
        mode: "fallback",
        reason: classified.message,
        code: classified.code,
        quota,
      },
      { status: 200 }
    );
    attachSessionCookie(res, cookieValueToSet);
    return res;
  }
}
