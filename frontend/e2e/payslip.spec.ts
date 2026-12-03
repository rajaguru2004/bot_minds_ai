// Modules 7 and 8: payslip → PaddleOCR → reviewed values → base salary filled in; YTD cross-check.
import path from "node:path";
import { expect, test } from "@playwright/test";

const sample = (name: string) => path.resolve(__dirname, "../../samples", name);

test.setTimeout(120_000); // the first OCR call may still be warming up the model

test("payslip values are read, shown for review, then fill the base salary", async ({ page }) => {
  await page.goto("/apply");
  await page.getByLabel("Payslip file").setInputFiles(sample("payslip-match.pdf"));

  const review = page.locator('[aria-label="Review extracted values"]');
  await expect(review.getByLabel("Gross pay per period (₹)")).toHaveValue("85000", { timeout: 90_000 });
  await expect(review.getByLabel("Year-to-date gross (₹)")).toHaveValue("510000");
  await expect(review.getByLabel("Pay periods completed")).toHaveValue("6");
  await expect(page.getByTestId("ytd-status")).toContainText("matches the expected 85,000 × 6");

  await review.getByRole("button", { name: "Use these values" }).click();
  await expect(page.getByLabel("Amount (₹)").first()).toHaveValue("85,000");
  await expect(page.getByLabel("Full name")).toHaveValue("Priya Raman");
  await expect(page.getByText("payslip-match.pdf")).toBeVisible();
  await expect(page.getByTestId("qualifying-total")).toContainText("85,000.00");
});

test("a payslip whose year-to-date total does not add up asks for human review", async ({ page }) => {
  await page.goto("/apply");
  await page.getByLabel("Payslip file").setInputFiles(sample("payslip-mismatch.pdf"));
  await expect(page.getByTestId("ytd-status")).toContainText("Needs human review", { timeout: 90_000 });
  await expect(page.getByTestId("ytd-status")).not.toContainText(/fraud/i);
});
