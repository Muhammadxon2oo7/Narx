import { freshDemo } from "@/server/demo-live";
import type { Metadata } from "next";
import { demoPage } from "@/demo/pages";
import { translator } from "@/i18n";
import { currentLang } from "@/server/web";
import { DemoBanner } from "@/ui/demo-banner";
import { HomeScreen } from "@/ui/shop-screens";

export async function generateMetadata(): Promise<Metadata> {
  return { title: translator(await currentLang())("shop.demo.name") };
}
export default async function Demo() {
  const lang = await currentLang();
  const t = translator(lang);
  await freshDemo();
  return <div className="wrap stack page"><DemoBanner t={t} /><HomeScreen t={t} v={demoPage(lang)} base="/namuna" title={t("shop.demo.name")} /></div>;
}
