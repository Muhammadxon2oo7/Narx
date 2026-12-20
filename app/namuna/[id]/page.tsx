import { freshDemo } from "@/server/demo-live";
import { notFound } from "next/navigation";
import { demoAt, demoShop } from "@/demo";
import { translator } from "@/i18n";
import { currentMarket } from "@/server/market";
import { productProps } from "@/server/product-props";
import { currentLang } from "@/server/web";
import { DemoBanner } from "@/ui/demo-banner";
import { ProductScreen } from "@/ui/product";

export default async function DemoProduct({ params }: { params: Promise<{ id: string }> }) {
  const lang = await currentLang();
  await freshDemo();
  const shop = demoShop(lang);
  const { id } = await params;
  const p = shop.products.find((x) => String(x.id) === id);
  if (!p) notFound();
  return (
    <div className="wrap page stack">
      <DemoBanner t={translator(lang)} />
      <ProductScreen key={p.id} {...productProps(shop.user, p, shop.history(p.id), { worth: shop.advices.get(p.id)?.worth ?? null, rivals: shop.rivals.filter((r) => r.product_id === p.id), changes: shop.changes.filter((c) => c.product_id === p.id), days: shop.rivalDays }, shop.products.filter((x) => x.external_product === p.external_product), await currentMarket(), shop, demoAt())} kin={shop.kin(p)} demo />
    </div>
  );
}
