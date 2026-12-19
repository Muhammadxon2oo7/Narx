"use client";
import { useId, useState } from "react";
import { gapOf } from "@/core/portfolio";
import type { PriceDay } from "@/db/repo";
import { dayName, num, signed } from "@/i18n/format";
import type { RivalView } from "@/server/watch";
import { useT } from "./i18n";

const SPANS = [14, 30, 60] as const;
const DAY = 86_400_000;
/** Toshkent kuni. Server vaqtidan olinadi: brauzer soati adashsa ham o'q surilib ketmaydi. */
const dayAt = (ms: number) => new Date(ms + 5 * 3_600_000).toISOString().slice(0, 10);

/** Narx keyingi o'zgarishgacha o'sha-o'sha turadi. Birinchi ko'rilgan kundan oldin chiziq yo'q. */
export function fill(axis: string[], seen: { day: string; last: number }[], today: number): (number | null)[] {
  let [i, value] = [0, null as number | null];
  return axis.map((day, n) => {
    while (i < seen.length && seen[i]!.day <= day) value = seen[i++]!.last;
    return n === axis.length - 1 ? today : value;
  });
}
/** O'q bo'linmalari yaxlit sonlarda: odam narxni shunday o'ylaydi. */
export function ticks(low: number, high: number): number[] {
  const raw = Math.max(high - low, 500) / 3;
  const ten = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * ten).find((s) => s >= raw)!;
  const out: number[] = [];
  for (let v = Math.ceil(low / step) * step; v <= high; v += step) out.push(v);
  return out;
}
/** Pog'onali chiziq: narx bir kunda sakraydi, orasida bo'lmagan qiyalik chizilmaydi. */
function path(values: (number | null)[], y: (v: number) => number): string {
  const w = 100 / values.length;
  return values.map((v, i) => (v === null ? "" : `${i === 0 || values[i - 1] === null ? "M" : "L"}${(i * w).toFixed(2)} ${y(v).toFixed(2)}H${((i + 1) * w).toFixed(2)}`)).join("");
}

/** Sizning narxingiz va har raqobatchi bitta o'qda, kunma-kun. Pastdagi ro'yxat tanlangan kundagi narxni aytadi. */
export function Race({ history, rivals, price, floor, now }: { history: PriceDay[]; rivals: RivalView[]; price: number; floor: number | null; now: number }) {
  const t = useT();
  const id = useId();
  const [span, setSpan] = useState<number>(30);
  const [picked, setPicked] = useState<number | null>(null);
  const [mark, setMark] = useState<number | null>(null);
  const first = [history[0]?.day, ...rivals.map((r) => r.days[0]?.day)].filter((d) => d !== undefined).sort()[0] ?? dayAt(now);
  const known = Math.min(60, Math.round((Date.parse(dayAt(now)) - Date.parse(first)) / DAY) + 1);
  const size = Math.max(2, Math.min(span, known));
  const axis = Array.from({ length: size }, (_, i) => dayAt(now - (size - 1 - i) * DAY));
  const lines = [...rivals].sort((a, b) => a.price - b.price).map((r) => ({ id: r.id, name: r.seller ?? r.title, price: r.price, off: !r.in_stock || !r.fresh, values: fill(axis, r.days, r.price) }));
  const yours = fill(axis, history, price);
  const all = [...yours, ...lines.flatMap((l) => l.values)].filter((v) => v !== null);
  const [low0, high0] = [Math.min(...all), Math.max(...all)];
  // Chegara juda uzoqda bo'lsa, u chizmani siqib qo'ymaydi: ro'yxatda soni baribir turadi.
  const near = floor !== null && floor > low0 * 0.75 && floor < high0 * 1.25;
  const [a, b] = near ? [Math.min(low0, floor), Math.max(high0, floor)] : [low0, high0];
  const pad = Math.max(500, (b - a) * 0.12);
  const [low, high] = [a - pad, b + pad];
  const y = (v: number) => 100 - ((v - low) / (high - low)) * 100;
  const i = Math.min(picked ?? size - 1, size - 1);
  const you = yours[i] ?? null;
  const lead = mark ?? lines.find((l) => !l.off)?.id ?? null;
  const at = (v: number | null) => (v === null ? t("race.none") : t.som(v));
  return (
    // Bitta kunlik ma'lumotdan chiziq chiqmaydi: ro'yxat qoladi, chizma ertadan boshlab yig'iladi.
    <section className="sheet stack race" aria-labelledby="poyga">
      <div className="head">
        <h2 id="poyga">{t(lines.length > 0 ? "race.title" : "item.history")}</h2>
        {known > SPANS[0] && (
          <div className="seg mini" role="group" aria-label={t("span.label")}>
            {SPANS.filter((n, k) => k === 0 || known > SPANS[k - 1]!).map((n) => <button type="button" key={n} aria-pressed={span === n} onClick={() => { setSpan(n); setPicked(null); }}>{t("span.days", { n })}</button>)}
          </div>
        )}
      </div>
      {known < 2 ? <p className="muted">{t("race.first")}</p> : <div className="hist">
        <label htmlFor={id}><b>{dayName(t.lang, axis[i]!)}</b><span className="vh">{t("item.history.pick")}</span></label>
        <div className="plot">
          <input id={id} type="range" min={0} max={size - 1} step={1} value={i} aria-valuetext={[dayName(t.lang, axis[i]!), `${t("place.you")} ${at(you)}`, ...lines.map((l) => `${l.name} ${at(l.values[i]!)}`)].join(", ")} onChange={(e) => setPicked(Number(e.currentTarget.value))}
            onPointerMove={(e) => { if (e.pointerType !== "mouse") return; const r = e.currentTarget.getBoundingClientRect(); setPicked(Math.min(size - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * size)))); }}
            onPointerLeave={(e) => { if (e.pointerType === "mouse") setPicked(null); }} />
          <div className="clip" aria-hidden="true" style={{ pointerEvents: "none" }}>
            <div>
              {ticks(low, high).map((v) => <span className="grid" key={v} style={{ top: `${y(v)}%` }}><small>{num(v)}</small></span>)}
              <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                {near && <path d={path([floor], y)} className="l-floor" />}
                {[...lines].sort((x, z) => Number(x.id === lead) - Number(z.id === lead)).map((l) => <path key={l.id} d={path(l.values, y)} className={l.id === lead ? "l-lead" : "l-them"} />)}
                <path d={path(yours, y)} className="l-you" />
              </svg>
              <div className="cursor" style={{ ["--x" as string]: `${((i + 0.5) / size) * 100}%`, ["--y" as string]: `${y(you ?? high)}%` }} />
            </div>
          </div>
        </div>
        <div className="ends muted"><span>{dayName(t.lang, axis[0]!)}</span><span>{dayName(t.lang, axis.at(-1)!)}</span></div>
      </div>}
      <ul className="racers">
        <li><div><i className="s-you" aria-hidden="true" /><b>{t("place.you")}</b><b>{at(you)}</b><span /></div></li>
        {lines.map((l) => {
          const v = l.values[i]!;
          return (
            <li key={l.id}>
              <button type="button" aria-pressed={l.id === lead} onClick={() => setMark(l.id)}>
                <i className={l.id === lead ? "s-lead" : "s-them"} aria-hidden="true" /><span>{l.name}{l.off && <small>{t("race.off")}</small>}</span><span className="sum">{at(v)}</span><span className={v !== null && you !== null && v < you ? "attention" : ""}>{v === null || you === null ? "" : v === you ? t("gap.same") : signed(gapOf(v, you))}</span>
              </button>
            </li>
          );
        })}
        {floor !== null && <li><div><i className="s-floor" aria-hidden="true" /><span>{t("place.floor")}</span><span>{t.som(floor)}</span><span /></div></li>}
      </ul>
      {lines.length > 1 && known > 1 && <p className="muted">{t("race.note")}</p>}
    </section>
  );
}
