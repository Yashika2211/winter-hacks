import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } });

test("the app shell and last-seen shelters open with no network", async ({ page, context }) => {
  await page.goto("/");
  await expect(page.locator("article.shelter")).toHaveCount(3);
  // wait until the service worker is installed and controls the page
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 15000 });
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Nearest shelters" })).toBeVisible();
  await expect(page.locator("article.shelter").first()).toBeVisible();
});

test("manifest and service worker are served", async ({ request }) => {
  const m = await request.get("/manifest.webmanifest");
  expect(m.ok()).toBe(true);
  expect((await m.json()).name).toBe("Raen Basera");
  const sw = await request.get("/sw.js");
  expect(await sw.text()).not.toContain("__VERSION__");
});
