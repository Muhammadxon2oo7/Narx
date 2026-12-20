"use client";
import { useMemo, useState } from "react";
import { advise } from "@/core/advice";
import { breakdown, floorPrice, maxCost, type Breakdown, type CostInputs, type CostKey } from "@/core/calc";
import { ASSUMED_LITRES, FORM_DEFAULTS, formAssumptions, formInputs, type CalcForm } from "@/core/form";
import { DEFAULT_MARGIN, floorRange, suggest, verdictOf } from "@/core/scenarios";
import { encodeShare } from "@/core/share";
import { num, pct, pctNum } from "@/i18n/format";
import type { PayoutKey, TaxRegime } from "@/tariffs";
import { litresOf, logisticsFrom, type FeePack } from "@/tariffs/fees";
import type { PickedCategory } from "@/server/picked";
import { CategoryPicker } from "./category-picker";
import { DiscountCheck, PromoCheck } from "./checks";
import { useT } from "./i18n";
import { Art, Share } from "./icons";
import { ShareButton } from "./share";
import { Choice, CopyButton, MoneyField, Parts, PercentField, Som } from "./parts";
import { PriceLine } from "./price-line";
import { Sources } from "./sources";

type Extra = Omit<CalcForm, "cost" | "commission" | "selfDelivery">;
type Size = "unknown" | "s" | "m" | "l" | "exact";
interface SizeState { kind: Size; dims: [string, string, string] }
type Mode = "sell" | "buy";

export function Calculator({ popular, fees, defaults = FORM_DEFAULTS, margin: wanted = DEFAULT_MARGIN, opened, example }: { popular: PickedCategory[]; fees: FeePack; defaults?: Extra; margin?: number; opened?: { cat: PickedCategory; cost: number; price: number } | undefined; example?: Breakdown }) {
  const t = useT();
  const [mode, setMode] = useState<Mode>("sell");
  // Tarifini bilganimiz faqat Uzum. Boshqa marketda komissiya va yetkazishni odam yozadi, tovar toifasi kerak emas.
  const [uzum, setUzum] = useState(true);
  const [own, setOwn] = useState<number | null>(null);
  const [cat, setCat] = useState<PickedCategory | null>(opened?.cat ?? null);
  const [cost, setCost] = useState<number | null>(opened?.cost ?? null);
  const [market, setMarket] = useState<number | null>(null);
  const [rival, setRival] = useState<number | null>(null);
  const [extra, setExtra] = useState<Extra>(defaults);
  const [margin, setMargin] = useState(wanted);
  const [size, setSize] = useState<SizeState>(() => sizeFrom(defaults.litres));
  // Sozlamada odatdagidan boshqa soliq turgan bo'lsa, uni odamning o'zi tanlagan.
  const [touched, setTouched] = useState<ReadonlySet<string>>(new Set((["tax", "ads", "returns"] as const).filter((k) => defaults[k] !== FORM_DEFAULTS[k])));
  const set = <K extends keyof Extra>(key: K, value: Extra[K]) => {
    setExtra((e) => ({ ...e, [key]: value }));
    setTouched((s) => new Set(s).add(key));
  };
  const form: CalcForm = { ...extra, cost: cost ?? 0, commission: (uzum ? cat?.commission : own) ?? 0, selfDelivery: uzum ? (cat?.selfDelivery ?? false) : true, ...(!uzum && { payout: "biweekly", delivery: null }) };
  const fee = extra.delivery ?? 0;
  const inputs = { ...formInputs(form, fees), ...(!uzum && { logistics: fee, returnCost: fee }) };
  const ready = (uzum ? cat !== null : own !== null) && (mode === "sell" ? (cost ?? 0) > 0 : (market ?? 0) > 0);
  const notes: Partial<Record<CostKey, string>> = {
    ...(!touched.has("ads") && { ads: t("assumed") }),
    ...(!touched.has("returns") && { returns: t("assumed") }),
    ...(!touched.has("tax") && { tax: t("assumed") }),
    ...(uzum && extra.litres === null && { logistics: t("assumed") }),
  };
  const peek = ready && mode === "sell" ? floorPrice(inputs) : null;
  const show = () => document.getElementById("javob")?.scrollIntoView({ behavior: "smooth", block: "start" });
  const precise = <Precise extra={extra} set={set} fees={fees} size={size} setSize={setSize} margin={margin} setMargin={setMargin} self={form.selfDelivery} uzum={uzum} />;
  return (
    <div className="calc">
      <section className="sheet stack ask" style={{ gap: 22 }} aria-label={t("calc.mode")}>
        <div className="seg" role="group" aria-label={t("calc.mode")}>
          {(["sell", "buy"] as const).map((m) => (
            <button type="button" key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>{t(`calc.mode.${m}`)}</button>
          ))}
        </div>
        <Choice legend={t("calc.place")} value={uzum ? "uzum" : "other"} onChange={(v) => setUzum(v === "uzum")} options={[{ value: "uzum", label: t("market.uzum") }, { value: "other", label: t("calc.place.other") }]} />
        {uzum ? <CategoryPicker label={t("calc.what")} value={cat} popular={popular} onPick={setCat} autoNext="summa" /> : (
          <PercentField label={t("table.commission")} hint={t("table.commission.hint")} value={own} onChange={setOwn} onEnter={() => document.getElementById("summa")?.focus()} />
        )}
        {mode === "sell" ? (
          <MoneyField key="cost" id="summa" onEnter={show} label={t("calc.cost")} hint={t("calc.cost.hint")} value={cost} onChange={setCost} />
        ) : (
          <MoneyField key="market" id="summa" onEnter={show} label={t("calc.market")} hint={t("calc.market.hint")} value={market} onChange={setMarket} />
        )}
        {mode === "buy" && uzum && cat?.id && <p style={{ marginTop: -10 }}><a className="textbtn" href={`https://uzum.uz/${t.lang === "ru" ? "ru" : "uz"}/search?query=${encodeURIComponent(popular.find((p) => p.id === cat.id)?.name ?? cat.name)}`} target="_blank" rel="noreferrer noopener">{t("calc.market.see")}</a></p>}
        {!uzum && <MoneyField label={t("table.delivery")} hint={t("calc.delivery.hint")} value={extra.delivery} onChange={(v) => set("delivery", v)} />}
        {uzum && form.selfDelivery && <MoneyField label={t("calc.delivery")} hint={t("calc.delivery.hint")} value={extra.delivery} onChange={(v) => set("delivery", v)} />}
        {mode === "sell" && <MoneyField label={t("calc.rival")} hint={t("calc.rival.hint")} value={rival} onChange={setRival} onEnter={show} />}
        {peek?.ok && <button type="button" className="peek" onClick={show}>{t("bot.atleast", { price: t.som(peek.price) })}</button>}
      </section>
      <div className="stack" id="javob">
        {!ready ? (
          <section className="sheet wait">
            {!example && <Art kind="empty" />}
            <h2>{t("calc.waiting")}</h2>
            <p>{t(uzum && cat === null && ((mode === "sell" ? cost : market) ?? 0) > 0 ? "calc.what.need" : uzum ? (mode === "sell" ? "calc.waiting.text" : "calc.waiting.buy") : mode === "sell" ? "calc.waiting.other" : "calc.waiting.otherbuy")}</p>
            {example && <div className="example"><Parts key={mode} b={example} buy={mode === "buy"} title={t("home.example", { price: t.som(example.price) })} /></div>}
          </section>
        ) : mode === "sell" ? (
          <SellAnswer rival={rival} inputs={inputs} form={form} fees={fees} touched={touched} notes={notes} margin={margin} cat={uzum ? cat!.id : null} uzum={uzum} bare={form.selfDelivery && extra.delivery === null} start={opened?.price ?? null}>
            {precise}
          </SellAnswer>
        ) : (
          <BuyAnswer inputs={inputs} price={market!} notes={notes} margin={margin}>
            {precise}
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

function SellAnswer({ rival, cat, uzum, bare, start, inputs, form, fees, touched, notes, margin, children }: { /** Eng arzon raqobatchi narxi, odam yozgan bo'lsa. */ rival: number | null; cat: number | null; uzum: boolean; /** Yetkazish haqi yozilmagan. */ bare: boolean; start: number | null; margin: number; inputs: CostInputs; form: CalcForm; fees: FeePack; touched: ReadonlySet<string>; notes: Partial<Record<CostKey, string>>; children: React.ReactNode }) {
  const t = useT();
  const floor = floorPrice(inputs);
  // Raqobatchi narxi yozilsa, tavsiya bozordan chiqadi. Yozilmasa, bu tavsiya emas, tanlangan foyda qoladigan narx.
  const seen = rival ? advise({ inputs, price: rival, dayStart: rival, movesToday: 0, rule: "cheaper", margin, now: 0, rivals: [{ price: rival, prev: null, changed_at: null, seen_at: new Date(0).toISOString(), in_stock: true }] }) : null;
  const wish = floor.ok ? suggest(inputs, margin) : null;
  const beaten = seen?.kind === "below_floor";
  const best = beaten && floor.ok ? { price: floor.price, margin: 0, reduced: false } : seen?.kind === "move" || seen?.kind === "far" || seen?.kind === "stay" ? { price: seen.kind !== "stay" ? seen.price : rival!, margin: 0, reduced: false } : wish;
  const range = useMemo(() => {
    const a = formAssumptions(form, fees, touched);
    return a.length > 0 ? floorRange(inputs, a) : null;
  }, [form, fees, touched, inputs]);
  const [price, setPrice] = useState<number | null>(start);
  // Odam chiziqni surgan bo'lsa, o'sha narx qoladi; aks holda tavsiya narx.
  const now = `${inputs.cost}:${inputs.commission}:${rival}`;
  const [basis, setBasis] = useState(now);
  if (basis !== now) {
    setBasis(now);
    setPrice(null);
  }
  if (!floor.ok) return <Nothing kind={floor.reason === "price_too_high" ? "res.big" : "res.none"}>{children}</Nothing>;
  const shown = price ?? best?.price ?? floor.price;
  const b = breakdown(inputs, shown);
  const code = cat === null ? null : encodeShare({ cat, price: shown, margin, form });
  return (
    <>
      <section className="sheet stack answer" style={{ gap: 26 }}>
        <p className="vh" role="status">{t("res.atleast")}: {t.som(floor.price)}</p>
        <div className="pair">
          {best && !beaten && (
            <div className="stack tight">
              <h2 className="legend">{seen ? t("place.to") : t("res.wish", { p: pctNum(Math.round(best.margin / 10) * 10) })}</h2>
              <Som n={best.price} className="big" live />
              <p>{t(seen ? "res.market.note" : "res.suggest.note", { profit: t.som(breakdown(inputs, best.price).profit) })}</p>
              {!seen && <p className="muted">{t("res.wish.note")}</p>}
              <div><CopyButton value={best.price} /></div>
            </div>
          )}
          <div className="stack tight">
            <h2 className="legend">{t("res.atleast")}</h2>
            <Som n={floor.price} className={beaten ? "big" : "mid"} live />
            {beaten && <p><b className="attention">{t("advice.below_floor")}.</b> {t("advice.below_floor.text", { rival: t.som(rival!), price: t.som(floor.price) })}</p>}
            <p className="muted">{range && range.low !== range.high ? t("res.range", { low: t.som(range.low), high: t.som(range.high) }) : t("res.atleast.note")}</p>
            {bare && <p className="attention">{t("calc.nodelivery")}</p>}
          </div>
        </div>
        {best?.reduced && <p className="muted">{t("res.suggest.reduced", { want: pct(margin), got: pct(best.margin) })}</p>}
        <div className="withshare"><Share margin={b.margin} state={verdictOf(b)} /><PriceLine inputs={inputs} floor={floor.price} suggested={best?.price ?? null} value={shown} onChange={setPrice} /></div>
        <Parts b={b} notes={notes} />
        <div>
          <details><summary>{t("set.title")}</summary><div className="body">{children}</div></details>
          <details><summary>{t("cut.title")}</summary><div className="body"><DiscountCheck inputs={inputs} price={shown} /></div></details>
          <details><summary>{t("promo.title")}</summary><div className="body"><PromoCheck inputs={inputs} price={shown} floor={floor.price} /></div></details>
          {uzum && <details><summary>{t("src.title")}</summary><div className="body"><Sources fees={fees} bare /></div></details>}
        </div>
        <div className="row between"><p className="muted">{t("res.advice")}</p><div className="row">{shown !== best?.price && <CopyButton value={shown} />}{code && <ShareButton code={code} text={t("card.price", { price: t.som(shown) })} />}</div></div>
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
        <Som n={buy} className="big" live />
        <p>{target === null ? t("res.buy.zero", { price: t.som(price) }) : t("res.buy.note", { price: t.som(price), profit: t.som(b.profit) })}</p>
        {target !== null && <p className="muted">{t("res.buy.even", { cost: t.som(even) })}</p>}
      </div>
      <Parts b={b} notes={notes} buy />
      <div>
        <details><summary>{t("set.title")}</summary><div className="body">{children}</div></details>
      </div>
      <p className="muted">{t("res.advice")}</p>
    </section>
  );
}

const sizeFrom = (litres: number | null): SizeState => ({ kind: litres === null ? "unknown" : ((["s", "m", "l"] as const).find((k) => SIZE_LITRES[k] === litres) ?? "exact"), dims: ["", "", ""] });
const SIZE_LITRES: Record<Exclude<Size, "exact">, number | null> = { unknown: null, s: 1, m: 8, l: 30 };

function Precise({ extra, set, fees, size, setSize, margin, setMargin, self, uzum }: { uzum: boolean; size: SizeState; setSize: (s: SizeState) => void; margin: number; setMargin: (v: number) => void; self: boolean; extra: Extra; set: <K extends keyof Extra>(k: K, v: Extra[K]) => void; fees: FeePack }) {
  const t = useT();
  const pickSize = (s: Size) => {
    setSize({ ...size, kind: s });
    if (s !== "exact") set("litres", SIZE_LITRES[s]);
  };
  const dim = (i: number, v: string) => {
    const next = size.dims.map((d, n) => (n === i ? v.replace(/\D/g, "").slice(0, 3) : d)) as [string, string, string];
    setSize({ ...size, dims: next });
    const [l, w, h] = next.map(Number) as [number, number, number];
    set("litres", l && w && h ? litresOf(l, w, h) : null);
  };
  const litres = extra.litres ?? ASSUMED_LITRES;
  return (
    <div className="stack" style={{ gap: 24 }}>
      <p className="muted">{t("set.lead")}</p>
      {!self && <div className="stack tight">
        <Choice legend={t("set.size")} value={size.kind} onChange={pickSize} options={(["unknown", "s", "m", "l", "exact"] as const).map((s) => ({ value: s, label: t(`set.size.${s}`) }))} />
        {size.kind === "exact" && (
          <div className="dims">
            {(["l1", "w1", "h1"] as const).map((k, i) => (
              <label className="field" key={k}><span className="muted">{t(`set.size.${k}`)}</span><input className="input" inputMode="numeric" value={size.dims[i]} onChange={(e) => dim(i, e.currentTarget.value)} /></label>
            ))}
          </div>
        )}
        <p className="muted">{t("set.size.litres", { n: num(litres), fee: t.som(logisticsFrom(fees.logistics, litres)) })}. {t("set.size.warn", { fee: t.som(fees.logistics.noDimensions) })}</p>
      </div>}
      <Choice legend={t("settings.margin")} value={margin} onChange={setMargin} options={[...new Set([1_000, 1_500, 2_000, 2_500, 3_000, margin])].sort((x, y) => x - y).map((v) => ({ value: v, label: pct(v) }))} />
      <Choice<TaxRegime> legend={t("set.tax")} value={extra.tax} onChange={(v) => set("tax", v)} note={t("set.tax.note", { p: pct(fees.tax[extra.tax]) })} options={(["yatt", "self", "company", "unknown"] as const).map((k) => ({ value: k, label: t(`set.tax.${k}`) }))} />
      <Choice legend={t("set.ads")} value={extra.ads} onChange={(v) => set("ads", v)} options={[0, 300, 500, 1_000, 1_500, 2_000].map((v) => ({ value: v, label: pct(v) }))} />
      <Choice legend={t("set.returns")} value={extra.returns} onChange={(v) => set("returns", v)} options={[0, 300, 500, 1_000, 2_000, 3_000].map((v) => ({ value: v, label: String(v / 100) }))} />
      {uzum && <Choice<PayoutKey> legend={t("set.payout")} value={extra.payout} onChange={(v) => set("payout", v)} options={fees.payout.map((p) => ({ value: p.key, label: t(`set.payout.${p.key}`) }))} />}
      <MoneyField label={t("set.other")} value={extra.other || null} onChange={(v) => set("other", v ?? 0)} />
    </div>
  );
}
