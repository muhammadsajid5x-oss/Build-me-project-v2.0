import { createClient } from "@supabase/supabase-js";
import type { AuthenticatedUser } from "./auth.types.js";
import { ApiError, API_ERROR_CODES } from "../validators/index.js";

let supabase: ReturnType<typeof createClient> | undefined;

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

  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const supabaseKey =
    process.env.SUPABASE_ANON_KEY?.trim() ||
    process.env.VITE_SUPABASE_ANON_KEY?.trim() ||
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
  const client = getSupabaseClient();

  try {
    const { data, error } = await client.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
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
