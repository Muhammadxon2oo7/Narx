"use client";
import { useId, useState } from "react";
import type { PriceDay } from "@/db/repo";
import { dayName } from "@/i18n/format";
import { useT } from "./i18n";

/** Pog'onali chiziq: narx bir kunda sakraydi, orasida bo'lmagan qiyalik chizilmaydi. */
function stepPath(values: number[], low: number, high: number): string {
  const y = (v: number) => (high === low ? 50 : 100 - ((v - low) / (high - low)) * 100);
  const w = 100 / values.length;
  return values.map((v, i) => `${i === 0 ? "M0" : "L" + (i * w).toFixed(2)} ${y(v).toFixed(2)}H${((i + 1) * w).toFixed(2)}`).join("");
}

export function Spark({ values, floor }: { values: number[]; floor: number | null }) {
  if (values.length < 2) return null;
  const all = floor === null ? values : [...values, floor];
  const [low, high] = [Math.min(...all), Math.max(...all)];
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {floor !== null && high > low && <path d={stepPath([floor], low, high)} stroke="var(--line-2)" strokeWidth="1.500" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" fill="none" />}
      <path d={stepPath(values, low, high)} stroke="var(--ink)" strokeWidth="2" vectorEffect="non-scaling-stroke" fill="none" strokeLinejoin="round" />
    </svg>
  );
}

export function History({ days, floor }: { days: PriceDay[]; floor: number | null }) {
  const t = useT();
  const id = useId();
  const [picked, setPicked] = useState<number | null>(null);
  const lows = days.map((d) => d.low);
  const [min, max] = [Math.min(...lows), Math.max(...days.map((d) => d.high))];
  const scale = floor === null ? [min, max] as const : [Math.min(min, floor), Math.max(max, floor)] as const;
  const pad = Math.max(1, (scale[1] - scale[0]) * 0.1);
  const [low, high] = [scale[0] - pad, scale[1] + pad];
  const i = Math.min(picked ?? days.length - 1, days.length - 1);
  const day = days[i]!;
  // Oldingi narx: hozirgisidan farq qilgan oxirgi kun. Faqat ko'rsatiladi, qaytarishni odamning o'zi qiladi.
  const last = days.at(-1)!.last;
  const previous = days.findLast((d) => d.last !== last);
  const next = previous ? days[days.indexOf(previous) + 1]! : null;
  const enough = days.length >= 2;
  return (
    <div className="stack">
      <h2>{t("item.history")}</h2>
      {enough && (
        <div className="hist">
          <label htmlFor={id} className="row between">
            <span className="muted">{dayName(t.lang, day.day)}</span>
            <b>{t.som(day.last)}</b>
            <span className="vh">{t("item.history.pick")}</span>
          </label>
          <div className="plot">
            <input id={id} type="range" min={0} max={days.length - 1} step={1} value={i} aria-valuetext={`${dayName(t.lang, day.day)}: ${t.som(day.last)}`} onChange={(e) => setPicked(Number(e.currentTarget.value))} />
            <div className="clip" aria-hidden="true" style={{ pointerEvents: "none" }}>
              <div>
                <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                  {floor !== null && <path d={stepPath([floor], low, high)} stroke="var(--bad)" strokeWidth="1.500" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" fill="none" />}
                  <path d={stepPath(days.map((d) => d.last), low, high)} stroke="var(--ink)" strokeWidth="2.250" vectorEffect="non-scaling-stroke" fill="none" strokeLinejoin="round" />
                </svg>
                <div className="cursor" style={{ ["--x" as string]: `${((i + 0.5) / days.length) * 100}%`, ["--y" as string]: `${100 - ((day.last - low) / (high - low)) * 100}%` }} />
              </div>
            </div>
          </div>
          <div className="ends muted"><span>{dayName(t.lang, days[0]!.day)}</span>{floor !== null && <span className="loss">{t("item.history.floor", { price: t.som(floor) })}</span>}<span>{dayName(t.lang, days.at(-1)!.day)}</span></div>
        </div>
      )}
      <p className="muted">{days.length < 30 ? t("item.history.few", { n: days.length }) : t("item.history.days", { n: days.length, low: t.som(min), high: t.som(max) })}</p>
      {previous && next && <p>{t("item.previous", { price: t.som(previous.last), day: dayName(t.lang, next.day) })}</p>}
    </div>
  );
}
