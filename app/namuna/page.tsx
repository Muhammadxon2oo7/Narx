import type { Metadata } from "next";
import { demoShop } from "@/demo";
import { translator } from "@/i18n";
import { board } from "@/server/board";
import { asPrice } from "@/server/watch";
import { cheapest } from "@/core/advice";
import { currentLang } from "@/server/web";
import { Board, ShopHead } from "@/ui/board";
import { DemoBanner } from "@/ui/demo-banner";

export async function generateMetadata(): Promise<Metadata> {
  return { title: translator(await currentLang())("shop.demo.name") };
}
export default async function Demo() {
  const lang = await currentLang();
  const t = translator(lang);
  const shop = demoShop(new Date(), lang);
  const view = board(shop.user, shop.products, shop.history, new Map(shop.products.map((p) => [p.id, { rival: cheapest(shop.rivals.filter((r) => r.product_id === p.id).map(asPrice), Date.now())?.price ?? null }])));
  return (
    <div className="wrap stack" style={{ gap: 24 }}>
      <DemoBanner t={t} />
      <ShopHead view={view}><h1>{t("shop.demo.name")}</h1></ShopHead>
      <Board view={view} base="/namuna" />
    </div>
  );
}
