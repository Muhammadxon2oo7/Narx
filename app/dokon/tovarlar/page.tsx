import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { translator } from "@/i18n";
import { api } from "@/server/api";
import { currentLang } from "@/server/web";
import { EmptyShop, ShopStatus } from "@/ui/shop-status";
import { GoodsScreen } from "@/ui/shop-screens";

export async function generateMetadata(): Promise<Metadata> {
  return { title: translator(await currentLang())("nav.goods") };
}
export default async function MyGoods({ searchParams }: { searchParams: Promise<{ f?: string | string[] }> }) {
  const data = await api.shopPage();
  const { f } = await searchParams;
  if (!data || data.shops.length === 0) redirect("/namuna/tovarlar");
  const t = translator(await currentLang());
  const { shops, groups, resting } = data;
  return (
    <div className="wrap stack page">
      <ShopStatus t={t} shops={shops} empty={groups.length === 0} />
      {groups.length === 0 ? <EmptyShop t={t} shops={shops} /> : (
        <GoodsScreen t={t} v={data} base="/dokon" f={f}>
          {resting > 0 && <p className="muted">{t("shop.rest", { n: resting })}</p>}
          <div className="row">
            {shops.some((s) => s.byHand) && <Link className="btn small" href="/dokon/ulash?y=qol">{t("hand.add")}</Link>}
            <Link className="btn soft small" href="/dokon/tannarx">{t("shop.costs")}</Link>
            {shops.filter((s) => s.byHand).map((s) => <Link className="btn soft small" key={s.id} href={`/dokon/ulash?d=${s.id}`}>{t("table.update", { name: s.name })}</Link>)}
          </div>
        </GoodsScreen>
      )}
    </div>
  );
}
