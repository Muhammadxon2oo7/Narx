"use client";
import { useMemo, useState } from "react";
import { breakdown, floorPrice, maxCost, type CostInputs, type CostKey } from "@/core/calc";
import { ASSUMED_LITRES, FORM_DEFAULTS, formAssumptions, formInputs, type CalcForm } from "@/core/form";
import { DEFAULT_MARGIN, floorRange, suggest } from "@/core/scenarios";
import { num, pct } from "@/i18n/format";
import type { PayoutKey, TaxRegime } from "@/tariffs";
import { litresOf, logisticsFrom, type FeePack } from "@/tariffs/fees";
import { CategoryPicker, type PickedCategory } from "./category-picker";
import { DiscountCheck, PromoCheck } from "./checks";
import { useT } from "./i18n";
import { WaitArt } from "./icons";
import { Choice, CopyButton, MoneyField, Parts, Som } from "./parts";
import { PriceLine } from "./price-line";
import { Sources } from "./sources";

type Extra = Omit<CalcForm, "cost" | "commission">;
type Mode = "sell" | "buy";

export function Calculator({ popular, fees, defaults = FORM_DEFAULTS, margin = DEFAULT_MARGIN }: { popular: PickedCategory[]; fees: FeePack; defaults?: Extra; margin?: number }) {
  const t = useT();
  const [mode, setMode] = useState<Mode>("sell");
  const [cat, setCat] = useState<PickedCategory | null>(null);
  const [cost, setCost] = useState<number | null>(null);
  const [market, setMarket] = useState<number | null>(null);
  const [extra, setExtra] = useState<Extra>(defaults);
  const [touched, setTouched] = useState<ReadonlySet<string>>(new Set());
  const set = <K extends keyof Extra>(key: K, value: Extra[K]) => {
    setExtra((e) => ({ ...e, [key]: value }));
    setTouched((s) => new Set(s).add(key));
  };
  const form: CalcForm = { ...extra, cost: cost ?? 0, commission: cat?.commission ?? 0 };
  const inputs = formInputs(form, fees);
  const ready = cat !== null && (mode === "sell" ? (cost ?? 0) > 0 : (market ?? 0) > 0);
  const notes: Partial<Record<CostKey, string>> = {
    ...(!touched.has("ads") && { ads: t("assumed") }),
    ...(!touched.has("returns") && { returns: t("assumed") }),
    ...(extra.litres === null && { logistics: t("assumed") }),
  };
  return (
    <div className="calc">
      <section className="sheet stack ask" style={{ gap: 22 }} aria-label={t("calc.mode")}>
        <div className="seg" role="group" aria-label={t("calc.mode")}>
          {(["sell", "buy"] as const).map((m) => (
            <button type="button" key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>{t(`calc.mode.${m}`)}</button>
          ))}
        </div>
        <CategoryPicker label={t("calc.what")} value={cat} popular={popular} onPick={setCat} />
        {mode === "sell" ? (
          <MoneyField key="cost" label={t("calc.cost")} hint={t("calc.cost.hint")} value={cost} onChange={setCost} />
        ) : (
          <MoneyField key="market" label={t("calc.market")} hint={t("calc.market.hint")} value={market} onChange={setMarket} />
        )}
      </section>
      <div className="stack">
        {!ready ? (
          <section className="sheet wait">
            <WaitArt />
            <h2>{t("calc.waiting")}</h2>
            <p>{t(mode === "sell" ? "calc.waiting.text" : "calc.waiting.buy")}</p>
          </section>
        ) : mode === "sell" ? (
          <SellAnswer inputs={inputs} form={form} fees={fees} touched={touched} notes={notes} margin={margin}>
            <Precise extra={extra} set={set} fees={fees} />
          </SellAnswer>
        ) : (
          <BuyAnswer inputs={inputs} price={market!} notes={notes} margin={margin}>
            <Precise extra={extra} set={set} fees={fees} />
          </BuyAnswer>
        )}
      </div>
    </div>
  );
}

function Nothing({ kind, children }: { kind: "res.none" | "res.big" | "res.buy.none"; children: React.ReactNode }) {
  const t = useT();
  return (
    <section className="sheet stack answer">
      <div className="verdict loss"><b>{t(kind)}</b><span>{t(`${kind}.text`)}</span></div>
      {children}
    </section>
  );
}

function SellAnswer({ inputs, form, fees, touched, notes, margin, children }: { margin: number; inputs: CostInputs; form: CalcForm; fees: FeePack; touched: ReadonlySet<string>; notes: Partial<Record<CostKey, string>>; children: React.ReactNode }) {
  const t = useT();
  const floor = floorPrice(inputs);
  const best = floor.ok ? suggest(inputs, margin) : null;
  const range = useMemo(() => {
    const a = formAssumptions(form, fees, touched);
    return a.length > 0 ? floorRange(inputs, a) : null;
  }, [form, fees, touched, inputs]);
  const [price, setPrice] = useState<number | null>(null);
  // Odam chiziqni surgan bo'lsa, o'sha narx qoladi; aks holda tavsiya narx.
  const now = `${inputs.cost}:${inputs.commission}`;
  const [basis, setBasis] = useState(now);
  if (basis !== now) {
    setBasis(now);
    setPrice(null);
  }
  if (!floor.ok) return <Nothing kind={floor.reason === "price_too_high" ? "res.big" : "res.none"}>{children}</Nothing>;
  const shown = price ?? best?.price ?? floor.price;
  const b = breakdown(inputs, shown);
  return (
    <>
      <section className="sheet stack answer" style={{ gap: 26 }}>
        <p className="vh" role="status">{t("res.atleast")}: {t.som(floor.price)}</p>
        <div className="pair">
          <div className="stack tight">
            <h2 className="legend">{t("res.atleast")}</h2>
            <Som n={floor.price} className="big" />
            <p className="muted">{t("res.atleast.note")}</p>
          </div>
          {best && (
            <div className="stack tight">
              <h2 className="legend">{t("res.suggest")}</h2>
              <Som n={best.price} className="mid" />
              <p className="muted">{t("res.suggest.note", { profit: t.som(breakdown(inputs, best.price).profit) })}</p>
            </div>
          )}
        </div>
        {best?.reduced && <p className="muted">{t("res.suggest.reduced", { want: pct(margin), got: pct(best.margin) })}</p>}
        <PriceLine inputs={inputs} floor={floor.price} suggested={best?.price ?? null} value={shown} onChange={setPrice} />
        {range && range.low !== range.high && <p className="muted">{t(form.litres === null ? "res.range" : "res.range.short", { low: t.som(range.low), high: t.som(range.high) })}</p>}
        <div>
          <details><summary>{t("more.title")}</summary><div className="body"><Parts b={b} notes={notes} /><Sources fees={fees} /></div></details>
          <details><summary>{t("set.title")}</summary><div className="body">{children}</div></details>
          <details><summary>{t("cut.title")}</summary><div className="body"><DiscountCheck inputs={inputs} price={shown} /></div></details>
          <details><summary>{t("promo.title")}</summary><div className="body"><PromoCheck inputs={inputs} price={shown} floor={floor.price} /></div></details>
        </div>
        <div className="row between"><p className="muted">{t("res.advice")}</p><CopyButton value={shown} /></div>
      </section>
    </>
  );
}

function BuyAnswer({ inputs, price, notes, margin, children }: { margin: number; inputs: CostInputs; price: number; notes: Partial<Record<CostKey, string>>; children: React.ReactNode }) {
  const t = useT();
  const target = maxCost(inputs, price, margin);
  const even = maxCost(inputs, price, 0);
  if (even === null) return <Nothing kind="res.buy.none">{children}</Nothing>;
  const buy = target ?? even;
  const b = breakdown({ ...inputs, cost: buy }, price);
  return (
    <section className="sheet stack answer" style={{ gap: 26 }}>
      <div className="stack tight">
        <h2 className="legend">{t("res.buy")}</h2>
        <Som n={buy} className="big" />
        <p>{t("res.buy.note", { price: t.som(price), profit: t.som(b.profit) })}</p>
        <p className="muted">{t("res.buy.even", { cost: t.som(even) })}</p>
      </div>
      <div>
        <details><summary>{t("more.title")}</summary><div className="body"><Parts b={b} notes={notes} /></div></details>
        <details><summary>{t("set.title")}</summary><div className="body">{children}</div></details>
      </div>
      <p className="muted">{t("res.advice")}</p>
    </section>
  );
}

type Size = "unknown" | "s" | "m" | "l" | "exact";
const SIZE_LITRES: Record<Exclude<Size, "exact">, number | null> = { unknown: null, s: 1, m: 8, l: 30 };

function Precise({ extra, set, fees }: { extra: Extra; set: <K extends keyof Extra>(k: K, v: Extra[K]) => void; fees: FeePack }) {
  const t = useT();
  const [size, setSize] = useState<Size>("unknown");
  const [dims, setDims] = useState<[string, string, string]>(["", "", ""]);
  const pickSize = (s: Size) => {
    setSize(s);
    if (s !== "exact") set("litres", SIZE_LITRES[s]);
  };
  const dim = (i: number, v: string) => {
    const next = dims.map((d, n) => (n === i ? v.replace(/\D/g, "").slice(0, 3) : d)) as [string, string, string];
    setDims(next);
    const [l, w, h] = next.map(Number) as [number, number, number];
    set("litres", l && w && h ? litresOf(l, w, h) : null);
  };
  const litres = extra.litres ?? ASSUMED_LITRES;
  return (
    <div className="stack" style={{ gap: 24 }}>
      <p className="muted">{t("set.lead")}</p>
      <div className="stack tight">
        <Choice legend={t("set.size")} value={size} onChange={pickSize} options={(["unknown", "s", "m", "l", "exact"] as const).map((s) => ({ value: s, label: t(`set.size.${s}`) }))} />
        {size === "exact" && (
          <div className="dims">
            {(["l1", "w1", "h1"] as const).map((k, i) => (
              <label className="field" key={k}><span className="muted">{t(`set.size.${k}`)}</span><input className="input" inputMode="numeric" value={dims[i]} onChange={(e) => dim(i, e.currentTarget.value)} /></label>
            ))}
          </div>
        )}
        <p className="muted">{t("set.size.litres", { n: num(litres), fee: t.som(logisticsFrom(fees.logistics, litres)) })}. {t("set.size.warn", { fee: t.som(fees.logistics.noDimensions) })}</p>
      </div>
      <Choice<TaxRegime> legend={t("set.tax")} value={extra.tax} onChange={(v) => set("tax", v)} note={t("set.tax.note", { p: pct(fees.tax[extra.tax]) })} options={(["yatt", "self", "company", "unknown"] as const).map((k) => ({ value: k, label: t(`set.tax.${k}`) }))} />
      <Choice legend={t("set.ads")} value={extra.ads} onChange={(v) => set("ads", v)} options={[0, 300, 500, 1_000, 1_500, 2_000].map((v) => ({ value: v, label: pct(v) }))} />
      <Choice legend={t("set.returns")} value={extra.returns} onChange={(v) => set("returns", v)} options={[0, 300, 500, 1_000, 2_000, 3_000].map((v) => ({ value: v, label: String(v / 100) }))} />
      <Choice<PayoutKey> legend={t("set.payout")} value={extra.payout} onChange={(v) => set("payout", v)} options={fees.payout.map((p) => ({ value: p.key, label: t(`set.payout.${p.key}`) }))} />
      <MoneyField label={t("set.other")} value={extra.other || null} onChange={(v) => set("other", v ?? 0)} />
    </div>
  );
}
