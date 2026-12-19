import { freshDemo } from "@/server/demo-live";
import type { Metadata } from "next";
import { demoAt, demoShop } from "@/demo";
import { translator, type Lang } from "@/i18n";
import { questions } from "@/server/analysis-page";
import { api } from "@/server/api";
import { foesOf } from "@/server/foes";
import { currentMarket } from "@/server/market";
import { marketTypes } from "@/server/market-view";
import { statistics } from "@/server/stats";
import { currentLang } from "@/server/web";
import { DemoBanner } from "@/ui/demo-banner";
import { Questions } from "@/ui/questions";
import { StatsNav, StatsScreen } from "@/ui/stats";

export async function generateMetadata(): Promise<Metadata> {
  return { title: translator(await currentLang())("stats.title") };
}
const VIEWS = ["raqobat", "savdo", "sinov"] as const;
async function screen(lang: Lang, view: (typeof VIEWS)[number]) {
  const mine = await api.statsPage();
  if (mine?.stats) return { real: true, body: <StatsScreen view={view} foes={mine.foes!} kin={mine.kin} stats={mine.stats} market={mine.market} base="/dokon" /> };
  await freshDemo();
  const demo = demoShop(lang);
  return { real: false, body: <StatsScreen view={view} foes={foesOf(demo.products, demo.rivals, demo.history, demo.rivalDays, demoAt())} stats={statistics(demo, demoAt())} market={marketTypes(await currentMarket(), demo.products, lang)} base="/namuna" /> };
}
export default async function StatsPage({ searchParams }: { searchParams: Promise<{ b?: string | string[] }> }) {
  const { b } = await searchParams;
  const lang = await currentLang();
  const t = translator(lang);
  const view = VIEWS.find((v) => v === b) ?? null;
  const { real, body } = view ? await screen(lang, view) : await questions(lang).then((q) => ({ real: q.real, body: <Questions t={t} briefs={q.briefs} views={q.views} /> }));
  return (
    <div className="wrap stack page">
      {!real && <DemoBanner t={t} />}
      <header className="pagehead"><h1>{t("stats.title")}</h1></header>
      <StatsNav view={view ?? "savollar"} />
      {body}
    </div>
  );
}
