import type { Metadata } from "next";
import Link from "next/link";
import type { Alert } from "@/db/repo";
import { demoAlerts } from "@/demo";
import { momentName, translator, type Translator } from "@/i18n";
import { currentLang, owner } from "@/server/web";
import { DemoBanner } from "@/ui/demo-banner";
import { Art, StateIcon } from "@/ui/icons";
import { Seen } from "@/ui/seen";

export async function generateMetadata(): Promise<Metadata> {
  return { title: translator(await currentLang())("alerts.title") };
}
export default async function Alerts() {
  const lang = await currentLang();
  const t = translator(lang);
  const o = await owner();
  const real = o !== null && o.repo.shops().length > 0;
  const list = real ? o.repo.alerts() : demoAlerts(new Date(), lang);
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
  const sum = (n: number | null) => (n === null ? "" : t.som(Math.abs(n)));
  const vars = { title: a.title ?? "", price: sum(a.price), floor: sum(a.floor), profit: sum(a.profit), lowest: sum(a.lowest) };
  const tone = a.kind === "loss" || a.kind === "sync" ? "loss" : "attention";
  return (
    <Link className="alert" href={a.product_id ? `${base}/${a.product_id}` : "/dokon/ulash"}>
      <b className="row" style={{ gap: 8, flexWrap: "nowrap" }}><span className={tone} style={{ width: 18, flex: "none", lineHeight: 0 }}><StateIcon state={tone} /></span>{t(`alerts.${a.kind}`, vars)}</b>
      <span>{t(`alerts.${a.kind}.text`, vars)}</span>
      <span className="muted">{momentName(t.lang, a.created_at)}</span>
    </Link>
  );
}
