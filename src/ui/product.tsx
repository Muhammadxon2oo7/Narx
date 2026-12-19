"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { saveItem, saveRule, trustRival, type Outcome } from "../../app/actions";
import { advise, type Rule } from "@/core/advice";
import { breakdown, COST_KEYS, floorPrice, type CostInputs, type CostKey } from "@/core/calc";
import { ASSUMPTION_RANGES } from "@/core/form";
import { checkOldPrice, guessDiscountStart } from "@/core/oldPrice";
import { floorRange, suggest, verdictOf } from "@/core/scenarios";
import { dayName, num, pctNum } from "@/i18n/format";
import type { ProductView } from "@/server/board";
import { logisticsFrom, type FeePack } from "@/tariffs/fees";
import { CategoryPicker, type PickedCategory } from "./category-picker";
import { DiscountCheck, PromoCheck } from "./checks";
import { useT } from "./i18n";
import { Share, StateIcon } from "./icons";
import { CopyButton, MoneyField, Parts, Som, StateTag } from "./parts";
import { PriceLine } from "./price-line";
import { AdviceCard, Rivals } from "./rivals";
import { Sources } from "./sources";
import { History } from "./spark";

type Patch = Parameters<typeof saveItem>[1];

export function ProductScreen({ view, fees, margin, demo, popular, category }: { view: ProductView; fees: FeePack; margin: number; demo: boolean; popular: PickedCategory[]; category: PickedCategory | null }) {
  const t = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [saved, setSaved] = useState<Outcome | null>(null);
  const [cost, setCost] = useState(view.cost ?? view.uzumCost);
  const [litres, setLitres] = useState(view.litres);
  const [cat, setCat] = useState(category);
  const [price, setPrice] = useState(view.price);
  const [rule, setRule] = useState(view.rule);

  const save = (patch: Patch) => {
    if (demo) return;
    start(async () => {
      setSaved(await saveItem(view.id, patch).catch((): Outcome => ({ ok: false, error: "error.save" })));
      router.refresh();
    });
  };
  // Server hisobi asos, ekrandagi o'zgarish uning ustiga darhol qo'yiladi: odam natijani kutmaydi.
  const factCommission = view.origins.commission === "sales" || view.origins.commission === "uzum";
  const factLogistics = view.origins.logistics === "sales";
  const commission = factCommission ? view.base!.commission : cat?.commission;
  const logistics = factLogistics || litres === view.litres ? view.base?.logistics : logisticsFrom(fees.logistics, litres ?? 4);
  const inputs: CostInputs | null =
    cost && commission !== undefined ? { ...(view.base ?? blank(fees)), cost, commission, ...(logistics !== undefined && { logistics, returnCost: logistics }) } : null;
  const floor = inputs ? floorPrice(inputs) : null;
  const now = inputs ? breakdown(inputs, view.price) : null;
  const verdict = now && verdictOf(now);
  const state = verdict ?? "unknown";
  const best = inputs && floor?.ok ? suggest(inputs, margin) : null;
  const advice = advise({ inputs, price: view.price, dayStart: view.dayStart, movesToday: view.movesToday, rule, margin, rivals: view.rivals, now: view.now });
  // Raqobatchi qo'shilgan bo'lsa, tavsiya bitta va u qoidaga bo'ysunadi: ikki xil raqam odamni adashtiradi.
  const ruled = view.rivals.length > 0 && (advice.kind !== "no_rival" || advice.stale) && !(rule === "keep" && advice.kind === "stay");
  const act = (job: () => Promise<Outcome>) => start(async () => { await job().catch(() => undefined); router.refresh(); });
  const pickRule = (r: Rule) => { setRule(r); if (!demo) act(() => saveRule(view.id, r)); };
  const range = inputs ? floorRange(inputs, [ASSUMPTION_RANGES.ads, ...(view.origins.returns === "assumed" ? [ASSUMPTION_RANGES.returns] : [])]) : null;
  const notes: Partial<Record<CostKey, string>> = {
    goods: cost === view.uzumCost && view.cost === null ? t("origin.uzum") : t("origin.you"),
    commission: t(`origin.${factCommission ? view.origins.commission! : "table"}`),
    logistics: t(factLogistics ? "origin.sales" : litres === null ? "origin.assumed" : "origin.table"),
    ads: t("origin.assumed"),
    returns: t(`origin.${view.origins.returns ?? "assumed"}`),
  };
  const needCost = !cost;
  // Tannarxi yo'q tovarda forma birinchi turadi va yozish paytida joyidan qimirlamaydi.
  const [formFirst] = useState(needCost);
  const data = (
    <section className="sheet stack" style={{ gap: 20 }}>
      <h2>{t("item.data")}</h2>
      <form className="stack tight" onSubmit={(e) => { e.preventDefault(); if (cost) save({ cost }); }}>
        <MoneyField label={t("item.cost")} hint={view.cost === null && view.uzumCost ? t("item.cost.uzum", { price: t.som(view.uzumCost) }) : t("item.cost.hint")} value={cost} onChange={(v) => { setCost(v); setSaved(null); }} />
        {!demo && <div><button className="btn small" disabled={!cost || cost === view.cost || pending} aria-busy={pending}>{t("save")}</button></div>}
      </form>
      {!factCommission && <CategoryPicker label={t("item.category")} value={cat} popular={popular} onPick={(c) => { setCat(c); if (c?.id) save({ category_id: c.id }); }} />}
      {!factLogistics && <LitreField value={litres} onChange={setLitres} onCommit={(v) => save({ litres: v })} fees={fees} />}
      <p className="saving muted" role="status">{demo ? t("item.demo.nosave") : saved ? <span className={saved.ok ? "" : "err"}>{t(saved.ok ? "saved" : saved.error!)}</span> : null}</p>
    </section>
  );
  return (
    <div className="wrap stack" style={{ gap: 20 }}>
      <Link className="textbtn" transitionTypes={["orqaga"]} href={demo ? "/namuna" : "/dokon"}>{t("back")}</Link>
      <header className="stack tight">
        <h1>{view.title}</h1>
        {view.variant && <p className="lead">{view.variant}</p>}
      </header>
      <div className="duo">
        <div className="stack">
          {formFirst && data}
          <section className="sheet stack" style={{ gap: 22 }}>
            <div className="pair">
              <div className="stack tight"><h2 className="legend">{t("item.now")}</h2><Som n={view.price} className="big" /></div>
              {now && <div className="stack tight"><h2 className="legend">{t(now.profit < 0 ? "item.loss" : "item.left")}</h2><Som n={Math.abs(now.profit)} className={`mid ${state}`} /></div>}
            </div>
            <div className="row"><StateTag state={state} />{floor?.ok && <span>{t("shop.floor", { price: t.som(floor.price) })}</span>}</div>
            {verdict && floor?.ok && <Why state={verdict} inputs={inputs!} price={view.price} floor={floor.price} />}
            {!inputs && <p>{t(needCost ? "shop.needcost" : "shop.needcommission")}</p>}
            {inputs && floor && !floor.ok && <div className="verdict loss"><b>{t("res.none")}</b><span>{t("res.none.text")}</span></div>}
            {ruled && inputs && floor?.ok && <AdviceCard advice={advice} rivals={view.rivals} demo={demo} onTrust={(id) => act(() => trustRival(id))} />}
            {best && !ruled && (
              <div className="row between">
                <p><b>{t("item.suggest", { price: t.som(best.price) })}</b><br /><span className="muted">{t("item.suggest.text", { profit: t.som(breakdown(inputs!, best.price).profit) })}</span></p>
                <CopyButton value={best.price} />
              </div>
            )}
          </section>
          {inputs && floor?.ok && (
            <section className="sheet stack" style={{ gap: 18 }}>
              <div className="withshare"><Share margin={breakdown(inputs, price).margin} state={verdictOf(breakdown(inputs, price))} /><PriceLine inputs={inputs} floor={floor.price} suggested={advice.kind === "move" && ruled ? advice.price : (best?.price ?? null)} value={price} onChange={setPrice} /></div>
              {range && range.low !== range.high && <p className="muted">{t("res.range.short", { low: t.som(range.low), high: t.som(range.high) })}</p>}
              <div>
                <details><summary>{t("more.title")}</summary><div className="body"><Parts b={breakdown(inputs, price)} notes={notes} /><Sources fees={fees} /></div></details>
                <details><summary>{t("cut.title")}</summary><div className="body"><DiscountCheck inputs={inputs} price={price} /></div></details>
                <details><summary>{t("promo.title")}</summary><div className="body"><PromoCheck inputs={inputs} price={price} floor={floor.price} /></div></details>
              </div>
              <p className="muted">{t("res.advice")}</p>
            </section>
          )}
          <Rivals productId={view.id} rivals={view.rivals} rule={rule} onRule={pickRule} now={view.now} demo={demo} />
        </div>
        <div className="stack">
          {!formFirst && data}
          {view.history.length > 0 && <section className="sheet"><History days={view.history} floor={floor?.ok ? floor.price : null} /></section>}
          <OldPrice view={view} demo={demo} save={save} />
        </div>
      </div>
    </div>
  );
}

/** Komissiyasi hali noma'lum tovar: toifa tanlangan zahoti hisoblash uchun qolgan qiymatlar. */
const blank = (fees: FeePack): CostInputs => {
  const logistics = logisticsFrom(fees.logistics, 4);
  return { cost: 0, commission: 0, logistics, ads: 500, tax: fees.tax.yatt, returns: 500, returnCost: logistics, unsellable: 0, payoutFee: 0, other: 0, capitalMonthly: 0, capitalDays: 0 };
};

function Why({ state, inputs, price, floor }: { state: ReturnType<typeof verdictOf>; inputs: CostInputs; price: number; floor: number }) {
  const t = useT();
  const b = breakdown(inputs, price);
  const [a, c] = [...COST_KEYS].sort((x, y) => b.parts[y] - b.parts[x]);
  const name = (k: CostKey) => t(`part.${k}`).replace(/^./, (x) => (t(`part.${k}`).startsWith("Uzum") ? x : x.toLowerCase()));
  const share = Math.round(((b.parts[a!] + b.parts[c!]) * 100) / price) * 100;
  return (
    <div className="stack tight">
      <h3>{t("item.why")}</h3>
      <p>{t(`item.why.${state}`, { gap: t.som(Math.abs(price - floor)), a: name(a!), b: name(c!), p: pctNum(share), m: pctNum(Math.trunc(b.margin / 100) * 100) })}</p>
    </div>
  );
}

function LitreField({ value, onChange, onCommit, fees }: { value: number | null; onChange: (v: number | null) => void; onCommit: (v: number | null) => void; fees: FeePack }) {
  const t = useT();
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{t("item.size")}</label>
      <input id={id} className="input" inputMode="numeric" style={{ maxWidth: 160 }} value={value ?? ""} aria-describedby={`${id}h`} onBlur={() => onCommit(value)}
        onChange={(e) => { const n = Number(e.currentTarget.value.replace(/\D/g, "").slice(0, 4)); onChange(n > 0 ? n : null); }} />
      <span className="hint" id={`${id}h`}>{t("set.size.litres", { n: num(value ?? 4), fee: t.som(logisticsFrom(fees.logistics, value ?? 4)) })}{value === null && ` (${t("assumed")})`}</span>
    </div>
  );
}

function OldPrice({ view, demo, save }: { view: ProductView; demo: boolean; save: (p: Patch) => void }) {
  const t = useT();
  const id = useId();
  const days = view.history.map(({ day, low }) => ({ day, low }));
  const guess = guessDiscountStart(days, view.price);
  const [old, setOld] = useState(view.shownOldPrice);
  const [start, setStart] = useState(view.discountStart ?? guess ?? "");
  const check = checkOldPrice(days, view.price, old, start || null);
  const tone = { too_high: "loss", fits: "ok", fits_so_far: "attention", start_unknown: "", no_history: "", not_shown: "" }[check.status];
  const vars = { lowest: check.lowest === null ? "" : t.som(check.lowest), n: check.daysSeen, day: "lowestDay" in check ? dayName(t.lang, check.lowestDay) : "" };
  return (
    <section className="sheet stack">
      <div className="stack tight"><h2>{t("old.title")}</h2><p className="muted">{t("old.lead")}</p></div>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); save({ old_price: old, discount_start: start || null }); }}>
        <MoneyField label={t("old.price")} value={old} onChange={setOld} />
        {old !== null && (
          <div className="field">
            <label htmlFor={id}>{t("old.start")}</label>
            <input id={id} className="input" type="date" value={start} max={days.at(-1)?.day} onChange={(e) => setStart(e.currentTarget.value)} />
          </div>
        )}
        {!demo && <div><button className="btn small soft">{t("save")}</button></div>}
      </form>
      <div className={`verdict ${tone}`} role="status">
        <b>{tone && <StateIcon state={tone as "loss" | "ok" | "attention"} />}{t(`old.${check.status}`)}</b>
        <span>{t(`old.${check.status}.text`, vars)}</span>
      </div>
      {old !== null && <p className="muted">{t("old.law")}</p>}
    </section>
  );
}
