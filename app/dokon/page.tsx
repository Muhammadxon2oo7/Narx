import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { momentName, translator } from "@/i18n";
import { api } from "@/server/api";
import { currentLang } from "@/server/web";
import { EmptyShop, ShopStatus } from "@/ui/shop-status";
import { HomeScreen } from "@/ui/shop-screens";

export async function generateMetadata(): Promise<Metadata> {
  return { title: translator(await currentLang())("nav.shop") };
}
export default async function Shop() {
  const data = await api.shopPage();
  if (!data || data.shops.length === 0) redirect("/namuna");
  const t = translator(await currentLang());
  const { shops, groups } = data;
  const synced = shops.map((s) => s.synced_at).filter((x) => x !== null).sort()[0];
  return (
    <div className="wrap stack page">
      <ShopStatus t={t} shops={shops} empty={groups.length === 0} />
      {groups.length === 0 ? <EmptyShop t={t} shops={shops} /> : (
        <HomeScreen t={t} v={data} found={data.found} base="/dokon" title={shops.length === 1 ? shops[0]!.name : t("nav.shop")} action={shops.some((s) => s.byHand) && <Link className="btn small" href="/dokon/ulash?y=qol">{t("hand.add")}</Link>} note={synced && t("shop.updated", { when: momentName(t.lang, synced) })} />
      )}
    </div>
  );
}
