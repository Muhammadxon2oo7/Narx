import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { translator } from "@/i18n";
import { api } from "@/server/api";
import { currentLang } from "@/server/web";
import { Costs } from "@/ui/costs";
import { FileBack } from "@/ui/forms";

export async function generateMetadata(): Promise<Metadata> {
  return { title: translator(await currentLang())("shop.costs") };
}
export default async function CostsPage() {
  const data = await api.costsPage();
  if (!data || data.shops === 0) redirect("/dokon/ulash");
  const t = translator(await currentLang());
  return (
    <div className="wrap stack" style={{ gap: 20 }}>
      <Link className="textbtn" transitionTypes={["orqaga"]} href="/dokon">{t("back")}</Link>
      <Costs asks={data.asks} />
      <section className="sheet stack">
        <h2>{t("costs.file")}</h2>
        <p className="muted">{t("costs.file.text")}</p>
        <div className="row"><a className="btn soft small" href="/api/jadval" download>{t("shop.export")}</a></div>
        <FileBack kind="costs" />
      </section>
    </div>
  );
}
