// Module 6 against the seeded salary data (run `npx prisma db seed` first).
import { expect, test } from "@playwright/test";

const calculate = (request: import("@playwright/test").APIRequestContext, location: string, monthlyBase: number) =>
  request.post("http://localhost:4000/api/calculate", {
    data: {
      applicant: { name: "Test", occupation: "Software Development Engineer", location, employmentType: "SALARIED" },
      incomeItems: [{ type: "BASE", amount: monthlyBase, frequency: "MONTHLY" }],
    },
  });

test("a very low salary is flagged below the 10th percentile for the city", async ({ request }) => {
  const { result } = await (await calculate(request, "Chennai", 10000)).json();
  expect(result.benchmark.row.location).toBe("Chennai");
  expect(result.flags.map((f: { code: string }) => f.code)).toContain("BELOW_P10");
});

test("a city without data falls back to All India and says so", async ({ request }) => {
  const { result } = await (await calculate(request, "Other city", 85000)).json();
  expect(result.benchmark.row.location).toBe("All India");
  expect(result.flags.map((f: { code: string }) => f.code)).toContain("BENCHMARK_FALLBACK");
});

test("the form offers the occupations and cities that have salary data", async ({ page }) => {
  await page.goto("/apply");
  await expect(page.getByLabel("Occupation").locator("option", { hasText: "Software Development Engineer" })).toHaveCount(1);
  await expect(page.getByLabel("City").locator("option", { hasText: "Chennai" })).toHaveCount(1);
});
