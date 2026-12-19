"use client";
import { useId, useRef, useState, useTransition } from "react";
import { lookTable, saveTable, type TableLook } from "../../app/actions";
import type { Market } from "@/core/market";
import { num } from "@/i18n/format";
import type { MessageKey } from "@/i18n/format";
import type { Column, ColumnMap } from "@/server/table";
import { useT } from "./i18n";
import { MoneyField, PercentField } from "./parts";

const MAIN = ["title", "price", "cost"] as const satisfies Column[];
const MORE = ["variant", "code", "stock", "sold", "commission", "delivery"] as const satisfies Column[];
type Source = { file: File } | { text: string };
export interface OldShop { id: number; name: string; commission: number | null; delivery: number | null }

/** Istalgan marketdagi tovarlar jadvaldan: avval nima topilgani ko'rsatiladi, keyin saqlanadi. */
export function TableForm({ market, shop }: { market: Market; shop?: OldShop | undefined }) {
  const t = useT();
  const id = useId();
  const [source, setSource] = useState<Source | null>(null);
  const [text, setText] = useState("");
  const [look, setLook] = useState<TableLook | null>(null);
  const [map, setMap] = useState<ColumnMap>({});
  const [name, setName] = useState(shop?.name ?? "");
  const [commission, setCommission] = useState<number | null>(shop?.commission ?? null);
  const [delivery, setDelivery] = useState<number | null>(shop?.delivery ?? null);
  const [error, setError] = useState<MessageKey>();
  const [looking, startLook] = useTransition();
  const [saving, startSave] = useTransition();
  // Ustun tez almashtirilsa, kech kelgan eski javob yangisining ustiga yozilmaydi.
  const turn = useRef(0);

  const pack = (s: Source, m?: ColumnMap) => {
    const form = new FormData();
    if ("file" in s) form.set("file", s.file);
    else form.set("text", s.text);
    if (m) form.set("map", JSON.stringify(m));
    return form;
  };
  const read = (s: Source, m?: ColumnMap) => {
    const mine = ++turn.current;
    setSource(s);
    setError(undefined);
    if (m) setMap(m);
    startLook(async () => {
      const r = await lookTable(pack(s, m)).catch((): TableLook => ({ error: "table.bad" }));
      if (mine !== turn.current) return;
      setLook(r);
      if (r.table) setMap(r.table.map);
    });
  };
  const put = (c: Column, at: string) => {
    const next = { ...map };
    if (at === "") delete next[c];
    else next[c] = Number(at);
    if (source) read(source, next);
  };
  const save = () => {
    if (!source) return;
    if (commission === null || delivery === null) return setError("table.terms");
    const form = pack(source, map);
    form.set("market", market);
    form.set("name", name);
    form.set("commission", String(commission / 100));
    form.set("delivery", String(delivery));
    if (shop) form.set("shop", String(shop.id));
    if (shop && replace) form.set("replace", "on");
    startSave(async () => {
      const r = await saveTable(form);
      if (r?.error) setError(r.error);
    });
  };
  const [replace, setReplace] = useState(true);
  const table = look?.table;
  const column = (c: Column) => (
    <label className="field" key={c}>
      <span>{t(`table.c.${c}`)}</span>
      <select className="input" value={map[c] ?? ""} onChange={(e) => put(c, e.currentTarget.value)}>
        <option value="">{t("table.no")}</option>
        {table!.head.map((h, i) => <option key={i} value={i}>{[h || t("table.col", { n: i + 1 }), table!.sample[0]?.[i]].filter(Boolean).join(": ").slice(0, 60)}</option>)}
      </select>
    </label>
  );
  return (
    <form className="stack" style={{ gap: 24 }} onSubmit={(e) => { e.preventDefault(); save(); }}>
      <div className="stack">
        <h2>{t("table.s1")}</h2>
        <div className="pickfile">
          <input id={id} type="file" accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" disabled={looking || saving} onChange={(e) => { const file = e.currentTarget.files?.[0]; if (file) read({ file }); e.currentTarget.value = ""; }} />
          <label htmlFor={id} className={`btn ${table ? "soft" : ""}`} aria-busy={looking}>{looking ? t("table.wait") : source && "file" in source ? source.file.name.slice(0, 40) : t("table.file")}</label>
        </div>
        <details className="inner">
          <summary>{t("table.paste")}</summary>
          <div className="body">
            <div className="field">
              <label className="vh" htmlFor={`${id}p`}>{t("table.paste")}</label>
              <textarea id={`${id}p`} className="input" rows={5} value={text} aria-describedby={`${id}ph`} onChange={(e) => setText(e.currentTarget.value)} />
              <span className="hint" id={`${id}ph`}>{t("table.paste.hint")}</span>
            </div>
            <div><button type="button" className="btn soft small" disabled={!text.trim() || looking} onClick={() => read({ text })}>{t("table.look")}</button></div>
          </div>
        </details>
        <div role="status">
          {look?.error && <p className="err">{t(look.error)}</p>}
          {table && <p className={`verdict ${table.count > 0 ? "ok" : "loss"}`}><b>{table.count > 0 ? t("table.found", { n: num(table.count) }) : t("table.empty")}</b></p>}
        </div>
        {table && (
          <>
            <h3>{t("table.columns")}</h3>
            <div className="columns">{[...MAIN, ...MORE.filter((c) => map[c] !== undefined)].map(column)}</div>
            {/* O'zi topilgan ustun ham ko'rinib turadi: noto'g'ri topilgani jimgina hisobga kirmasin. */}
            {MORE.some((c) => map[c] === undefined) && <details className="inner"><summary>{t("table.more")}</summary><div className="body"><div className="columns">{MORE.filter((c) => map[c] === undefined).map(column)}</div></div></details>}
            {table.skippedCount > 0 && <div className="muted"><p>{t("table.skipped", { n: num(table.skippedCount) })}</p><ul>{table.skipped.map((s, i) => <li key={i}>{s}</li>)}</ul></div>}
          </>
        )}
      </div>
      {table && table.count > 0 && (
        <div className="stack">
          <h2>{t("table.s2")}</h2>
          <PercentField label={t("table.commission")} hint={t(market === "uzum" ? "table.commission.uzum" : "table.commission.hint")} value={commission} onChange={setCommission} />
          <MoneyField label={t("table.delivery")} hint={t("table.delivery.hint")} value={delivery} onChange={setDelivery} />
          {shop ? <label className="check"><input type="checkbox" checked={replace} onChange={(e) => setReplace(e.currentTarget.checked)} /><span>{t("table.replace")}</span></label> : (
            <div className="field">
              <label htmlFor={`${id}n`}>{t("table.name")}</label>
              <input id={`${id}n`} className="input" maxLength={80} autoComplete="off" placeholder={t(`market.${market}`)} value={name} onChange={(e) => setName(e.currentTarget.value)} />
            </div>
          )}
          <p className="err" role="alert">{error && t(error)}</p>
          <div><button className="btn" disabled={saving || looking} aria-busy={saving}>{t("table.save")}</button></div>
        </div>
      )}
    </form>
  );
}
