"use client";
import Link from "next/link";
import { Fragment, useDeferredValue, useState } from "react";
import type { Market } from "@/core/market";
import { effort } from "@/core/effort";
import { FILTERS, groupGap, inFilter, type Filter } from "@/core/portfolio";
import { num, signed, type Translator } from "@/i18n/format";
import { factorLine } from "@/i18n/factor";
import type { GroupView, RowView } from "@/server/board";
import { useT } from "./i18n";
import { Art, StateIcon } from "./icons";
import { CopyButton } from "./parts";
import { Pic } from "./pic";
import { Spark } from "./spark";
import { Head, SortSelect, sorted, useOrder, type Column } from "./table";

const PAGE = 40;
type Key = "title" | "price" | "market" | "gap" | "advice" | "profit" | "sold";
const COLUMNS: Column<Key>[] = [
  { key: "title", label: "g.title", first: "up" },
  { key: "price", label: "g.price", n: true },
  { key: "market", label: "g.market", n: true },
  { key: "gap", label: "g.gap", n: true },
  { key: "advice", label: "g.advice", n: true },
  { key: "profit", label: "g.profit", n: true, first: "up" },
  { key: "sold", label: "g.sold", n: true },
];
/** Raqobatchi kuzatilmasa, o'xshash tovarlarning o'rtasi bilan solishtiriladi va qaysi do'konlardan ekani yoziladi. */
const kinNote = (t: Translator, k: NonNullable<GroupView["kin"]>) => `${k.few ? t("g.kin.few", { n: k.few }) : t("g.kin")}: ${k.from.slice(0, 2).join(", ")}${k.from.length > 2 ? ` +${k.from.length - 2}` : ""}`;
const gap = (items: RowView[], g: GroupView) => groupGap(items, g.kin?.price ?? null);
const most = (list: (number | null)[], pick: (...n: number[]) => number) => { const known = list.filter((x) => x !== null); return known.length > 0 ? pick(...known) : null; };
const value = (g: GroupView, key: Key): string | number | null => {
  const all = <T,>(f: (i: RowView) => T) => g.items.map(f);
  switch (key) {
    case "title": return g.title;
    case "price": return most(all((i) => i.price), Math.min);
    case "market": return most(all((i) => i.low), Math.min) ?? g.kin?.price ?? null;
    case "gap": return gap(g.items, g);
    case "advice": return most(all((i) => (i.to === null ? null : i.to - i.price)), Math.max);
    case "profit": return most(all((i) => i.profit), Math.min);
    case "sold": return all((i) => i.sold30).every((x) => x === null) ? null : g.items.reduce((s, i) => s + (i.sold30 ?? 0), 0);
  }
};

export function Goods({ groups, base, initial = null }: { groups: GroupView[]; base: "/namuna" | "/dokon"; initial?: Filter | null }) {
  const t = useT();
  const [filter, setFilter] = useState<Filter | null>(initial);
  const [market, setMarket] = useState<Market | null>(null);
  const [text, setText] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState<readonly string[]>([]);
  // Tannarx birorta tovarda ham yozilmagan bo'lsa, foyda ustuni butunlay bo'sh bo'lardi: chizilmaydi.
  const earns = groups.some((g) => g.items.some((i) => i.profit !== null));
  const columns = earns ? COLUMNS : COLUMNS.filter((c) => c.key !== "profit");
  // Bittasida rasm bo'lsa, hamma qator rasmli turadi: ro'yxat qiyshaymaydi.
  const faces = groups.some((g) => g.image);
  const { order, pick, setOrder } = useOrder(COLUMNS);
  const needle = useDeferredValue(text.trim().toLowerCase());
  const markets = [...new Set(groups.map((g) => g.market))];
  const list = sorted(
    groups.filter((g) => inFilter(g, filter) && (!market || g.market === market) && (!needle || `${g.title} ${g.items.map((i) => i.variant ?? "").join(" ")}`.toLowerCase().includes(needle))),
    order, value,
  );
  const choose = (f: Filter | null) => { setFilter(f); setShown(PAGE); };
  return (
    <section className="stack" id="tovarlar">
      <div className="tools">
        <input className="input" type="search" aria-label={t("shop.search")} placeholder={t("shop.search")} value={text} onChange={(e) => { setText(e.currentTarget.value); setShown(PAGE); }} />
        {markets.length > 1 && (
          <div className="seg" role="group" aria-label={t("shop.market")}>
            {[null, ...markets].map((m) => <button type="button" key={m ?? "all"} aria-pressed={market === m} onClick={() => { setMarket(m); setShown(PAGE); }}>{m ? t(`market.short.${m}`) : t("shop.all")}</button>)}
          </div>
        )}
        <SortSelect columns={columns} order={order} setOrder={setOrder} />
      </div>
      <div className="filters" role="group" aria-label={t("shop.filter")}>
        <button type="button" className="chip" aria-pressed={filter === null} onClick={() => choose(null)}>{t("shop.all")} {num(groups.length)}</button>
        {FILTERS.map((f) => ({ f, n: groups.filter((g) => inFilter(g, f)).length })).filter(({ f, n }) => (n > 0 && n < groups.length) || f === filter).map(({ f, n }) => (
          <button type="button" className="chip" key={f} aria-pressed={filter === f} onClick={() => choose(f)}>{t(`f.${f}`)} {num(n)}</button>
        ))}
      </div>
      {list.length === 0 ? (
        <div className="sheet wait"><Art kind="nothing" /><h2>{t("shop.nothing")}</h2><p>{t("shop.nothing.text")}</p></div>
      ) : (
        <div className="tablebox">
          <table className="table goods" role="table">
            <caption className="vh">{t("nav.goods")}</caption>
            <Head columns={columns} order={order} pick={pick} />
            <tbody role="rowgroup">
              {list.slice(0, shown).map((g) => {
                const one = g.items.length === 1 ? g.items[0]! : null;
                const wide = open.includes(g.key);
                return (
                  <Fragment key={g.key}>
                    {one ? <One faces={faces} g={g} i={one} base={base} earns={earns} place={markets.length > 1 && g.market !== "uzum"} />
                      : <Many faces={faces} g={g} base={base} earns={earns} open={wide} onOpen={() => setOpen(wide ? open.filter((k) => k !== g.key) : [...open, g.key])} />}
                    {wide && g.items.map((i) => <One key={i.id} g={g} i={i} base={base} earns={earns} kind />)}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {list.length > shown && <div><button type="button" className="btn soft" onClick={() => setShown(shown + PAGE)}>{t("shop.more", { n: num(Math.min(PAGE, list.length - shown)) })}</button></div>}
    </section>
  );
}

const Gap = ({ bp }: { bp: number | null }) => {
  const t = useT();
  if (bp === null) return <span className="none" aria-hidden="true" />;
  return bp === 0 ? <>{t("gap.same")}</> : <span className={bp > 0 ? "attention" : ""}>{signed(bp)}<span className="vh"> {t(bp > 0 ? "gap.dearer" : "gap.cheaper")}</span></span>;
};

/** Uzumda yozilgan jami sotuv. 30 kunlikdan farq qilmasa, takrorlanmaydi. */
const All = ({ n, than }: { n: number | null; than: number | null }) => {
  const t = useT();
  return n !== null && n > (than ?? 0) ? <small>{t("g.all", { n: num(n) })}</small> : null;
};

/** Holat belgisi foydani bildiradi. Bozordagi o'rni alohida ustunda, ikkalasi aralashmaydi. */
const Mark = ({ state }: { state: RowView["state"] }) => {
  const t = useT();
  return <span className={`mark-of ${state}`}><StateIcon state={state} /><span className="vh">{t(`state.${state}`)}</span></span>;
};

/** Rasmi bo'lsa, holat belgisi uning burchagida turadi. Tannarxi yozilmagan tovarda aytadigan holat yo'q. */
const Face = ({ g, state, on }: { g: GroupView; state: RowView["state"]; on: boolean }) =>
  on ? <span className="face"><Pic src={g.image} />{state !== "unknown" && <Mark state={state} />}</span> : <Mark state={state} />;

function One({ g, i, base, earns, place = false, kind = false, faces = false }: { faces?: boolean; g: GroupView; i: RowView; base: string; earns: boolean; place?: boolean; kind?: boolean }) {
  const t = useT();
  const notes = [
    i.promo && (i.promo.profit === null ? t("shop.promo").replace(/^./, (c) => c.toLowerCase()) : t(i.promo.profit < 0 ? "shop.promo.loss" : "shop.promo.left", { sum: t.som(Math.abs(i.promo.profit)) })),
    place && t(`market.${g.market}`),
  ].filter(Boolean).join(", ");
  const risks = [i.noSize && t("shop.nosize"), i.oldRisk && t("shop.oldrisk").replace(/^./, (c) => c.toLowerCase())].filter(Boolean).join(", ");
  return (
    <tr role="row" className={kind ? "kind" : "good"}>
      <th role="rowheader" scope="row">
        <div className={faces ? "what pictured" : "what"}>
          <Face g={g} state={i.state} on={faces} />
          <Link href={`${base}/${i.id}`} transitionTypes={["ichkari"]}>{kind ? (i.variant ?? g.title) : g.title}{!kind && i.variant && <small>{i.variant}</small>}</Link>
          {risks && <small className="notes attention">{risks}</small>}
          {notes && <small className="notes">{notes}</small>}
        </div>
      </th>
      <td role="cell" className="n" data-l={t("g.price")}><b>{num(i.price)}</b></td>
      <td role="cell" className="n" data-l={t("g.market")}>
        {i.low === null ? g.kin ? !kind && <>{num(g.kin.price)}<small>{kinNote(t, g.kin)}</small></> : <span className="none">{t(i.watched > 0 ? "g.stale" : "g.bare")}</span> : <>{num(i.low)}<small>{t(i.live > 1 ? "g.low" : "g.one", { n: i.live })}</small></>}
      </td>
      <td role="cell" className="n" data-l={t("g.gap")}><Gap bp={kind ? groupGap([i], null) : gap([i], g)} /></td>
      <td role="cell" className="n act" data-l={t("g.advice")}><Act i={i} g={g} base={base} /></td>
      {earns && <td role="cell" className="n" data-l={t("g.profit")}>{i.profit === null ? <span className="none">{t("g.nocost")}</span> : <span className={i.profit < 0 ? "loss" : ""}>{num(i.profit)}</span>}</td>}
      <td role="cell" className="n" data-l={t("g.sold")}>{i.sold30 === null ? <span className="none">{t("g.unknown")}</span> : t("pcs", { n: num(i.sold30) })}<All n={i.soldAll} than={i.sold30} />{!kind && g.trend && <Spark values={g.trend} />}</td>
    </tr>
  );
}

/** Son chiqmagan tavsiyaning sababi: "saqlang" deb, nega ekanini aytmay qo'ymaymiz. */
const WHY = { stay: "g.why.stay", below_floor: "g.why.hold", far: "g.why.far", ask: "g.why.ask", wait: "g.why.wait" } as const;
/** Tavsiya ustuni: son bo'lsa nusxalanadi, bo'lmasa nima qilish kerakligi bitta so'z bilan. */
function Act({ i, g, base }: { i: RowView; g: GroupView; base: string }) {
  const t = useT();
  // O'xshashlaridan chiqqan narx tannarxsiz ham aytiladi, faqat foydasi tekshirilmagani yozib qo'yiladi.
  if (i.mid !== null && i.to !== null && !i.noSize) return <><CopyButton value={i.to} short /><small>{i.gain === null ? t("g.nocheck") : t(i.to > i.price ? "g.up" : "g.down")}</small></>;
  if (i.advice === "fair" && i.to !== null && !i.noSize) return <><CopyButton value={i.to} short /><small>{t("g.nocheck")}</small></>;
  if (i.low === null && g.kin?.factor) return <Link className="textbtn" href={`${base}/${i.id}#omillar`} title={factorLine(t, g.kin.factor)}>{t(`fx.do.${g.kin.factor.id}`)}</Link>;
  // Tannarxi yo'q tovarda ham qiladigan ish bor: raqobatchisini ko'rish.
  if (i.low === null && g.kin && i.need === "cost") return <Link className="textbtn" href={`${base}/${i.id}#omillar`}>{t("g.do.look")}</Link>;
  if (i.noSize) return <Link className="textbtn" href={`${base}/${i.id}`}>{t("g.do.size")}</Link>;
  if (i.need !== null) return <Link className="textbtn" href={`${base}/${i.id}`}>{t(i.need === "cost" ? "g.do.cost" : "g.do.category")}</Link>;
  if (i.advice === "move" && i.to !== null) {
    const times = i.to < i.price && i.profit !== null ? effort({ profit: i.profit, gain: i.gain }) : null;
    return <><CopyButton value={i.to} short /><small>{t(i.to > i.price ? "g.up" : "g.down")}{times !== null && times > 1 && <span>, {t("g.times", { k: String(times).replace(".", ",") })}</span>}</small></>;
  }
  if (i.advice === "below_floor" && i.to !== null) return <><CopyButton value={i.to} short /><small>{t("g.even")}</small></>;
  if (i.advice === "no_rival") return <Link className="textbtn" href={`${base}/${i.id}#raqobatchilar`}>{t(i.watched > 0 ? "g.do.fresh" : "g.do.rival")}</Link>;
  const why = WHY[i.advice as keyof typeof WHY];
  return <><span className={i.advice === "ask" || i.advice === "no_price" ? "attention" : ""}>{t(i.advice === "stay" ? "g.stay" : i.advice === "below_floor" ? "g.hold" : i.advice === "far" ? "g.far" : i.advice === "ask" ? "g.ask" : i.advice === "wait" ? "g.wait" : "g.noprice")}</span>{why && <small>{t(why)}</small>}</>;
}

function Many({ g, open, onOpen, base, earns, faces }: { faces: boolean; earns: boolean; base: string; g: GroupView; open: boolean; onOpen: () => void }) {
  const t = useT();
  const span = (list: (number | null)[]) => {
    const [a, b] = [most(list, Math.min), most(list, Math.max)];
    return a === null || b === null ? null : <>{num(a)}{a !== b && <small>{t("g.upto", { high: num(b) })}</small>}</>;
  };
  const sold = value(g, "sold");
  const profit = g.items.map((i) => i.profit);
  const tips = g.items.filter((i) => (i.advice === "move" || i.advice === "fair") && i.to !== null).length;
  return (
    <tr role="row" className="good many">
      <th role="rowheader" scope="row">
        <div className={faces ? "what pictured" : "what"}>
          <Face g={g} state={g.state} on={faces} />
          <button type="button" aria-expanded={open} onClick={onOpen}>{g.title}<small>{t("shop.variants", { n: g.items.length })}<i aria-hidden="true" /></small></button>
        </div>
      </th>
      <td role="cell" className="n" data-l={t("g.price")}><b>{span(g.items.map((i) => i.price))}</b></td>
      <td role="cell" className="n" data-l={t("g.market")}>{span(g.items.map((i) => i.low)) ?? (g.kin && <>{num(g.kin.price)}<small>{kinNote(t, g.kin)}</small></>) ?? <span className="none">{t("g.bare")}</span>}</td>
      <td role="cell" className="n" data-l={t("g.gap")}><Gap bp={gap(g.items, g)} /></td>
      <td role="cell" className="n act" data-l={t("g.advice")}>{tips > 0 ? <button type="button" className="textbtn" onClick={onOpen}>{t("g.tips", { n: tips })}</button> : g.kin?.factor ? <Link className="textbtn" href={`${base}/${g.items[0]!.id}#omillar`} title={factorLine(t, g.kin.factor)}>{t(`fx.do.${g.kin.factor.id}`)}</Link> : g.kin ? <Link className="textbtn" href={`${base}/${g.items[0]!.id}#omillar`}>{t("g.do.look")}</Link> : g.items.some((i) => i.need === "cost") ? <Link className="textbtn" href={`${base}/${g.items[0]!.id}`}>{t("g.do.cost")}</Link> : <span className="none">{t("g.unknown")}</span>}</td>
      {earns && <td role="cell" className="n" data-l={t("g.profit")}>{span(profit) === null ? <span className="none">{t("g.nocost")}</span> : <span className={profit.some((p) => p !== null && p < 0) ? "loss" : ""}>{span(profit)}</span>}</td>}
      <td role="cell" className="n" data-l={t("g.sold")}>{sold === null ? <span className="none">{t("g.unknown")}</span> : t("pcs", { n: num(Number(sold)) })}<All n={most(g.items.map((i) => i.soldAll), (...l) => l.reduce((a, b) => a + b, 0))} than={sold === null ? null : Number(sold)} />{g.trend && <Spark values={g.trend} />}</td>
    </tr>
  );
}
