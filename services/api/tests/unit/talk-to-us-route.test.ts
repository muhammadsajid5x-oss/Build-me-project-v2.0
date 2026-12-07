import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  authenticateAccessToken: vi.fn(),
  listTalkToUsRequests: vi.fn(),
  createTalkToUsRequest: vi.fn(),
}));

vi.mock("../../src/auth/auth.service.js", () => ({
  authenticateAccessToken: mocks.authenticateAccessToken,
}));

vi.mock("@build-me/database/drizzle/client", () => ({
  db: {},
}));

vi.mock("../../src/services/talk-to-us.js", () => ({
  listTalkToUsRequests: mocks.listTalkToUsRequests,
  createTalkToUsRequest: mocks.createTalkToUsRequest,
}));

import app from "../../src/app.js";

let server: ReturnType<typeof app.listen>;
let baseUrl: string;

const talkToUsRecord = {
  id: "44444444-4444-4444-4444-444444444444",
  referenceId: "TTU-TEST-1",
  channel: "message",
  status: "pending",
  name: "Ada Lovelace",
  email: "ada@example.com",
  audience: "founder",
  serviceContext: "Project planning",
  subject: "Delivery help",
  message: "I would like to discuss a project.",
  callReason: null,
  callNotes: null,
  whatsappMessage: null,
  createdAt: new Date("2026-10-01T10:00:00.000Z"),
  updatedAt: new Date("2026-10-01T10:00:00.000Z"),
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.authenticateAccessToken.mockResolvedValue(null);
  mocks.listTalkToUsRequests.mockResolvedValue([talkToUsRecord]);

  server = app.listen(0);

  const address = server.address();

  if (!address || typeof address === "string") {
    throw new Error("API server did not bind to a TCP port.");
  }

  baseUrl = `http://127.0.0.1:${address.port}`;
});

afterEach(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

describe("GET /api/v1/talk-to-us", () => {
  it("rejects unauthenticated requests without listing records", async () => {
    const response = await fetch(`${baseUrl}/api/v1/talk-to-us`);

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({
      error: {
        code: "UNAUTHORIZED",
        message: "Authentication is required.",
      },
    });
    expect(mocks.listTalkToUsRequests).not.toHaveBeenCalled();
  });

  it("rejects non-admin users without listing records", async () => {
    mocks.authenticateAccessToken.mockResolvedValue({
      id: "user-123",
      email: "user@example.com",
      isAdmin: false,
    });

    const response = await fetch(`${baseUrl}/api/v1/talk-to-us`, {
      headers: { Authorization: "Bearer user-token" },
    });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({
      error: {
        code: "FORBIDDEN",
        message: "You do not have permission to access this resource.",
      },
    });
    expect(mocks.listTalkToUsRequests).not.toHaveBeenCalled();
  });

  it("preserves the response shape for administrators", async () => {
    mocks.authenticateAccessToken.mockResolvedValue({
      id: "admin-1",
      email: "admin@example.com",
      isAdmin: true,
    });

    const response = await fetch(`${baseUrl}/api/v1/talk-to-us`, {
      headers: { Authorization: "Bearer admin-token" },
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      data: [
        {
          ...talkToUsRecord,
          createdAt: "2026-10-01T10:00:00.000Z",
          updatedAt: "2026-10-01T10:00:00.000Z",
        },
      ],
    });
    expect(mocks.listTalkToUsRequests).toHaveBeenCalledOnce();
  });
});
