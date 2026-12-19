import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

/** Har sinovning o'z havolasi bor: havola bir martalik. */
async function enter(page: Page, n: number) {
  const links = JSON.parse(readFileSync("var/e2e/links.json", "utf8")) as string[];
  const token = links[n + (test.info().project.name === "telefon" ? 0 : 12)]!;
  await page.goto(`/kirish#${token}`);
  await page.getByRole("button", { name: "Kirish" }).click();
  await page.waitForURL("**/dokon");
  return token;
}

test.beforeEach(({ page }) => {
  page.on("pageerror", (e) => { throw e; });
  page.on("console", (m) => { if (m.type() === "error" && !/status of 4\d\d/.test(m.text())) throw new Error(m.text()); });
});

test("ikki javobdan narx chiqadi, batafsil va chegirma ishlaydi", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Qanday tovar?").fill("termos");
  await page.getByRole("button", { name: /^Термосы/ }).click();
  await page.getByLabel("Bittasini qanchaga oldingiz?").pressSequentially("58000");
  await expect(page.getByLabel("Bittasini qanchaga oldingiz?")).toHaveValue("58\u00A0000");
  await expect(page.locator(".answer .big")).toContainText("93\u00A0300");
  await page.getByText("Batafsil hisob").click();
  await expect(page.locator(".parts li").filter({ hasText: "Tovarning o\u02BBzi" })).toContainText("58\u00A0000");
  // Yig'indi narxning o'ziga teng
  const parts = await page.locator(".parts li > span:nth-child(2)").allInnerTexts();
  const sum = parts.map((s) => Number(s.replace(/\(.*\)/, "").replace(/\D/g, ""))).reduce((a, b) => a + b, 0);
  const price = Number((await page.locator("details[open] h3").first().innerText()).match(/^[\d\s\u00A0]+/)![0].replace(/\D/g, ""));
  expect(sum).toBe(price);
  await page.getByText("Chegirma qilsam nima bo\u02BBladi?").click();
  await page.locator("details[open]").getByText("30%", { exact: true }).click();
  await expect(page.locator(".verdict.loss")).toContainText("zarar");
});

test("narx chizig'i klaviatura bilan: chapga surilsa zarar ko'rinadi", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Bolalar shapkasi" }).click();
  await page.getByLabel("Bittasini qanchaga oldingiz?").fill("17500");
  const line = page.getByLabel("Narxni surib ko\u02BBring");
  await line.focus();
  const before = Number(await line.inputValue());
  await line.press("ArrowLeft");
  expect(Number(await line.inputValue())).toBe(before - 1_000);
  while (Number(await line.inputValue()) > 34_000) await line.press("ArrowLeft");
  await expect(page.locator(".line")).toHaveAttribute("data-state", "loss");
  await expect(line).toHaveAttribute("aria-valuetext", /zarar/);
});

test("teskari hisob: qanchaga olsam bo'ladi", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Endi olmoqchiman" }).click();
  await page.getByRole("button", { name: "Ayollar ko\u02BBylagi" }).click();
  await page.getByLabel("Uzumda qanchaga sotilyapti?").fill("116200");
  await expect(page.locator(".answer .big")).toContainText(/50\u00A00|49\u00A09/);
});

test("eng katta va eng kichik summada sahifa yiqilmaydi", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Krossovka" }).click();
  const cost = page.getByLabel("Bittasini qanchaga oldingiz?");
  await cost.fill("99999999999");
  await expect(page.getByText("Narx juda katta chiqdi")).toBeVisible();
  await cost.fill("600000000");
  await expect(page.locator(".answer .big")).toBeVisible();
  await page.getByLabel("Narxni surib ko\u02BBring").press("End");
  await cost.fill("1");
  await expect(page.locator(".answer .big")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test("til almashsa sahifa va html belgisi ham almashadi", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Ўзбекча" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("фойда қоладими".slice(0, 5));
  await expect(page.locator("html")).toHaveAttribute("lang", "uz-Cyrl");
  await page.getByRole("button", { name: "Русский" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("прибыль");
});

test("namuna do'kon belgilangan, tovar sahifasida kun tanlanadi", async ({ page }) => {
  await page.goto("/dokon");
  await expect(page).toHaveURL(/namuna/);
  await expect(page.getByText("Namuna ma\u02BClumot")).toBeVisible();
  await page.getByRole("button", { name: /Zarar/ }).click();
  await expect(page.locator(".item")).toHaveCount(1);
  await page.locator(".item").click();
  await expect(page.getByRole("heading", { name: "Nega shunday?" })).toBeVisible();
  const day = page.getByRole("slider", { name: /Kunni tanlang/ });
  await day.focus();
  for (let i = 0; i < 10; i++) await day.press("ArrowLeft");
  await expect(day).toHaveAttribute("aria-valuetext", /99\u00A0000/);
});

test("egasi: tannarx saqlanadi, sozlama qoladi, havola bir marta ishlaydi", async ({ page, browser }) => {
  const token = await enter(page, 0);
  await page.getByRole("link", { name: /Yumshoq/ }).click();
  await page.getByLabel("Qanchaga olgansiz?").fill("30000");
  await page.locator("form").filter({ hasText: "Qanchaga olgansiz?" }).getByRole("button", { name: "Saqlash" }).click();
  await expect(page.getByText("Saqlandi")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Qanchaga olgansiz?")).toHaveValue("30\u00A0000");
  await page.goto("/sozlamalar");
  await page.getByRole("group", { name: "Qancha foyda xohlaysiz?" }).getByText("15%").click();
  await expect(page.getByText("Saqlandi")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("group", { name: "Qancha foyda xohlaysiz?" }).getByRole("radio", { name: "15%" })).toBeChecked();

  const other = await (await browser.newContext()).newPage();
  await other.goto(`/kirish#${token}`);
  await other.getByRole("button", { name: "Kirish" }).click();
  await expect(other.getByRole("heading", { name: "Havola eskirgan" })).toBeVisible();
  // Boshqa odam tovar raqamini bilsa ham ko'ra olmaydi
  await other.goto("/dokon/1");
  await expect(other).toHaveURL(/ulash/);
});

test("egasi: jadval yuklab olinadi va qaytib o'qiladi", async ({ page }) => {
  await enter(page, 1);
  const csv = await page.request.get("/api/jadval");
  expect(csv.headers()["content-type"]).toContain("text/csv");
  const rows = (await csv.text()).trim().split("\r\n");
  const changed = rows.map((r, i) => (i === 0 ? r : r.split(";").map((c, n) => (n === 5 ? "12345" : c)).join(";"))).join("\r\n");
  await page.locator("input[type=file]").setInputFiles({ name: "t.csv", mimeType: "text/csv", buffer: Buffer.from(changed) });
  await expect(page.getByText("9 ta tovarning tannarxi saqlandi.")).toBeVisible();
});

test("egasi: do'kon uzilsa hamma ma'lumot ketadi", async ({ page }) => {
  await enter(page, 2);
  await page.goto("/sozlamalar");
  await page.getByRole("button", { name: "Do\u02BBkonni uzish" }).click();
  await page.getByRole("button", { name: "Ha, uzilsin" }).click();
  await expect(page.getByText(/^Sinov \d+$/)).toHaveCount(0);
  await page.goto("/dokon");
  await expect(page).toHaveURL(/namuna/);
});

test("kalit maydoni: belgisiz yuborilmaydi, kalit sahifada qaytmaydi", async ({ page }) => {
  await enter(page, 3);
  await page.goto("/dokon/ulash");
  await page.getByLabel("API kalit").fill("yashirin-sinov-qiymati");
  await page.getByRole("button", { name: "Do\u02BBkonni ulash" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "belgilang" })).toBeVisible();
  expect(await page.content()).not.toContain("yashirin-sinov-qiymati");
});

test("begona saytdan kelgan so'rov rad etiladi, sarlavhalar joyida", async ({ request }) => {
  for (const url of ["/api/kirish", "/api/tg"]) {
    expect((await request.post(url, { headers: { Origin: "https://begona.example" }, data: { token: "x".repeat(43), initData: "" } })).status()).toBe(403);
  }
  expect((await request.get("/api/jadval")).status()).toBe(401);
  const h = (await request.get("/")).headers();
  expect(h["content-security-policy"]).toContain("'strict-dynamic'");
  expect(h["content-security-policy"]).not.toContain("unsafe-eval");
  expect(h["x-content-type-options"]).toBe("nosniff");
});

for (const path of ["/", "/namuna", "/namuna/1", "/namuna/2", "/xabarlar", "/dokon/ulash", "/sozlamalar", "/hisob", "/kirish", "/tg", "/yoq"]) {
  test(`qulaylik va eniga siljish: ${path}`, async ({ page }) => {
    await page.goto(path);
    if (path === "/") {
      await page.getByRole("button", { name: "Atir" }).or(page.getByRole("button", { name: "Krossovka" })).first().click();
      await page.getByLabel("Bittasini qanchaga oldingiz?").fill("90000");
    }
    for (const s of await page.locator("summary").all()) await s.click();
    await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)));
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const found = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    expect(found.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`)).toEqual([]);
  });
}
