import type { Metadata } from "next";
import { dayName, momentName, monthName, num, signed, translator } from "@/i18n";
import { SOURCE, storePrice, typeChange } from "@/market";
import { CCY, RATES } from "@/market/cbu";
import { USED_CODES } from "@/market/map";
import { api } from "@/server/api";
import { enabled, SOURCES } from "@/sources/registry";
import { groupOf, SourceTable } from "@/ui/source-table";
import { currentMarket } from "@/server/market";
import { currentLang } from "@/server/web";
import { feePack } from "@/tariffs";
import { Fold } from "@/ui/fold";
import { Sources } from "@/ui/sources";

const LICENCE = "https://creativecommons.org/licenses/by/4.0/";

export async function generateMetadata(): Promise<Metadata> {
  return { title: translator(await currentLang())("market.more") };
}
export default async function Where() {
  const lang = await currentLang();
  const t = translator(lang);
  const pack = await currentMarket();
  const goods = Object.keys(pack.store.rows).flatMap((k) => storePrice(pack, Number(k), lang) ?? []);
  const types = [...USED_CODES.items].flatMap((c) => typeChange(pack, c, lang) ?? []).sort((a, b) => b.year - a.year);
  const shops = groupOf(SOURCES, "shops");
  const live = await api.sources().catch(() => null);
  const sum = (k: "pages" | "offers" | "fresh") => (live?.shops ?? []).reduce((n, h) => n + h[k], 0);
  const wired = shops.filter((s) => enabled(s.id));
  const working = wired.filter((s) => live?.shops.some((h) => h.id === s.id && h.stopped_at === null)).length;
  const last = (live?.shops ?? []).map((h) => h.read_at).filter((x) => x !== null).sort().at(-1) ?? null;
  const rate = (live?.rates ?? RATES).at(-1)!;
  return (
    <div className="wrap">
      <article className="stack" style={{ gap: 44 }}>
        <header className="stack tight"><h1>{t("market.more")}</h1><p className="lead">{t("so.lead")}</p></header>
        {live ? (
          <ul className="tiles">
            {([["so.sum.on", t("so.sum.of", { n: num(working), m: num(wired.length) })], ["so.sum.pages", num(sum("pages"))], ["so.sum.read", num(sum("offers")), t("so.sum.fresh"), num(sum("fresh"))], ["so.sum.last", last ? momentName(lang, last) : t("so.none")]] as const).map(([k, v, note, n]) => (
              <li className="tile" key={k}><span>{t(k)}</span><b>{v}</b>{note && <span className="muted">{note}: {n}</span>}</li>
            ))}
          </ul>
        ) : <p className="muted">{t("so.nolive")}</p>}
        <section className="stack"><h2>{t("so.shops")}</h2><p style={{ maxWidth: "64ch" }}>{t("so.shops.text")}</p><SourceTable t={t} list={shops} live={live?.shops ?? []} /></section>
        <section className="stack">
          <h2>{t("so.how")}</h2>
          <dl className="promise">{([1, 2, 3, 4] as const).map((n) => <div key={n}><dt>{t(`so.how.${n}`)}</dt><dd>{t(`so.how.${n}.text`)}</dd></div>)}</dl>
        </section>
        {(["seller", "open", "rules"] as const).map((g) => <section className="stack" key={g}><h2>{t(`so.${g}`)}</h2><SourceTable t={t} list={groupOf(SOURCES, g)} /></section>)}
        <section className="stack">
          <h2>{t("so.rates", { day: dayName(lang, rate.day, true) })}</h2>
          <dl className="three rates">{CCY.map((c) => <div key={c}><dt>{c}</dt><dd>{t.som(Math.round(rate.rates[c]))}</dd></div>)}</dl>
        </section>
        <section className="stack">
          <h2>{t("mnb.market")}</h2>
          <p>{t("mnb.market.text")}</p>
          <dl className="promise">
            <div><dt>{t("mnb.market.n")}</dt><dd>{t("mnb.market.n.text", { n: num(Object.keys(pack.index.rows).length), month: monthName(lang, pack.index.months.at(-1)!) })}</dd></div>
            <div><dt>{t("mnb.market.s")}</dt><dd>{t("mnb.market.s.text", { n: num(goods.length), month: monthName(lang, pack.store.months.at(-1)!) })}</dd></div>
            <div><dt>{t("mnb.market.src")}</dt><dd>{t("mnb.market.src.text", { day: dayName(lang, pack.store.updatedOn > pack.index.updatedOn ? pack.store.updatedOn : pack.index.updatedOn, true) })} <a href={SOURCE} target="_blank" rel="noreferrer noopener">siat.stat.uz</a>, <a href={LICENCE} target="_blank" rel="license noreferrer noopener">CC BY 4.0</a></dd></div>
          </dl>
          <div className="sheet folds">
            <Fold title={t("mnb.list.types")} value={num(types.length)}>
              <ul className="parts">{types.map((x) => <li key={x.code}><span>{x.name}</span><span className="dots" aria-hidden="true" /><span>{signed(x.year)}</span></li>)}</ul>
            </Fold>
            <Fold title={t("mnb.list.store")} value={num(goods.length)}>
              <ul className="parts">{goods.map((x) => <li key={x.name}><span>{x.name}{x.before !== null && <small>{t("mnb.before", { price: num(x.before) })}</small>}</span><span className="dots" aria-hidden="true" /><span>{num(x.price)}</span></li>)}</ul>
            </Fold>
          </div>
        </section>
        <section className="stack"><h2>{t("mnb.fees")}</h2><Sources fees={feePack()} bare /></section>
        <section className="stack"><h2>{t("mnb.not")}</h2><p style={{ maxWidth: "60ch" }}>{t("mnb.not.text")}</p></section>
      </article>
    </div>
  );
}
