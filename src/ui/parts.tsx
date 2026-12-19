"use client";
import { useId, useState, type ReactNode } from "react";
import { COST_KEYS, type Breakdown, type CostKey } from "@/core/calc";
import { MAX_SOM } from "@/core/money";
import type { ItemState } from "@/core/portfolio";
import { num, pct } from "@/i18n/format";
import { useT } from "./i18n";
import { StateIcon } from "./icons";

export function Som({ n, className = "" }: { n: number; className?: string }) {
  const t = useT();
  const [before, after] = t("som", { n: "|" }).split("|");
  return (
    <span className={className}>
      {before}
      {num(n)}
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
export function MoneyInput({ id, value, onChange, invalid, describedBy, name }: { id?: string; name?: string; value: number | null; onChange: (v: number | null) => void; invalid?: boolean; describedBy?: string }) {
  const t = useT();
  return (
    <div className="money">
      <input
        id={id}
        name={name}
        className="input"
        inputMode="numeric"
        autoComplete="off"
        value={value === null ? "" : num(value)}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onChange={(e) => {
          const el = e.currentTarget;
          const right = el.value.slice(el.selectionStart ?? 0).replace(/\D/g, "").length;
          const d = digits(el.value);
          onChange(d === "" ? null : Math.min(Number(d), MAX_SOM));
          requestAnimationFrame(() => {
            let pos = el.value.length;
            for (let seen = 0; pos > 0 && seen < right; pos--) if (/\d/.test(el.value[pos - 1]!)) seen++;
            if (document.activeElement === el) el.setSelectionRange(pos, pos);
          });
        }}
      />
      <span aria-hidden="true">{t("som", { n: "" }).trim()}</span>
    </div>
  );
}

export function MoneyField({ label, hint, value, onChange, name }: { label: string; hint?: string; value: number | null; onChange: (v: number | null) => void; name?: string }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <MoneyInput id={id} name={name} value={value} onChange={onChange} describedBy={hint ? `${id}h` : undefined} />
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

/** Narx qayerga ketadi: yig'indisi narxga so'migacha teng. */
export function Parts({ b, notes = {} }: { b: Breakdown; notes?: Partial<Record<CostKey, string>> }) {
  const t = useT();
  const max = Math.max(...COST_KEYS.map((k) => Math.abs(b.parts[k])), Math.abs(b.profit), 1);
  return (
    <div>
      <h3>{t("more.from", { price: t.som(b.price) })}</h3>
      <ul className="parts">
        {ORDER.filter((k) => b.parts[k] !== 0).map((k) => (
          <li key={k}>
            <span>
              {t(`part.${k}`)}
              {notes[k] && <span className="tag in">{notes[k]}</span>}
            </span>
            <span>{num(b.parts[k])}</span>
            <span className="bar" aria-hidden="true"><i style={{ ["--w" as string]: Math.max(0, b.parts[k]) / max }} /></span>
          </li>
        ))}
        <li className={b.profit < 0 ? "loss" : ""}>
          <span>{b.profit < 0 ? t("part.loss") : t("part.profit")}</span>
          <span>{num(b.profit)} <span className="muted">({pct(Math.trunc(b.margin / 100) * 100)})</span></span>
          <span className="bar" aria-hidden="true"><i style={{ ["--w" as string]: Math.abs(b.profit) / max }} /></span>
        </li>
      </ul>
    </div>
  );
}

export function CopyButton({ value }: { value: number }) {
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
      <span aria-live="polite">{done ? t("copied") : t("copy")}</span>
    </button>
  );
}
