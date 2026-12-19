import { freshDemo } from "@/server/demo-live";
import type { Metadata } from "next";
import { demoPage } from "@/demo/pages";
import { translator } from "@/i18n";
import { currentLang } from "@/server/web";
import { DemoBanner } from "@/ui/demo-banner";
import { GoodsScreen } from "@/ui/shop-screens";

export async function generateMetadata(): Promise<Metadata> {
  return { title: translator(await currentLang())("nav.goods") };
}
export default async function DemoGoods({ searchParams }: { searchParams: Promise<{ f?: string | string[] }> }) {
  const lang = await currentLang();
  const t = translator(lang);
  await freshDemo();
  return <div className="wrap stack page"><DemoBanner t={t} /><GoodsScreen t={t} v={demoPage(lang)} base="/namuna" f={(await searchParams).f} /></div>;
}
