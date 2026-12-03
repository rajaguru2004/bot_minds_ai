// Modules 4, 5, 9 and the audit trail: applicant submits → underwriter reviews → report.
import { expect, test } from "@playwright/test";

test("applicant submits; underwriter sees the flags, changes a debt, saves and opens the report", async ({ page }) => {
  // Applicant: sample case with a declining commission history.
  await page.goto("/apply");
  await page.getByRole("button", { name: "Load sample" }).click();
  // "Other" keeps this test independent of the salary dataset.
  await page.getByLabel("Occupation").selectOption("Other");
  await page.getByLabel("City").selectOption("Other city");
  await expect(page.getByTestId("qualifying-total")).toContainText("1,09,166.67");
  await page.getByRole("button", { name: "Submit application" }).click();

  await expect(page).toHaveURL(/\/apply\/submitted\//);
  const serial = (await page.getByTestId("serial").innerText()).trim();

  // Underwriter queue lists it with one flag.
  await page.goto("/underwriter");
  const row = page.getByRole("row", { name: new RegExp(serial) });
  await expect(row).toContainText("1 flag");
  await row.getByRole("link").click();

  // Review: DTI and the declining-income flag, with their numbers.
  await expect(page.getByRole("heading", { name: `Review ${serial}` })).toBeVisible();
  const tape = page.getByRole("region", { name: "Calculation tape" });
  await expect(tape.getByTestId("dti")).toHaveText("16.9%");
  await expect(tape.getByTestId("flags")).toContainText("Commission fell from ₹2,40,000 to ₹1,80,000");

  // The underwriter adds a home loan: DTI crosses 45% and is flagged.
  await page.getByRole("button", { name: "Add debt" }).click();
  const debt = page.locator('li[aria-label="Debt 3"]');
  await debt.getByLabel("Debt", { exact: true }).fill("Home loan EMI");
  await debt.getByLabel("Monthly payment (₹)").fill("40000");
  await expect(tape.getByTestId("dti")).toHaveText("53.6%");
  await expect(tape.getByTestId("flags")).toContainText("above the 45% limit");
  await page.getByRole("button", { name: "Save review" }).click();
  await expect(page.getByText("Review saved as snapshot #2.")).toBeVisible();

  // Report: status, total, observations and both snapshots in the audit trail.
  await page.getByRole("link", { name: "Open report" }).click();
  await expect(page.getByTestId("report-status")).toHaveText("2 items need attention");
  await expect(page.getByTestId("report-total")).toContainText("1,09,166.67");
  await expect(page.getByTestId("observations")).toContainText("DTI is 53.6%, above the 45% limit");
  const audit = page.locator("section", { has: page.getByRole("heading", { name: "Audit trail" }) });
  await expect(audit.getByRole("row")).toHaveCount(3);
  await expect(audit).toContainText("#2");
  await expect(audit).toContainText("Applicant");
  await expect(audit).toContainText("Underwriter");
});
