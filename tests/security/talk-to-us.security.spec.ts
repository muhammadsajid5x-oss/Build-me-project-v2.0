import { expect, test } from "@playwright/test";

test("Talk To Us rejects invalid input securely", async ({ request }) => {
  const response = await request.post(
    "http://localhost:3000/api/v1/talk-to-us",
    {
      data: {},
    },
  );

  expect(response.status()).toBe(400);
  expect(response.headers()["x-powered-by"]).toBeUndefined();
  expect(response.headers()["x-content-type-options"]).toBe("nosniff");
});
