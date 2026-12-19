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
    await page.goto(`/kirish#${(JSON.parse(readFileSync("var/e2e/links.json", "utf8")) as string[])[11 + 12]}`);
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
    await expect(page.locator("#raqobatchilar").getByText("Do'kon B")).toBeVisible();
    price = 104_000;
    const before = (await sent()).length;
    await shop.reload();
    await expect.poll(async () => (await sent()).slice(before).map((r) => r.method)).toEqual(["POST"]);
    await expect(async () => { await page.reload(); await expect(page.locator("#raqobatchilar").getByText("104\u00A0000").first()).toBeVisible({ timeout: 1_000 }); }).toPass();
    await expect(page.getByText("Tavsiya narx 102\u00A0900")).toBeVisible();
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
