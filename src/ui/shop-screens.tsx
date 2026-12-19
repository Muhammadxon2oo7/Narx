import Link from "next/link";
import type { ReactNode } from "react";
import { KinBoards } from "./kin-shops";
import type { KinBoard } from "@/server/kin";
import { FILTERS, type Filter } from "@/core/portfolio";
import { momentName, num, type Translator } from "@/i18n";
import type { MarketTypes } from "@/server/market-view";
import type { RivalRow, ShopView } from "@/server/overview";
import { sizeFees } from "@/server/todo";
import { Fold } from "./fold";
import { Goods } from "./goods";
import { MarketTypesView } from "./market";
import { Moves, Places, Tiles, Tops, Weak, type Base } from "./panel";
import { RivalTable } from "./rival-table";
import { Todo } from "./todo";
import { Trend } from "./trend";

/** Umumiy: tepada savdo grafigi, keyin to'rt son, pastda bozordagi o'rni va qiladigan ish. */
export function HomeScreen({ t, v, base, title, note, action, found = 0 }: { /** Ochiq do'konlarda narxi topilgan, lekin raqobatchisi qo'shilmagan tovarlar. */ found?: number; action?: ReactNode; t: Translator; v: ShopView; base: Base; title: string; note?: ReactNode }) {
  const { overview: o } = v;
  return (
    <>
      <div className="head">
        <header className="pagehead">
          <h1>{title}</h1>
          <p className="muted">{o.rivals.all === 0 && o.kin > 0 ? t("home.count.kin", { n: num(o.groups), r: num(o.kin) }) : t("home.count", { n: num(o.groups), r: num(o.rivals.live) })} {note ?? (o.rivals.seen && t("home.seen", { when: momentName(t.lang, o.rivals.seen) }))}</p>
        </header>
        {action}
      </div>
      {v.series.length >= 7 && <Trend days={v.series} marks={v.marks} {...(base === "/dokon" && { costs: "/dokon/tannarx" })} />}
      <Tiles t={t} o={o} base={base} />
      <div className="board">
        <div>
          {v.weak.length > 0 && <Weak t={t} list={v.weak} base={base} />}
          {o.places.length > 0 ? <Places t={t} places={o.places} base={base} /> : v.weak.length === 0 && <NoRivals t={t} base={base} found={found} />}
          {v.tops.length > 1 && <Tops t={t} tops={v.tops} base={base} bySold={v.bare} />}
        </div>
        <div>
          <Todo tasks={v.tasks} fees={sizeFees()} base={base} />
          {o.moves.length > 0 && <Moves t={t} moves={o.moves} base={base} />}
        </div>
      </div>
    </>
  );
}

export function GoodsScreen({ t, v, base, f, children }: { t: Translator; v: ShopView; base: Base; f: string | string[] | undefined; children?: ReactNode }) {
  const filter: Filter | null = FILTERS.find((x) => x === f) ?? null;
  return (
    <>
      <header className="pagehead"><h1>{t("nav.goods")}</h1></header>
      <Goods key={filter} groups={v.groups} base={base} initial={filter} />
      {children}
    </>
  );
}

export function MarketScreen({ t, rows, market, base, q, kin = null, children }: { /** O'xshash tovarlar va ularni sotayotganlar. */ kin?: KinBoard | null; /** Boshqa sahifadan tanlab kelingan do'kon nomi. */ q?: string | string[] | undefined; t: Translator; rows: RivalRow[]; market: MarketTypes | null; base: Base; children?: ReactNode }) {
  return (
    <>
      <header className="pagehead"><h1>{t("m.title")}</h1></header>
      {rows.length > 0 ? <RivalTable key={String(q)} rows={rows} base={base} find={typeof q === "string" ? q.slice(0, 120) : ""} /> : !kin?.goods.length && <NoRivals t={t} base={base} />}
      {kin && kin.goods.length > 0 && <KinBoards board={kin} />}
      {kin && kin.goods.length > 0 && rows.length === 0 && <NoRivals t={t} base={base} />}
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
