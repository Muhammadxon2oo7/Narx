import { defineConfig, devices } from "@playwright/test";

const port = 3210;
const health = (p: number) => `http://localhost:${p}/api/holat`;
const secrets = { SECRET_KEYS: `e2e:${Buffer.alloc(32, 7).toString("base64")}`, BOT_TOKEN: "1:sinov", BOT_USERNAME: "sinov_bot", BOT: "0", MARKET: "0" };
// Testlar alohida bazada ishlaydi, haqiqiy ma'lumotga tegmaydi.
const start = (p: number) => `tsx tests/e2e/seed.ts && NODE_OPTIONS=--require=./tests/e2e/soxta-uzum.cjs next start -p ${p}`;
const database = { DATABASE_PATH: "var/e2e/sinov.db", MARKET_DB_PATH: "var/e2e/bozor.db" };
const secret = "sinov-uchun-ichki-sir-0123456789abcdef";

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
  webServer: process.env.AJRAT
    ? [
        // Server va sayt alohida. Saytning baza yo'li yaroqsiz: bazaga tegishi bilan sinov yiqiladi.
        { command: start(port + 1), url: health(port + 1), env: { ...secrets, ...database, PORT: String(port + 1), APP_URL: `http://localhost:${port}`, BACKEND_SECRET: secret }, reuseExistingServer: false },
        { command: `next start -p ${port}`, url: health(port), env: { PORT: String(port), BOT_USERNAME: "sinov_bot", BACKEND_URL: `http://localhost:${port + 1}`, BACKEND_SECRET: secret, DATABASE_PATH: "/dev/null/yoq", MARKET_DB_PATH: "/dev/null/yoq", REQUIRE_SECRETS: "1" }, reuseExistingServer: false },
      ]
    : { command: start(port), url: health(port), env: { ...secrets, ...database, PORT: String(port) }, reuseExistingServer: false },
});
