import { GoogleGenAI } from "@google/genai";

export const DEFAULT_CHAT_MODEL = "gemini-4-hydrogen";
export const DEFAULT_LIVE_MODEL = "gemini-4-live";

export function getGeminiConfigStatus() {
  const apiKey = process.env.GEMINI_API_KEY?.trim() ?? "";
  const chatModel = process.env.GEMINI_MODEL?.trim() || DEFAULT_CHAT_MODEL;
  const liveModel = process.env.GEMINI_LIVE_MODEL?.trim() || DEFAULT_LIVE_MODEL;

  return {
    configured: apiKey.length > 0,
    chatModel,
    liveModel,
  };
}

export function createGeminiServerClient(apiVersion?: "v1alpha" | "v1beta"): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new GeminiServiceError(
      "MISSING_API_KEY",
      "Gemini API key is not configured on the server. Add GEMINI_API_KEY to your environment variables.",
      503
    );
  }

  return new GoogleGenAI({
    apiKey,
    ...(apiVersion ? { httpOptions: { apiVersion } } : {}),
  });
}

export type GeminiErrorCode =
  | "MISSING_API_KEY"
  | "INVALID_API_KEY"
  | "MODEL_UNAVAILABLE"
  | "QUOTA_EXCEEDED"
  | "TIMEOUT"
  | "NETWORK_ERROR"
  | "SAFETY_BLOCKED"
  | "INVALID_RESPONSE"
  | "UNKNOWN";

export class GeminiServiceError extends Error {
  readonly code: GeminiErrorCode;
  readonly statusCode: number;

  constructor(code: GeminiErrorCode, message: string, statusCode = 500) {
    super(message);
    this.name = "GeminiServiceError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

export function classifyGeminiError(
  error: unknown,
  modelName?: string
): GeminiServiceError {
  if (error instanceof GeminiServiceError) {
    return error;
  }

  const rawMessage =
    error instanceof Error ? error.message : typeof error === "string" ? error : "Unknown error";
  const msg = rawMessage.toLowerCase();

  if (
    error instanceof Error &&
    (error.name === "AbortError" || msg.includes("timeout") || msg.includes("timed out"))
  ) {
    return new GeminiServiceError(
      "TIMEOUT",
      "The response took too long and timed out. Please try again.",
      504
    );
  }

  if (
    msg.includes("api_key_invalid") ||
    msg.includes("api key not valid") ||
    msg.includes("invalid api key") ||
    msg.includes("401") ||
    msg.includes("403")
  ) {
    return new GeminiServiceError(
      "INVALID_API_KEY",
      "The configured Gemini API key was rejected. Check GEMINI_API_KEY on the server.",
      502
    );
  }

  if (
    msg.includes("429") ||
    msg.includes("quota") ||
    msg.includes("resource_exhausted") ||
    msg.includes("rate limit")
  ) {
    return new GeminiServiceError(
      "QUOTA_EXCEEDED",
      "The upstream AI provider quota is temporarily exhausted. Please try again later.",
      429
    );
  }

  if (
    msg.includes("not found") ||
    msg.includes("not supported") ||
    msg.includes("deprecated") ||
    (msg.includes("model") && msg.includes("404"))
  ) {
    const modelLabel = modelName ? ` ("${modelName}")` : "";
    return new GeminiServiceError(
      "MODEL_UNAVAILABLE",
      `The configured Gemini model${modelLabel} is unavailable. Update GEMINI_MODEL or GEMINI_LIVE_MODEL in your environment (e.g. gemini-4-hydrogen / gemini-4-live).`,
      502
    );
  }

  if (msg.includes("safety") || msg.includes("blocked")) {
    return new GeminiServiceError(
      "SAFETY_BLOCKED",
      "That message could not be answered under safety guidelines. Try rephrasing respectfully.",
      400
    );
  }

  if (
    msg.includes("fetch failed") ||
    msg.includes("econnrefused") ||
    msg.includes("enotfound") ||
    msg.includes("network")
  ) {
    return new GeminiServiceError(
      "NETWORK_ERROR",
      "Could not reach the Gemini service due to a network error. Please try again.",
      503
    );
  }

  return new GeminiServiceError(
    "UNKNOWN",
    "Something went wrong while generating a response. Please try again.",
    500
  );
}
