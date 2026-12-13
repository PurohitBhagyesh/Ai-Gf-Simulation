import crypto from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";

export const SESSION_COOKIE_NAME = "aigf_anon_sid";

// Stable per-process fallback secret if SESSION_SECRET is omitted in local dev
const PROCESS_FALLBACK_SECRET = crypto.randomBytes(32).toString("hex");

function getSigningSecret(): string {
  return process.env.SESSION_SECRET?.trim() || PROCESS_FALLBACK_SECRET;
}

function signSessionId(sessionId: string): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(sessionId)
    .digest("hex");
}

function verifySignedCookie(cookieValue: string): string | null {
  const parts = cookieValue.split(".");
  if (parts.length !== 2) return null;
  const [sessionId, signature] = parts;
  if (!sessionId || !signature || !/^[a-f0-9-]{16,64}$/i.test(sessionId)) {
    return null;
  }
  const expected = signSessionId(sessionId);
  const sigBuf = Buffer.from(signature, "utf8");
  const expBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  return sessionId;
}

export interface ResolvedSession {
  sessionId: string;
  cookieValueToSet?: string;
  ipHash: string;
}

export function extractClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "127.0.0.1";
}

export function hashIdentifier(raw: string): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(raw)
    .digest("hex")
    .slice(0, 24);
}

export function resolveAnonymousSession(request: NextRequest): ResolvedSession {
  const existingCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const verifiedId = existingCookie ? verifySignedCookie(existingCookie) : null;
  const ipHash = hashIdentifier(extractClientIp(request));

  if (verifiedId) {
    return { sessionId: verifiedId, ipHash };
  }

  const freshId = crypto.randomUUID();
  const signed = `${freshId}.${signSessionId(freshId)}`;
  return {
    sessionId: freshId,
    cookieValueToSet: signed,
    ipHash,
  };
}

export function attachSessionCookie(
  response: NextResponse,
  cookieValue?: string
): void {
  if (!cookieValue) return;
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: cookieValue,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}

export function validateSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) {
    // Allow non-browser or same-origin calls lacking Origin header (e.g., curl / SSR)
    return true;
  }

  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const allowedOverride = process.env.ALLOWED_ORIGIN?.trim();

  try {
    const originUrl = new URL(origin);
    if (allowedOverride && origin === allowedOverride) {
      return true;
    }
    if (!host) return false;
    return originUrl.host === host;
  } catch {
    return false;
  }
}
