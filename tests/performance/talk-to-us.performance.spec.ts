import { expect, test } from "@playwright/test";

test("homepage loads within 5 seconds", async ({ page }) => {
  const start = Date.now();

  const response = await page.goto("http://localhost:5173/", {
    waitUntil: "domcontentloaded",
  });

  expect(response?.ok()).toBeTruthy();
  expect(Date.now() - start).toBeLessThan(5000);
});
