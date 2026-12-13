import { NextRequest, NextResponse } from "next/server";
import { REQUEST_TIMEOUT_MS, RESPONSE_LENGTH_CONFIG } from "@/config/constants";
import {
  classifyGeminiError,
  createGeminiServerClient,
  getGeminiConfigStatus,
} from "@/lib/ai/gemini";
import { buildCharacterSystemInstruction } from "@/lib/ai/prompts";
import {
  acquireConcurrentLock,
  consumeMessageQuota,
  getUsageQuota,
  releaseConcurrentLock,
} from "@/lib/rate-limit/limiter";
import {
  attachSessionCookie,
  resolveAnonymousSession,
  validateSameOrigin,
} from "@/lib/rate-limit/session";
import { sanitizeUserText } from "@/lib/security/sanitize";
import { chatRequestSchema } from "@/lib/validation/schemas";

const MAX_BODY_BYTES = 40_000;

function formatNdjsonLine(payload: Record<string, unknown>): Uint8Array {
  return new TextEncoder().encode(`${JSON.stringify(payload)}\n`);
}

export async function POST(request: NextRequest) {
  if (!validateSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const contentLength = Number.parseInt(
    request.headers.get("content-length") ?? "0",
    10
  );
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return NextResponse.json(
      { error: "Request payload exceeds maximum allowed size." },
      { status: 413 }
    );
  }

  const { sessionId, cookieValueToSet, ipHash } = resolveAnonymousSession(request);

  let rawBodyText: string;
  try {
    rawBodyText = await request.text();
  } catch {
    return NextResponse.json({ error: "Unable to read request body." }, { status: 400 });
  }

  if (rawBodyText.length > MAX_BODY_BYTES) {
    return NextResponse.json(
      { error: "Request payload exceeds maximum allowed size." },
      { status: 413 }
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawBodyText);
  } catch {
    return NextResponse.json({ error: "Malformed JSON payload." }, { status: 400 });
  }

  const validated = chatRequestSchema.safeParse(parsedJson);
  if (!validated.success) {
    const firstIssue = validated.error.issues[0]?.message ?? "Invalid chat request.";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  // Acquire concurrent request lock
  const locked = await acquireConcurrentLock(sessionId, 45);
  if (!locked) {
    const res = NextResponse.json(
      {
        error: "Another message is currently generating. Please wait a moment before sending again.",
        code: "CONCURRENT_REQUEST",
      },
      { status: 429 }
    );
    attachSessionCookie(res, cookieValueToSet);
    return res;
  }

  try {
    const { character, memories, history, userMessage } = validated.data;

    // Verify Gemini configuration before consuming user's daily quota
    const geminiStatus = getGeminiConfigStatus();
    if (!geminiStatus.configured) {
      await releaseConcurrentLock(sessionId);
      const quota = await getUsageQuota({ sessionId, ipHash });
      const res = NextResponse.json(
        {
          error:
            "Gemini API key is not configured on this server. Add GEMINI_API_KEY in your environment variables to enable AI responses.",
          code: "MISSING_API_KEY",
          quota,
        },
        { status: 503 }
      );
      attachSessionCookie(res, cookieValueToSet);
      return res;
    }

    const { allowed, quota } = await consumeMessageQuota({ sessionId, ipHash });
    if (!allowed) {
      await releaseConcurrentLock(sessionId);
      const res = NextResponse.json(
        {
          error: `Daily limit of ${quota.limit} AI messages reached. Your limit resets automatically at midnight UTC.`,
          code: "DAILY_LIMIT_REACHED",
          quota,
        },
        { status: 429 }
      );
      attachSessionCookie(res, cookieValueToSet);
      return res;
    }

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
    });

    const contents = [
      ...history.map((turn) => ({
        role: turn.role === "assistant" ? "model" : "user",
        parts: [{ text: sanitizeUserText(turn.content) }],
      })),
      {
        role: "user",
        parts: [{ text: sanitizeUserText(userMessage) }],
      },
    ];

    const maxOutputTokens =
      RESPONSE_LENGTH_CONFIG[character.responseLength].maxOutputTokens;

    const ai = createGeminiServerClient();
    const timeoutController = new AbortController();
    const timer = setTimeout(() => timeoutController.abort(), REQUEST_TIMEOUT_MS);

    const onClientAbort = () => timeoutController.abort();
    request.signal.addEventListener("abort", onClientAbort, { once: true });

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          controller.enqueue(formatNdjsonLine({ type: "quota", quota }));

          const responseStream = await ai.models.generateContentStream({
            model: geminiStatus.chatModel,
            contents,
            config: {
              systemInstruction,
              maxOutputTokens,
              temperature: 0.85,
              abortSignal: timeoutController.signal,
            },
          });

          let emittedAny = false;
          for await (const chunk of responseStream) {
            if (timeoutController.signal.aborted) {
              break;
            }
            const text = chunk.text ?? "";
            if (text) {
              emittedAny = true;
              controller.enqueue(formatNdjsonLine({ type: "delta", text }));
            }
          }

          if (!emittedAny && !timeoutController.signal.aborted) {
            controller.enqueue(
              formatNdjsonLine({
                type: "error",
                code: "INVALID_RESPONSE",
                error: "The model returned an empty response. Please try again.",
              })
            );
          } else {
            controller.enqueue(
              formatNdjsonLine({
                type: "done",
                aborted: timeoutController.signal.aborted,
              })
            );
          }
        } catch (err) {
          if (!request.signal.aborted) {
            const classified = classifyGeminiError(err, geminiStatus.chatModel);
            controller.enqueue(
              formatNdjsonLine({
                type: "error",
                code: classified.code,
                error: classified.message,
              })
            );
          }
        } finally {
          clearTimeout(timer);
          request.signal.removeEventListener("abort", onClientAbort);
          await releaseConcurrentLock(sessionId);
          controller.close();
        }
      },
      async cancel() {
        timeoutController.abort();
        clearTimeout(timer);
        request.signal.removeEventListener("abort", onClientAbort);
        await releaseConcurrentLock(sessionId);
      },
    });

    const response = new NextResponse(stream, {
      status: 200,
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-cache, no-store, must-revalidate",
        "X-Accel-Buffering": "no",
      },
    });
    attachSessionCookie(response, cookieValueToSet);
    return response;
  } catch (err) {
    await releaseConcurrentLock(sessionId);
    const classified = classifyGeminiError(err);
    const res = NextResponse.json(
      { error: classified.message, code: classified.code },
      { status: classified.statusCode }
    );
    attachSessionCookie(res, cookieValueToSet);
    return res;
  }
}
