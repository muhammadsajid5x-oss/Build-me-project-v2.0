/**
 * @jest-environment node
 */
import app from "../../../../services/api/src/app.js";

const { insertMock, valuesMock } = (() => {
  const im = jest.fn();
  const vm = jest.fn();

  return {
    insertMock: im,
    valuesMock: vm,
  };
})();

jest.mock("../../../../database/dist/drizzle/client.js", () => ({
  db: {
    insert: insertMock,
  },
}));

jest.mock("../../../../database/dist/schema/analytics-events.js", () => ({
  analyticsEvents: {
    name: "analytics_events",
  },
}));

let server: ReturnType<typeof app.listen>;
let baseUrl: string;

beforeEach(() => {
  jest.clearAllMocks();

  valuesMock.mockResolvedValue(undefined);
  insertMock.mockReturnValue({
    values: valuesMock,
  });

  server = app.listen(0);

  const address = server.address();

  if (!address || typeof address === "string") {
    throw new Error("API server did not bind to a TCP port.");
  }

  baseUrl = `http://127.0.0.1:${address.port}`;
});

afterEach(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error?: Error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });
});

describe("Cookie consent analytics events", () => {
  it("stores cookie consent events", async () => {
    const events = [
      "cookie.consent.clicked",
      "cookie.consent.completed",
      "cookie.consent.abandoned",
      "cookie.consent.accepted",
      "cookie.consent.rejected",
      "cookie.preferences.saved",
    ];

    for (const name of events) {
      const response = await fetch(`${baseUrl}/api/v1/analytics/events`, {
        method: "POST",
        body: new URLSearchParams({
          name,
          eventType: "click",
          path: "/",
        }),
      });

      expect(response.status).toBe(202);
    }

    expect(insertMock).toHaveBeenCalledTimes(events.length);
  });

  it("stores cookie.consent.viewed with the page path", async () => {
    const response = await fetch(`${baseUrl}/api/v1/analytics/events`, {
      method: "POST",
      body: new URLSearchParams({
        name: "cookie.consent.viewed",
        eventType: "view",
        path: "/",
      }),
    });

    expect(response.status).toBe(202);

    expect(valuesMock).toHaveBeenCalledWith({
      name: "cookie.consent.viewed",
      eventType: "view",
      properties: {
        feature: "cookie-consent",
        data: {
          action: "viewed",
          path: "/",
        },
      },
    });
  });

  it("rejects cookie.consent.viewed without a path", async () => {
    const response = await fetch(`${baseUrl}/api/v1/analytics/events`, {
      method: "POST",
      body: new URLSearchParams({
        name: "cookie.consent.viewed",
        eventType: "view",
      }),
    });

    expect(response.status).toBe(400);
    expect(valuesMock).not.toHaveBeenCalled();
  });
});
