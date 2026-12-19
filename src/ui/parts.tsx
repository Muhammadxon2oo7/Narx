"use client";
import { useId, useLayoutEffect, useReducer, useRef, useState, type ReactNode } from "react";
import type { Breakdown, CostKey } from "@/core/calc";
import { MAX_SOM } from "@/core/money";
import type { ItemState } from "@/core/portfolio";
import { num } from "@/i18n/format";
import { useT } from "./i18n";
import { Digits } from "./digits";
import { CopyIcon, StateIcon } from "./icons";

export function Som({ n, className = "", live = false }: { n: number; className?: string; live?: boolean }) {
  const t = useT();
  const [before, after] = t("som", { n: "|" }).split("|");
  return (
    <span className={className}>
      {before}
      {live ? <Digits n={n} /> : num(n)}
      <span className="cur">{after?.trim()}</span>
    </span>
  );
}

export function StateTag({ state }: { state: ItemState }) {
  const t = useT();
  return (
    <span className={`tag ${state}`}>
      <StateIcon state={state} />
      {t(`state.${state}`)}
    </span>
  );
}

const digits = (s: string) => s.replace(/\D/g, "").slice(0, 9);

/** Pul maydoni: yozilayotganda mingliklar ajratiladi, kursor joyida qoladi. */
export function MoneyInput({ id, value, onChange, invalid, describedBy, name, onEnter }: { onEnter?: () => void; id?: string; name?: string; value: number | null; onChange: (v: number | null) => void; invalid?: boolean; describedBy?: string }) {
  const t = useT();
  const box = useRef<HTMLInputElement>(null);
  /** Kursorning o'ng tomonida nechta raqam qolishi kerak. */
  const right = useRef<number | null>(null);
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  // Kursor yangi qiymat bilan bir paytda qo'yiladi. Keyingi kadrga qoldirilsa, tez yozilgan raqam eskisining oxiriga qo'shilib qoladi.
  useLayoutEffect(() => {
    const el = box.current;
    const keep = right.current;
    right.current = null;
    if (!el || keep === null || document.activeElement !== el) return;
    let pos = el.value.length;
    for (let seen = 0; pos > 0 && seen < keep; pos--) if (/\d/.test(el.value[pos - 1]!)) seen++;
    el.setSelectionRange(pos, pos);
  });
  return (
    <div className="money">
      <input
        ref={box}
        id={id}
        name={name}
        className="input"
        inputMode="numeric"
        enterKeyHint="done"
        autoComplete="off"
        onKeyDown={(e) => { if (e.key === "Enter" && onEnter) { e.preventDefault(); e.currentTarget.blur(); onEnter(); } }}
        value={value === null ? "" : num(value)}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onChange={(e) => {
          const el = e.currentTarget;
          right.current = el.value.slice(el.selectionStart ?? 0).replace(/\D/g, "").length;
          const d = digits(el.value);
          onChange(d === "" ? null : Math.min(Number(d), MAX_SOM));
          redraw();
        }}
      />
      <span aria-hidden="true">{t("som", { n: "" }).trim()}</span>
    </div>
  );
}

export function MoneyField({ label, hint, value, onChange, name, id: given, onEnter }: { label: string; hint?: string; value: number | null; onChange: (v: number | null) => void; name?: string; id?: string; onEnter?: () => void }) {
  const t = useT();
  const own = useId();
  const id = given ?? own;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <MoneyInput id={id} name={name} value={value} onChange={onChange} onEnter={onEnter} describedBy={hint ? `${id}h` : undefined} />
      {/* "50" ko'pincha "50 ming" degani. Jimgina taxmin qilmaymiz, bir bosishda to'g'rilanadi. */}
      {value !== null && value > 0 && value < 1_000 && (
        <div className="row"><span className="attention">{t("thousand.ask", { price: t.som(value) })}</span><button type="button" className="btn soft small" onClick={() => onChange(value * 1_000)}>{t("thousand.fix", { price: t.som(value * 1_000) })}</button></div>
      )}
      {hint && <span className="hint" id={`${id}h`}>{hint}</span>}
    </div>
  );
}

/** Foiz maydoni: "12,5" yozilayotganda ham o'zgarmay turadi, tashqariga bp chiqadi. */
export function PercentField({ label, hint, value, onChange, id: given, onEnter }: { label: string; hint?: string; value: number | null; onChange: (v: number | null) => void; id?: string; onEnter?: () => void }) {
  const own = useId();
  const id = given ?? own;
  const [text, setText] = useState(value === null ? "" : String(value / 100).replace(".", ","));
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="money percent">
        <input id={id} className="input" inputMode="decimal" enterKeyHint="next" autoComplete="off" value={text} aria-describedby={hint ? `${id}h` : undefined}
          onKeyDown={(e) => { if (e.key === "Enter" && onEnter) { e.preventDefault(); onEnter(); } }}
          onChange={(e) => {
            const v = e.currentTarget.value.replace(".", ",").replace(/[^\d,]/g, "");
            if (!/^(\d{0,2}(,\d{0,2})?)$/.test(v)) return;
            setText(v);
            onChange(/\d/.test(v) ? Math.round(Number(v.replace(",", ".")) * 100) : null);
          }} />
        <span aria-hidden="true">%</span>
      </div>
      {hint && <span className="hint" id={`${id}h`}>{hint}</span>}
    </div>
  );
}

export function Choice<T extends string | number>({ legend, value, options, onChange, note }: { legend: string; value: T | null; options: { value: T; label: string }[]; onChange: (v: T) => void; note?: ReactNode }) {
  const name = useId();
  return (
    <fieldset className="field">
      <legend className="legend" style={{ marginBottom: 8 }}>{legend}</legend>
      <div className="chips">
        {options.map((o) => (
          <label className="chip" key={String(o.value)}>
            <input type="radio" name={name} checked={value === o.value} onChange={() => onChange(o.value)} />
            {o.label}
          </label>
        ))}
      </div>
      {note && <span className="hint">{note}</span>}
    </fieldset>
  );
}

const ORDER: CostKey[] = ["goods", "commission", "logistics", "ads", "tax", "returns", "payout", "other", "capital"];

/** Narx qayerga ketadi: bitta tasma narxning o'zi, bo'laklari xarajatlar. Yig'indi narxga so'migacha teng. */
/** `buy`: teskari hisob. Sotuv narxidan xarajat va foyda ayriladi, tovarni olishga qolgani oxirida turadi. */
export function Parts({ b, title, notes = {}, buy = false }: { b: Breakdown; title?: string; notes?: Partial<Record<CostKey, string>>; buy?: boolean }) {
  const t = useT();
  const shown = ORDER.filter((k) => b.parts[k] !== 0 && !(buy && k === "goods"));
  const spent = shown.reduce((s, k) => s + Math.max(0, b.parts[k]), 0);
  const over = Math.max(0, -b.profit);
  return (
    <div>
      {title !== "" && <h3>{title ?? t("more.from", { price: t.som(b.price) })}</h3>}
      <div className={`tape ${over > 0 ? "over" : ""} ${buy ? "buy" : ""}`} aria-hidden="true" style={{ ["--count" as string]: shown.length }}>
        {shown.map((k, i) => <i key={k} style={{ flexGrow: Math.max(0, b.parts[k]), ["--n" as string]: i }} />)}
        {b.profit > 0 && <i className="yours" style={{ flexGrow: b.profit }} />}
        {buy && <i className="goods" style={{ flexGrow: b.parts.goods }} />}
        {over > 0 && <b style={{ width: `${(over / spent) * 100}%` }} />}
      </div>
      <ul className="parts">
        {shown.map((k, i) => (
          <li key={k} style={{ ["--n" as string]: i }}>
            <span className="key">{t(`part.${k}`)}{notes[k] && <small>{notes[k]}</small>}</span>
            <span className="dots" aria-hidden="true" />
            <span>{num(b.parts[k])}</span>
          </li>
        ))}
        <li className={`${buy ? "" : "total"} ${b.profit < 0 ? "loss" : ""}`} style={{ ["--n" as string]: shown.length }}>
          <span className="key yours">{b.profit < 0 ? t("part.loss") : t(buy ? "part.buy.profit" : "part.profit")}</span>
          <span className="dots" aria-hidden="true" />
          <span>{num(b.profit)}</span>
        </li>
        {buy && (
          <li className="total" style={{ ["--n" as string]: shown.length + 1 }}>
            <span className="key goods">{t("part.buy.goods")}</span>
            <span className="dots" aria-hidden="true" />
            <span>{num(b.parts.goods)}</span>
          </li>
        )}
      </ul>
    </div>
  );
}

/** `short`: jadval katagi uchun. Ko'zga faqat son, ekran o'quvchiga nima bo'lishi ham aytiladi. */
export function CopyButton({ value, label, short = false }: { value: number; label?: string; short?: boolean }) {
  const t = useT();
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn soft small"
      onClick={async () => {
        await navigator.clipboard?.writeText(String(value)).then(() => setDone(true), () => undefined);
        setTimeout(() => setDone(false), 1_600);
      }}
    >
      <span aria-live="polite">{done ? t("copied") : short ? <>{num(value)}<CopyIcon /><span className="vh"> {t("copy")}</span></> : (label ?? t("copy.price", { price: num(value) }))}</span>
    </button>
  );
}

export function CopyText({ text, label }: { text: string; label: string }) {
  const t = useT();
  const [done, setDone] = useState(false);
  return (
    <button type="button" className="btn soft small" onClick={async () => {
      await navigator.clipboard?.writeText(text).then(() => setDone(true), () => undefined);
      setTimeout(() => setDone(false), 1_600);
    }}><span aria-live="polite">{done ? t("copied") : label}</span></button>
  );
}
