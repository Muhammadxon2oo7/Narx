import { freshDemo } from "@/server/demo-live";
import type { Metadata } from "next";
import Link from "next/link";
import type { Alert } from "@/db/repo";
import { demoAlerts } from "@/demo";
import { momentName, translator, type Translator } from "@/i18n";
import { alertText } from "@/i18n/alert";
import { api } from "@/server/api";
import { currentLang } from "@/server/web";
import { DemoBanner } from "@/ui/demo-banner";
import { Art, StateIcon } from "@/ui/icons";
import { Seen } from "@/ui/seen";

export async function generateMetadata(): Promise<Metadata> {
  return { title: translator(await currentLang())("alerts.title") };
}
export default async function Alerts() {
  const lang = await currentLang();
  const t = translator(lang);
  const own = (await api.alertsPage())?.alerts ?? null;
  const real = own !== null;
  await freshDemo();
  const list = own ?? demoAlerts(lang);
  return (
    <div className="wrap stack" style={{ gap: 24 }}>
      {!real && <DemoBanner t={t} />}
      <h1>{t("alerts.title")}</h1>
      {list.length === 0 ? (
        <section className="sheet wait"><Art kind="calm" /><h2>{t("alerts.empty")}</h2><p>{t("alerts.empty.text")}</p></section>
      ) : (
        <ul className="items">{list.map((a) => <li key={a.id}><Row a={a} t={t} base={real ? "/dokon" : "/namuna"} /></li>)}</ul>
      )}
      {real && <Seen />}
    </div>
  );
}

function Row({ a, t, base }: { a: Alert; t: Translator; base: string }) {
  const { head, text } = alertText(t, a);
  const tone = a.kind === "loss" || a.kind === "sync" ? "loss" : "attention";
  return (
    <Link className="alert" href={a.product_id ? `${base}/${a.product_id}` : "/dokon/ulash"}>
      <b className="row" style={{ gap: 8, flexWrap: "nowrap" }}><span className={tone} style={{ width: 18, flex: "none", lineHeight: 0 }}><StateIcon state={tone} /></span>{head}</b>
      <span>{text}</span>
      <span className="muted">{momentName(t.lang, a.created_at)}</span>
    </Link>
  );
}
