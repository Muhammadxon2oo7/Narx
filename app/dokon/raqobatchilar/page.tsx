import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { translator } from "@/i18n";
import { api } from "@/server/api";
import { currentLang, me } from "@/server/web";
import { FileBack } from "@/ui/forms";

export async function generateMetadata(): Promise<Metadata> {
  return { title: translator(await currentLang())("rcsv.title") };
}
export default async function RivalTable() {
  const known = await me();
  if (!known || known.shops.length === 0) redirect("/dokon/ulash");
  const t = translator(await currentLang());
  return (
    <div className="wrap stack" style={{ gap: 20 }}>
      <Link className="textbtn" transitionTypes={["orqaga"]} href="/dokon">{t("back")}</Link>
      <header className="stack tight"><h1>{t("rcsv.title")}</h1><p className="lead">{t("rcsv.lead")}</p></header>
      <section className="sheet stack" style={{ gap: 24 }}>
        <ol className="steps">
          {([1, 2, 3] as const).map((n) => <li key={n}><b>{t(`rcsv.s${n}`)}</b><span className="muted">{t(`rcsv.s${n}.text`)}</span></li>)}
        </ol>
        <div className="row" style={{ alignItems: "flex-start" }}><a className="btn soft small" href="/api/jadval/raqobatchilar" download>{t("shop.export")}</a><FileBack kind="rivals" /></div>
      </section>
      <p className="muted">{t("rival.auto")} <Link className="textbtn" href="/kengaytma">{t("rival.auto.link")}</Link></p>
    </div>
  );
}
