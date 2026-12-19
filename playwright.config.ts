import { defineConfig, devices } from "@playwright/test";

const port = 3210;
export default defineConfig({
  testDir: "tests/e2e",
  outputDir: "test-results",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? "github" : "line",
  use: { baseURL: `http://localhost:${port}`, locale: "uz" },
  projects: [
    { name: "telefon", use: { ...devices["Pixel 7"] } },
    { name: "kompyuter", use: { ...devices["Desktop Chrome"], colorScheme: "dark" } },
  ],
  webServer: {
    // Testlar alohida bazada ishlaydi, haqiqiy ma'lumotga tegmaydi.
    command: `tsx tests/e2e/seed.ts && NODE_OPTIONS=--require=./tests/e2e/soxta-uzum.cjs next start -p ${port}`,
    url: `http://localhost:${port}/api/holat`,
    env: { DATABASE_PATH: "var/e2e/sinov.db", SECRET_KEYS: `e2e:${Buffer.alloc(32, 7).toString("base64")}`, PORT: String(port), BOT_TOKEN: "1:sinov", BOT: "0" },
    reuseExistingServer: false,
  },
});
