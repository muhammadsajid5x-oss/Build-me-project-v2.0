import { expect, test } from "@playwright/test";

test("Cookie consent analytics rejects invalid input securely", async ({
  request,
}) => {
  const response = await request.post(
    "http://localhost:3000/api/v1/analytics/events",
    {
      data: {},
    },
  );

  expect(response.status()).toBe(400);
  expect(response.headers()["x-powered-by"]).toBeUndefined();
  expect(response.headers()["x-content-type-options"]).toBe("nosniff");
});
