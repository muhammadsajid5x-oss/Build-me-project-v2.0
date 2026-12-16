/**
 * @jest-environment node
 */

const mockInsert = jest.fn();
const mockValues = jest.fn();

jest.mock("../../database/dist/drizzle/client.js", () => ({
  db: {
    insert: mockInsert,
  },
}));

jest.mock("../../database/dist/schema/analytics-events.js", () => ({
  analyticsEvents: {},
}));

import app from "../../services/api/src/app.js";

describe("Notification preferences analytics API", () => {
  let server: ReturnType<typeof app.listen>;
  let baseUrl: string;

  beforeEach(() => {
    jest.clearAllMocks();

    mockValues.mockResolvedValue(undefined);
    mockInsert.mockReturnValue({
      values: mockValues,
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

  it("accepts notification preferences analytics events", async () => {
    const response = await fetch(`${baseUrl}/api/v1/analytics/events`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: "notification.guides.completed",
        eventType: "click",
        path: "/",
      }),
    });

    expect(response.status).toBe(202);
    expect(mockValues).toHaveBeenCalledWith({
      name: "notification.guides.completed",
      eventType: "click",
      properties: {
        feature: "notifications",
        data: {
          action: "guides-completed",
          path: "/",
        },
      },
    });
  });
});
