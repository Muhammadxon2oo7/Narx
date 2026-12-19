"use client";
import { useId, useState } from "react";
import { breakdown, type CostInputs } from "@/core/calc";
import { MAX_SOM } from "@/core/money";
import { verdictOf } from "@/core/scenarios";
import { pctNum } from "@/i18n/format";
import { useT } from "./i18n";
import { Som } from "./parts";

/**
 * Narx chizig'i. Chapdagi shtrix zarar hududi, chiziq eng past narx.
 * Ichida oddiy range input: barmoq, sichqoncha, klaviatura va ekran o'quvchi bir xil ishlaydi.
 */
export function PriceLine({ inputs, floor, suggested, value, onChange }: { inputs: CostInputs; floor: number; suggested: number | null; value: number; onChange: (v: number) => void }) {
  const t = useT();
  const id = useId();
  const top = Math.max(suggested ?? 0, floor * 1.25);
  // Chegaralar surish paytida qimirlamaydi, faqat hisob o'zgarsa qayta topiladi.
  const [span, setSpan] = useState(() => range(floor, top, value));
  const key = `${floor}:${top}`;
  const [seen, setSeen] = useState(key);
  if (seen !== key) {
    setSeen(key);
    setSpan(range(floor, top, value));
  }
  const { min, max } = span;
  const shown = Math.min(max, Math.max(min, value));
  const b = breakdown(inputs, shown);
  const state = verdictOf(b);
  const at = (v: number) => `${((v - min) / (max - min)) * 100}%`;
  const snap = (v: number) => {
    const pull = (max - min) * 0.012;
    for (const target of [floor, suggested]) if (target !== null && Math.abs(v - target) <= pull) return target;
    return v;
  };
  return (
    <div className="line" data-state={state} style={{ ["--at" as string]: at(shown), ["--floor" as string]: at(floor), ["--rec" as string]: suggested ? at(suggested) : "0%" }}>
      <label htmlFor={id} className="legend">{t("line.title")}</label>
      <output htmlFor={id}>
        <Som n={shown} className="mid" />
        <span className={`row ${state}`} style={{ gap: 6, alignItems: "baseline" }}>
          <Som n={Math.abs(b.profit)} className="mid" /> {b.profit < 0 ? t("line.loss") : t("line.left")}
        </span>
        <span className="muted">{b.profit >= 0 && t("line.margin", { p: pctNum(Math.trunc(b.margin / 100) * 100) })}</span>
      </output>
      <div className="track">
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={100}
          value={shown}
          aria-valuetext={t(b.profit < 0 ? "line.valueLoss" : "line.value", { price: t.som(shown), profit: t.som(Math.abs(b.profit)) })}
          onChange={(e) => onChange(snap(Number(e.currentTarget.value)))}
          onKeyDown={(e) => {
            // Klaviaturada magnit xalaqit beradi: qadam doim 1 000 so'm.
            const dir = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
            if (!dir) return;
            e.preventDefault();
            onChange(Math.min(max, Math.max(min, shown + dir * 1_000)));
          }}
        />
        <div className="rail" aria-hidden="true">
          <i className="all" />
          <i className="under" />
          <div className="mark floor"><span>{t("line.floor")}</span></div>
          {suggested !== null && suggested - floor > (max - min) * 0.14 && <div className="mark rec"><span>{t("line.suggest")}</span></div>}
          <div className="slide"><div className="knob" /></div>
        </div>
      </div>
    </div>
  );
}

function range(floor: number, top: number, value: number) {
  const step = (n: number) => Math.round(n / 100) * 100;
  const min = step(Math.max(0, Math.min(floor * 0.7, value * 0.92)));
  return { min, max: Math.min(MAX_SOM, Math.max(min + 1_000, step(Math.max(top * 1.18, value * 1.08)))) };
}
