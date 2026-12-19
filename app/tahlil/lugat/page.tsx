import type { Metadata } from "next";
import Link from "next/link";
import { METRIC_IDS } from "@/analysis/metrics";
import { translator } from "@/i18n";
import { currentLang } from "@/server/web";

export async function generateMetadata(): Promise<Metadata> {
  return { title: translator(await currentLang())("an.dict") };
}
export default async function Dictionary() {
  const t = translator(await currentLang());
  return (
    <div className="wrap stack page">
      <div className="stack tight">
        <div><Link className="textbtn" transitionTypes={["orqaga"]} href="/tahlil">{t("nav.stats")}</Link></div>
        <header className="pagehead"><h1>{t("an.dict")}</h1><p className="muted">{t("an.dict.lead")}</p></header>
      </div>
      <section className="basis words"><dl>{METRIC_IDS.map((id) => <div key={id}><dt>{t(`me.${id}`)}</dt><dd>{t(`me.${id}.how`)}</dd></div>)}</dl></section>
    </div>
  );
}
