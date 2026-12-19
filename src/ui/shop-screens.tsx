import Link from "next/link";
import type { ReactNode } from "react";
import { FILTERS, type Filter } from "@/core/portfolio";
import { momentName, num, type Translator } from "@/i18n";
import type { MarketTypes } from "@/server/market-view";
import type { RivalRow, ShopView } from "@/server/overview";
import { sizeFees } from "@/server/todo";
import { Daily } from "./daily";
import { Fold } from "./fold";
import { Goods } from "./goods";
import { MarketTypesView } from "./market";
import { Lead, Moves, Places, Tiles, type Base } from "./panel";
import { RivalTable } from "./rival-table";
import { Todo } from "./todo";

/** Umumiy: bozordagi o'rni chapda, qiladigan ish o'ngda. Pastda nima o'zgargani. */
export function HomeScreen({ t, v, base, title, note, action, found = 0 }: { /** Ochiq do'konlarda narxi topilgan, lekin raqobatchisi qo'shilmagan tovarlar. */ found?: number; action?: ReactNode; t: Translator; v: ShopView; base: Base; title: string; note?: ReactNode }) {
  const { overview: o } = v;
  return (
    <>
      <div className="head">
        <header className="pagehead">
          <h1>{title}</h1>
          <p className="muted">{t("home.count", { n: num(o.groups), r: num(o.rivals.live) })} {note} {o.rivals.seen && <>{t("home.seen", { when: momentName(t.lang, o.rivals.seen) })} <Link href="/manbalar">{t("home.sources")}</Link></>}</p>
        </header>
        {action}
      </div>
      <Lead t={t} o={o} base={base} />
      <Tiles t={t} o={o} base={base} />
      <div className="board">
        <div>
          {o.places.length > 0 ? <Places t={t} places={o.places} base={base} /> : <NoRivals t={t} base={base} found={found} />}
          {v.daily.length >= 7 && <section className="sheet stack"><div className="head"><h2>{t("daily.title")}</h2><Link className="textbtn" href="/tahlil?b=savdo">{t("nav.stats")}</Link></div><Daily days={v.daily} /></section>}
        </div>
        <div>
          <Todo tasks={v.tasks} fees={sizeFees()} base={base} />
          {o.places.length > 0 && <Moves t={t} moves={o.moves} base={base} />}
        </div>
      </div>
    </>
  );
}

export function GoodsScreen({ t, v, base, f, children }: { t: Translator; v: ShopView; base: Base; f: string | string[] | undefined; children?: ReactNode }) {
  const filter: Filter | null = FILTERS.find((x) => x === f) ?? null;
  return (
    <>
      <header className="pagehead"><h1>{t("nav.goods")}</h1><p className="muted">{t("g.lead")}</p></header>
      <Goods key={filter} groups={v.groups} base={base} initial={filter} />
      {children}
    </>
  );
}

export function MarketScreen({ t, rows, market, base, q, children }: { /** Boshqa sahifadan tanlab kelingan do'kon nomi. */ q?: string | string[] | undefined; t: Translator; rows: RivalRow[]; market: MarketTypes | null; base: Base; children?: ReactNode }) {
  return (
    <>
      <header className="pagehead"><h1>{t("m.title")}</h1><p className="muted">{t("m.lead")}</p></header>
      {rows.length > 0 ? <RivalTable key={String(q)} rows={rows} base={base} find={typeof q === "string" ? q.slice(0, 120) : ""} /> : <NoRivals t={t} base={base} />}
      {children}
      {market && <section className="sheet folds"><Fold title={t("m.stat")} value={t("m.stat.value")}><MarketTypesView market={market} /></Fold></section>}
    </>
  );
}

/** Raqobatchisiz tavsiya ham yo'q. Shuning uchun bo'sh joyda nima qilish kerakligi turadi. */
function NoRivals({ t, base, found = 0 }: { t: Translator; base: Base; found?: number }) {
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
