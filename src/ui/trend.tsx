"use client";
import Link from "next/link";
import { useId, useState } from "react";
import { dayName, num, signed } from "@/i18n/format";
import type { SeriesDay } from "@/server/stats";
import { useT } from "./i18n";

const METRICS = ["sum", "revenue", "sold"] as const;
type Metric = (typeof METRICS)[number];
const SPANS = [7, 30, 60] as const;
/** Chiziq shuncha kunning o'rtachasi: bitta yaxshi yoki yomon kun yo'nalishni yashirmaydi. */
const SMOOTH = 7;
export interface Mark { day: string; title: string; was: number; price: number }

/** To'rt beshta yaxlit chiziq: 1, 2 yoki 5 ga karrali qadam. */
function lines(low: number, high: number): number[] {
  const raw = (high - low) / 4, ten = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((k) => k * ten).find((s) => s >= raw)!;
  const out: number[] = [];
  for (let v = Math.ceil(low / step) * step; v <= high * 1.02; v += step) out.push(v);
  return out;
}

/** 12 345 678 -> "12,3 mln". O'q va katta son uchun, aniq qiymati kun ustida turadi. */
export function short(t: ReturnType<typeof useT>, n: number): string {
  const a = Math.abs(n), sign = n < 0 ? "\u2212" : "";
  const cut = (x: number) => String(Math.round(x * 10) / 10).replace(".", ",");
  return a >= 1_000_000 ? `${sign}${t("short.mln", { n: cut(a / 1_000_000) })}` : a >= 10_000 ? `${sign}${t("short.ming", { n: num(Math.round(a / 1_000)) })}` : `${sign}${num(Math.round(a))}`;
}

/**
 * Asosiy grafik: foyda, savdo yoki sotilgan son, kunma-kun. Ustun shu kunning o'zi, chiziq 7 kunlik o'rtacha, belgi narx o'zgargan kun.
 * Kun sichqoncha, barmoq yoki klaviatura bilan tanlanadi.
 */
export function Trend({ days: all, marks, costs }: { days: SeriesDay[]; marks: Mark[]; /** Tannarx yoziladigan sahifa. */ costs?: string }) {
  const t = useT();
  const id = useId();
  // Sotuvning yarmidan ko'pida tannarx yo'q bo'lsa, foyda chizig'i yolg'on gapirardi: savdodan boshlanadi.
  const [metric, setMetric] = useState<Metric>(() => (all.reduce((s, d) => s + d.missed * 2 - d.sold, 0) > 0 ? "revenue" : "sum"));
  const [span, setSpan] = useState<number>(Math.min(30, all.length));
  const [picked, setPicked] = useState<number | null>(null);
  const days = all.slice(-span);
  const from = all.length - days.length;
  const line = days.map((_, i) => { const part = all.slice(Math.max(0, from + i - SMOOTH + 1), from + i + 1); return part.reduce((s, d) => s + d[metric], 0) / part.length; });
  const sum = (list: SeriesDay[]) => list.reduce((s, d) => s + d[metric], 0);
  const total = sum(days);
  const missed = days.reduce((s, d) => s + d.missed, 0);
  // O'sish kunlik o'rtachadan: oldingi davr biroz qisqa bo'lsa ham solishtiriladi, yarmidan kami ko'rilgan bo'lsa aytilmaydi.
  const prior = all.slice(Math.max(0, from - days.length), from);
  const [now, was] = [total / days.length, prior.length * 10 >= days.length * 8 ? sum(prior) / prior.length : 0];
  const grew = was > 0 ? Math.round(((now - was) / was) * 1_000) * 10 : null;

  const high = Math.max(...days.map((d) => d[metric]), ...line, 1), low = Math.min(0, ...days.map((d) => d[metric]), ...line);
  const size = (high - low) * 1.08;
  const y = (v: number) => ((high * 1.04 - v) / size) * 100;
  const x = (i: number) => ((i + 0.5) / days.length) * 100;
  const path = line.map((v, i) => `${x(i).toFixed(2)} ${y(v).toFixed(2)}`).join("L");
  const i = picked === null ? null : Math.min(picked, days.length - 1);
  const value = (n: number) => (metric === "sold" ? t("pcs", { n: num(Math.round(n * 10) / 10) }) : t.som(Math.round(n / 100) * 100));
  const here = (day: string) => marks.filter((m) => m.day === day);
  const say = (k: number) => `${dayName(t.lang, days[k]!.day)}: ${value(days[k]![metric])}`;
  const edge = i === null ? "" : x(i) > 62 ? "left" : "right";

  return (
    <section className="sheet trend" aria-labelledby={`${id}h`}>
      <div className="row between">
        <div className="seg mini" role="group" aria-label={t("trend.what")}>
          {METRICS.map((m) => <button type="button" key={m} aria-pressed={metric === m} onClick={() => setMetric(m)}>{t(`trend.${m}`)}</button>)}
        </div>
        <div className="seg mini" role="group" aria-label={t("span.label")}>
          {SPANS.filter((n, k) => k === 0 || all.length > SPANS[k - 1]!).map((n) => <button type="button" key={n} aria-pressed={span === Math.min(n, all.length)} onClick={() => { setSpan(Math.min(n, all.length)); setPicked(null); }}>{t("span.days", { n: Math.min(n, all.length) })}</button>)}
        </div>
      </div>
      <div className="sumup">
        <h2 id={`${id}h`} className="vh">{t(`trend.${metric}`)}</h2>
        <b className={total < 0 ? "loss" : ""}>{metric === "sold" ? num(total) : num(Math.round(total / 1_000) * 1_000)}<small>{metric === "sold" ? t("trend.pcs") : t("som", { n: "" }).trim()}</small></b>
        {grew !== null && (
          <span className={`delta ${grew < 0 ? "down" : "up"}`}>
            {grew !== 0 && <svg viewBox="0 0 10 10" aria-hidden="true"><path d={grew < 0 ? "M1 2.500h8L5 8.500z" : "M1 7.500h8L5 1.500z"} fill="currentColor" /></svg>}
            {signed(grew)} <small>{t("trend.before")}</small>
          </span>
        )}
      </div>
      {metric === "sum" && missed > 0 && <p className="muted">{t("trend.missed", { n: num(missed), m: num(days.reduce((s, d) => s + d.sold, 0)) })} {costs && <Link className="textbtn" href={costs}>{t("trend.missed.go")}</Link>}</p>}
      <div className="chart">
        <div className="grid" aria-hidden="true">{lines(low, high).map((v) => <i key={v} className={v === 0 ? "zero" : ""} style={{ top: `${y(v)}%` }}><small>{short(t, v)}</small></i>)}</div>
        <div className="cols" aria-hidden="true">{days.map((d, k) => <i key={d.day} className={`${d[metric] < 0 ? "minus" : ""} ${k === i ? "on" : ""}`} style={{ left: `${(k / days.length) * 100}%`, width: `${100 / days.length}%`, top: `${y(Math.max(d[metric], 0))}%`, height: `${(Math.abs(d[metric]) / size) * 100}%` }} />)}</div>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--rest)" stopOpacity="0.28" /><stop offset="1" stopColor="var(--rest)" stopOpacity="0" /></linearGradient></defs>
          <path d={`M${x(0)} ${y(0)}L${path}L${x(days.length - 1)} ${y(0)}Z`} fill={`url(#${id}g)`} />
          <path d={`M${path}`} fill="none" stroke="var(--rest)" strokeWidth="2.500" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        {days.map((d, k) => (here(d.day).length > 0 ? <i key={d.day} className="event" aria-hidden="true" style={{ left: `${x(k)}%` }} /> : null))}
        {i !== null && (
          <>
            <i className="cross" aria-hidden="true" style={{ left: `${x(i)}%` }} /><i className="dot-now" aria-hidden="true" style={{ left: `${x(i)}%`, top: `${y(line[i]!)}%` }} />
            <div className={`bubble ${edge}`} aria-hidden="true" style={{ left: `${x(i)}%` }}>
              <small>{dayName(t.lang, days[i]!.day)}</small><b>{value(days[i]![metric])}</b><span>{t("trend.avg")}: {value(line[i]!)}</span>
              {here(days[i]!.day).slice(0, 3).map((m) => <span key={m.title}>{m.title}: {num(m.was)} → {num(m.price)}</span>)}
            </div>
          </>
        )}
        <input type="range" min={0} max={days.length - 1} step={1} value={i ?? days.length - 1} aria-label={t("stats.daily.pick")} aria-valuetext={say(i ?? days.length - 1)} onChange={(e) => setPicked(Number(e.currentTarget.value))}
          onPointerMove={(e) => { if (e.pointerType !== "mouse") return; const b = e.currentTarget.getBoundingClientRect(); setPicked(Math.min(days.length - 1, Math.max(0, Math.floor(((e.clientX - b.left) / b.width) * days.length)))); }}
          onPointerLeave={(e) => { if (e.pointerType === "mouse") setPicked(null); }} onBlur={() => setPicked(null)} />
      </div>
      <div className="dates muted" aria-hidden="true">{[0, Math.floor((days.length - 1) / 2), days.length - 1].map((k) => <span key={k}>{dayName(t.lang, days[k]!.day)}</span>)}</div>
      <ul className="keys" aria-hidden="true"><li><i className="key-line" />{t("trend.avg")}</li><li><i className="key-col" />{t("trend.day")}</li>{marks.some((m) => days.some((d) => d.day === m.day)) && <li><i className="event" />{t("trend.event")}</li>}</ul>
    </section>
  );
}
