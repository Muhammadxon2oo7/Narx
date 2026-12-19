import type { Metadata } from "next";
import { demoShop } from "@/demo";
import { translator } from "@/i18n";
import { api } from "@/server/api";
import { statistics } from "@/server/stats";
import { currentLang } from "@/server/web";
import { DemoBanner } from "@/ui/demo-banner";
import { StatsScreen } from "@/ui/stats";

export async function generateMetadata(): Promise<Metadata> {
  return { title: translator(await currentLang())("stats.title") };
}
export default async function StatsPage() {
  const lang = await currentLang();
  const t = translator(lang);
  const own = (await api.statsPage())?.stats ?? null;
  const real = own !== null;
  const now = new Date();
  const stats = own ?? statistics(demoShop(now, lang), now);
  return (
    <div className="wrap stack" style={{ gap: 24 }}>
      {!real && <DemoBanner t={t} />}
      <h1>{t("stats.title")}</h1>
      <StatsScreen stats={stats} base={real ? "/dokon" : "/namuna"} />
    </div>
  );
}
