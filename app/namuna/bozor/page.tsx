import { freshDemo } from "@/server/demo-live";
import type { Metadata } from "next";
import { demoMarket } from "@/demo/pages";
import { translator } from "@/i18n";
import { currentLang } from "@/server/web";
import { DemoBanner } from "@/ui/demo-banner";
import { MarketScreen } from "@/ui/market-screen";

export async function generateMetadata(): Promise<Metadata> {
  return { title: translator(await currentLang())("m.title") };
}
export default async function DemoMarket({ searchParams }: { searchParams: Promise<{ q?: string | string[]; k?: string | string[] }> }) {
  const lang = await currentLang();
  const t = translator(lang);
  await freshDemo();
  return <div className="wrap stack page"><DemoBanner t={t} /><MarketScreen t={t} {...await demoMarket(lang)} base="/namuna" {...await searchParams} /></div>;
}
