"use client";
import Link from "next/link";
import { useDeferredValue, useState } from "react";
import type { Market } from "@/core/market";
import type { Filter, ItemState } from "@/core/portfolio";
import { num } from "@/i18n/format";
import type { GroupView, RowView } from "@/server/board";
import { useT } from "./i18n";
import { Art, StateIcon } from "./icons";
import { Som } from "./parts";

const PAGE = 40;
const STATES: ItemState[] = ["loss", "attention", "unknown", "ok"];
const matches = (g: GroupView, f: Filter | null) => f === null || (f === "promo" ? g.items.some((i) => i.promo !== null) : g.state === f);

export function Board({ groups, counts, base, initial = null }: { groups: GroupView[]; counts: Record<ItemState, number>; base: "/namuna" | "/dokon"; initial?: Filter | null }) {
  const t = useT();
  const [filter, setFilter] = useState<Filter | null>(initial);
  const [market, setMarket] = useState<Market | null>(null);
  const [text, setText] = useState("");
  const [shown, setShown] = useState(PAGE);
  const needle = useDeferredValue(text.trim().toLowerCase());
  const markets = [...new Set(groups.map((g) => g.market))];
  const list = groups.filter((g) => matches(g, filter) && (!market || g.market === market) && (!needle || `${g.title} ${g.items.map((i) => i.variant ?? "").join(" ")}`.toLowerCase().includes(needle)));
  const promos = groups.filter((g) => matches(g, "promo")).length;
  // Uzum odatiy holat: nomi har qatorda takrorlanmaydi, faqat boshqa market aytiladi.
  const away = (g: GroupView) => markets.length > 1 && g.market !== "uzum";
  const pick = (f: Filter | null) => { setFilter(f); setShown(PAGE); };
  return (
    <section className="stack" id="tovarlar">
      {markets.length > 1 && (
        <div className="seg" role="group" aria-label={t("shop.market")}>
          {[null, ...markets].map((m) => <button type="button" key={m ?? "all"} aria-pressed={market === m} onClick={() => { setMarket(m); setShown(PAGE); }}>{m ? t(`market.short.${m}`) : t("shop.all")}</button>)}
        </div>
      )}
      <div className="filters" role="group" aria-label={t("shop.filter")}>
        <button type="button" className="chip" aria-pressed={filter === null} onClick={() => pick(null)}>{t("shop.all")} {num(groups.length)}</button>
        {STATES.filter((s) => counts[s] > 0).map((s) => (
          <button type="button" className="chip" key={s} aria-pressed={filter === s} onClick={() => pick(s)}><StateIcon state={s} />{t(`state.${s}`)} {num(counts[s])}</button>
        ))}
        {promos > 0 && <button type="button" className="chip" aria-pressed={filter === "promo"} onClick={() => pick("promo")}>{t("shop.promo")} {num(promos)}</button>}
      </div>
      {groups.length > 12 && <input className="input" type="search" aria-label={t("shop.search")} placeholder={t("shop.search")} value={text} onChange={(e) => { setText(e.currentTarget.value); setShown(PAGE); }} />}
      {list.length === 0 ? (
        <div className="sheet wait"><Art kind="nothing" /><h2>{t("shop.nothing")}</h2><p>{t("shop.nothing.text")}</p></div>
      ) : (
        <ul className="items">{list.slice(0, shown).map((g) => <li key={g.key}>{g.items.length === 1 ? <One g={g} base={base} place={away(g)} /> : <Many g={g} base={base} place={away(g)} />}</li>)}</ul>
      )}
      {list.length > shown && <button type="button" className="btn soft" onClick={() => setShown(shown + PAGE)}>{t("shop.more", { n: num(Math.min(PAGE, list.length - shown)) })}</button>}
    </section>
  );
}

/** Bitta qator bitta savolga javob beradi: shu tovardan menga nima qoladi. */
function Left({ i }: { i: RowView }) {
  const t = useT();
  if (i.profit === null) return <span className={i.state}>{t(i.need === "commission" ? "shop.needcommission" : "shop.needcost")}</span>;
  const sum = `${i.approximate ? `${t("shop.approx")} ` : ""}${t.som(Math.abs(i.profit))}`;
  return <span className={i.state}>{t(i.profit < 0 ? "shop.tagloss" : "shop.tagleft", { sum })}</span>;
}
/** Faqat e'tibor kerak bo'lgan narsalar. Joyida bo'lsa, qator bo'sh qoladi. */
function notes(t: ReturnType<typeof useT>, i: RowView) {
  return [
    i.noSize && t("shop.nosize"),
    i.rival !== null && t("rival.tag", { price: t.som(i.rival) }),
    i.promo && (i.promo.profit === null ? t("shop.promo") : t(i.promo.profit < 0 ? "shop.promo.loss" : "shop.promo.left", { sum: t.som(Math.abs(i.promo.profit)) })),
  ].filter((x) => typeof x === "string").map((x) => x.replace(/^./, (c) => c.toLowerCase()));
}
const Sold = ({ n }: { n: number | null }) => {
  const t = useT();
  return n === null ? null : <>{n === 0 ? t("shop.sold.none") : t("shop.sold", { n: num(n) })}</>;
};

function One({ g, base, place }: { g: GroupView; base: string; place: boolean }) {
  const t = useT();
  const i = g.items[0]!;
  const extra = notes(t, i);
  return (
    <Link className="item" href={`${base}/${i.id}`} transitionTypes={["ichkari"]}>
      <span className={`mark-of ${i.state}`}><StateIcon state={i.state} /><span className="vh">{t(`state.${i.state}`)}</span></span>
      <span className="name">{g.title}</span>
      <Som n={i.price} className="sum" />
      <span className="sub"><Left i={i} /></span>
      <span className="sub r"><Sold n={i.sold30} /></span>
      {(extra.length > 0 || place) && <span className="sub wide">{[place && t(`market.${g.market}`), ...extra].filter(Boolean).join(", ")}</span>}
      {i.oldRisk && <span className="sub wide"><span className="attention">{t("shop.oldrisk")}</span></span>}
    </Link>
  );
}

function Many({ g, base, place }: { g: GroupView; base: string; place: boolean }) {
  const t = useT();
  const low = Math.min(...g.items.map((i) => i.price));
  const same = g.items.every((i) => i.price === low);
  const losing = g.items.filter((i) => i.state === "loss").length;
  const left = g.items.map((i) => i.profit).filter((p) => p !== null);
  const sold = g.items.some((i) => i.sold30 !== null) ? g.items.reduce((s, i) => s + (i.sold30 ?? 0), 0) : null;
  return (
    <details className="many">
      <summary className="item">
        <span className={`mark-of ${g.state}`}><StateIcon state={g.state} /><span className="vh">{t(`state.${g.state}`)}</span></span>
        <span className="name">{g.title}</span>
        <span className="sum">{same ? <Som n={low} /> : t("shop.range", { low: t.som(low) })}</span>
        <span className="sub">
          {t("shop.variants", { n: g.items.length })}{", "}
          <span className={g.state}>{losing > 0 ? t("shop.variants.loss", { n: losing }) : left.length < g.items.length ? t("shop.needcost") : t("shop.variants.ok")}</span>
        </span>
        <span className="sub r"><Sold n={sold} /></span>
        {place && <span className="sub wide">{t(`market.${g.market}`)}</span>}
      </summary>
      <ul>
        {g.items.map((i) => (
          <li key={i.id}>
            <Link className="item kind" href={`${base}/${i.id}`} transitionTypes={["ichkari"]}>
              <span className="name">{i.variant ?? g.title}</span>
              <Som n={i.price} className="sum" />
              <span className="sub"><Left i={i} /></span>
              <span className="sub r"><Sold n={i.sold30} /></span>
              {notes(t, i).length > 0 && <span className="sub wide">{notes(t, i).join(", ")}</span>}
              {i.oldRisk && <span className="sub wide"><span className="attention">{t("shop.oldrisk")}</span></span>}
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}

export function ShopHead({ left, covered, children }: { left: number | null; covered: number; children: React.ReactNode }) {
  const t = useT();
  return (
    <header className="stack tight">
      {children}
      {left === null || covered === 0 ? <p className="lead">{t(left === null ? "shop.left30.none" : "shop.sold.none")}</p> : (
        <>
          <p className="legend">{t(left < 0 ? "stats.month.loss" : "stats.month")}</p>
          <Som n={Math.round(Math.abs(left) / 1_000) * 1_000} className={`big ${left < 0 ? "loss" : ""}`} />
          <p className="muted">{t("shop.left30.note", { n: num(covered) })}</p>
        </>
      )}
    </header>
  );
}
