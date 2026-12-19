import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { db } from "@/db";
import { createLocalUser, ownerRepo } from "@/db/repo";
import { openMarket, saveOffer } from "@/collect/store";
import { testShop } from "../fixtures/shop";
import { searchTitle } from "@/server/offers";
import { seal } from "@/server/crypto";
import { createLoginLink } from "@/server/session";
import { keyContext, syncShop } from "@/sync/shop";
import { importTable } from "@/sync/table";
import type { UzumReader } from "@/uzum/client";

/** Har test uchun alohida sotuvchi: testlar bir-biriga xalaqit bermaydi. */
rmSync("var/e2e", { recursive: true, force: true });
mkdirSync("var/e2e", { recursive: true });
const demo = testShop();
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
for (let n = 1; n <= 28; n++) {
  const id = createLocalUser(db());
  const repo = ownerRepo(db(), id);
  const shop = repo.saveShop(1_000 + n, `Sinov ${n}`, seal("sinov-kaliti", keyContext(id, 1_000 + n)));
  await syncShop(db(), repo.shop(shop)!, { reader });
  links.push(createLoginLink(db(), id));
}
// Yig'uvchi yozib qo'ygandek: oxirgi ikki sotuvchining tovariga bitta aynan shu va bitta o'xshash taklif.
const own = { title: "JBL Go 4 kolonka", variant: null, price: 590_000 };
for (const id of [links.length - 1, links.length]) {
  const shop = ownerRepo(db(), id).addTableShop({ marketplace: "other", name: "Ovoz", commission: 0, delivery: 0 });
  importTable(db(), id, shop, [{ ...own, code: null, cost: 400_000, stock: 5, sold: 3, commission: null, delivery: null }]);
}
const market = openMarket(process.env.MARKET_DB_PATH!);
const at = new Date();
market.prepare("INSERT INTO sources (id, read_at) VALUES ('asaxiy', ?), ('olcha', ?)").run(at.toISOString(), at.toISOString());
const wanted = Number(market.prepare("INSERT INTO wants (title, asked_at) VALUES (?, ?)").run(searchTitle(own), at.toISOString()).lastInsertRowid);
for (const [source, url, title, price] of [["asaxiy", "https://asaxiy.uz/product/sinov-tovar", "JBL Go 4 Black simsiz kolonka", 560_000], ["olcha", "https://olcha.uz/ru/product/view/sinov-oxshash", "Портативная колонка JBL Go 4 Pro", 690_000]] as const) {
  const offer = saveOffer(market, source, url, { title, brand: null, code: null, category: null, price, old: null, inStock: true, method: "jsonld+text" }, at, { tag: null, changed: null });
  market.prepare("INSERT INTO matches (want, offer, score) VALUES (?, ?, 90)").run(wanted, offer);
}
market.close();
writeFileSync("var/e2e/links.json", JSON.stringify(links));
