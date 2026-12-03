// Module 3 in the browser: each income row prints its working on the tape, live.
import { expect, test } from "@playwright/test";

test("each income source prints its formula and the total updates as you type", async ({ page }) => {
  await page.goto("/apply");
  const row = (n: number) => page.locator(`li[aria-label="Income source ${n}"]`);
  const tape = page.getByRole("region", { name: "Calculation tape" });

  await row(1).getByLabel("Amount (₹)").fill("60000");
  await expect(tape.getByTestId("qualifying-total")).toContainText("60,000.00");
  await row(1).getByLabel("Amount (₹)").blur();
  await expect(row(1).getByLabel("Amount (₹)")).toHaveValue("60,000"); // Indian grouping once you leave the field

  await page.getByRole("button", { name: "Add income source" }).click();
  await row(2).getByLabel("Type").selectOption("OVERTIME");
  await row(2).getByLabel("Amount (₹)").fill("5000");
  await row(2).getByLabel("Paid").selectOption("WEEKLY");

  await page.getByRole("button", { name: "Add income source" }).click();
  await row(3).getByLabel("Type").selectOption("BONUS");
  await row(3).getByLabel("Amount (₹)").fill("120000");
  await row(3).getByLabel("Paid").selectOption("ANNUAL");

  await expect(tape.getByText("5,000 × 52 ÷ 12")).toBeVisible();
  await expect(tape.getByText("1,20,000 ÷ 12")).toBeVisible();
  await expect(tape.getByTestId("qualifying-total")).toContainText("91,666.67");
});

test("hourly pay uses hours per week; bi-weekly is every two weeks", async ({ page }) => {
  await page.goto("/apply");
  const tape = page.getByRole("region", { name: "Calculation tape" });
  await page.getByLabel("Paid").first().selectOption("HOURLY");
  await page.getByLabel("Amount (₹)").first().fill("500");
  await page.getByLabel("Hours per week").fill("40");
  await expect(tape.getByText("500 × 40 × 52 ÷ 12")).toBeVisible();
  await expect(tape.getByTestId("qualifying-total")).toContainText("86,666.67");

  await page.getByLabel("Paid").first().selectOption("BIWEEKLY");
  await page.getByLabel("Amount (₹)").first().fill("5000");
  await expect(tape.getByTestId("qualifying-total")).toContainText("10,833.33");
});
