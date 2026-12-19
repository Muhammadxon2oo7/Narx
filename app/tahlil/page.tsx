import type { Metadata } from "next";
import { demoShop } from "@/demo";
import { translator } from "@/i18n";
import { statistics, statsFrom } from "@/server/stats";
import { currentLang, owner } from "@/server/web";
import { DemoBanner } from "@/ui/demo-banner";
import { StatsScreen } from "@/ui/stats";

export async function generateMetadata(): Promise<Metadata> {
  return { title: translator(await currentLang())("stats.title") };
}
export default async function StatsPage() {
  const lang = await currentLang();
  const t = translator(lang);
  const o = await owner();
  const now = new Date();
  const real = o !== null && o.repo.shops().length > 0;
  const demo = real ? null : demoShop(now, lang);
  const stats = real
    ? statistics({ user: o.user, products: o.repo.products(), history: (id) => o.repo.history(id), changes: o.repo.changes(100, undefined, true), sales: o.repo.sales(statsFrom(now)), read: o.repo.salesRead(statsFrom(now)) }, now)
    : statistics(demo!, now);
  return (
    <div className="wrap stack" style={{ gap: 24 }}>
      {!real && <DemoBanner t={t} />}
      <h1>{t("stats.title")}</h1>
      <StatsScreen stats={stats} base={real ? "/dokon" : "/namuna"} />
    </div>
  );
}
