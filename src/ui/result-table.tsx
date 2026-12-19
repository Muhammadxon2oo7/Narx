"use client";
import Link from "next/link";
import { useDeferredValue, useEffect, useState } from "react";
import { arrange, lookTo, show, toneText, type Look } from "@/analysis/arrange";
import { isNumber, type MetricId } from "@/analysis/metrics";
import type { Result, Row, Tone } from "@/analysis/types";
import { num } from "@/i18n/format";
import { useT } from "./i18n";
import { SaveView } from "./views";

const PAGE = 50, PAIR = 4;
const TONES: Tone[] = ["loss", "attention", "ok"];

/** Aksiya ustunlari: bo'sh bo'lsa, qiymat noma'lum emas, taklifning o'zi yo'q. */
const OFFER: ReadonlySet<MetricId> = new Set<MetricId>(["promo", "promoProfit", "times"]);
/** Istalgan tahlil natijasi uchun bitta jadval: qidirish, saralash, tanlab solishtirish, yuklab olish. */
export function ResultTable({ result: r, look, extra, base, real }: { result: Pick<Result, "id" | "columns" | "rows">; look: Look; /** Modulning o'z qiymatlari: manzilda qoladi. */ extra: [string, string][]; base: "/dokon" | "/namuna"; real: boolean }) {
  const t = useT();
  const [l, setLook] = useState(look);
  const [shown, setShown] = useState(PAGE);
  // Tanlash ikki bosqich: avval belgilanadi, keyin solishtiriladi.
  const [marked, setMarked] = useState<string[]>(look.pick);
  const q = useDeferredValue(l.q);
  const list = arrange(r.rows, { ...l, q });
  const query = new URLSearchParams([...extra, ...lookTo(l)]).toString();
  const path = `/tahlil/${r.id}${query ? `?${query}` : ""}`;
  useEffect(() => { if (location.pathname + location.search !== path) history.replaceState(history.state, "", path); }, [path]);
  const set = (p: Partial<Look>) => { setLook((x) => ({ ...x, ...p })); setShown(PAGE); };
  // Bir xil ustun: avval kattasi, keyin kichigi, uchinchi bosishda boshlang'ich tartib.
  const sort = (key: MetricId | "title") => set({ sort: l.sort?.key !== key ? { key, up: key === "title" } : l.sort.up === (key === "title") ? { key, up: !l.sort.up } : null });
  const tones = TONES.map((x) => ({ x, n: r.rows.filter((y) => y.tone === x).length })).filter((x) => x.n > 0 && x.n < r.rows.length);
  const pairing = l.pick.length > 0;
  const file = (kind: "xlsx" | "csv") => `/api/tahlil?${new URLSearchParams([["m", r.id], ["fayl", kind], ...extra, ...lookTo(l)])}`;
  const name = (x: Row) => x.product !== null ? <Link href={`${base}/${x.product}`} transitionTypes={["ichkari"]}>{x.title}</Link> : x.url ? <a href={x.url} target="_blank" rel="noreferrer noopener">{x.title}</a> : <b>{x.title}</b>;
  const cell = (x: Row, c: MetricId) => show(t, c, x.cells[c]) ?? <span className="none">{t(OFFER.has(c) && x.cells.promo === null ? "an.nooffer" : "g.unknown")}</span>;
  // Hech bir qatorda qiymati yo'q ustun joy egallamaydi. Excel faylida hammasi qoladi.
  const columns = r.columns.filter((c) => r.rows.some((x) => (x.cells[c] ?? null) !== null) || OFFER.has(c));
  const heads = [{ key: "title" as const, n: false }, ...columns.map((key) => ({ key, n: isNumber(key) }))];
  return (
    <section className="stack resbox">
      <div className="tools noprint">
        {r.rows.length > 7 && <input className="input" type="search" aria-label={t("an.search")} placeholder={t("an.search")} value={l.q} onChange={(e) => set({ q: e.currentTarget.value })} />}
        <label className="sortby"><span className="vh">{t("sort.by")}</span>
          <select className="input" value={l.sort?.key ?? ""} onChange={(e) => { const k = e.currentTarget.value as MetricId | "title" | ""; set({ sort: k ? { key: k, up: k === "title" } : null }); }}>
            <option value="">{t("sort.default")}</option>
            {heads.map((h) => <option key={h.key} value={h.key}>{t(h.key === "title" ? "g.title" : `me.${h.key}`)}</option>)}
          </select>
        </label>
        <div className="row files">
          <a className="btn soft small" href={file("xlsx")} download>Excel</a>
          <a className="btn soft small" href={file("csv")} download>CSV</a>
          <button type="button" className="btn soft small" onClick={() => print()}>{t("an.print")}</button>
          {real && <SaveView path={path} />}
        </div>
      </div>
      {(tones.length > 0 || marked.length > 0) && (
        <div className="filters noprint" role="group" aria-label={t("shop.filter")}>
          {tones.length > 0 && !pairing && <button type="button" className="chip" aria-pressed={l.tone === null} onClick={() => set({ tone: null })}>{t("shop.all")} {num(r.rows.length)}</button>}
          {!pairing && tones.map(({ x, n }) => <button type="button" className="chip" key={x} aria-pressed={l.tone === x} onClick={() => set({ tone: x })}>{toneText(t, r.id, x)} {num(n)}</button>)}
          {marked.length > 1 && !pairing && <button type="button" className="btn small" onClick={() => set({ pick: marked, tone: null, q: "" })}>{t("an.pair", { n: marked.length })}</button>}
          {(marked.length > 0 || pairing) && <button type="button" className="btn soft small" onClick={() => { setMarked([]); set({ pick: [] }); }}>{t("an.pair.off")}</button>}
        </div>
      )}
      {list.length === 0 ? <div className="sheet wait"><h2>{t("an.nothing")}</h2><p>{t("shop.nothing.text")}</p></div> : pairing && list.length > 1 && list.length <= PAIR ? (
        // Kam qator tanlansa, jadval ag'dariladi: har ustun bitta tovar, farq yonma-yon ko'rinadi.
        <div className="tablebox pairs">
          <table className="table" role="table">
            <caption className="vh">{t("an.pair", { n: list.length })}</caption>
            <thead role="rowgroup"><tr role="row"><td role="cell" />{list.map((x) => <th role="columnheader" scope="col" key={x.id}>{name(x)}{x.note && <small>{x.note}</small>}</th>)}</tr></thead>
            <tbody role="rowgroup">{columns.map((c) => <tr role="row" key={c}><th role="rowheader" scope="row">{t(`me.${c}`)}</th>{list.map((x) => <td role="cell" key={x.id}>{cell(x, c)}</td>)}</tr>)}</tbody>
          </table>
        </div>
      ) : (
        <div className="tablebox">
          <table className="table res" role="table">
            <caption className="vh">{t(`an.q.${r.id}`)}</caption>
            <thead role="rowgroup">
              <tr role="row">
                {heads.map((h) => (
                  <th key={h.key} role="columnheader" scope="col" className={h.n ? "n" : ""} aria-sort={l.sort?.key !== h.key ? undefined : l.sort.up ? "ascending" : "descending"} title={h.key === "title" ? undefined : t(`me.${h.key}.how`)}>
                    <button type="button" onClick={() => sort(h.key)}>{t(h.key === "title" ? "an.name" : `me.${h.key}`)}<i aria-hidden="true" data-on={l.sort?.key === h.key ? (l.sort.up ? "up" : "down") : undefined} /></button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody role="rowgroup">
              {list.slice(0, shown).map((x) => (
                <tr role="row" key={x.id} className={x.id === "total" ? "total" : undefined}>
                  <th role="rowheader" scope="row">
                    <div className="what">
                      {r.rows.length > 2 && x.product !== null && <label className="tick noprint"><input type="checkbox" checked={marked.includes(x.id)} disabled={pairing || (!marked.includes(x.id) && marked.length >= PAIR)} onChange={(e) => { const on = e.currentTarget.checked; setMarked((m) => (on ? [...m, x.id] : m.filter((y) => y !== x.id))); }} /><span className="vh">{t("an.pick", { title: `${x.title} ${x.note ?? ""}`.trim() })}</span></label>}
                      <span>{name(x)}{x.note && <small>{x.note}</small>}{x.tone && <small className={x.tone}>{toneText(t, r.id, x.tone)}</small>}</span>
                    </div>
                  </th>
                  {columns.map((c) => <td role="cell" key={c} className={isNumber(c) ? "n" : ""} data-l={t(`me.${c}`)}>{cell(x, c)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {list.length > shown && <div className="noprint"><button type="button" className="btn soft" onClick={() => setShown(shown + PAGE)}>{t("shop.more", { n: num(Math.min(PAGE, list.length - shown)) })}</button></div>}
    </section>
  );
}
