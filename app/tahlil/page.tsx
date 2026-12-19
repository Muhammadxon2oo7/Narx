import type { Metadata } from "next";
import { demoShop } from "@/demo";
import { translator } from "@/i18n";
import { api } from "@/server/api";
import { currentMarket } from "@/server/market";
import { marketTypes } from "@/server/market-view";
import { statistics } from "@/server/stats";
import { currentLang } from "@/server/web";
import { DemoBanner } from "@/ui/demo-banner";
import { StatsScreen } from "@/ui/stats";
import { foesOf } from "@/server/foes";

export async function generateMetadata(): Promise<Metadata> {
  return { title: translator(await currentLang())("stats.title") };
}
const VIEWS = ["raqobat", "savdo", "sinov"] as const;
export default async function StatsPage({ searchParams }: { searchParams: Promise<{ b?: string | string[] }> }) {
  const { b } = await searchParams;
  const lang = await currentLang();
  const t = translator(lang);
  const mine = await api.statsPage();
  const own = mine?.stats ?? null;
  const real = own !== null;
  const now = new Date();
  const demo = demoShop(now, lang);
  const stats = own ?? statistics(demo, now);
  const market = real ? mine!.market : marketTypes(await currentMarket(), demo.products, lang);
  const foes = real ? mine!.foes! : foesOf(demo.products, demo.rivals, demo.history, demo.rivalDays, now);
  return (
    <div className="wrap stack page">
      {!real && <DemoBanner t={t} />}
      <header className="pagehead"><h1>{t("stats.title")}</h1><p className="muted">{t("stats.lead")}</p></header>
      <StatsScreen view={VIEWS.find((v) => v === b) ?? "raqobat"} foes={foes} stats={stats} market={market} base={real ? "/dokon" : "/namuna"} />
    </div>
  );
}
