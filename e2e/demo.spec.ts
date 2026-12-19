import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } });

test("full demo: find, report, claim, resolve, caretaker updates beds", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("rb.lang", "en"));
  await page.goto("/");

  // Find: three nearest shelters, the first one lit with 12 beds free
  await expect(page.getByText("Demo data")).toBeVisible();
  await expect(page.locator("article.shelter")).toHaveCount(3);
  const first = page.locator("article.shelter").first();
  await expect(first).toContainText("12 beds free");
  await expect(first).toHaveClass(/shelter--lit/);
  await expect(first.getByRole("link", { name: /Call/ })).toHaveAttribute("href", /^tel:/);

  // Report: 2 taps (red button, Send)
  await page.getByRole("button", { name: "Someone is sleeping outside" }).click();
  await page.getByLabel("Short note (optional)").fill("<b>near the bus stand</b>, 2 people");
  await page.getByRole("button", { name: "Send report" }).click();
  await expect(page.getByText("Report sent")).toBeVisible();
  await expect(page.getByRole("link", { name: "Emergency? Call 112" })).toHaveAttribute("href", "tel:112");
  await expect(page.getByRole("link", { name: /Call \+91/ })).toBeVisible();

  // Respond: volunteer signs in, claims the new report, resolves it
  await page.getByRole("link", { name: "Volunteer" }).click();
  await page.getByLabel("Your name").fill("Asha");
  await page.getByLabel("Team code").fill("RAEN-DEMO");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Hello, Asha")).toBeVisible();
  // user text is shown as text, not HTML
  const mine = page.locator("li.report", { hasText: "<b>near the bus stand</b>" });
  await expect(mine).toBeVisible();
  await mine.getByRole("button", { name: "I'm going" }).click();
  await expect(mine).toContainText("You are on this");
  await mine.getByRole("button", { name: "Done" }).click();
  await expect(page.getByText("Thank you. Marked as done.")).toBeVisible();
  await expect(page.locator("li.report", { hasText: "<b>near the bus stand</b>" })).toHaveCount(0);

  // Caretaker: set Station Road to Full, card changes on Home
  await page.goto("/#/caretaker");
  await page.getByLabel("Your shelter").selectOption({ label: "SAMPLE Station Road Raen Basera" });
  await page.getByLabel("Shelter PIN").fill("1234");
  await page.getByRole("button", { name: "Set to Full" }).click();
  await page.getByRole("button", { name: "Update", exact: true }).click();
  await expect(page.getByText("Updated. Thank you.")).toBeVisible();
  await page.getByRole("link", { name: "Home" }).click();
  const station = page.locator("article.shelter", { hasText: "Station Road" });
  await expect(station).toContainText("Full");
  await expect(station).not.toHaveClass(/shelter--lit/);
});

test("volunteer sign-in rejects a wrong team code", async ({ page }) => {
  await page.goto("/#/volunteer");
  await page.getByLabel("Your name").fill("Ravi");
  await page.getByLabel("Team code").fill("nope");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("That code is not right.")).toBeVisible();
});
