import { notFound } from "next/navigation";
import { demoShop } from "@/demo";
import { translator } from "@/i18n";
import { currentMarket } from "@/server/market";
import { productProps } from "@/server/product-props";
import { currentLang } from "@/server/web";
import { DemoBanner } from "@/ui/demo-banner";
import { ProductScreen } from "@/ui/product";

export default async function DemoProduct({ params }: { params: Promise<{ id: string }> }) {
  const lang = await currentLang();
  const shop = demoShop(new Date(), lang);
  const { id } = await params;
  const p = shop.products.find((x) => String(x.id) === id);
  if (!p) notFound();
  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="wrap" style={{ width: "100%" }}><DemoBanner t={translator(lang)} /></div>
      <ProductScreen key={p.id} {...productProps(shop.user, p, shop.history(p.id), { rivals: shop.rivals.filter((r) => r.product_id === p.id), changes: shop.changes.filter((c) => c.product_id === p.id) }, shop.products.filter((x) => x.external_product === p.external_product), await currentMarket())} demo />
    </div>
  );
}
