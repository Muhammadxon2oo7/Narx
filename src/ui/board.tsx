"use client";
import Link from "next/link";
import { useDeferredValue, useState } from "react";
import type { ItemState } from "@/core/portfolio";
import { num } from "@/i18n/format";
import type { BoardView, ItemView } from "@/server/board";
import { useT } from "./i18n";
import { Art, StateIcon } from "./icons";
import { Som, StateTag } from "./parts";
import { Spark } from "./spark";

const PAGE = 60;
const STATES: ItemState[] = ["loss", "attention", "unknown", "ok"];

export function Board({ view, base }: { view: BoardView; base: "/namuna" | "/dokon" }) {
  const t = useT();
  const [state, setState] = useState<ItemState | null>(null);
  const [text, setText] = useState("");
  const [shown, setShown] = useState(PAGE);
  const needle = useDeferredValue(text.trim().toLowerCase());
  const list = view.items.filter((i) => (!state || i.state === state) && (!needle || `${i.title} ${i.variant ?? ""}`.toLowerCase().includes(needle)));
  const pick = (s: ItemState | null) => { setState(s); setShown(PAGE); };
  return (
    <div className="stack">
      <div className="filters" role="group" aria-label={t("shop.filter")}>
        <button type="button" className="chip" aria-pressed={state === null} onClick={() => pick(null)}>{t("shop.all")} {num(view.items.length)}</button>
        {STATES.filter((s) => view.counts[s] > 0).map((s) => (
          <button type="button" className="chip" key={s} aria-pressed={state === s} onClick={() => pick(s)}><StateIcon state={s} />{t(`state.${s}`)} {num(view.counts[s])}</button>
        ))}
      </div>
      {view.items.length > 12 && <input className="input" type="search" aria-label={t("shop.search")} placeholder={t("shop.search")} value={text} onChange={(e) => { setText(e.currentTarget.value); setShown(PAGE); }} />}
      {list.length === 0 ? (
        <div className="sheet wait"><Art kind="nothing" /><h2>{t("shop.nothing")}</h2><p>{t("shop.nothing.text")}</p></div>
      ) : (
        <ul className="items">{list.slice(0, shown).map((i) => <li key={i.id}><Row item={i} href={`${base}/${i.id}`} /></li>)}</ul>
      )}
      {list.length > shown && <button type="button" className="btn soft" onClick={() => setShown(shown + PAGE)}>{t("shop.more", { n: num(Math.min(PAGE, list.length - shown)) })}</button>}
    </div>
  );
}

function Row({ item, href }: { item: ItemView; href: string }) {
  const t = useT();
  const moves = [item.sold30 === null ? null : t("shop.sold", { n: num(item.sold30) }), item.stock === null ? null : t("shop.stock", { n: num(item.stock) })].filter(Boolean).join(", ");
  const need = item.missing.includes("cost") ? "shop.needcost" : "shop.needcommission";
  return (
    <Link className="item" href={href} transitionTypes={["ichkari"]}>
      <span className="name">{item.title}</span>
      <Som n={item.price} className="sum" />
      <span className="spark"><Spark values={item.trend} floor={item.floor} /></span>
      <span className="sub">{item.variant && <span>{item.variant}</span>}{moves && <span>{moves}</span>}</span>
      <span className="sub r">{item.floor !== null && t("shop.floor", { price: num(item.floor) })}</span>
      <span className="tags">
        <StateTag state={item.state} />
        {item.state === "unknown" && <span>{t(need)}</span>}
        {item.result && <span>{t(item.result.profit < 0 ? "shop.tagloss" : "shop.tagleft", { sum: `${item.approximate ? `${t("shop.approx")} ` : ""}${t.som(Math.abs(item.result.profit))}` })}</span>}
        {item.rival !== null && item.rival < item.price && <span className="tag attention">{t("rival.tag", { price: t.som(item.rival) })}</span>}
        {item.oldPrice === "too_high" && <span className="tag attention">{t("shop.oldrisk")}</span>}
      </span>
    </Link>
  );
}

export function ShopHead({ view, children }: { view: BoardView; children: React.ReactNode }) {
  const t = useT();
  return (
    <div className="head">
      <div className="stack tight">
        {children}
        {view.left30 === null ? <p className="lead">{t("shop.left30.none")}</p> : (
          <>
            <p className="legend">{t("shop.left30")}</p>
            <Som n={Math.round(view.left30 / 1_000) * 1_000} className={`big ${view.left30 < 0 ? "loss" : ""}`} />
            <p className="muted">{t("shop.left30.note", { n: num(view.covered) })}</p>
          </>
        )}
      </div>
    </div>
  );
}
