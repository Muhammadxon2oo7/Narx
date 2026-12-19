import { freshDemo } from "@/server/demo-live";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { demoAt, demoShop } from "@/demo";
import { translator, type Lang } from "@/i18n";
import { questions } from "@/server/analysis-page";
import { api } from "@/server/api";
import { statistics } from "@/server/stats";
import { currentLang } from "@/server/web";
import { DemoBanner } from "@/ui/demo-banner";
import { Questions } from "@/ui/questions";
import { StatsNav, StatsScreen } from "@/ui/stats";

export async function generateMetadata(): Promise<Metadata> {
  return { title: translator(await currentLang())("stats.title") };
}
async function sales(lang: Lang) {
  const mine = await api.statsPage();
  if (mine) return { real: true, body: <StatsScreen stats={mine} base="/dokon" /> };
  await freshDemo();
  return { real: false, body: <StatsScreen stats={statistics(demoShop(lang), demoAt())} base="/namuna" /> };
}
export default async function StatsPage({ searchParams }: { searchParams: Promise<{ b?: string | string[] }> }) {
  const { b } = await searchParams;
  // Eski havolalar: bu bo'limlar endi boshqa joyda turadi.
  if (b === "raqobat") redirect("/dokon/bozor?k=dokonlar");
  if (b === "sinov") redirect("/tahlil?b=savdo");
  const lang = await currentLang();
  const t = translator(lang);
  const view = b === "savdo" ? "savdo" : "savollar";
  const { real, body } = view === "savdo" ? await sales(lang) : await questions(lang).then((q) => ({ real: q.real, body: <Questions t={t} briefs={q.briefs} views={q.views} /> }));
  return (
    <div className="wrap stack page">
      {!real && <DemoBanner t={t} />}
      <header className="pagehead"><h1>{t("stats.title")}</h1></header>
      <StatsNav view={view} />
      {body}
    </div>
  );
}
