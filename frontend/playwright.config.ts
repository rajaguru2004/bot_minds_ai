/**
 * End-to-end tests: real browser, real API, real database.
 * Starts the API, the web app and the OCR service if they are not already
 * running (Postgres must be up: `docker compose up -d db`).
 */
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  expect: { timeout: 10_000 },
  workers: 1,
  reporter: [["list"]],
  use: { baseURL: "http://localhost:3001", trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    { command: "npm run start:dev", cwd: "../backend", url: "http://localhost:4000/api/benchmarks/options", reuseExistingServer: true, timeout: 120_000 },
    { command: "npm run dev", url: "http://localhost:3001", reuseExistingServer: true, timeout: 120_000 },
    { command: ".venv/bin/uvicorn main:app --port 8000", cwd: "../ocr-service", url: "http://localhost:8000/health", reuseExistingServer: true, timeout: 300_000 },
  ],
});
