import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { translator } from "@/i18n";
import { api } from "@/server/api";
import { currentLang } from "@/server/web";
import { MarketScreen } from "@/ui/market-screen";

export async function generateMetadata(): Promise<Metadata> {
  return { title: translator(await currentLang())("m.title") };
}
export default async function MyMarket({ searchParams }: { searchParams: Promise<{ q?: string | string[]; k?: string | string[] }> }) {
  const [data, asked] = await Promise.all([api.marketPage(), searchParams]);
  if (!data || data.shops === 0) redirect(asked.k === "dokonlar" ? "/namuna/bozor?k=dokonlar" : "/namuna/bozor");
  return <div className="wrap stack page"><MarketScreen t={translator(await currentLang())} {...data} base="/dokon" {...asked} /></div>;
}
