"use client";
import { useId, useState } from "react";
import { dayName, num } from "@/i18n/format";
import type { Stats } from "@/server/stats";
import { useT } from "./i18n";

const round = (n: number) => Math.round(n / 100) * 100;
const SPANS = [7, 14, 30] as const;

/** Kunlik ustunlar: noldan yuqoriga qolgan pul, pastga zarar. Kun sichqoncha, barmoq yoki klaviatura bilan tanlanadi. */
export function Daily({ days: all, span: first = 30 }: { days: Stats["daily"]; span?: (typeof SPANS)[number] }) {
  const t = useT();
  const id = useId();
  const [span, setSpan] = useState<number>(first);
  const [picked, setPicked] = useState<number | null>(null);
  const days = all.slice(-span);
  const i = Math.min(picked ?? days.length - 1, days.length - 1);
  const day = days[i]!;
  const high = Math.max(...days.map((d) => d.sum), 0);
  const low = Math.min(...days.map((d) => d.sum), 0);
  const size = high - low || 1;
  const total = days.reduce((s, d) => ({ sum: s.sum + d.sum, sold: s.sold + d.sold }), { sum: 0, sold: 0 });
  const text = t("stats.daily.day", { day: dayName(t.lang, day.day), sum: t.som(round(day.sum)), n: num(day.sold) });
  return (
    <div className="stack">
      <div className="row between">
        <p>{t("daily.total", { sum: t.som(round(total.sum)), n: num(total.sold) })}</p>
        {all.length > SPANS[0] && (
          <div className="seg mini" role="group" aria-label={t("span.label")}>
            {SPANS.filter((n, k) => k === 0 || all.length > SPANS[k - 1]!).map((n) => <button type="button" key={n} aria-pressed={span === n} onClick={() => { setSpan(n); setPicked(null); }}>{t("span.days", { n })}</button>)}
          </div>
        )}
      </div>
      <div className="hist bars">
        <label htmlFor={id}><b>{text}</b><span className="vh">{t("stats.daily.pick")}</span></label>
        <div className="plot">
          <input id={id} type="range" min={0} max={days.length - 1} step={1} value={i} aria-valuetext={text} onChange={(e) => setPicked(Number(e.currentTarget.value))}
            onPointerMove={(e) => { if (e.pointerType !== "mouse") return; const b = e.currentTarget.getBoundingClientRect(); setPicked(Math.min(days.length - 1, Math.max(0, Math.floor(((e.clientX - b.left) / b.width) * days.length)))); }} />
          <div className="clip" aria-hidden="true" style={{ pointerEvents: "none" }}>
            <div>
              {days.map((d, n) => (
                <i key={d.day} className={`${d.sum < 0 ? "minus" : ""} ${n === i ? "on" : ""}`} style={{ top: `${((high - Math.max(d.sum, 0)) / size) * 100}%`, height: `max(2px, ${(Math.abs(d.sum) / size) * 100}%)`, left: `${(n / days.length) * 100}%`, width: `${100 / days.length}%` }} />
              ))}
            </div>
          </div>
        </div>
        <div className="ends muted"><span>{dayName(t.lang, days[0]!.day)}</span><span>{dayName(t.lang, days.at(-1)!.day)}</span></div>
      </div>
    </div>
  );
}
