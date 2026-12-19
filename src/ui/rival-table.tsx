"use client";
import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { gapOf } from "@/core/portfolio";
import { atLeast, momentName, num, signed, times10 } from "@/i18n/format";
import type { RivalRow } from "@/server/overview";
import { useT } from "./i18n";
import { Art } from "./icons";
import { Head, SortSelect, sorted, useOrder, type Column } from "./table";

const PAGE = 20;
type Key = "seller" | "title" | "price" | "change" | "yours" | "gap" | "orders" | "seen";
const COLUMNS: Column<Key>[] = [
  { key: "seller", label: "m.seller", first: "up" },
  { key: "title", label: "g.title", first: "up" },
  { key: "price", label: "m.price", n: true },
  { key: "change", label: "m.change", n: true, first: "up" },
  { key: "yours", label: "g.price", n: true },
  { key: "gap", label: "m.gap", n: true },
  { key: "orders", label: "m.orders", n: true },
  { key: "seen", label: "m.seen", n: true },
];
const FILTERS = { cheaper: (r) => r.price < r.yours, down: (r) => r.was !== null && r.price < r.was, up: (r) => r.was !== null && r.price > r.was, stale: (r) => !r.fresh, out: (r) => !r.inStock } as const satisfies Record<string, (r: RivalRow) => boolean>;
type Filter = keyof typeof FILTERS;
const change = (r: RivalRow) => (r.was === null ? null : gapOf(r.price, r.was));
const value = (r: RivalRow, key: Key): string | number | null =>
  key === "gap" ? gapOf(r.yours, r.price) : key === "change" ? change(r) : key === "seen" ? Date.parse(r.seenAt) : r[key];

/** Kuzatuvdagi hamma raqobatchi bitta jadvalda. Boshida narxini yaqinda o'zgartirganlar. */
export function RivalTable({ rows, base, find = "" }: { find?: string; rows: RivalRow[]; base: "/namuna" | "/dokon" }) {
  const t = useT();
  const [filter, setFilter] = useState<Filter | null>(null);
  const [text, setText] = useState(find);
  const [shown, setShown] = useState(PAGE);
  const { order, pick, setOrder } = useOrder(COLUMNS);
  const shifted = rows.some((r) => r.was !== null);
  const counted = rows.some((r) => r.orders !== null);
  const columns = COLUMNS.filter((c) => (c.key !== "change" || shifted) && (c.key !== "orders" || counted));
  const needle = useDeferredValue(text.trim().toLowerCase());
  const recent = [...rows].sort((a, b) => ((a.was === null ? "" : a.changedAt!) < (b.was === null ? "" : b.changedAt!) ? 1 : -1));
  const list = sorted(recent.filter((r) => (!filter || FILTERS[filter](r)) && (!needle || `${r.seller} ${r.title} ${r.variant ?? ""}`.toLowerCase().includes(needle))), order, value);
  return (
    <section className="stack">
      <div className="tools">
        <input className="input" type="search" aria-label={t("m.search")} placeholder={t("m.search")} value={text} onChange={(e) => { setText(e.currentTarget.value); setShown(PAGE); }} />
        <SortSelect columns={columns} order={order} setOrder={setOrder} />
      </div>
      <div className="filters" role="group" aria-label={t("shop.filter")}>
        <button type="button" className="chip" aria-pressed={filter === null} onClick={() => setFilter(null)}>{t("shop.all")} {num(rows.length)}</button>
        {(Object.keys(FILTERS) as Filter[]).map((f) => ({ f, n: rows.filter(FILTERS[f]).length })).filter(({ n }) => n > 0).map(({ f, n }) => (
          <button type="button" className="chip" key={f} aria-pressed={filter === f} onClick={() => { setFilter(f); setShown(PAGE); }}>{t(`m.f.${f}`)} {num(n)}</button>
        ))}
      </div>
      {list.length === 0 ? <div className="sheet wait"><Art kind="nothing" /><h2>{t("m.nothing")}</h2><p>{t("shop.nothing.text")}</p></div> : (
        <div className="tablebox">
          <table className="table foes" role="table">
            <caption className="vh">{t("m.title")}</caption>
            <Head columns={columns} order={order} pick={pick} />
            <tbody role="rowgroup">
              {list.slice(0, shown).map((r) => {
                const [gap, moved] = [gapOf(r.yours, r.price), change(r)];
                return (
                  <tr role="row" key={r.id}>
                    <th role="rowheader" scope="row"><div className="what">{r.url ? <a href={r.url} target="_blank" rel="noreferrer">{r.seller}</a> : <b>{r.seller}</b>}{(!r.fresh || !r.inStock) && <small className="attention">{t(r.inStock ? "rival.stale" : "rival.out")}</small>}</div></th>
                    <td role="cell" className="prod"><Link href={`${base}/${r.product}`} transitionTypes={["ichkari"]}>{r.title}{r.variant && <small>{r.variant}</small>}</Link></td>
                    <td role="cell" className="n" data-l={t("m.price")}><b>{num(r.price)}</b></td>
                    {shifted && <td role="cell" className="n" data-l={t("m.change")}>{moved === null ? <span className="none">{t("m.same")}</span> : <>{signed(moved)}<small>{t("m.was", { price: num(r.was!) })}</small></>}</td>}
                    <td role="cell" className="n" data-l={t("g.price")}>{num(r.yours)}</td>
                    <td role="cell" className="n" data-l={t("m.gap")}>{gap === 0 ? t("gap.same") : <span className={gap > 0 ? "attention" : ""}>{signed(gap)}</span>}</td>
                    {counted && <td role="cell" className="n" data-l={t("m.orders")}>{r.orders === null ? <span className="none">{t("g.unknown")}</span> : atLeast(r.orders)}{(r.week ?? r.rating) !== null && <small>{r.week !== null ? t("m.week", { n: num(r.week) }) : t("offer.rating", { n: times10(r.rating!) })}</small>}</td>}
                    <td role="cell" className="n" data-l={t("m.seen")}>{momentName(t.lang, r.seenAt)}<small>{t(`m.by.${r.source}`)}</small></td>
                  </tr>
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
