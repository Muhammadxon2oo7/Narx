import type { Metadata } from "next";
import { dayName, monthName, num, signed, translator, type MessageKey } from "@/i18n";
import { SOURCE, storePrice, typeChange } from "@/market";
import { USED_CODES } from "@/market/map";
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
  const ways = (keys: readonly string[]) => (
    <dl className="promise">{keys.map((k) => <div key={k}><dt>{t(`mnb.${k}` as MessageKey)}</dt><dd>{t(`mnb.${k}.text` as MessageKey)}</dd></div>)}</dl>
  );
  return (
    <div className="wrap">
      <article className="stack" style={{ gap: 44 }}>
        <header className="stack tight"><h1>{t("market.more")}</h1><p className="lead">{t("mnb.lead")}</p></header>
        <section className="stack"><h2>{t("mnb.rival")}</h2><p>{t("mnb.rival.text")}</p>{ways(["ext", "link", "table", "service"])}</section>
        <section className="stack"><h2>{t("mnb.own")}</h2>{ways(["key", "file"])}</section>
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
