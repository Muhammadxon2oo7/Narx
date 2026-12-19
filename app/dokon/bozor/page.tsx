import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { translator } from "@/i18n";
import { api } from "@/server/api";
import { currentLang } from "@/server/web";
import { MarketScreen } from "@/ui/shop-screens";

export async function generateMetadata(): Promise<Metadata> {
  return { title: translator(await currentLang())("m.title") };
}
export default async function MyMarket({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const data = await api.marketPage();
  if (!data || data.shops === 0) redirect("/namuna/bozor");
  const t = translator(await currentLang());
  return (
    <div className="wrap stack page">
      <MarketScreen t={t} rows={data.rows} market={data.market} kin={data.kin} base="/dokon" q={(await searchParams).q}>
        {data.rows.length > 0 && <div className="row"><Link className="btn soft small" href="/dokon/raqobatchilar">{t("rcsv.title")}</Link><Link className="btn soft small" href="/kengaytma">{t("extp.title")}</Link></div>}
      </MarketScreen>
    </div>
  );
}
