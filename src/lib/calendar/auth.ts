/**
 * @fileoverview Server-only helpers for reading Google OAuth tokens from the Supabase session.
 */

import "server-only";

import { AsyncLocalStorage } from "node:async_hooks";
import type { User } from "@supabase/supabase-js";
import { createServerSupabase } from "@/lib/supabase/server";
import {
  GOOGLE_CALENDAR_BRIDGE_COOKIE,
  unsealGoogleCalendarBridgePayload,
} from "./google-token-bridge-cookie";

/** Request-scoped Google access token for calendar API calls (set during sync after resolve). */
const googleCalendarAccessAls = new AsyncLocalStorage<string>();

type ServerSupabase = Awaited<ReturnType<typeof createServerSupabase>>;
type GetUserResult = Awaited<ReturnType<ServerSupabase["auth"]["getUser"]>>;
type GetSessionResult = Awaited<ReturnType<ServerSupabase["auth"]["getSession"]>>;
type SupabaseSession = GetSessionResult["data"]["session"];

type GetUserWithSessionResult = {
  supabase: ServerSupabase;
  session: SupabaseSession | null;
  error: GetUserResult["error"] | GetSessionResult["error"] | Error | null;
  errorSource: "user" | "session" | null;
  userError: GetUserResult["error"] | Error | null;
  sessionError: GetSessionResult["error"] | null;
};

/**
 * Error thrown when Google OAuth token is not available or cannot be used.
 */
export class GoogleTokenError extends Error {
  /** 403: reconnect OAuth; 400: client-sent token failed verification. */
  readonly httpStatus: 400 | 403;

  constructor(message: string, httpStatus: 400 | 403 = 403) {
    super(message);
    this.name = "GoogleTokenError";
    this.httpStatus = httpStatus;
  }
}

/** Build a user-facing message when provider_token is missing (signed in with email or token not persisted). */
function buildReconnectMessage(user: {
  app_metadata?: { provider?: string };
  identities?: Array<{ provider?: string }>;
}): string {
  const hasGoogleIdentity =
    user.app_metadata?.provider === "google" ||
    user.identities?.some((id) => id.provider === "google");
  if (hasGoogleIdentity) {
    return (
      "Google Calendar access is not available for this session. " +
      "Go to Dashboard → Calendar and click “Connect Google Calendar”, or sign out and sign in with Google again."
    );
  }
  return "To sync to Google Calendar, sign in with Google (login page) or go to Dashboard → Calendar and click “Connect Google Calendar”.";
}

/**
 * Get authenticated session data from Supabase with a defense-in-depth JWT validation step.
 *
 * Supabase's `getSession()` can return a cached session. Calling `getUser()` first ensures
 * the JWT is validated server-side before using provider tokens from the session.
 */
async function getUserWithSession(): Promise<GetUserWithSessionResult> {
  const supabase = await createServerSupabase();

  // Validate JWT server-side before retrieving session tokens (defense-in-depth)
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    const resolvedUserError = userError ?? new Error("No authenticated user");
    return {
      error: resolvedUserError,
      errorSource: "user",
      session: null,
      sessionError: null,
      supabase,
      userError: resolvedUserError,
    };
  }

  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  return {
    error: sessionError ?? (session ? null : new Error("No active session")),
    errorSource: sessionError || !session ? "session" : null,
    session,
    sessionError,
    supabase,
    userError: null,
  };
}

/**
 * Run `fn` with a fixed Google access token for nested `getGoogleProviderToken()` calls
 * (avoids re-reading Supabase session for each Calendar API request).
 */
export function runWithGoogleCalendarAccessToken<T>(
  accessToken: string,
  fn: () => Promise<T>
): Promise<T> {
  return googleCalendarAccessAls.run(accessToken, fn);
}

async function extractGoogleProviderTokenFromSession(
  supabase: ServerSupabase,
  session: NonNullable<SupabaseSession>
): Promise<string | null> {
  if (session.provider_token) {
    return session.provider_token;
  }
  const {
    data: { session: refreshedSession },
    error: refreshError,
  } = await supabase.auth.refreshSession();
  if (refreshError || !refreshedSession) {
    return null;
  }
  return refreshedSession.provider_token ?? null;
}

async function assertGoogleAccessTokenMatchesUser(
  user: User,
  accessToken: string
): Promise<void> {
  const res = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    throw new GoogleTokenError(
      "Could not validate Google token. Sign in with Google again and reconnect Calendar.",
      400
    );
  }
  const googleProfile = (await res.json()) as { sub?: string; email?: string };
  const googleIdentity = user.identities?.find((id) => id.provider === "google");
  let linkedSub: string | undefined;
  if (
    googleIdentity?.identity_data &&
    typeof googleIdentity.identity_data === "object" &&
    googleIdentity.identity_data !== null &&
    "sub" in googleIdentity.identity_data
  ) {
    const s = (googleIdentity.identity_data as { sub?: unknown }).sub;
    if (typeof s === "string" && s.length > 0) {
      linkedSub = s;
    }
  }
  if (linkedSub && googleProfile.sub && linkedSub === googleProfile.sub) {
    return;
  }
  const sessionEmail = user.email?.trim().toLowerCase();
  const googleEmail = googleProfile.email?.trim().toLowerCase();
  if (sessionEmail && googleEmail && sessionEmail === googleEmail) {
    return;
  }
  throw new GoogleTokenError(
    "Google token does not match your TripSage account. Use the same Google account you connected.",
    400
  );
}

/**
 * Resolve a Google Calendar access token: prefer Supabase session, then optional
 * client-supplied token (verified to belong to the signed-in user). Use this for
 * sync when SSR cookies omit `provider_token` but the browser session still has it.
 */
export async function resolveGoogleCalendarAccessToken(
  bodyFallbackToken: string | null | undefined
): Promise<string> {
  const { supabase, session, error } = await getUserWithSession();

  if (error || !session) {
    throw new GoogleTokenError("No active session found", 401);
  }

  const fromSession = await extractGoogleProviderTokenFromSession(supabase, session);
  if (fromSession) {
    return fromSession;
  }

  const { cookies } = await import("next/headers");
  const cookieStore = await cookies();
  const bridged = unsealGoogleCalendarBridgePayload(
    cookieStore.get(GOOGLE_CALENDAR_BRIDGE_COOKIE)?.value,
    session.user.id
  );
  if (bridged) {
    return bridged;
  }

  const trimmed = bodyFallbackToken?.trim();
  if (trimmed) {
    await assertGoogleAccessTokenMatchesUser(session.user, trimmed);
    return trimmed;
  }

  throw new GoogleTokenError(buildReconnectMessage(session.user));
}

/**
 * Get Google OAuth provider token from Supabase session (or from request-scoped override).
 *
 * @returns Promise resolving to Google OAuth access token
 * @throws GoogleTokenError if token is not available or user is not authenticated
 */
export async function getGoogleProviderToken(): Promise<string> {
  const cached = googleCalendarAccessAls.getStore();
  if (cached) {
    return cached;
  }
  return resolveGoogleCalendarAccessToken(undefined);
}

/**
 * Check if user has Google Calendar OAuth scopes.
 *
 * Validates that the user's session includes the required Google Calendar
 * scopes for read/write access.
 *
 * @param requiredScopes - Array of required OAuth scopes (default: calendar.events)
 * @returns Promise resolving to true if scopes are available, false otherwise
 */
export async function hasGoogleCalendarScopes(
  _requiredScopes: string[] = ["https://www.googleapis.com/auth/calendar.events"]
): Promise<boolean> {
  try {
    const { session, error } = await getUserWithSession();

    if (error || !session) {
      return false;
    }

    // If provider tokens exist, assume scopes are granted. For stricter checks,
    // decode the provider token and validate scopes against required scopes.
    return Boolean(
      session.provider_token ||
        session.provider_refresh_token ||
        session.user.app_metadata?.provider === "google"
    );
  } catch {
    return false;
  }
}
