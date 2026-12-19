import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { db } from "@/db";
import { createLocalUser, ownerRepo } from "@/db/repo";
import { openMarket, saveOffer } from "@/collect/store";
import { demoShop } from "@/demo";
import { searchTitle } from "@/server/offers";
import { seal } from "@/server/crypto";
import { createLoginLink } from "@/server/session";
import { keyContext, syncShop } from "@/sync/shop";
import type { UzumReader } from "@/uzum/client";

/** Har test uchun alohida sotuvchi: testlar bir-biriga xalaqit bermaydi. */
rmSync("var/e2e", { recursive: true, force: true });
mkdirSync("var/e2e", { recursive: true });
const demo = demoShop();
const reader = {
  shops: async () => [],
  sales: async () => [],
  products: async () =>
    demo.products.map((p) => ({
      productId: p.external_product, title: p.title, category: null, commission: null,
      skuList: [{ skuId: p.external_sku, skuTitle: p.variant, skuFullTitle: null, characteristics: null, price: p.price, purchasePrice: p.cost, commission: 25, archived: false, quantityActive: p.stock, quantityFbs: 0 }],
    })),
} as unknown as UzumReader;

const links: string[] = [];
for (let n = 1; n <= 26; n++) {
  const id = createLocalUser(db());
  const repo = ownerRepo(db(), id);
  const shop = repo.saveShop(1_000 + n, `Sinov ${n}`, seal("sinov-kaliti", keyContext(id, 1_000 + n)));
  await syncShop(db(), repo.shop(shop)!, { reader });
  links.push(createLoginLink(db(), id));
}
// Yig'uvchi yozib qo'ygandek: termosga bitta aynan shu va bitta o'xshash taklif.
const market = openMarket(process.env.MARKET_DB_PATH!);
const first = demo.products.find((p) => p.title.startsWith("Termos"))!;
market.prepare("INSERT INTO sources (id, read_at) VALUES ('asaxiy', ?), ('olcha', ?)").run(new Date().toISOString(), new Date().toISOString());
const wanted = Number(market.prepare("INSERT INTO wants (title, asked_at) VALUES (?, ?)").run(searchTitle(first), new Date().toISOString()).lastInsertRowid);
for (const [source, url, price, score] of [["asaxiy", "https://asaxiy.uz/product/sinov-tovar", first.price - 4_000, 94], ["olcha", "https://olcha.uz/ru/product/view/sinov-oxshash", first.price + 9_000, 66]] as const) {
  const offer = saveOffer(market, source, url, { title: `${first.title} sinov`, brand: null, code: null, category: null, price, old: null, inStock: true, method: "jsonld+text" }, new Date(), { tag: null, changed: null });
  market.prepare("INSERT INTO matches (want, offer, score) VALUES (?, ?, ?)").run(wanted, offer, score);
}
market.close();
writeFileSync("var/e2e/links.json", JSON.stringify(links));
