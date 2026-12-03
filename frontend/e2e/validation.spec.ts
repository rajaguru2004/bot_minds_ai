// Module 2: the backend validates every input; its messages appear under the exact field.
import { expect, test } from "@playwright/test";

test("a negative amount and missing hourly hours are explained under the field", async ({ page }) => {
  await page.goto("/apply");
  const amount = page.getByLabel("Amount (₹)").first();
  await amount.fill("-5000");
  await amount.blur();
  await expect(page.getByText("Amount must be greater than 0")).toBeVisible();
  await expect(amount).toHaveAttribute("aria-invalid", "true");

  await amount.fill("500");
  await page.getByLabel("Paid").first().selectOption("HOURLY");
  const hours = page.getByLabel("Hours per week");
  await hours.focus();
  await hours.blur();
  await expect(page.getByText("Hours per week is required for hourly pay")).toBeVisible();

  await hours.fill("40");
  await expect(page.getByText("Hours per week is required for hourly pay")).toHaveCount(0);
});

test("submitting an incomplete form lists what is missing and stays on the page", async ({ page }) => {
  await page.goto("/apply");
  await page.getByRole("button", { name: "Submit application" }).click();
  await expect(page.getByText("Name is required")).toBeVisible();
  await expect(page.getByText("Amount is required")).toBeVisible();
  await expect(page.getByText(/fields? need(s)? fixing/)).toBeVisible();
  await expect(page).toHaveURL(/\/apply$/);
});

test("the API itself rejects an unknown frequency", async ({ request }) => {
  const res = await request.post("http://localhost:4000/api/applications", {
    data: {
      applicant: { name: "Test", occupation: "Other", location: "Other city", employmentType: "SALARIED" },
      incomeItems: [{ type: "BASE", amount: 5000, frequency: "DAILY" }],
    },
  });
  expect(res.status()).toBe(400);
  const body = await res.json();
  expect(body.errors[0].path).toBe("incomeItems.0.frequency");
  expect(body.errors[0].message).toMatch(/^Unknown frequency/);
});
