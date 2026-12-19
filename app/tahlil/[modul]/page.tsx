import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isModule } from "@/analysis/types";
import { translator } from "@/i18n";
import { analysis, given } from "@/server/analysis-page";
import { currentLang } from "@/server/web";
import { DemoBanner } from "@/ui/demo-banner";
import { ResultScreen } from "@/ui/result";

interface Props { params: Promise<{ modul: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { modul } = await params;
  return isModule(modul) ? { title: translator(await currentLang())(`an.q.${modul}`).replace(/\?$/, "") } : {};
}
export default async function Page({ params, searchParams }: Props) {
  const { modul } = await params;
  if (!isModule(modul)) notFound();
  const lang = await currentLang();
  const t = translator(lang);
  const v = given(await searchParams);
  const { real, result } = await analysis(lang, modul, v);
  return (
    <div className="wrap stack page">
      {!real && <DemoBanner t={t} />}
      <ResultScreen t={t} result={result} params={v} real={real} />
    </div>
  );
}
