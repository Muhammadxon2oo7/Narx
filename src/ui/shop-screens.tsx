import type { ReactNode } from "react";
import { FILTERS, type Filter } from "@/core/portfolio";
import { momentName, num, type Translator } from "@/i18n";
import type { ShopView } from "@/server/overview";
import { sizeFees } from "@/server/todo";
import { Goods } from "./goods";
import { NoRivals } from "./market-screen";
import { Moves, Places, Tiles, Tops, Weak, type Base } from "./panel";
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
