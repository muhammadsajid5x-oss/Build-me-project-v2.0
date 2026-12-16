/**
 * @jest-environment node
 */
import app from "../../../../services/api/src/app.js";

const { mockInsert, mockValues } = (() => {
  const insert = jest.fn();
  const values = jest.fn();

  return {
    mockInsert: insert,
    mockValues: values,
  };
})();

jest.mock("../../../../database/dist/drizzle/client.js", () => ({
  db: {
    insert: mockInsert,
  },
}));

jest.mock("../../../../database/dist/schema/analytics-events.js", () => ({
  analyticsEvents: {
    name: "analytics_events",
  },
}));

beforeEach(() => {
  jest.clearAllMocks();

  mockValues.mockResolvedValue(undefined);

  mockInsert.mockReturnValue({
    values: mockValues,
  });
});

describe("Notification preferences analytics events", () => {
  it("stores notification analytics events", async () => {
    const server = app.listen(0);

    try {
      const address = server.address();

      if (!address || typeof address === "string") {
        throw new Error("API server did not bind to a TCP port.");
      }

      const baseUrl = `http://127.0.0.1:${address.port}`;

      const events = [
        ["notification.alerts.viewed", "view"],
        ["notification.guides.completed", "click"],
      ];

      for (const [name, eventType] of events) {
        const response = await fetch(`${baseUrl}/api/v1/analytics/events`, {
          method: "POST",
          body: new URLSearchParams({
            name,
            eventType,
            ...(eventType === "view" ? { path: "/" } : {}),
          }),
        });

        expect(response.status).toBe(202);
      }

      expect(mockInsert).toHaveBeenCalledTimes(events.length);
    } finally {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve(undefined);
        });
      });
    }
  });

  it("stores notification.alerts.viewed with notification properties", async () => {
    const server = app.listen(0);

    try {
      const address = server.address();

      if (!address || typeof address === "string") {
        throw new Error("API server did not bind to a TCP port.");
      }

      const baseUrl = `http://127.0.0.1:${address.port}`;

      const response = await fetch(`${baseUrl}/api/v1/analytics/events`, {
        method: "POST",
        body: new URLSearchParams({
          name: "notification.alerts.viewed",
          eventType: "view",
          path: "/",
        }),
      });

      expect(response.status).toBe(202);

      expect(mockValues).toHaveBeenCalledWith({
        name: "notification.alerts.viewed",
        eventType: "view",
        properties: {
          feature: "notifications",
          data: {
            action: "viewed",
            path: "/",
          },
        },
      });
    } finally {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve(undefined);
        });
      });
    }
  });
});
