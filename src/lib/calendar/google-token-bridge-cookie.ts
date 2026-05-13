/**
 * @fileoverview Short-lived httpOnly cookie carrying Google access token after OAuth
 * when Supabase SSR cookies omit `provider_token` for API routes.
 */

import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { getServerEnv } from "@/lib/env/server";

export const GOOGLE_CALENDAR_BRIDGE_COOKIE = "ts_gcal_br";

function getBridgeSecret(): string | null {
  try {
    const env = getServerEnv();
    if (env.SUPABASE_JWT_SECRET && env.SUPABASE_JWT_SECRET.length >= 32) {
      return env.SUPABASE_JWT_SECRET;
    }
    if (env.HMAC_SECRET && env.HMAC_SECRET.length >= 32) {
      return env.HMAC_SECRET;
    }
  } catch {
    return null;
  }
  return null;
}

/** Build signed cookie value: base64url(payload).base64url(hmac). */
export function sealGoogleCalendarBridgePayload(
  userId: string,
  accessToken: string
): string | null {
  const secret = getBridgeSecret();
  if (!secret || !accessToken || !userId) {
    return null;
  }
  const exp = Math.floor(Date.now() / 1000) + 55 * 60;
  const payload = JSON.stringify({ exp, t: accessToken, uid: userId, v: 1 });
  const payloadB64 = Buffer.from(payload, "utf8").toString("base64url");
  const sig = createHmac("sha256", secret).update(payloadB64).digest("base64url");
  return `${payloadB64}.${sig}`;
}

export function unsealGoogleCalendarBridgePayload(
  sealed: string | undefined,
  expectedUserId: string
): string | null {
  if (!sealed?.trim()) {
    return null;
  }
  const secret = getBridgeSecret();
  if (!secret) {
    return null;
  }
  const parts = sealed.split(".");
  if (parts.length !== 2) {
    return null;
  }
  const [payloadB64, sig] = parts;
  if (!payloadB64 || !sig) {
    return null;
  }
  const expectedSig = createHmac("sha256", secret)
    .update(payloadB64)
    .digest("base64url");
  try {
    const a = Buffer.from(sig, "base64url");
    const b = Buffer.from(expectedSig, "base64url");
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      return null;
    }
  } catch {
    return null;
  }
  let parsed: { v: number; exp: number; t: string; uid: string };
  try {
    parsed = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as typeof parsed;
  } catch {
    return null;
  }
  if (
    parsed.v !== 1 ||
    parsed.uid !== expectedUserId ||
    typeof parsed.t !== "string" ||
    parsed.t.length < 1
  ) {
    return null;
  }
  if (parsed.exp < Math.floor(Date.now() / 1000)) {
    return null;
  }
  return parsed.t;
}
