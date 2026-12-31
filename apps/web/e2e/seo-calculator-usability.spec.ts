import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { parseDisplayedValue } from "../src/components/calculators/outputFormats";

test("time card uses ordinary accessible inputs and a shift breakdown", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/calculators/time-card-calculator");
  await expect(page.locator('input[name="shifts"]')).toHaveCount(0);
  await page.getByLabel("Start time for shift 1").fill("22:00");
  await page.getByLabel("End time for shift 1").fill("06:00");
  await page.getByLabel("Unpaid break for shift 1").fill("30");
  await page.getByRole("button", { name: "Add shift" }).click();
  await expect(page.getByTestId("shift-row")).toHaveCount(2);
  await page.getByLabel("Start time for shift 2").fill("09:00");
  await page.getByLabel("End time for shift 2").fill("17:00");
  await page.getByLabel("Unpaid break for shift 2").fill("30");
  await page.getByRole("button", { name: "Calculate", exact: true }).click();
  const total = page.locator('[data-output-key="total_hours"]');
  await expect(total).toBeVisible();
  expect(parseDisplayedValue("DAT-009", "total_hours", await total.innerText())).toBe(15);
  await expect(page.getByRole("heading", { name: "Shift breakdown" })).toBeVisible();
  await expect(page.getByText("(overnight)", { exact: false }).first()).toBeVisible();
  await expect(page.getByText("Amortisation Schedule", { exact: false })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter(v => v.impact === "serious" || v.impact === "critical")).toEqual([]);
  await page.getByRole("button", { name: "Remove shift 2" }).click();
  await expect(page.getByTestId("shift-row")).toHaveCount(1);
  await expect(total).toHaveCount(0);
});

test("time card rejects a break longer than its shift", async ({ page }) => {
  await page.goto("/calculators/time-card-calculator");
  await page.getByLabel("Start time for shift 1").fill("09:00");
  await page.getByLabel("End time for shift 1").fill("10:00");
  await page.getByLabel("Unpaid break for shift 1").fill("61");
  await page.getByRole("button", { name: "Calculate", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "break is longer than the shift" })).toBeVisible();
});

test("fraction calculator shows matching steps, validates inputs and keeps its canonical URL", async ({ page }) => {
  await page.goto("/calculators/fraction-calculator");
  await expect(page).toHaveTitle(/Fraction Calculator.*Step-by-Step/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/calculators\/fraction-calculator$/);
  await page.getByLabel("First fraction (e.g. 1/2)").fill("1/2");
  await page.getByLabel("Second fraction (e.g. 1/3)").fill("1/3");
  await page.getByLabel("Operation", { exact: true }).selectOption("+");
  await page.getByRole("button", { name: "Calculate", exact: true }).click();
  await expect(page.locator('[data-output-key="fraction"]')).toHaveText("5/6");
  await expect(page.getByRole("region", { name: "Step-by-step solution" })).toContainText("common denominator 6");
  await page.getByLabel("First fraction (e.g. 1/2)").fill("1/0");
  await page.getByRole("button", { name: "Calculate", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Denominator cannot be zero" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Step-by-step solution" })).toHaveCount(0);
});

test("loan page keeps its content and calculation route while targeting total cost", async ({ page }) => {
  await page.goto("/calculators/personal-loan-calculator");
  await expect(page).toHaveTitle(/Personal Loan Calculator UK.*Loan Cost/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/calculators\/personal-loan-calculator$/);
  await expect(page.getByRole("heading", { name: "Worked example" })).toBeVisible();
  await page.getByRole("button", { name: "Calculate", exact: true }).click();
  await expect(page.locator('[data-output-key="monthly_payment"]')).toBeVisible();
});
