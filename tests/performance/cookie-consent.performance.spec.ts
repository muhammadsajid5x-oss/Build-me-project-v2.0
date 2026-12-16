import { expect, test } from "@playwright/test";

test("cookie consent analytics API responds within 1 second", async ({
  request,
}) => {
  const start = Date.now();

  const response = await request.post(
    "http://localhost:3000/api/v1/analytics/events",
    {
      data: {
        name: "cookie.consent.accepted",
        eventType: "click",
        path: "/",
      },
    },
  );

  const duration = Date.now() - start;

  expect(response.status()).toBe(202);
  expect(duration).toBeLessThan(1000);
});
