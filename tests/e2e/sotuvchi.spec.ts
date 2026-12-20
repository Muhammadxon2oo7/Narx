import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { encodeShare } from "../../src/core/share";
import { execFileSync } from "node:child_process";
import { createHmac } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

/** Har sinovning o'z havolasi bor: havola bir martalik. */
async function enter(page: Page, n: number) {
  const links = JSON.parse(readFileSync("var/e2e/links.json", "utf8")) as string[];
  const token = links[n * 2 + (test.info().project.name === "telefon" ? 0 : 1)]!;
  await page.goto(`/kirish#${token}`);
  await page.getByRole("button", { name: "Kirish" }).click();
  await page.waitForURL("**/dokon");
  return token;
}

/** Cheksiz harakat (kutish belgisi) hisobga kirmaydi. Holat qayta so'raladi: harakat qaytadan boshlansa, eski `finished` va'dasi hech qachon bajarilmaydi. */
const settled = (page: Page) => page.waitForFunction(() => document.getAnimations().every((a) => a.effect?.getTiming().iterations === Infinity || a.playState !== "running"));

/** Bitta nuqtali rasm: sinov marketning rasm serveriga so'rov yubormaydi. */
const DOT = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
test.beforeEach(async ({ page }) => {
  await page.route("https://images.uzum.uz/**", (r) => r.fulfill({ contentType: "image/png", body: DOT }));
  page.on("pageerror", (e) => { throw e; });
  page.on("console", (m) => { if (m.type() === "error" && !/status of 4\d\d/.test(m.text())) throw new Error(m.text()); });
});

test("bosh sahifa: muammo chizmada ko'rinadi, sonlar hisobga mos", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".hero")).toContainText("marketlarda sotadigan tadbirkorlar uchun");
  const n = (s: string) => Number(s.replace(/\D/g, ""));
  // Chizmada nuqtalar o'rni yozilgan narx va zarar chegarasiga mos: qimmat eng o'ngda, arzon zarar hududida, tavsiya do'konlar oralig'idan chiqmaydi. Eng arzonidan yuqori bo'lsa, sababi yozilgan.
  const prices = async (kind: string) => (await page.locator(`.pricemap .${kind} > b`).innerText()).split(/,| dan /).map(n);
  const [shops, [high], [low], [advice]] = await Promise.all([prices("shops"), prices("attention"), prices("loss"), prices("ok")]);
  const floor = n(await page.locator(".pricemap .edge").innerText());
  expect(shops!.length).toBeGreaterThan(1);
  expect(low!).toBeLessThan(floor);
  expect(advice!).toBeGreaterThan(floor);
  expect(advice!).toBeLessThan(Math.max(...shops!));
  if (advice! > Math.min(...shops!)) await expect(page.locator(".pricemap .ok small")).toContainText("chunki");
  await expect(page.locator(".pricemap .attention small")).toContainText(/^[2-9] ta do\u02BBkon/);
  const left = async (kind: string) => (await page.locator(`.pricemap .${kind} .axis .pin`).first().boundingBox())!.x;
  expect(await left("loss")).toBeLessThan(await left("ok"));
  expect(await left("ok")).toBeLessThan(await left("attention"));
  // Bosh sahifadagi panel namuna do'konning o'zi: sonlari ham bir xil.
  const tiles = await page.locator(".window .tile b").allInnerTexts();
  await page.locator(".hero").getByRole("link", { name: "Namuna do\u02BBkonni ko\u02BBrish" }).click();
  await expect(page).toHaveURL(/namuna$/);
  await expect(page.locator(".tile b")).toHaveText(tiles.map((x) => new RegExp(x.replace(/\s+/g, "\\s*"))));
  await page.goto("/");
  // Qidiruv: bazadagi narxlar chiqadi, yozilgan nom tovar qo'shish sahifasiga o'tadi. Bazada yo'g'i ochiq aytiladi.
  await page.getByRole("searchbox", { name: "Tovaringiz nomi" }).fill("JBL Go 4");
  await page.getByRole("button", { name: "Narxini ko\u02BBrish" }).click();
  const box = page.locator(".answerbox");
  await expect(box.getByRole("heading", { name: "JBL Go 4" })).toBeVisible();
  await expect(box.locator(".hits a").first()).toHaveAttribute("href", "https://asaxiy.uz/product/sinov-tovar");
  await expect(page).toHaveURL(/\?q=JBL%20Go%204$/);
  await page.getByRole("searchbox", { name: "Tovaringiz nomi" }).fill("Yo\u02BBq narsa 77");
  await page.keyboard.press("Enter");
  await expect(box).toContainText("hali bazada yo\u02BBq");
  await page.reload();
  await expect(box).toContainText("hali bazada yo\u02BBq");
  await page.getByRole("searchbox", { name: "Tovaringiz nomi" }).fill("JBL Go 4");
  await page.keyboard.press("Enter");
  await page.getByRole("link", { name: "Mening narxim to\u02BBg\u02BBrimi" }).click();
  await expect(page.getByLabel("Tovar nomi")).toHaveValue("JBL Go 4");
  await expect(page.locator(".quote:visible")).toHaveCount(1);
  // Bitta tovarga ikki sahifada ikki xil narx aytilmaydi.
  await page.goto("/namuna/2");
  await expect(page.locator(".advice b").first()).toContainText(new RegExp(String(advice).replace(/\B(?=(\d{3})+$)/g, "\\s*")));
  // Eski ulashilgan havolalar ham ochiladi.
  await page.goto("/?h=h-buzilgan&l=uz");
  await expect(page).toHaveURL(/kalkulyator\?h=h-buzilgan&l=uz$/);
});

test("ikki javobdan narx chiqadi, batafsil va chegirma ishlaydi", async ({ page }) => {
  await page.goto("/kalkulyator");
  // Boshqa sahifaning uslubi shaklga tegib, maydonni siqib qo'ymasin: maydon qog'ozning deyarli butun enini oladi.
  const [field, sheet] = [await page.getByLabel("Qanday tovar?").boundingBox(), await page.locator(".calc > .ask").boundingBox()];
  expect(field!.width).toBeGreaterThan(sheet!.width * 0.8);
  await page.getByLabel("Qanday tovar?").fill("termos");
  await page.getByRole("button", { name: /^Termos/ }).click();
  await page.getByLabel("Bittasini qanchaga oldingiz?").pressSequentially("58000");
  await expect(page.getByLabel("Bittasini qanchaga oldingiz?")).toHaveValue("58\u00A0000");
  // Raqobatchi narxisiz tavsiya berilmaydi: bu faqat tanlangan foyda qoladigan narx.
  await expect(page.locator(".answer .pair")).toContainText("foyda qoladigan narx");
  await expect(page.locator(".answer .pair .mid")).toContainText("93\u00A0300");
  const rival = page.getByLabel("Raqobatchi qanchaga sotyapti?");
  await rival.fill("106000");
  await expect(page.locator(".answer .pair")).toContainText("Tavsiya narx");
  await expect(page.locator(".answer .big")).toContainText("104\u00A0900");
  await rival.fill("70000");
  await expect(page.locator(".answer .pair")).toContainText("ergashmang");
  await expect(page.locator(".answer .big")).toContainText("93\u00A0300");
  await rival.fill("");
  await expect(page.locator(".parts li").filter({ hasText: "Tovarning o\u02BBzi" })).toContainText("58\u00A0000");
  // Yig'indi narxning o'ziga teng
  const parts = await page.locator(".parts li > span:last-child").allInnerTexts();
  const sum = parts.map((s) => Number(s.replace(/\(.*\)/, "").replace(/\D/g, ""))).reduce((a, b) => a + b, 0);
  const price = Number((await page.locator(".answer h3").filter({ hasText: "qayerga ketadi" }).innerText()).match(/^[\d\s\u00A0]+/)![0].replace(/\D/g, ""));
  expect(sum).toBe(price);
  await page.getByText("Chegirma qilsam nima bo\u02BBladi?").click();
  await page.locator("details[open]").getByText("30%", { exact: true }).click();
  await expect(page.locator(".verdict.loss")).toContainText("zarar");
});

test("narx chizig'i klaviatura bilan: chapga surilsa zarar ko'rinadi", async ({ page }) => {
  await page.goto("/kalkulyator");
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
  await page.goto("/kalkulyator");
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
  await page.goto("/kalkulyator");
  await page.getByLabel("Qanday tovar?").fill("termos");
  await page.getByRole("button", { name: /^Termos/ }).waitFor();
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
  await page.goto("/kalkulyator");
  await page.getByRole("button", { name: "Krossovka" }).click();
  await page.locator("#summa").fill("90000");
  await page.getByText("Aniqroq hisoblash").click();
  await page.getByText(/^Katta/).click();
  const size = () => page.getByRole("radio", { name: /^Katta/ });
  await expect(size()).toBeChecked();
  await page.getByRole("button", { name: "Qanchaga olay?" }).click();
  await page.locator("#summa").fill("300000");
  await page.getByText("Aniqroq hisoblash").click();
  await expect(size()).toBeChecked();
});

test("kod yuklanmasdan bosilgan tugma yo'qolmaydi", async ({ page }) => {
  let open = () => {};
  const held = new Promise<void>((done) => { open = done; });
  await page.route("**/_next/static/**/*.js", async (route) => { await held; await route.continue(); });
  await page.goto("/namuna/tovarlar", { waitUntil: "commit" });
  await page.locator(".filters").getByRole("button", { name: /^Zarar/ }).click();
  await expect(page.locator(".goods tbody tr:not(.kind)")).toHaveCount(40);
  open();
  await expect(page.locator(".goods tbody tr:not(.kind)")).toHaveCount(1);
});

test("raqamlar bir xil kenglikda: narx o'zgarganda qator sakramaydi", async ({ page }) => {
  await page.goto("/kalkulyator");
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
  await page.goto(`/kalkulyator?h=${code}`);
  await expect(page.locator("#summa")).toHaveValue("58\u00A0000");
  await expect(page.locator(".line output")).toContainText("109\u00A0000");
  await expect(page.locator(".parts li").filter({ hasText: "Reklamaga" })).toContainText("10\u00A0900");
  const image = await page.locator('meta[property="og:image"]').first().getAttribute("content");
  expect(image).toContain(code);
  const card = await page.request.get(new URL(image!).pathname + new URL(image!).search);
  expect(card.headers()["content-type"]).toBe("image/png");
  await page.goto("/?h=h-buzilgan");
  await expect(page.locator("#summa")).toHaveValue("");
});

test("teskari hisob: qanchaga olsam bo'ladi", async ({ page }) => {
  await page.goto("/kalkulyator");
  await page.getByRole("button", { name: "Qanchaga olay?" }).click();
  await page.getByRole("button", { name: "Ayollar ko\u02BBylagi" }).click();
  await expect(page.getByRole("link", { name: "Uzumda narxini ko\u02BBrish" })).toHaveAttribute("href", /^https:\/\/uzum\.uz\/uz\/search\?query=Ayollar/);
  await page.getByLabel("U yerda shunday tovar qanchaga sotilyapti?").fill("116200");
  await expect(page.locator(".answer .big")).toContainText(/50\u00A00|49\u00A09/);
  // Javob qayerdan chiqqani ochiq turadi: xarajat, foyda va tovarga qolgani sotuv narxiga teng.
  const parts = (await page.locator(".answer .parts li > span:last-child").allInnerTexts()).map((x) => Number(x.replace(/\D/g, "")));
  expect(parts.reduce((x, y) => x + y, 0)).toBe(116_200);
  expect(parts.at(-1)).toBe(50_000);
});

test("eng katta va eng kichik summada sahifa yiqilmaydi", async ({ page }) => {
  await page.goto("/kalkulyator");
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
  await page.goto("/kalkulyator");
  await page.getByRole("button", { name: "Ўзбекча" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("фойда қоладими".slice(0, 5));
  await expect(page.locator("html")).toHaveAttribute("lang", "uz-Cyrl");
  await page.getByRole("button", { name: "Русский" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("прибыль");
});

test("siz va raqobatchi: rasmi bilan yonma-yon turadi, boshqasi tanlansa sonlari almashadi", async ({ page }) => {
  await page.goto("/");
  const duel = page.locator(".versus");
  await expect(duel.locator(".side-of img")).toHaveCount(2);
  const rival = () => duel.locator(".side-of").last().innerText();
  const first = await rival();
  const others = duel.locator(".peers button");
  await expect(others.first()).toHaveAttribute("aria-pressed", "true");
  await others.nth(1).click();
  await expect(others.nth(1)).toHaveAttribute("aria-pressed", "true");
  expect(await rival()).not.toBe(first);
  await expect(duel.getByRole("link", { name: "Sahifasini ochish" })).toHaveAttribute("href", /^https:\/\/uzum\.uz\//);
  // Namuna do'konda ham birinchi ochiladigani o'xshash tovarlar.
  await page.getByRole("link", { name: "Hamma raqobatchilar" }).click();
  await expect(page).toHaveURL(/namuna\/bozor$/);
  await expect(page.getByRole("heading", { name: "Eng ko\u02BBp buyurtma olgan o\u02BBxshash tovarlar" })).toBeVisible();
  // Tovar sahifasida ham shu solishtirish turadi.
  await page.locator("a[href^='/namuna/10#']").first().click();
  await expect(page.locator(".versus .side-of img")).toHaveCount(2);
});

test("namuna do'kon: paneldagi son bosilsa o'sha tovarlar ochiladi, chizmada kun tanlanadi", async ({ page }) => {
  await page.goto("/dokon");
  await expect(page).toHaveURL(/namuna/);
  // Namuna ekanligi har ekranda bitta joyda yoziladi, do'kon yaratish ham bitta tugma.
  await expect(page.getByText("sotuvchi namuna").filter({ visible: true })).toHaveCount(1);
  await expect(page.locator('a[href="/dokon/ulash"]').filter({ visible: true })).toHaveCount(1);
  for (const name of ["Sizdan arzoni bor", "Zararga sotilyapti"]) {
    await page.goto("/namuna");
    const tile = page.locator(".tile").filter({ hasText: name });
    const n = Number(/^\d+/.exec(await tile.locator("b").innerText())![0]);
    await tile.click();
    await expect(page).toHaveURL(/tovarlar\?f=/);
    await expect(page.locator(".goods tbody tr:not(.kind)")).toHaveCount(n);
  }
  // Tushirish tavsiyasi yonida uning narxi ham aytiladi, telefonda ham.
  await page.goto("/namuna/tovarlar");
  await expect(page.getByText("barobar ko\u02BBp sotish kerak").first()).toBeVisible();
  await page.goto("/namuna/1");
  await expect(page.getByRole("heading", { name: "Hozirgi narx haqida" })).toBeVisible();
  const day = page.getByRole("slider", { name: /Kunni tanlang/ });
  await day.focus();
  for (let i = 0; i < 10; i++) await day.press("ArrowLeft");
  await expect(day).toHaveAttribute("aria-valuetext", /489\u00A0000/);
});

test("asosiy grafik: ko'rsatkich va davr almashadi, kun tanlansa soni ko'rinadi", async ({ page }) => {
  await page.goto("/namuna");
  const trend = page.locator(".trend");
  const big = trend.locator(".sumup b");
  const profit = await big.innerText();
  await trend.getByRole("button", { name: "Savdo", exact: true }).click();
  await expect(big).not.toHaveText(profit);
  await trend.getByRole("button", { name: "Sotuv soni" }).click();
  await trend.getByRole("button", { name: "7 kun" }).click();
  await expect(trend.locator(".cols > i")).toHaveCount(7);
  const day = trend.getByRole("slider", { name: "Kunni tanlang" });
  // Yetti kunning soni tepadagi yig'indiga teng.
  let sum = 0;
  await day.focus();
  for (let k = 6; k >= 0; k--) {
    await expect(day).toHaveValue(String(k));
    sum += Number(/: (.*) ta/.exec((await day.getAttribute("aria-valuetext"))!)![1]!.replace(/\D/g, ""));
    await day.press("ArrowLeft");
  }
  expect(Number((await big.innerText()).replace(/\D/g, ""))).toBe(sum);
  await expect(trend.locator(".bubble")).toBeVisible();
});

test("kirmagan odam: faqat nomi va narxi bilan ham tovar saqlanadi", async ({ page }) => {
  await page.goto("/namuna");
  await page.locator('a[href="/dokon/ulash"]').filter({ visible: true }).click();
  await page.getByLabel("Tovar nomi").fill("Zzqx buyum");
  await page.getByLabel("Hozirgi narxingiz").fill("139000");
  // O'z sahifasining havolasi ixtiyoriy, lekin boshqa saytniki jim qabul qilinmaydi.
  await page.getByText("Qo\u02BBshimcha (ixtiyoriy)").click();
  await page.getByLabel("Uzumdagi sahifangiz havolasi").fill("https://example.com/tovar/1");
  await page.getByRole("button", { name: "Saqlash", exact: true }).click();
  await expect(page.locator("main [role=alert]")).toContainText("havolasiga o\u02BBxshamaydi");
  await page.getByLabel("Uzumdagi sahifangiz havolasi").fill("https://uzum.uz/uz/product/zzqx-buyum-424242");
  await page.getByRole("button", { name: "Saqlash", exact: true }).click();
  await page.waitForURL(/dokon\/\d+$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Zzqx buyum");
});

test("tezkor qidiruv: tugma va Ctrl+K bilan ochiladi, tovar va savolga klaviatura bilan o'tadi", async ({ page }) => {
  await page.goto("/namuna");
  const box = page.getByRole("combobox");
  await page.getByRole("button", { name: "Qidirish" }).click();
  await expect(box).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(box).toHaveCount(0);
  await page.keyboard.press("Control+k");
  // Kirill yozuvi ham o'sha tovarni topadi.
  await box.fill("чойнак xiaomi");
  await expect(page.getByRole("option")).toHaveCount(1);
  expect((await new AxeBuilder({ page }).include(".palette").analyze()).violations).toEqual([]);
  await box.press("Enter");
  await expect(page).toHaveURL(/namuna\/\d+$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Kettle");
  await page.keyboard.press("Control+k");
  await box.fill("qqqq");
  await expect(page.getByText("Bunday nom topilmadi")).toBeVisible();
  await box.fill("tahlil");
  await box.press("Enter");
  await expect(page).toHaveURL(/\/tahlil$/);
});

test("kirmagan odam: tovarini yozadi, javobni ko'radi, saqlaydi, narxini yangilaydi va o'chiradi", async ({ page }) => {
  // Har sinov alohida manzildan kelgan odamdek: yangi joy ochish manzil bo'yicha cheklangan.
  await page.goto("/dokon/ulash");
  const save = page.getByRole("button", { name: "Saqlash", exact: true });
  await save.click();
  await expect(page.getByRole("alert").filter({ hasText: "yetishmayapti" })).toContainText("Tovar nomi");
  await page.getByLabel("Tovar nomi").fill("Termos 1 litr");
  // Toifa nomdan o'zi topiladi, odam faqat ikki maydonni to'ldiradi.
  await expect(page.locator(".guess")).toContainText("Termos");
  await page.getByLabel("Hozirgi narxingiz").fill("139000");
  await page.getByLabel("Tannarxi (ixtiyoriy)").fill("61000");
  await page.getByText("Qo\u02BBshimcha (ixtiyoriy)").click();
  await page.getByLabel("1-raqobatchi nomi").fill("Uy olami");
  await page.getByLabel("Hozirgi narxi", { exact: true }).fill("132900");
  const left = page.getByText("Tavsiya narx 131\u00A0500").filter({ visible: true });
  await expect(left).toHaveCount(1);
  const told = /qoladi|(\d[\d\u00A0]*) so/.exec(await page.locator(".three").filter({ visible: true }).innerText());
  expect(told).not.toBeNull();
  await save.click();
  await page.waitForURL(/dokon\/\d+$/);
  await expect(page.getByText("Tavsiya narx 131\u00A0500")).toBeVisible();
  await expect(page.locator(".race")).toContainText("Uy olami");
  await expect(page.locator("main")).not.toContainText("NaN");
  await page.getByRole("button", { name: /Shu narxni qo.ydim/ }).click();
  await expect(page.locator(".three")).toContainText("131\u00A0500");
  await page.goto("/dokon");
  await expect(page.getByText("Ma\u02BClumotingiz shu brauzerda turibdi")).toBeVisible();
  await page.goto("/tahlil?b=raqobat");
  await expect(page.locator(".sellers")).toContainText("Uy olami");
  // Boshqa brauzer bu tovarni ko'rmaydi.
  await page.goto("/dokon/tovarlar");
  await page.locator(".goods").getByRole("link", { name: /Termos 1 litr/ }).first().click();
  await page.waitForURL(/dokon\/\d+$/);
  const url = page.url();
  const other = await (await page.context().browser()!.newContext()).newPage();
  await other.goto(url);
  await expect(other.getByText("Termos 1 litr")).toHaveCount(0);
  await page.locator("summary", { hasText: "Tovar ma\u02BClumoti" }).click();
  await page.getByRole("button", { name: "Tovarni o\u02BBchirish" }).click();
  await page.getByRole("button", { name: "Ha, o\u02BBchirilsin" }).click();
  await page.waitForURL(/tovarlar$/);
  await expect(page.getByText("Termos 1 litr")).toHaveCount(0);
});

test("egasi: tannarx saqlanadi, sozlama qoladi, havola bir marta ishlaydi", async ({ page, browser }) => {
  const token = await enter(page, 0);
  await page.goto("/dokon/tovarlar");
  await page.getByRole("link", { name: /Yumshoq/ }).click();
  await page.waitForURL(/dokon\/\d+$/);
  await page.getByLabel("Qanchaga olgansiz?").fill("30000");
  await page.locator("form").filter({ hasText: "Qanchaga olgansiz?" }).getByRole("button", { name: "Saqlash" }).click();
  await expect(page.getByText("Saqlandi")).toBeVisible();
  await page.reload();
  await page.locator("summary", { hasText: "Tovar ma\u02BClumoti" }).click();
  await expect(page.getByLabel("Qanchaga olgansiz?")).toHaveValue("30\u00A0000");
  await page.goto("/sozlamalar");
  await page.getByRole("group", { name: "Qancha foyda xohlaysiz?" }).getByText("15%").click();
  await expect(page.getByText("Saqlandi")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("group", { name: "Qancha foyda xohlaysiz?" }).getByRole("radio", { name: "15%" })).toBeChecked();
  const step = page.getByRole("group", { name: /necha foiz tushsa/ });
  await step.getByText("5%", { exact: true }).click();
  await expect(page.getByText("Saqlandi")).toBeVisible();
  await page.reload();
  await expect(step.getByRole("radio", { name: "5%", exact: true })).toBeChecked();

  const other = await (await browser.newContext()).newPage();
  await other.goto(`/kirish#${token}`);
  await other.getByRole("button", { name: "Kirish" }).click();
  await expect(other.getByRole("heading", { name: "Havola eskirgan" })).toBeVisible();
  // Boshqa odam tovar raqamini bilsa ham ko'ra olmaydi
  await other.goto("/dokon/1");
  await expect(other).not.toHaveURL(/dokon\/1$/);
});

test("egasi: raqobatchi qo'shiladi, tavsiya chiqadi, qoida saqlanadi, olib tashlanadi", async ({ page }) => {
  await enter(page, 9);
  await page.goto("/dokon/tovarlar");
  await page.getByRole("link", { name: /Termos/ }).click();
  await page.waitForURL(/dokon\/\d+$/);
  const box = page.locator("#raqobatchilar");
  // Raqobatchisi yo'q tovarda bu bo'lim ochiq turadi.
  await box.getByRole("button", { name: "Raqobatchi qo\u02BBshish" }).click();
  await box.getByLabel("Tovar havolasi").fill("shunchaki matn");
  await box.getByLabel("Hozirgi narxi").fill("106000");
  await box.getByRole("button", { name: "Raqobatchi qo\u02BBshish" }).click();
  await expect(box.getByText("Bu tovar havolasiga o\u02BBxshamaydi.")).toBeVisible();
  await box.getByLabel("Tovar havolasi").fill("https://uzum.uz/uz/product/termos-polat-424242?skuId=77");
  await box.getByRole("button", { name: "Raqobatchi qo\u02BBshish" }).click();
  await expect(box.getByText("termos polat")).toBeVisible();
  await expect(page.getByText("Tavsiya narx 104\u00A0900")).toBeVisible();
  await expect(box.getByRole("link", { name: "Sahifasini ochish" })).toHaveAttribute("href", "https://uzum.uz/uz/product/termos-polat-424242?skuId=77");
  await box.getByText("Raqobatchi bilan teng").click();
  await expect(page.getByText("Tavsiya narx 106\u00A0000")).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.reload();
  await box.locator("summary").first().click();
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
  await page.goto("/tahlil?b=raqobat");
  await expect(page.getByText("sotuvchi namuna").filter({ visible: true })).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "Raqobatchi do\u02BBkonlar" })).toBeVisible();
  await page.locator(".sellers a").first().click();
  await expect(page).toHaveURL(/bozor\?q=/);
  await expect(page.getByRole("searchbox")).not.toHaveValue("");
  await page.goto("/tahlil");
  await page.locator(".views").getByRole("link", { name: "Savdo" }).click();
  await expect(page.getByText("Oxirgi 30 kunda sizga taxminan qoldi")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Pul qayerga ketadi" })).toBeVisible();
  await expect(page.locator("main")).not.toContainText("NaN");
  await expect(page.getByText("Oxirgi 7 kunda sizga qoldi")).toBeVisible();
  const day = page.getByRole("slider", { name: /Kunni tanlang/ });
  const before = await day.getAttribute("aria-valuetext");
  await day.focus();
  await day.press("ArrowLeft");
  expect(await day.getAttribute("aria-valuetext")).not.toBe(before);
  // Eski havola ham ishlaydi: narx sinovi endi savdo sahifasida.
  await page.goto("/tahlil?b=sinov");
  await expect(page).toHaveURL(/b=savdo/);
  await expect(page.getByRole("heading", { name: "Narx o\u02BBzgarishlari" })).toBeVisible();
  await enter(page, 10);
  await page.goto("/tahlil?b=raqobat");
  await expect(page.getByRole("heading", { name: /raqobatchi/i }).first()).toBeVisible();
  await page.goto("/tahlil?b=savdo");
  await expect(page.getByRole("heading", { name: "Savdo soni hali yo\u02BBq" })).toBeVisible();
  await expect(page.getByText("Oxirgi 7 kunda")).toHaveCount(0);
});

test("tahlil savoli: javob, saralash, solishtirish va fayl bitta ko'rinishdan chiqadi", async ({ page }) => {
  await page.goto("/tahlil");
  await page.getByRole("link", { name: "Har sotuvdan nima qoladi?" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Har sotuvdan nima qoladi?");
  await expect(page.getByRole("heading", { name: "Nimaga asoslangan" })).toBeVisible();
  await page.getByRole("searchbox").fill("kettle");
  await expect(page.locator(".res tbody tr")).toHaveCount(1);
  await expect(page).toHaveURL(/q=kettle/);
  // Yuklab olingan fayl ham aynan shu qidiruv bilan.
  const csv = await (await page.request.get((await page.getByRole("link", { name: "CSV" }).getAttribute("href"))!)).text();
  expect(csv.trim().split("\r\n")).toHaveLength(2);
  const excel = await page.request.get((await page.getByRole("link", { name: "Excel" }).getAttribute("href"))!);
  expect([excel.status(), (await excel.body()).subarray(0, 2).toString()]).toEqual([200, "PK"]);
  await page.getByRole("searchbox").fill("");
  for (const n of [0, 1]) await page.locator(".res tbody").getByRole("checkbox").nth(n).check();
  await page.getByRole("button", { name: "2 tasini solishtirish" }).click();
  await expect(page.locator(".pairs thead th")).toHaveCount(2);
  const url = page.url();
  await page.goto("/");
  await page.goto(url);
  await expect(page.locator(".pairs thead th")).toHaveCount(2);
  await page.getByRole("button", { name: "Tanlovni tozalash" }).click();
  await expect(page.locator(".res tbody tr").first()).toBeVisible();
  expect((await page.request.get("/api/tahlil?m=constructor")).status()).toBe(404);
});

test("tahlil: chetdan olib kelish hisobi havolada qoladi", async ({ page }) => {
  await page.goto("/tahlil/import");
  await page.getByLabel("Bittasining narxi").fill("45,5");
  await page.getByLabel("Soni").fill("200");
  await page.getByRole("button", { name: "Hisoblash" }).click();
  await expect(page.locator(".res .total")).toContainText("100%");
  await expect(page).toHaveURL(/narx=45/);
  await page.reload();
  await expect(page.locator(".res .total")).toContainText("100%");
});

test("egasi: ko'rinish saqlanadi, ro'yxatdan ochiladi va o'chiriladi", async ({ page }) => {
  await enter(page, 12);
  await page.goto("/tahlil/foyda?s=price.up");
  await page.getByRole("button", { name: "Ko\u02BBrinishni saqlash" }).click();
  await page.getByRole("textbox", { name: "Nomi" }).fill("Arzonlari");
  await page.getByRole("button", { name: "Saqlash", exact: true }).click();
  await expect(page.getByText("Saqlandi")).toBeVisible();
  await page.goto("/tahlil");
  await page.getByRole("link", { name: "Arzonlari" }).click();
  await expect(page).toHaveURL(/foyda\?s=price\.up/);
  await page.goto("/tahlil");
  await page.getByRole("button", { name: /^O\u02BBchirish ?Arzonlari/ }).click();
  await expect(page.getByRole("link", { name: "Arzonlari" })).toHaveCount(0);
});

test("egasi: jadval yuklab olinadi va qaytib o'qiladi", async ({ page }) => {
  await enter(page, 1);
  const csv = await page.request.get("/api/jadval");
  expect(csv.headers()["content-type"]).toContain("text/csv");
  const rows = (await csv.text()).trim().split("\r\n");
  const changed = rows.map((r, i) => (i === 0 ? r : r.split(";").map((c, n) => (n === 5 ? "12345" : c)).join(";"))).join("\r\n");
  await page.goto("/dokon/tannarx");
  await page.locator("input[type=file]").setInputFiles({ name: "t.csv", mimeType: "text/csv", buffer: Buffer.from(changed) });
  await expect(page.getByText(`${rows.length - 1} ta tovarning tannarxi saqlandi.`)).toBeVisible();
});

test("raqobatchilar jadvali: to'ldirib qaytarilsa, tovar sahifasida chiqadi", async ({ page }) => {
  await enter(page, 8);
  await page.goto("/dokon/raqobatchilar");
  const rows = (await (await page.request.get("/api/jadval/raqobatchilar")).text()).trim().split("\r\n");
  const at = rows.findIndex((r) => r.includes("Termos"));
  const id = rows[at]!.split(";")[0];
  rows[at] = rows[at]!.replace(/;;;;$/, ";;https://dokon.example/termos/1;Chorsu savdo;101000");
  await page.locator("input[type=file]").setInputFiles({ name: "r.csv", mimeType: "text/csv", buffer: Buffer.from(rows.join("\r\n")) });
  await expect(page.getByText("1 ta raqobatchi narxi yozildi.")).toBeVisible();
  await page.goto(`/dokon/${id}`);
  await expect(page.locator("#raqobatchilar")).toContainText("Chorsu savdo");
  await expect(page.locator("#raqobatchilar")).toContainText("101\u00A0000");
});

test("narxlar qayerdan: ochiq bazaning oyi, manbasi va ro'yxati ko'rinadi, tovarda bozor o'zgarishi bor", async ({ page }) => {
  await page.goto("/kalkulyator");
  await page.locator(".foot").getByRole("link", { name: "Ma\u02BClumot manbalari" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Ma\u02BClumot manbalari");
  await expect(page.getByRole("row", { name: /^Asaxiy/ })).toContainText("O\u02BBqilyapti");
  // Hali bir marta ham o'qilmagan do'kon "o'qilyapti" deb yozilmaydi.
  await expect(page.getByRole("row", { name: /^Uzum Market/ })).toContainText("Navbatda");
  await expect(page.getByRole("row", { name: /^OLX/ })).toHaveCount(0);
  await page.getByText("O\u02BBqilmaydigan do\u02BBkonlar va sababi").click();
  await expect(page.locator("details[open]").filter({ hasText: "O\u02BBqilmaydigan" })).toContainText("OLX");
  await page.getByText("Bozor narxi", { exact: true }).click();
  await expect(page.getByRole("link", { name: "siat.stat.uz" })).toHaveAttribute("href", "https://siat.stat.uz");
  await expect(page.getByRole("link", { name: "CC BY 4.0" })).toBeVisible();
  await page.getByText("Do\u02BBkonlardagi o\u02BBrtacha narxlar").click();
  await expect(page.locator("details[open] .parts li")).toHaveCount(41);
  await page.goto("/namuna/1");
  await page.getByText("Bozorda narxlar").click();
  await expect(page.locator("details[open]").filter({ hasText: "Bozorda narxlar" })).toContainText("Statistika qo\u02BBmitasining ochiq ma\u02BClumoti");
  await page.goto("/namuna/bozor?k=kuzatuv");
  await page.getByText("Davlat statistikasi").click();
  await expect(page.getByRole("heading", { name: "Sizdagi tovar turlari bozorda" })).toBeVisible();
});

test("o'lchami yozilmagan tovarda narxni ko'tarish emas, o'lchamni yozish tavsiya qilinadi", async ({ page }) => {
  await page.goto("/namuna/tovarlar");
  await page.locator(".goods tr").filter({ hasText: "TP-Link Archer C6U" }).getByRole("link", { name: /Archer/ }).click();
  await expect(page.getByText("Kabinetda qadoq o\u02BBlchamini yozing")).toBeVisible();
  await expect(page.getByText(/Tavsiya narx \d/)).toHaveCount(0);
});

test("boshqa market: komissiya va yetkazish egasidan, bo'laklar narxga teng", async ({ page }) => {
  await page.goto("/kalkulyator");
  await page.getByText("Boshqa market", { exact: true }).click();
  await page.getByLabel("Komissiya, foiz").fill("19,5");
  await page.locator("#summa").fill("58000");
  const warning = page.getByText("Yetkazish haqi kirmagan");
  await expect(warning).toBeVisible();
  await page.getByLabel("Bitta tovarni yetkazish haqi").fill("9000");
  await expect(warning).toHaveCount(0);
  await expect(page.locator(".parts li").filter({ hasText: "Yetkazish" })).toContainText("9\u00A0000");
  const sum = (await page.locator(".answer .parts li > span:last-child").allInnerTexts()).map((s) => Number(s.replace(/\D/g, ""))).reduce((a, b) => a + b, 0);
  const price = Number((await page.locator(".answer h3").filter({ hasText: "qayerga ketadi" }).innerText()).match(/^[\d\s\u00A0]+/)![0].replace(/\D/g, ""));
  expect(sum).toBe(price);
});

test("boshqa market: jadvaldan do'kon qo'shiladi, tannarx ketma-ket yoziladi, jadval yangilanadi", async ({ page }) => {
  await enter(page, 6);
  await page.goto("/dokon/ulash?m=wildberries");
  const file = (body: string) => ({ name: "wb.csv", mimeType: "text/csv", buffer: Buffer.from(body) });
  await page.locator("input[type=file]").setInputFiles(file("Nomi;Narxi;Sotildi\nTermos WB;132 000;41\nKabel WB;45 000;17\nxato qator;;"));
  await expect(page.getByText("2 ta tovar topildi")).toBeVisible();
  const save = page.getByRole("button", { name: "Saqlash va foydani ko\u02BBrish" });
  await save.click();
  await expect(page.getByRole("alert").filter({ hasText: "Komissiya va yetkazish haqini yozing." })).toBeVisible();
  await page.getByLabel("Komissiya, foiz").last().fill("95");
  await page.getByLabel("Bitta tovarni yetkazish haqi").fill("9000");
  await save.click();
  await expect(page.getByRole("alert").filter({ hasText: "90 foizdan oshmaydi" })).toBeVisible();
  await page.getByLabel("Komissiya, foiz").last().fill("19,5");
  await page.getByLabel("Bitta tovarni yetkazish haqi").fill("9000");
  await page.getByLabel("Do\u02BBkon nomi").fill("Mening WB");
  await save.click();
  await page.waitForURL("**/dokon");
  await page.goto("/dokon/tovarlar");
  await page.getByRole("group", { name: "Market bo\u02BByicha" }).getByRole("button", { name: "Wildberries" }).click();
  await expect(page.locator(".goods tbody tr:not(.kind)")).toHaveCount(2);

  // Eng ko'p sotilgani birinchi so'raladi, Enter saqlab keyingisiga o'tkazadi.
  await page.goto("/dokon/tannarx");
  const asks = page.locator(".ask-cost");
  await expect(asks.first()).toContainText("Termos WB");
  await asks.first().locator("input").fill("58000");
  await asks.first().locator("input").press("Enter");
  await expect(asks.nth(1).locator("input")).toBeFocused();
  await expect(asks.first().getByText("Saqlandi")).toBeVisible();
  await page.goto("/tahlil?b=savdo");
  await expect(page.locator(".ranks").first()).toContainText("Termos WB");

  await page.goto("/dokon/tovarlar");
  await page.getByRole("link", { name: "Mening WB: jadvalni yangilash" }).click();
  await page.locator("input[type=file]").setInputFiles(file("Nomi;Narxi;Sotildi\nTermos WB;125 000;44"));
  await expect(page.getByText("1 ta tovar topildi")).toBeVisible();
  await expect(page.getByLabel("Bitta tovarni yetkazish haqi")).toHaveValue("9\u00A0000");
  await save.click();
  await page.waitForURL("**/dokon");
  await page.goto("/dokon/tovarlar");
  const termos = page.locator(".goods tr").filter({ hasText: "Termos WB" });
  await expect(termos).toContainText("125\u00A0000");
  await expect(page.getByText("Kabel WB")).toHaveCount(0);
});

test("do'kondan topilgan narx: manzili bor, bir bosishda raqobatchiga aylanadi, o'xshashi alohida turadi", async ({ page }) => {
  await enter(page, 13);
  await page.goto("/dokon/tovarlar");
  await page.getByRole("link", { name: /^JBL Go 4/ }).first().click();
  await page.waitForURL(/\/dokon\/\d+$/);
  const box = page.getByRole("region", { name: "Do\u02BBkonlarda shu tovar" });
  await expect(box.getByRole("link", { name: /^Asaxiy/ })).toHaveAttribute("href", "https://asaxiy.uz/product/sinov-tovar");
  await expect(box.getByRole("link", { name: /^Olcha/ })).toBeHidden();
  await box.getByRole("button", { name: /^Kuzatish ?: Asaxiy/ }).click();
  await expect(box.getByText("Kuzatuvda")).toBeVisible();
  await expect(page.locator("#raqobatchilar")).toContainText("Asaxiy");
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
  await page.goto("/dokon/ulash?y=kalit");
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

test("botda ulangan do'kon saytda ham ochiladi: Telegramda raqam tanlanadi, sahifa o'zi kiradi", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("banner").getByRole("link", { name: "Kirish" }).click();
  await expect(page).toHaveURL(/kirish$/);
  const link = page.getByRole("link", { name: "Telegram orqali kirish" });
  await expect(link).toHaveAttribute("href", /^https:\/\/t\.me\/sinov_bot\?start=a-/);
  const code = Number(await page.locator(".asknum b").innerText());
  // Havola bilan o'tilganda sahifa nomi mazmunidan bir lahza keyin yoziladi.
  await expect(page).toHaveTitle(/Narxla/);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  // Sahifa yangilansa, o'sha raqam turadi: odam Telegramdan qaytganda adashmaydi.
  await page.reload();
  await expect(page.locator(".asknum b")).toHaveText(String(code));
  const ask = (await link.getAttribute("href"))!.split("start=a-")[1]!;
  expect(execFileSync("node_modules/.bin/tsx", ["tests/e2e/tasdiq.ts", ask, String(code)], { encoding: "utf8" })).toBe("ok");
  await page.waitForURL("**/dokon");
  await expect(page.getByRole("banner").getByRole("link", { name: "Kirish" })).toHaveCount(0);
});

test("kirmagan odamning telefonida tepadagi tugmalar ekrandan chiqib ketmaydi", async ({ page }) => {
  for (const width of [360, 390]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ["/", "/namuna", "/kirish"]) {
      await page.goto(path);
      const box = (await page.getByRole("banner").getByRole("button", { name: /Рус/ }).boundingBox())!;
      expect(box.x + box.width, `${width} ${path}`).toBeLessThanOrEqual(width);
    }
  }
});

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
  // Yangi akkauntda do'kon yo'q, shuning uchun oxirgi manzil namuna. Yo'l-yo'lakay ochilgani kutilsa, keyingi o'tish bekor bo'lib qolardi.
  await page.waitForURL("**/namuna");
  await page.goto("/dokon/ulash?y=kalit");
  await expect(page.getByText("Akkaunt: Begona")).toBeVisible();
});

test("yig'ilgan dastur: ulash, o'qish va uzishda Uzumga faqat GET chiqadi, yozishga urinish to'xtatiladi", async ({ page }) => {
  test.skip(test.info().project.name === "telefon", "bitta jarayonni bir marta tekshirish yetarli");
  await enter(page, 5);
  await page.goto("/dokon/ulash?y=kalit");
  await page.getByLabel("API kalit").fill("soxta-kalit-0123456789");
  await page.locator("input[name=agree]").check();
  await page.getByRole("button", { name: "Do\u02BBkonni ulash" }).click();
  await page.waitForURL("**/dokon");
  await expect.poll(async () => { await page.goto("/dokon/tovarlar"); return page.getByText("Soxta termos").count(); }, { timeout: 15_000 }).toBeGreaterThan(0);
  // Tovarlar sotuvlar o'qilishini kutmaydi: sotuv so'rovi keyinroq ketadi.
  await expect.poll(() => readFileSync("var/e2e/tarmoq.jsonl", "utf8"), { timeout: 15_000 }).toContain("/finance/orders");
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
  for (const url of ["/api/kirish", "/api/kirish/telegram", "/api/tg"]) {
    expect((await request.post(url, { headers: { Origin: "https://begona.example" }, data: { token: "x".repeat(43), initData: "" } })).status()).toBe(403);
  }
  expect((await request.get("/api/jadval")).status()).toBe(401);
  const h = (await request.get("/")).headers();
  expect(h["content-security-policy"]).toContain("'strict-dynamic'");
  expect(h["content-security-policy"]).not.toContain("unsafe-eval");
  expect(h["x-content-type-options"]).toBe("nosniff");
});

for (const path of ["/", "/kalkulyator", "/namuna", "/namuna/1", "/namuna/2", "/namuna/3", "/namuna/tovarlar", "/namuna/bozor", "/namuna/bozor?k=oxshash", "/namuna/bozor?k=dokonlar", "/tahlil", "/tahlil?b=savdo", "/tahlil/orin", "/tahlil/foyda?t=1,2", "/tahlil/import?narx=45&soni=200", "/tahlil/eski-narx", "/tahlil/lugat", "/kengaytma", "/xabarlar", "/dokon/ulash", "/dokon/ulash?m=wildberries", "/dokon/ulash?y=kalit", "/sozlamalar", "/hisob", "/manbalar", "/tariflar", "/brend", "/kirish", "/tg", "/yoq"]) {
  test(`qulaylik va eniga siljish: ${path}`, async ({ page }) => {
    await page.goto(path);
    if (path === "/kalkulyator") {
      await page.getByRole("button", { name: "Atir" }).or(page.getByRole("button", { name: "Krossovka" })).first().click();
      await page.getByLabel("Bittasini qanchaga oldingiz?").fill("90000");
    }
    for (const s of await page.locator("summary").all()) await s.click();
    // Oxirgi bosishdan keyin sahifa siljigan bo'ladi: yopishib turgan sarlavha ostidagi havola kichik deb o'lchanmasin.
    await page.evaluate(() => scrollTo(0, 0));
    await settled(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const found = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    expect(found.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`)).toEqual([]);
  });
}

test("qulaylik va eniga siljish: egasining ekranlari", async ({ page }) => {
  await enter(page, 7);
  // Paket tanlanadi, saqlanadi va sozlamada ko'rinadi. Kaliti bor do'konga mosi Pro.
  await page.goto("/tariflar");
  const pro = page.locator(".plans > li").filter({ has: page.getByRole("heading", { name: /^Pro/ }) });
  await expect(pro).toContainText("sizga mos");
  await pro.getByRole("button", { name: "Shuni tanlash" }).click();
  await expect(pro.getByRole("button", { name: "Tanlangan" })).toBeDisabled();
  await page.getByRole("button", { name: "Yillik, 2 oy bepul" }).click();
  await expect(pro).toContainText("207\u00A0500");
  await page.goto("/sozlamalar");
  await expect(page.getByText("Pro paketi tanlangan", { exact: false })).toBeVisible();
  for (const path of ["/dokon", "/dokon/tovarlar", "/dokon/bozor", "/dokon/tannarx", "/dokon/raqobatchilar", "/tahlil", "/tahlil?b=savdo", "/tahlil/orin", "/tahlil/xarid", "/sozlamalar", "/tariflar", "/dokon/ulash?m=other"]) {
    await page.goto(path);
    for (const s of await page.locator("summary").all()) await s.click();
    // Oxirgi bosishdan keyin sahifa siljigan bo'ladi: yopishib turgan sarlavha ostidagi havola kichik deb o'lchanmasin.
    await page.evaluate(() => scrollTo(0, 0));
    await settled(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(0);
    const found = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    expect(found.violations.map((v) => `${path} ${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`)).toEqual([]);
  }
});
