import { test } from "@playwright/test";

const sizes = [
  { name: "360x740", width: 360, height: 740 },
  { name: "390x844", width: 390, height: 844 },
  { name: "1366x820", width: 1366, height: 820 },
];

for (const size of sizes) {
  test(`screenshots ${size.name}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: 2 });
    await ctx.addInitScript(() => localStorage.setItem("rb.lang", "en"));
    const page = await ctx.newPage();
    const shot = (n: string) => page.screenshot({ path: `docs/screenshots/${size.name}-${n}.png` });
    await page.goto("/");
    await page.locator("article.shelter").first().waitFor();
    await shot("home");
    await page.goto("/#/map");
    await page.waitForTimeout(300);
    await shot("map");
    await page.goto("/#/report");
    await page.getByLabel("Short note (optional)").fill("near the bus stand, 2 people");
    await shot("report");
    await page.getByRole("button", { name: "Send report" }).click();
    await page.getByText("Report sent").waitFor();
    await shot("report-sent");
    await page.goto("/#/volunteer");
    await shot("volunteer-signin");
    await page.getByLabel("Your name").fill("Asha");
    await page.getByLabel("Team code").fill("RAEN-DEMO");
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.locator("li.report").first().waitFor();
    await page.locator("li.report").first().getByRole("button", { name: "I'm going" }).click();
    await page.waitForTimeout(400);
    await shot("volunteer");
    await page.goto("/#/caretaker");
    await page.getByLabel("Your shelter").selectOption({ index: 1 });
    await page.getByLabel("Shelter PIN").fill("1234");
    await shot("caretaker");
    await page.goto("/#/about");
    await shot("about");
    await page.goto("/#/");
    await page.getByRole("button", { name: "Switch to Hindi" }).click();
    await page.locator("article.shelter").first().waitFor();
    await shot("home-hi");
    await ctx.close();
  });
}
