import { NextRequest, NextResponse } from "next/server";
import { getUsageQuota } from "@/lib/rate-limit/limiter";
import { attachSessionCookie, resolveAnonymousSession } from "@/lib/rate-limit/session";

export async function GET(request: NextRequest) {
  try {
    const { sessionId, cookieValueToSet, ipHash } = resolveAnonymousSession(request);
    const quota = await getUsageQuota({ sessionId, ipHash });
    const response = NextResponse.json(quota, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    });
    attachSessionCookie(response, cookieValueToSet);
    return response;
  } catch {
    return NextResponse.json(
      { error: "Unable to read daily usage quota." },
      { status: 500 }
    );
  }
}
