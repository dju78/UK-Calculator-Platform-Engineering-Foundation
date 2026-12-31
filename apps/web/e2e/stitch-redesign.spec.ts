import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { publishedRegistry } from "../../../dist/packages/calculator-registry/src/index.js";
import { implementedCalculatorIds } from "../../../dist/packages/calculation-engine/src/engine.js";

const registry = publishedRegistry(implementedCalculatorIds());

test("home directory exposes every published calculator and category as actual links", async ({ page }) => {
  await page.goto("/");
  const directory = page.locator("#calculator-directory");
  const hrefs = await directory.locator("a[href^='/calculators/']").evaluateAll(links => links.map(link => link.getAttribute("href")));
  expect(new Set(hrefs)).toEqual(new Set(registry.map(c => `/calculators/${c.slug}`)));
  const categoryLinks = await page.locator("section[aria-labelledby='category-heading'] a[href^='/category/']").evaluateAll(links => links.map(link => link.getAttribute("href")));
  expect(new Set(categoryLinks)).toEqual(new Set(registry.map(c => `/category/${encodeURIComponent(c.category.toLowerCase())}`)));
  await page.getByLabel("Filter by category").selectOption("Finance & Debt");
  await expect(directory.locator("a[href^='/calculators/']")).toHaveCount(registry.filter(c => c.category === "Finance & Debt").length);
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(directory.locator("a[href^='/calculators/']")).toHaveCount(registry.length);
});

for (const [slug, composition] of [
  ["take-home-pay-calculator", "Annual pay composition"],
  ["uk-mortgage-calculator", "Principal and interest composition"],
]) {
  test(`${slug}: results, reset and responsive presentation remain usable`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/calculators/${slug}`);
    const reject = page.getByRole("button", { name: "Reject analytics" });
    if (await reject.isVisible()) await reject.click();
    await page.getByRole("button", { name: "Calculate", exact: true }).click();
    await expect(page.getByRole("region", { name: composition })).toBeVisible();
    await expect(page.locator("[data-output-key]").first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    const scan = await new AxeBuilder({ page }).analyze();
    expect(scan.violations.filter(v => v.impact === "serious" || v.impact === "critical")).toEqual([]);
    await page.getByRole("button", { name: "Reset inputs" }).click();
    await expect(page.getByText("Your estimate will appear here")).toBeVisible();
    await expect(page.locator("[data-output-key]")).toHaveCount(0);
  });
}
