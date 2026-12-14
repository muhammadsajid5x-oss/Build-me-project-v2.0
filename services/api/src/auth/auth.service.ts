import { createClient } from "@supabase/supabase-js";
import { logger } from "@build-me/utils/logging";
import type { AuthenticatedUser } from "./auth.types.js";
import { ApiError, API_ERROR_CODES } from "../validators/index.js";

let supabase: ReturnType<typeof createClient> | undefined;

type AuthFailureClassification =
  | "configuration"
  | "supabase-auth"
  | "supabase-network";

function isAuthRetryableFetchError(
  error: unknown,
): error is { name: "AuthRetryableFetchError" } {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    error.name === "AuthRetryableFetchError"
  );
}

function getErrorProperty(error: unknown, property: string): unknown {
  if (
    typeof error !== "object" ||
    error === null ||
    !(property in error)
  ) {
    return undefined;
  }

  return Reflect.get(error, property);
}

function sanitizeDiagnosticMessage(
  message: string,
  sensitiveValues: string[],
): string {
  let sanitized = message.trim();

  for (const value of sensitiveValues) {
    if (value) {
      sanitized = sanitized.split(value).join("[REDACTED]");
    }
  }

  return sanitized
    .replace(/\bBearer\s+[^\s,;]+/gi, "Bearer [REDACTED]")
    .replace(
      /\b(access[_-]?token|refresh[_-]?token|api[_-]?key|password|authorization|cookie|set-cookie|secret|supabase_(?:anon_)?key|supabase_url|vite_supabase_anon_key)\s*[:=]\s*(?:"[^"]*"|'[^']*'|[^\s,;&]+)/gi,
      "$1=[REDACTED]",
    )
    .replace(/\beyJ[A-Za-z0-9_-]*\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, "[REDACTED_TOKEN]")
    .replace(/\bsb_(?:publishable|secret)_[A-Za-z0-9_-]+/gi, "[REDACTED_API_KEY]")
    .replace(/\b[A-Za-z0-9_-]{40,}\b/g, "[REDACTED_VALUE]")
    .slice(0, 300);
}

function getSensitiveAuthValues(email: string, password: string): string[] {
  const values = [
    email,
    password,
    process.env.SUPABASE_URL,
    process.env.SUPABASE_ANON_KEY,
    process.env.VITE_SUPABASE_ANON_KEY,
    process.env.SUPABASE_KEY,
    process.env.SUPABASE_PUBLISHABLE_KEY,
    process.env.SUPABASE_SECRET_KEY,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    process.env.SUPABASE_JWT_SECRET,
  ];

  return values.filter(
    (value): value is string => typeof value === "string" && value.length > 0,
  );
}

function isSupabaseNetworkFailure(error: unknown): boolean {
  if (isAuthRetryableFetchError(error)) {
    return true;
  }

  const name = getErrorProperty(error, "name");
  const message = getErrorProperty(error, "message");
  const details = `${typeof name === "string" ? name : ""} ${
    typeof message === "string" ? message : ""
  }`;

  return /fetch failed|network|timeout|timed out|ECONN|ENOTFOUND|EAI_AGAIN/i.test(
    details,
  );
}

function logAuthenticationFailure(
  error: unknown,
  classification: AuthFailureClassification,
  sensitiveValues: string[] = [],
): void {
  const name = getErrorProperty(error, "name");
  const message = getErrorProperty(error, "message");
  const status =
    getErrorProperty(error, "status") ??
    getErrorProperty(error, "statusCode");
  const code = getErrorProperty(error, "code");
  const safeCodeCandidate =
    typeof code === "string"
      ? sanitizeDiagnosticMessage(code, sensitiveValues)
      : undefined;
  const safeName =
    typeof name === "string" && /^[A-Za-z][A-Za-z0-9_.-]{0,99}$/.test(name)
      ? name
      : undefined;
  const safeMessage =
    typeof message === "string"
      ? sanitizeDiagnosticMessage(message, sensitiveValues)
      : undefined;
  const safeStatus =
    typeof status === "number" &&
    Number.isInteger(status) &&
    status >= 100 &&
    status <= 599
      ? status
      : undefined;
  const safeCode =
    safeCodeCandidate &&
    /^[A-Za-z0-9_.:-]{1,100}$/.test(safeCodeCandidate) &&
    !safeCodeCandidate.includes("[REDACTED")
      ? safeCodeCandidate
      : undefined;

  logger.error("Supabase authentication failed.", {
    service: "api",
    method: "POST",
    path: "/api/v1/auth/login",
    classification,
    ...(safeName ? { errorName: safeName } : {}),
    ...(safeMessage ? { errorMessage: safeMessage } : {}),
    ...(safeStatus !== undefined ? { status: safeStatus } : {}),
    ...(safeCode ? { code: safeCode } : {}),
  });
}

function createAuthUnavailableError(): ApiError {
  const error = new ApiError(
    "Authentication service is temporarily unavailable. Please try again.",
    API_ERROR_CODES.AUTH_PROVIDER_UNAVAILABLE,
    503,
  );
  error.name = "SupabaseAuthUnavailableError";
  return error;
}

function getSupabaseClient(): ReturnType<typeof createClient> {
  if (supabase) {
    return supabase;
  }

  const dashboardSupabaseUrl = process.env.VITE_SUPABASE_URL?.trim();
  const dashboardSupabaseKey = process.env.VITE_SUPABASE_ANON_KEY?.trim();
  const hasDashboardConfig = Boolean(
    dashboardSupabaseUrl || dashboardSupabaseKey,
  );
  if (
    hasDashboardConfig &&
    (!dashboardSupabaseUrl || !dashboardSupabaseKey)
  ) {
    throw new Error(
      "VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY must be configured together.",
    );
  }

  const supabaseUrl = hasDashboardConfig
    ? dashboardSupabaseUrl
    : process.env.SUPABASE_URL?.trim();
  const supabaseKey = hasDashboardConfig
    ? dashboardSupabaseKey
    : process.env.SUPABASE_ANON_KEY?.trim() ||
      process.env.SUPABASE_KEY?.trim();

  if (!supabaseUrl) {
    throw new Error("SUPABASE_URL is not configured.");
  }

  if (!supabaseKey) {
    throw new Error("A Supabase anonymous API key is not configured.");
  }

  try {
    new URL(supabaseUrl);
  } catch {
    throw new Error("SUPABASE_URL is invalid.");
  }

  supabase = createClient(supabaseUrl, supabaseKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  return supabase;
}

export async function signInWithPassword(email: string, password: string) {
  let client: ReturnType<typeof createClient>;

  try {
    client = getSupabaseClient();
  } catch (error) {
    logAuthenticationFailure(
      error,
      "configuration",
      getSensitiveAuthValues(email, password),
    );
    throw error;
  }

  let failureLogged = false;
  try {
    const { data, error } = await client.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      logAuthenticationFailure(
        error,
        isSupabaseNetworkFailure(error) ? "supabase-network" : "supabase-auth",
        getSensitiveAuthValues(email, password),
      );
      failureLogged = true;

      if (isAuthRetryableFetchError(error)) {
        throw createAuthUnavailableError();
      }

      const message =
        typeof error.message === "string" && error.message.trim()
          ? error.message
          : "Supabase authentication failed.";

      const authError = new Error(message);
      authError.name = error.name || "SupabaseAuthError";

      throw authError;
    }

    if (!data.session) {
      throw new Error("Login succeeded but no session was created.");
    }

    return {
      session: data.session,
      user: data.user,
    };
  } catch (error) {
    if (!failureLogged) {
      logAuthenticationFailure(
        error,
        isSupabaseNetworkFailure(error) ? "supabase-network" : "supabase-auth",
        getSensitiveAuthValues(email, password),
      );
    }

    if (isAuthRetryableFetchError(error)) {
      throw createAuthUnavailableError();
    }

    if (error instanceof Error) {
      throw error;
    }

    throw new Error("Unable to complete Supabase authentication.", {
      cause: error,
    });
  }
}

export async function authenticateAccessToken(
  accessToken: string,
): Promise<AuthenticatedUser | null> {
  const tokenParts = accessToken.split(".");

  if (tokenParts.length !== 3) {
    return null;
  }

  const { data, error } = await getSupabaseClient().auth.getUser(accessToken);

  if (error || !data.user) {
    return null;
  }

  return {
    id: data.user.id,
    ...(data.user.email ? { email: data.user.email } : {}),
    isAdmin: data.user.app_metadata?.role === "admin",
  };
}

/**
 * Updates the password for the user identified by their access token.
 *
 * Supabase's updateUser endpoint requires the user's access token to be
 * present in the Authorization header.
 */
export async function updatePassword(
  accessToken: string,
  newPassword: string,
): Promise<{ success: boolean }> {
  const { error } = await getSupabaseClient().auth.updateUser({
    password: newPassword,
  });

  if (error) {
    throw new Error(error.message?.trim() || "Unable to update password.");
  }

  return { success: true };
}
