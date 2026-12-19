import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { db } from "@/db";
import { createLocalUser, ownerRepo } from "@/db/repo";
import { demoShop } from "@/demo";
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
for (let n = 1; n <= 24; n++) {
  const id = createLocalUser(db());
  const repo = ownerRepo(db(), id);
  const shop = repo.saveShop(1_000 + n, `Sinov ${n}`, seal("sinov-kaliti", keyContext(id, 1_000 + n)));
  await syncShop(db(), repo.shop(shop)!, { reader });
  links.push(createLoginLink(db(), id));
}
writeFileSync("var/e2e/links.json", JSON.stringify(links));
