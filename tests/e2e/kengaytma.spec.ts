import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, expect, test } from "@playwright/test";

/** Uzum o'rnida sinov sahifasi: haqiqiy saytga so'rov ketmaydi. */
const uzum = (id: number, price: number) => `<!doctype html><title>x</title><script type="application/ld+json">${JSON.stringify({
  "@graph": [{ "@type": "Product", "@id": `https://uzum.uz/uz/product/begona-${id}`, name: "Begona termos", sku: "71", offers: { "@type": "Offer", priceCurrency: "UZS", price, availability: "https://schema.org/InStock", seller: { name: "Do'kon B" } } }],
})}</script>`;

test("yuklab olingan kengaytma: kod bilan ulanadi, faqat kuzatuvdagi tovar narxini yuboradi", async ({ baseURL, request }) => {
  test.skip(test.info().project.name !== "kompyuter", "kengaytma faqat kompyuterda");
  const dir = mkdtempSync(join(tmpdir(), "narxla-k-"));
  writeFileSync(join(dir, "k.zip"), await (await request.get("/api/kengaytma")).body());
  execFileSync("unzip", ["-q", "k.zip"], { cwd: dir });
  const root = join(dir, "narxla-kengaytma");
  const context = await chromium.launchPersistentContext(join(dir, "profil"), { channel: "chromium", baseURL, locale: "uz", args: [`--disable-extensions-except=${root}`, `--load-extension=${root}`] });
  try {
    let price = 106_000;
    const opened = (id: number) => `https://uzum.uz/uz/product/begona-${id}?skuId=71`;
    await context.route("https://uzum.uz/**", (r) => r.fulfill({ contentType: "text/html", body: uzum(Number(/-(\d+)/.exec(r.request().url())![1]), price) }));

    const page = await context.newPage();
    await page.goto(`/kirish#${(JSON.parse(readFileSync("var/e2e/links.json", "utf8")) as string[])[11 * 2 + 1]}`);
    await page.getByRole("button", { name: "Kirish" }).click();
    await page.waitForURL("**/dokon");
    await page.goto("/kengaytma");
    await page.getByRole("button", { name: "Kod olish" }).click();
    const code = await page.getByLabel("Kod faqat hozir ko\u02BBrinadi").inputValue();

    const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent("serviceworker"));
    // Kengaytmaning o'zi yuborgan har bir so'rov yozib boriladi.
    await worker.evaluate(() => {
      const g = globalThis as any;
      const real = g.fetch.bind(g);
      g.sent = [];
      g.fetch = (url: string, init: any) => (g.sent.push({ url, method: init.method, body: init.body ?? null }), real(url, init));
    });
    const sent = () => worker.evaluate(() => (globalThis as any).sent as { url: string; method: string; body: string | null }[]);
    const popup = await context.newPage();
    await popup.goto(`chrome-extension://${new URL(worker.url()).host}/oyna.html`);
    await popup.getByLabel("Ulash kodi").fill("notogri-kod-notogri-kod");
    await popup.getByRole("button", { name: "Ulash" }).click();
    await expect(popup.getByRole("alert")).toContainText("Yangisini oling");
    await popup.getByLabel("Ulash kodi").fill(code);
    await popup.getByRole("button", { name: "Ulash" }).click();
    await expect(popup.getByText("Kuzatuvda 0 ta raqobatchi.")).toBeVisible();

    // Kuzatuvda yo'q sahifa: hech narsa yuborilmaydi.
    const shop = await context.newPage();
    await shop.goto(opened(500_001));
    const inTab = (url: string, message: unknown) => popup.evaluate(async ([u, m]) => {
      const tab = (await (globalThis as any).chrome.tabs.query({})).find((t: any) => t.id !== undefined && t.index === (u as number));
      return (globalThis as any).chrome.tabs.sendMessage(tab.id, m);
    }, [context.pages().indexOf(shop), message] as const).then((x) => (expect(x, url).toBeTruthy(), x));
    const read = await inTab(opened(500_001), "oqi");
    expect(read).toMatchObject({ product: 500_001, sku: 71, skus: [{ price: 106_000 }] });
    expect((await sent()).every((r) => r.method === "GET" && r.url === `${baseURL}/api/kuzatuv` && r.body === null)).toBe(true);

    // Qo'shiladi, keyin sahifa yana ochilganda narx o'zi yangilanadi.
    const termos = await popup.evaluate(async () => (await (globalThis as any).chrome.runtime.sendMessage({})).state.products.find((p: any) => /Termos/.test(p.title)).id);
    await popup.evaluate((m) => (globalThis as any).chrome.runtime.sendMessage(m), { add: { page: read, for: termos } });
    await page.goto(`/dokon/${termos}`);
    await page.locator("#raqobatchilar > summary").click();
    await expect(page.locator("#raqobatchilar").getByText("Do'kon B")).toBeVisible();
    price = 104_000;
    const before = (await sent()).length;
    await shop.reload();
    await expect.poll(async () => (await sent()).slice(before).map((r) => r.method)).toEqual(["POST"]);
    await expect(async () => { await page.reload(); await expect(page.locator(".race").getByText("104\u00A0000").first()).toBeVisible({ timeout: 1_000 }); }).toPass();
    await expect(page.getByText("Tavsiya narx 102\u00A0900")).toBeVisible();
    // Boshqa do'kon: sahifa o'quvchisi haqiqiy brauzerda, oynasi esa shu natija bilan sinaladi.
    await context.route("https://dokon.example/**", (r) => r.fulfill({ contentType: "text/html", body: `<!doctype html><title>Termos</title><meta property="og:title" content="Chet termos"><meta property="product:price:currency" content="UZS"><meta property="product:price:amount" content="103 500">` }));
    const other = await context.newPage();
    await other.goto("https://dokon.example/termos/9?utm_source=x");
    const found = await other.evaluate(readFileSync(join(root, "dokon.js"), "utf8"));
    expect(found).toEqual({ url: "https://dokon.example/termos/9", title: "Chet termos", seller: "dokon.example", price: 103_500, inStock: true });
    const open = (result: unknown) => popup.evaluate(async (x) => {
      const g = globalThis as any;
      Object.defineProperty(g.chrome.tabs, "query", { value: async () => [{ id: 999_999 }], configurable: true });
      Object.defineProperty(g.chrome.scripting, "executeScript", { value: async () => [{ result: x }], configurable: true });
      await g.start((await g.chrome.runtime.sendMessage({})).state);
    }, result);
    const quiet = (await sent()).length;
    await open(found);
    await expect(popup.getByText("103\u00A0500")).toBeVisible();
    // Qo'shish bosilmaguncha sahifa haqida hech narsa yuborilmaydi.
    expect((await sent()).slice(quiet).every((r) => r.method === "GET")).toBe(true);
    await popup.getByLabel("Qaysi tovaringizga").selectOption(String(termos));
    await popup.getByRole("button", { name: "Kuzatuvga qo\u02BBshish" }).click();
    await expect(popup.getByText("Kuzatuvda. Narxi yangilandi.")).toBeVisible();
    await open({ ...(found as object), price: null });
    await popup.getByLabel("Narxi, so\u02BBmda").fill("99 900");
    await popup.getByRole("button", { name: "Narxni yozish" }).click();
    await expect(popup.getByText("99\u00A0900")).toBeVisible();
    await page.goto(`/dokon/${termos}`);
    await expect(page.locator("#raqobatchilar")).toContainText("99\u00A0900");
    await page.goto("/xabarlar");
    await expect(page.getByText(/raqobatchi arzonlashtirdi/)).toBeVisible();
  } finally {
    await context.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("kengaytma manzili kodsiz va buzuq so'rovda yopiq", async ({ request }) => {
  expect((await request.get("/api/kuzatuv")).status()).toBe(401);
  expect((await request.post("/api/kuzatuv", { headers: { Authorization: "Bearer " + "a".repeat(43) }, data: {} })).status()).toBe(401);
});
