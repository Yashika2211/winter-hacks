import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 360, height: 740 } });

test("home is usable on a slow 3G connection with a throttled CPU", async ({ page, context }) => {
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 400,
    downloadThroughput: (400 * 1024) / 8,
    uploadThroughput: (400 * 1024) / 8,
  });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const t0 = Date.now();
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Someone is sleeping outside" })).toBeVisible({ timeout: 20000 });
  await expect(page.locator("article.shelter").first()).toBeVisible({ timeout: 20000 });
  const ms = Date.now() - t0;
  console.log(`home usable after ${ms} ms on slow 3G`);
  expect(ms).toBeLessThan(15000);
});
