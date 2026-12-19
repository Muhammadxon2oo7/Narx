"use client";
import { useEffect, useId, useRef, useState } from "react";
import { pct } from "@/i18n/format";
import { useT } from "./i18n";

export interface PickedCategory {
  id: number | null;
  name: string;
  /** Uzum jadvalidagi nomi. */
  official: string;
  path: string;
  /** Uzum ombori orqali; yopiq bo'lsa o'zi yetkazish stavkasi. */
  commission: number;
  selfDelivery: boolean;
}

export function CategoryPicker({ value, popular, onPick, label, autoNext }: { autoNext?: string; value: PickedCategory | null; popular: PickedCategory[]; onPick: (c: PickedCategory | null) => void; label: string }) {
  const t = useT();
  const id = useId();
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<{ q: string; list: PickedCategory[] } | null>(null);
  const [manual, setManual] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const refocus = useRef(false);
  const q = query.trim();
  const pick = (c: PickedCategory) => {
    onPick(c);
    // Tanlangach fokus yo'qolmaydi: keyingi savolga o'tadi.
    // Odam o'zi boshqa maydonga o'tib ulgurgan bo'lsa, yozayotgani narx maydoniga tushib ketmasin.
    if (autoNext) requestAnimationFrame(() => { if (document.activeElement === document.body) document.getElementById(autoNext)?.focus(); });
  };

  useEffect(() => {
    if (q.length < 2) return;
    const stop = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/toifa?q=${encodeURIComponent(q)}`, { signal: stop.signal })
        .then((r) => (r.ok ? (r.json() as Promise<PickedCategory[]>) : []))
        .then((list) => setFound({ q, list }), () => undefined);
    }, 140);
    return () => {
      clearTimeout(timer);
      stop.abort();
    };
  }, [q]);
  useEffect(() => {
    if (value === null && refocus.current) {
      refocus.current = false;
      input.current?.focus();
    }
  }, [value]);

  if (value) {
    return (
      <div className="field">
        <span className="legend">{label}</span>
        <div className="chosen">
          <span>
            <b>{popular.find((p) => p.id !== null && p.id === value.id)?.name ?? value.name}</b>
            <br />
            <span className="muted">{t("calc.commission", { p: pct(value.commission) })}{value.official && value.official !== value.name && <><br />{t("calc.official", { name: value.official })}</>}{value.selfDelivery && <><br />{t("calc.closed")}</>}</span>
          </span>
          <button type="button" className="btn soft small" onClick={() => { refocus.current = true; setQuery(""); onPick(null); }}>{t("calc.what.change")}</button>
        </div>
      </div>
    );
  }
  const list = q.length >= 2 ? (found?.list ?? null) : null;
  const empty = list !== null && list.length === 0 && found?.q === q;
  const rate = /^\d{1,2}([.,]\d)?$/.test(manual.trim()) ? Math.round(Number(manual.trim().replace(",", ".")) * 100) : null;
  return (
    <div className="stack tight">
      <div className="field">
        <label htmlFor={id}>{label}</label>
        <input ref={input} id={id} className="input" type="text" enterKeyHint="search" autoComplete="off" maxLength={120} placeholder={t("calc.what.hint")} value={query} onChange={(e) => setQuery(e.currentTarget.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (found?.q === q && found.list[0]) pick(found.list[0]); } }} />
      </div>
      <div aria-live="polite">
        {list && list.length > 0 && (
          <><p className="pickhint">{t("calc.what.pick")}</p>
          <div className="picks" role="group" aria-label={t("calc.what.results")}>
            {list.map((c) => (
              <button type="button" className="pick" key={c.id} onClick={() => pick(c)}>
                <b>{c.name}</b>
                <small>{c.path}{c.official && c.official !== c.name && `, ${c.official}`}</small>
                <span className="rate">{pct(c.commission)}</span>
              </button>
            ))}
            {t.lang !== "ru" && <p className="note">{t("calc.what.names")}</p>}
          </div></>
        )}
        {empty && (
          <div className="stack tight">
            <p className="muted">{t("calc.what.none")}</p>
            <div className="row">
              <input className="input" style={{ width: 120 }} inputMode="decimal" aria-label={t("set.commission")} placeholder="20" value={manual} onChange={(e) => setManual(e.currentTarget.value)} />
              <button type="button" className="btn small" disabled={!rate || rate > 5_000} onClick={() => pick({ id: null, name: t("calc.what.manualName"), official: "", path: "", commission: rate!, selfDelivery: false })}>{t("calc.what.manual")}</button>
            </div>
          </div>
        )}
      </div>
      {!list && (
        <div className="stack tight">
          <span className="muted">{t("calc.what.popular")}</span>
          <div className="chips quick">
            {popular.map((c) => <button type="button" className="chip" key={c.id} onClick={() => pick(c)}>{c.name}</button>)}
          </div>
        </div>
      )}
    </div>
  );
}
