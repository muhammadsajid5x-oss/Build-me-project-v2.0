import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { createClient, getUser, loggerError, signInWithPasswordMock } =
  vi.hoisted(() => {
  const getUser = vi.fn();
  const loggerError = vi.fn();
  const signInWithPasswordMock = vi.fn();

  return {
    createClient: vi.fn(() => ({
      auth: { getUser, signInWithPassword: signInWithPasswordMock },
    })),
    getUser,
    loggerError,
    signInWithPasswordMock,
  };
  });

vi.mock("@supabase/supabase-js", () => ({
  createClient,
}));

vi.mock("@build-me/utils/logging", () => ({
  logger: { error: loggerError },
}));

const originalEnv = { ...process.env };

async function importAuthService(env: Record<string, string> = {}) {
  vi.resetModules();
  process.env.SUPABASE_URL = "https://example.supabase.co";
  delete process.env.VITE_SUPABASE_URL;
  delete process.env.SUPABASE_ANON_KEY;
  delete process.env.VITE_SUPABASE_ANON_KEY;
  process.env.SUPABASE_KEY = "test-key";
  Object.assign(process.env, env);
  return import("../../src/auth/auth.service.js");
}

describe("authenticateAccessToken", () => {
  beforeEach(() => {
    getUser.mockReset();
    loggerError.mockReset();
    signInWithPasswordMock.mockReset();
    createClient.mockClear();
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("returns null when supabase reports an error", async () => {
    const { authenticateAccessToken } = await importAuthService();
    getUser.mockResolvedValue({
      data: { user: null },
      error: { message: "invalid token" },
    });

    const token = "header.payload.signature";
    await expect(authenticateAccessToken(token)).resolves.toBeNull();
    expect(getUser).toHaveBeenCalledWith(token);
  });

  it("returns null when no user is returned", async () => {
    const { authenticateAccessToken } = await importAuthService();
    getUser.mockResolvedValue({ data: { user: null }, error: null });

    await expect(
      authenticateAccessToken("header.payload.signature"),
    ).resolves.toBeNull();
  });

  it("omits the email property when the user has none", async () => {
    const { authenticateAccessToken } = await importAuthService();
    getUser.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    });

    await expect(
      authenticateAccessToken("header.payload.signature"),
    ).resolves.toEqual({ id: "user-1", isAdmin: false });
  });

  it("returns the id and email on success", async () => {
    const { authenticateAccessToken } = await importAuthService();
    getUser.mockResolvedValue({
      data: { user: { id: "user-1", email: "user@example.com" } },
      error: null,
    });

    await expect(authenticateAccessToken("header.payload.signature")).resolves.toEqual({
      id: "user-1",
      email: "user@example.com",
      isAdmin: false,
    });
  });

  it("uses the dashboard Supabase config for token verification", async () => {
    const { authenticateAccessToken } = await importAuthService({
      SUPABASE_URL: "https://api-project.supabase.co",
      SUPABASE_ANON_KEY: "server-anon-key",
      SUPABASE_KEY: "legacy-server-key",
      VITE_SUPABASE_URL: "https://dashboard-project.supabase.co",
      VITE_SUPABASE_ANON_KEY: "browser-anon-key",
    });
    getUser.mockResolvedValue({
      data: { user: null },
      error: { message: "invalid token" },
    });

    await authenticateAccessToken("header.payload.signature");

    expect(createClient).toHaveBeenCalledWith(
      "https://dashboard-project.supabase.co",
      "browser-anon-key",
      expect.any(Object),
    );
  });

  it("does not mix partial dashboard config with the API config", async () => {
    const { authenticateAccessToken } = await importAuthService({
      VITE_SUPABASE_URL: "https://dashboard-project.supabase.co",
    });

    await expect(
      authenticateAccessToken("header.payload.signature"),
    ).rejects.toThrow(
      "VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY must be configured together.",
    );
    expect(createClient).not.toHaveBeenCalled();
  });

  it("returns a safe 503 for retryable Supabase Auth fetch errors", async () => {
    const { signInWithPassword } = await importAuthService();
    signInWithPasswordMock.mockResolvedValue({
      data: { session: null, user: null },
      error: { name: "AuthRetryableFetchError", message: "" },
    });

    await expect(
      signInWithPassword("admin@example.com", "password"),
    ).rejects.toMatchObject({
      name: "SupabaseAuthUnavailableError",
      message:
        "Authentication service is temporarily unavailable. Please try again.",
      code: "AUTH_PROVIDER_UNAVAILABLE",
      status: 503,
    });
    expect(loggerError).toHaveBeenCalledWith(
      "Supabase authentication failed.",
      expect.objectContaining({
        path: "/api/v1/auth/login",
        classification: "supabase-network",
        errorName: "AuthRetryableFetchError",
      }),
    );
  });

  it("logs safe Supabase auth metadata without credentials or tokens", async () => {
    const { signInWithPassword } = await importAuthService();
    const password = "private-password-value";
    const accessToken =
      "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.signature";
    const apiKey = "sb_publishable_private-key-value";
    const cookie = "session=private-cookie-value";
    signInWithPasswordMock.mockResolvedValue({
      data: { session: null, user: null },
      error: {
        name: "AuthApiError",
        message: `Login failed for admin@example.com; password=${password}; Authorization: Bearer ${accessToken}; apikey=${apiKey}; Cookie: ${cookie}; SUPABASE_URL=https://example.supabase.co; SUPABASE_KEY=test-key`,
        status: 401,
        code: "invalid_credentials",
        access_token: accessToken,
        refresh_token: accessToken,
      },
    });

    await expect(
      signInWithPassword("admin@example.com", password),
    ).rejects.toThrow();

    const diagnostic = loggerError.mock.calls[0]?.[1];
    expect(diagnostic).toMatchObject({
      service: "api",
      method: "POST",
      path: "/api/v1/auth/login",
      classification: "supabase-auth",
      errorName: "AuthApiError",
      status: 401,
      code: "invalid_credentials",
    });
    const serializedDiagnostic = JSON.stringify(diagnostic);
    for (const sensitiveValue of [
      "admin@example.com",
      password,
      accessToken,
      apiKey,
      cookie,
      "https://example.supabase.co",
      "test-key",
    ]) {
      expect(serializedDiagnostic).not.toContain(sensitiveValue);
    }
  });

  it("classifies missing Supabase configuration without logging its value", async () => {
    const { signInWithPassword } = await importAuthService({
      SUPABASE_URL: "",
      SUPABASE_ANON_KEY: "",
      VITE_SUPABASE_ANON_KEY: "",
      SUPABASE_KEY: "",
    });

    await expect(
      signInWithPassword("admin@example.com", "private-password-value"),
    ).rejects.toThrow("SUPABASE_URL is not configured.");

    expect(loggerError).toHaveBeenCalledWith(
      "Supabase authentication failed.",
      expect.objectContaining({
        method: "POST",
        path: "/api/v1/auth/login",
        classification: "configuration",
        errorMessage: "SUPABASE_URL is not configured.",
      }),
    );
    expect(JSON.stringify(loggerError.mock.calls)).not.toContain(
      "private-password-value",
    );
  });

  it("derives admin access from server-managed app metadata only", async () => {
    const { authenticateAccessToken } = await importAuthService();
    getUser.mockResolvedValue({
      data: {
        user: {
          id: "admin-1",
          app_metadata: { role: "admin" },
          user_metadata: { role: "admin" },
        },
      },
      error: null,
    });

    await expect(
      authenticateAccessToken("header.payload.signature"),
    ).resolves.toEqual({ id: "admin-1", isAdmin: true });
  });

  it("throws when SUPABASE_URL is not configured", async () => {
    const { authenticateAccessToken } = await importAuthService({
      SUPABASE_URL: "",
    });

    await expect(
      authenticateAccessToken("header.payload.signature"),
    ).rejects.toThrow(
      "SUPABASE_URL is not configured.",
    );
  });

  it("throws when no Supabase anon key is configured", async () => {
    const { authenticateAccessToken } = await importAuthService({
      SUPABASE_KEY: "",
      SUPABASE_ANON_KEY: "",
      VITE_SUPABASE_ANON_KEY: "",
    });

    await expect(
      authenticateAccessToken("header.payload.signature"),
    ).rejects.toThrow(
      "A Supabase anonymous API key is not configured.",
    );
  });
});
