import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { createClient, getUser, signInWithPasswordMock } = vi.hoisted(() => {
  const getUser = vi.fn();
  const signInWithPasswordMock = vi.fn();

  return {
    createClient: vi.fn(() => ({
      auth: { getUser, signInWithPassword: signInWithPasswordMock },
    })),
    getUser,
    signInWithPasswordMock,
  };
});

vi.mock("@supabase/supabase-js", () => ({
  createClient,
}));

const originalEnv = { ...process.env };

async function importAuthService(env: Record<string, string> = {}) {
  vi.resetModules();
  process.env.SUPABASE_URL = "https://example.supabase.co";
  delete process.env.SUPABASE_ANON_KEY;
  delete process.env.VITE_SUPABASE_ANON_KEY;
  process.env.SUPABASE_KEY = "test-key";
  Object.assign(process.env, env);
  return import("../../src/auth/auth.service.js");
}

describe("authenticateAccessToken", () => {
  beforeEach(() => {
    getUser.mockReset();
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

  it("prefers the server anon key over browser and legacy keys", async () => {
    const { authenticateAccessToken } = await importAuthService({
      SUPABASE_ANON_KEY: "server-anon-key",
      VITE_SUPABASE_ANON_KEY: "browser-anon-key",
    });
    getUser.mockResolvedValue({
      data: { user: null },
      error: { message: "invalid token" },
    });

    await authenticateAccessToken("header.payload.signature");

    expect(createClient).toHaveBeenCalledWith(
      "https://example.supabase.co",
      "server-anon-key",
      expect.any(Object),
    );
  });

  it("uses the browser anon key before the legacy server key", async () => {
    const { authenticateAccessToken } = await importAuthService({
      VITE_SUPABASE_ANON_KEY: "browser-anon-key",
    });
    getUser.mockResolvedValue({
      data: { user: null },
      error: { message: "invalid token" },
    });

    await authenticateAccessToken("header.payload.signature");

    expect(createClient).toHaveBeenCalledWith(
      "https://example.supabase.co",
      "browser-anon-key",
      expect.any(Object),
    );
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
