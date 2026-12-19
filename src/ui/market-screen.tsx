import Link from "next/link";
import type { ReactNode } from "react";
import { num, signed, type Translator } from "@/i18n";
import type { FoesView } from "@/server/foes";
import type { KinBoard, KinStanding } from "@/server/kin";
import type { MarketTypes } from "@/server/market-view";
import type { RivalRow } from "@/server/overview";
import { FoeTable, Pressure } from "./foe-table";
import { Fold } from "./fold";
import { KinGoods, Shops } from "./kin-shops";
import { MarketTypesView } from "./market";
import type { Base } from "./panel";
import { RivalTable } from "./rival-table";
import { Tile } from "./stats";

const VIEWS = ["oxshash", "kuzatuv", "dokonlar"] as const;
export type MarketTab = (typeof VIEWS)[number];
interface Props {
  t: Translator;
  base: Base;
  /** Egasi kuzatuvga olgan raqobatchilar: aynan shu tovar. */
  rows: RivalRow[];
  foes: FoesView;
  /** Marketdagi o'xshash tovarlar va ularni sotayotganlar. */
  kin: KinBoard;
  standing: KinStanding | null;
  market: MarketTypes | null;
  /** Ochilgan bo'lim va boshqa sahifadan tanlab kelingan do'kon nomi. */
  k?: string | string[] | undefined;
  q?: string | string[] | undefined;
}

/** Uch savol: o'xshashidan qaysi biri ko'p sotilyapti, kuzatuvdagilar narxi qancha, kimlar bilan raqobat qilyapsiz. */
export function MarketScreen({ t, base, rows, foes, kin, standing, market, k, q }: Props) {
  const find = typeof q === "string" ? q.slice(0, 120) : "";
  const has = { oxshash: kin.goods.length > 0, kuzatuv: true, dokonlar: kin.shops.length > 0 || foes.watched > 0 };
  const view: MarketTab = VIEWS.find((v) => v === k && has[v]) ?? (find || rows.length > 0 || !has.oxshash ? "kuzatuv" : "oxshash");
  const tabs = VIEWS.filter((v) => has[v]);
  return (
    <>
      <header className="pagehead"><h1>{t("m.title")}</h1><p className="muted">{t(`m.lead.${view}`)}</p></header>
      {tabs.length > 1 && (
        <nav className="seg views" aria-label={t("m.views")}>
          {tabs.map((v) => <Link key={v} href={`${base}/bozor?k=${v}`} replace scroll={false} aria-current={v === view ? "page" : undefined}>{t(`m.v.${v}`)}</Link>)}
        </nav>
      )}
      {view === "oxshash" && <><KinGoods list={kin.goods} base={base} />{standing && <Standing t={t} s={standing} />}</>}
      {view === "kuzatuv" && (
        <>
          {rows.length > 0 ? <RivalTable key={find} rows={rows} base={base} find={find} /> : <NoRivals t={t} base={base} />}
          {rows.length > 0 && base === "/dokon" && <div className="row"><Link className="btn soft small" href="/dokon/raqobatchilar">{t("rcsv.title")}</Link><Link className="btn soft small" href="/kengaytma">{t("extp.title")}</Link></div>}
        </>
      )}
      {view === "dokonlar" && <>{foes.watched > 0 && <Foes t={t} f={foes} base={base} />}<Shops list={kin.shops} /></>}
      {market && view !== "oxshash" && <section className="sheet folds"><Fold title={t("m.stat")} value={t("m.stat.value")}><MarketTypesView market={market} /></Fold></section>}
    </>
  );
}

function Foes({ t, f, base }: { t: Translator; f: FoesView; base: Base }) {
  return (
    <>
      <ul className="tiles">
        <Tile label={t("foe.k.gap")} value={f.gap === null ? t("kpi.none") : f.gap === 0 ? t("gap.same") : signed(f.gap)} tone={f.gap !== null && f.gap > 0 ? "attention" : ""} note={t(f.gap === null || f.gap === 0 ? "foe.k.gap.same" : f.gap > 0 ? "foe.k.gap.dear" : "foe.k.gap.cheap")} />
        {/* Kuzatuv bugun boshlangan bo'lsa, "0 marta" hech narsani bildirmaydi. */}
        {f.since > 1 && <><Tile label={t("foe.k.down")} value={t("foe.times", { n: f.down })} note={t("foe.k.days", { n: f.since })} /><Tile label={t("foe.k.up")} value={t("foe.times", { n: f.up })} note={t("foe.k.days", { n: f.since })} /></>}
        <Tile label={t("foe.k.watch")} value={num(f.foes.length)} note={t("foe.k.watch.text", { n: f.watched })} />
      </ul>
      {f.since > 1 ? <div className="board"><div><FoeTable foes={f.foes} base={base} /></div><div><Pressure days={f.days} /></div></div> : <FoeTable foes={f.foes} base={base} />}
    </>
  );
}

/** Hamma tovar bo'yicha o'rni: har omilda nechtasi orqada, teng va oldinda. */
function Standing({ t, s }: { t: Translator; s: KinStanding }) {
  return (
    <section className="sheet stack" aria-labelledby="omilma">
      <div className="head"><h2 id="omilma">{t("st.title")}</h2><Link className="textbtn" href="/tahlil/omil">{t("st.go")}</Link></div>
      <p className="muted">{t("st.text", { n: num(s.goods) })} {t("st.leads.line", { n: num(s.leads) })}</p>
      <ul className="keys" aria-hidden="true">{(["behind", "even", "ahead"] as const).map((k) => <li key={k}><i className={`bit ${k}`} />{t(`fx.state.${k}`)}</li>)}</ul>
      <ul className="stand">
        {s.factors.map((f) => (
          <li key={f.id}>
            <b>{t(`fx.${f.id}`)}</b>
            <span className="shares" aria-hidden="true">{(["behind", "even", "ahead"] as const).map((k) => f[k] > 0 && <i key={k} className={`bit ${k}`} style={{ flexGrow: f[k] }}>{num(f[k])}</i>)}</span>
            <span className="vh">{(["behind", "even", "ahead"] as const).map((k) => `${t(`fx.state.${k}`)}: ${num(f[k])}`).join(", ")}</span>
            {f.groups > 0 && f.id !== "reviews" && f.id !== "stock" && <small className="muted">{t("st.proven", { what: t(`fx.better.${f.id}`), n: num(f.proven), m: num(f.groups) })}</small>}
          </li>
        ))}
      </ul>
      <p className="muted">{t("st.note")}</p>
    </section>
  );
}

/** Raqobatchisiz tavsiya ham yo'q. Shuning uchun bo'sh joyda nima qilish kerakligi turadi. */
export function NoRivals({ t, base, found = 0 }: { t: Translator; base: Base; found?: number }) {
  return (
    <section className="sheet stack">
      <h2>{t("none.title")}</h2>
      <p>{t("none.text")}</p>
      {found > 0 && <p className="finding">{t("none.found", { n: num(found) })} <Link href="/tahlil/orin" transitionTypes={["ichkari"]}>{t("none.found.go")}</Link></p>}
      <ol className="steps">{([1, 2, 3] as const).map((n) => <li key={n}><b>{t(`none.s${n}`)}</b><span className="muted">{t(`none.s${n}.text`)}</span></li>)}</ol>
      <div className="row"><Link className="btn small" href={`${base}/tovarlar?f=bare`}>{t("none.go")}</Link>{base === "/dokon" && <><Link className="btn soft small" href="/dokon/raqobatchilar">{t("rcsv.title")}</Link><Link className="btn soft small" href="/kengaytma">{t("extp.title")}</Link></>}</div>
    </section>
  );
}
