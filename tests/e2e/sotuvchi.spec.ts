import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { encodeShare } from "../../src/core/share";
import { createHmac } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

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
  await page.getByRole("button", { name: /Термосы/ }).click();
  await page.getByLabel("Bittasini qanchaga oldingiz?").pressSequentially("58000");
  await expect(page.getByLabel("Bittasini qanchaga oldingiz?")).toHaveValue("58\u00A0000");
  await expect(page.locator(".answer .big")).toContainText("93\u00A0300");
  await page.getByText("Batafsil hisob").click();
  await expect(page.locator(".parts li").filter({ hasText: "Tovarning o\u02BBzi" })).toContainText("58\u00A0000");
  // Yig'indi narxning o'ziga teng
  const parts = await page.locator(".parts li > span:last-child").allInnerTexts();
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

test("narx chizig'i sichqoncha va barmoq bilan suriladi", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Bolalar shapkasi" }).click();
  await page.getByLabel("Bittasini qanchaga oldingiz?").fill("17500");
  const line = page.getByLabel("Narxni surib ko\u02BBring");
  await line.scrollIntoViewIfNeeded();
  const before = Number(await line.inputValue());
  const box = (await line.boundingBox())!;
  const share = (before - Number(await line.getAttribute("min"))) / (Number(await line.getAttribute("max")) - Number(await line.getAttribute("min")));
  const [x, y] = [box.x + box.width * share, box.y + box.height / 2];
  const touch = test.info().project.name === "telefon";
  const cdp = touch ? await page.context().newCDPSession(page) : null;
  const at = async (type: "touchStart" | "touchMove" | "touchEnd", px: number) => cdp!.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: px, y }] });
  if (touch) {
    await at("touchStart", x);
    for (let i = 1; i <= 10; i++) await at("touchMove", x - (box.width * share * i) / 12);
    await at("touchEnd", x);
  } else {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - (box.width * share * 10) / 12, y, { steps: 10 });
    await page.mouse.up();
  }
  await expect.poll(async () => Number(await line.inputValue())).toBeLessThan(before - 5_000);
  await expect(page.locator(".line")).toHaveAttribute("data-state", "loss");
});

test("telefonda klaviatura ochiq turganda ham eng past narx ko'rinadi, Enter natijaga olib boradi", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto("/");
  await page.getByLabel("Qanday tovar?").fill("termos");
  await page.getByRole("button", { name: /Термосы/ }).waitFor();
  await page.getByLabel("Qanday tovar?").press("Enter");
  const cost = page.locator("#summa");
  await expect(cost).toBeFocused();
  await cost.pressSequentially("50");
  await page.getByRole("button", { name: /50.000 so.m qilish/ }).click();
  await expect(page.locator(".peek")).toContainText("81\u00A0700");
  await expect(page.locator(".peek")).toBeInViewport();
  await cost.press("Enter");
  await expect(page.locator(".answer .big")).toBeInViewport();
});

test("o'lcham rejim almashganda yo'qolmaydi", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Krossovka" }).click();
  await page.locator("#summa").fill("90000");
  await page.getByText("Aniqroq hisoblash").click();
  await page.getByText(/^Katta/).click();
  const size = () => page.getByRole("radio", { name: /^Katta/ });
  await expect(size()).toBeChecked();
  await page.getByRole("button", { name: "Endi olmoqchiman" }).click();
  await page.locator("#summa").fill("300000");
  await page.getByText("Aniqroq hisoblash").click();
  await expect(size()).toBeChecked();
});

test("kod yuklanmasdan bosilgan tugma yo'qolmaydi", async ({ page }) => {
  let open = () => {};
  const held = new Promise<void>((done) => { open = done; });
  await page.route("**/_next/static/**/*.js", async (route) => { await held; await route.continue(); });
  await page.goto("/namuna", { waitUntil: "commit" });
  await page.getByRole("button", { name: /Zarar/ }).click();
  await expect(page.locator(".item")).toHaveCount(9);
  open();
  await expect(page.locator(".item")).toHaveCount(1);
});

test("raqamlar bir xil kenglikda: narx o'zgarganda qator sakramaydi", async ({ page }) => {
  await page.goto("/");
  const widths = await page.evaluate(async () => {
    await document.fonts.ready;
    return [..."0123456789"].map((c) => {
      const s = document.createElement("span");
      s.style.fontSize = "100px";
      s.textContent = c;
      document.body.append(s);
      const w = s.getBoundingClientRect().width;
      s.remove();
      return Math.round(w);
    });
  });
  expect(new Set(widths).size).toBe(1);
});

test("ulashilgan havola aynan o'sha hisobni ochadi, rasmi ham bor", async ({ page }) => {
  const code = encodeShare({ cat: 11931, price: 109_000, margin: 2_000, form: { cost: 58_000, litres: null, tax: "yatt", ads: 1_000, returns: 500, payout: "biweekly", other: 0, delivery: null } })!;
  await page.goto(`/?h=${code}`);
  await expect(page.locator("#summa")).toHaveValue("58\u00A0000");
  await expect(page.locator(".line output")).toContainText("109\u00A0000");
  await page.getByText("Batafsil hisob").click();
  await expect(page.locator(".parts li").filter({ hasText: "Reklamaga" })).toContainText("10\u00A0900");
  const image = await page.locator('meta[property="og:image"]').first().getAttribute("content");
  expect(image).toContain(code);
  const card = await page.request.get(new URL(image!).pathname + new URL(image!).search);
  expect(card.headers()["content-type"]).toBe("image/png");
  await page.goto("/?h=h-buzilgan");
  await expect(page.locator("#summa")).toHaveValue("");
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

test("egasi: raqobatchi qo'shiladi, tavsiya chiqadi, qoida saqlanadi, olib tashlanadi", async ({ page }) => {
  await enter(page, 9);
  await page.getByRole("link", { name: /Termos/ }).click();
  const box = page.locator("#raqobatchilar");
  await box.getByRole("button", { name: "Raqobatchi qo\u02BBshish" }).click();
  await box.getByLabel("Uzumdagi havolasi").fill("https://example.com/product/x-5");
  await box.getByLabel("Hozirgi narxi").fill("106000");
  await box.getByRole("button", { name: "Raqobatchi qo\u02BBshish" }).click();
  await expect(box.getByText("Bu Uzumdagi tovar havolasiga o\u02BBxshamaydi.")).toBeVisible();
  await box.getByLabel("Uzumdagi havolasi").fill("https://uzum.uz/uz/product/termos-polat-424242?skuId=77");
  await box.getByRole("button", { name: "Raqobatchi qo\u02BBshish" }).click();
  await expect(box.getByText("termos polat")).toBeVisible();
  await expect(page.getByText("Tavsiya narx 104\u00A0900")).toBeVisible();
  await expect(box.getByRole("link", { name: "Uzumda ochish" })).toHaveAttribute("href", "https://uzum.uz/uz/product/termos-polat-424242?skuId=77");
  await box.getByText("Raqobatchi bilan teng").click();
  await expect(page.getByText("Tavsiya narx 106\u00A0000")).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.reload();
  await expect(box.getByRole("radio", { name: "Raqobatchi bilan teng" })).toBeChecked();
  await box.getByRole("button", { name: "Narxni yangilash" }).click();
  await box.getByLabel(/yangi narxi/).fill("50000");
  await box.getByRole("button", { name: "Saqlash" }).click();
  await expect(page.getByText("Raqobatchi narxini tekshiring")).toBeVisible();
  await page.getByRole("button", { name: "Tekshirdim, to\u02BCg\u02BBri" }).or(page.getByRole("button", { name: /Tekshirdim/ })).first().click();
  await expect(page.getByText("Bu raqobatchiga ergashmang")).toBeVisible();
  await box.getByRole("button", { name: "Olib tashlash" }).click();
  await expect(box.getByText("termos polat")).toHaveCount(0);
});

test("tahlil: namunada haftalik natija, narx natijasi va kun tanlash ishlaydi; yangi do'konda raqam o'ylab topilmaydi", async ({ page }) => {
  await page.goto("/tahlil");
  await expect(page.getByText("Namuna ma\u02BClumot")).toBeVisible();
  await expect(page.getByText("Oxirgi 7 kunda sizga qoldi")).toBeVisible();
  const day = page.getByRole("slider", { name: /Kunni tanlang/ });
  const before = await day.getAttribute("aria-valuetext");
  await day.focus();
  await day.press("ArrowLeft");
  expect(await day.getAttribute("aria-valuetext")).not.toBe(before);
  await enter(page, 10);
  await page.goto("/tahlil");
  await expect(page.getByRole("heading", { name: "Sotuvlar yig\u02BBilyapti" })).toBeVisible();
  await expect(page.getByText("Oxirgi 7 kunda")).toHaveCount(0);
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

const initData = (id: number, name: string) => {
  const p: Record<string, string> = { auth_date: String(Math.floor(Date.now() / 1000)), user: JSON.stringify({ id, first_name: name }) };
  const secret = createHmac("sha256", "WebAppData").update("1:sinov").digest();
  p.hash = createHmac("sha256", secret).update(Object.keys(p).sort().map((k) => `${k}=${p[k]}`).join("\n")).digest("hex");
  return new URLSearchParams(p).toString();
};

test("begona havola ochiq akkauntni jim almashtirmaydi", async ({ page }) => {
  await enter(page, 4);
  const session = async () => (await page.context().cookies()).find((c) => c.name === "narxla")!.value;
  const mine = await session();
  await page.goto("about:blank");
  await page.goto(`/tg#tgWebAppData=${encodeURIComponent(initData(900_001, "Begona"))}`);
  await expect(page.getByRole("heading", { name: "Qaysi akkaunt?" })).toBeVisible();
  await page.waitForTimeout(300);
  expect(await session()).toBe(mine);
  await page.getByRole("button", { name: /Begona/ }).click();
  await page.waitForURL(/dokon|namuna/);
  await page.goto("/dokon/ulash");
  await expect(page.getByText("Akkaunt: Begona")).toBeVisible();
});

test("yig'ilgan dastur: ulash, o'qish va uzishda Uzumga faqat GET chiqadi, yozishga urinish to'xtatiladi", async ({ page }) => {
  test.skip(test.info().project.name === "telefon", "bitta jarayonni bir marta tekshirish yetarli");
  await enter(page, 5);
  await page.goto("/dokon/ulash");
  await page.getByLabel("API kalit").fill("soxta-kalit-0123456789");
  await page.locator("input[name=agree]").check();
  await page.getByRole("button", { name: "Do\u02BBkonni ulash" }).click();
  await page.waitForURL("**/dokon");
  await expect.poll(async () => { await page.reload(); return page.getByText("Soxta termos").count(); }, { timeout: 15_000 }).toBeGreaterThan(0);
  writeFileSync("var/e2e/urinish", "");
  await expect.poll(() => existsSync("var/e2e/urinish.json")).toBe(true);
  const tries = JSON.parse(readFileSync("var/e2e/urinish.json", "utf8")) as Record<string, string>;
  expect(Object.keys(tries)).toHaveLength(7);
  expect(new Set(Object.values(tries))).toEqual(new Set(["ReadOnlyViolation"]));
  const sent = readFileSync("var/e2e/tarmoq.jsonl", "utf8").trim().split("\n").map((l) => JSON.parse(l) as { via: string; method: string; path: string; headers: string[] });
  expect(new Set(sent.map((s) => `${s.via} ${s.method} ${s.path}`))).toEqual(new Set(["fetch GET /api/seller-openapi/v1/shops", "fetch GET /api/seller-openapi/v1/product/shop/7001", "fetch GET /api/seller-openapi/v1/finance/orders"]));
  for (const s of sent) expect(s.headers.sort()).toEqual(["accept", "authorization"]);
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

for (const path of ["/", "/namuna", "/namuna/1", "/namuna/2", "/namuna/3", "/tahlil", "/kengaytma", "/xabarlar", "/dokon/ulash", "/sozlamalar", "/hisob", "/brend", "/kirish", "/tg", "/yoq"]) {
  test(`qulaylik va eniga siljish: ${path}`, async ({ page }) => {
    await page.goto(path);
    if (path === "/") {
      await page.getByRole("button", { name: "Atir" }).or(page.getByRole("button", { name: "Krossovka" })).first().click();
      await page.getByLabel("Bittasini qanchaga oldingiz?").fill("90000");
    }
    for (const s of await page.locator("summary").all()) await s.click();
    // Cheksiz harakat (kutish belgisi) tugamaydi, almashgan sahifaniki esa bekor bo'ladi.
    await page.evaluate(() => Promise.allSettled(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished)).then(() => {}));
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const found = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    expect(found.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`)).toEqual([]);
  });
}
