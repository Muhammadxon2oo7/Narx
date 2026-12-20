"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { addGood, type Outcome } from "../../app/actions";
import { advise } from "@/core/advice";
import { breakdown, floorPrice, type CostInputs } from "@/core/calc";
import { FORM_DEFAULTS, formInputs, type CalcForm } from "@/core/form";
import { OFFERED, type Market } from "@/core/market";
import { gapOf } from "@/core/portfolio";
import { comparePrices, suggest, verdictOf } from "@/core/scenarios";
import { pct, pctNum } from "@/i18n/format";
import type { FeePack } from "@/tariffs/fees";
import type { PickedCategory } from "@/server/picked";
import { CategoryPicker } from "./category-picker";
import { useT } from "./i18n";
import { Times } from "./checks";
import { Art } from "./icons";
import { Choice, MoneyField, PercentField, Som } from "./parts";
import { QuoteView, useQuote } from "./quote";
import { AdviceCard } from "./rivals";

type Extra = Pick<CalcForm, "tax" | "ads" | "returns" | "payout">;
interface Foe { name: string; price: number | null }
const FOES = 3;

/** Bitta tovarni qo'lda yozish. Javob yozish paytidayoq chiqadi, saqlash uchun kirish shart emas. */
export function HandForm({ popular, fees, prefs, margin, start, name = "" }: { /** Bosh sahifada qidirilgan nom: qayta yozilmasin. */ name?: string; popular: PickedCategory[]; fees: FeePack; prefs: Extra | null; margin: number; start: Market }) {
  const t = useT();
  const [market, setMarket] = useState<Market>(start);
  const [title, setTitle] = useState(name);
  const [cat, setCat] = useState<PickedCategory | null>(null);
  const [commission, setCommission] = useState<number | null>(null);
  const [delivery, setDelivery] = useState<number | null>(null);
  const [price, setPrice] = useState<number | null>(null);
  const [cost, setCost] = useState<number | null>(null);
  const [foes, setFoes] = useState<Foe[]>([{ name: "", price: null }]);
  const [link, setLink] = useState("");
  const [result, setResult] = useState<Outcome | null>(null);
  const [pending, send] = useTransition();
  const uzum = market === "uzum";
  // Toifa nomdan o'zi topiladi. Odam o'zi tanlagan yoki o'zgartirgan bo'lsa, unga tegilmaydi.
  const chosen = useRef(false);
  const [picking, setPicking] = useState(false);
  const pickCat = (c: PickedCategory | null) => { chosen.current = c !== null; setCat(c); if (c) setPicking(false); };
  const q = title.trim();
  useEffect(() => {
    if (!uzum || chosen.current || q.length < 3) return;
    const stop = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/toifa?q=${encodeURIComponent(q)}`, { signal: stop.signal }).then((r) => (r.ok ? (r.json() as Promise<PickedCategory[]>) : [])).then((list) => { if (!chosen.current) setCat(list[0] ?? null); }, () => undefined);
    }, 300);
    return () => { clearTimeout(timer); stop.abort(); };
  }, [q, uzum]);
  const quote = useQuote(q);
  const rate = uzum ? cat?.commission : commission;
  const own = !uzum || cat?.selfDelivery === true;
  const set = (i: number, v: Partial<Foe>) => setFoes((all) => all.map((f, n) => (n === i ? { ...f, ...v } : f)));
  const known = foes.filter((f): f is { name: string; price: number } => (f.price ?? 0) > 0);

  let inputs: CostInputs | null = null;
  if (cost && rate != null) {
    inputs = formInputs({ ...FORM_DEFAULTS, ...prefs, cost, commission: rate, selfDelivery: false }, fees);
    // Server ham xuddi shunday hisoblaydi: saqlangandan keyin boshqa raqam chiqmaydi.
    if (own && (delivery !== null || !uzum)) inputs = { ...inputs, logistics: delivery ?? 0, returnCost: delivery ?? 0 };
    if (!uzum) inputs = { ...inputs, payoutFee: 0 };
  }
  const missing = [!title.trim() && "hand.title", !price && "hand.price", !uzum && commission === null && "table.commission"].filter((x) => x !== false) as ("hand.title" | "hand.price" | "table.commission")[];
  const save = () => {
    if (missing.length > 0 || !price) return setResult({ ok: false, error: "hand.need" });
    send(async () => {
      const r = await addGood({ market, title, price, cost, category_id: uzum ? (cat?.id ?? null) : null, commission: uzum && cat?.id != null ? null : (rate ?? null), delivery: own ? delivery : null, rivals: known, link: uzum ? link : "" }).catch((): Outcome => ({ ok: false, error: "error.save" }));
      // Saqlansa, server tovar sahifasiga o'tkazadi va bu yerga javob qaytmaydi.
      if (r) setResult(r);
    });
  };
  return (
    <div className="decide">
      <form className="sheet stack" style={{ gap: 20 }} onSubmit={(e) => { e.preventDefault(); save(); }}>
        <div className="field">
          <label htmlFor="nomi">{t("hand.title")}</label>
          <input id="nomi" className="input" maxLength={200} autoComplete="off" placeholder={t("hand.title.hint")} value={title} onChange={(e) => setTitle(e.currentTarget.value)} />
        </div>
        <div className="halves">
          <MoneyField id="narxi" label={t("hand.price")} value={price} onChange={setPrice} />
          <MoneyField label={t("hand.cost")} value={cost} onChange={setCost} />
        </div>
        {uzum && cat && !picking && <p className="guess"><span className="muted">{t("hand.cat", { name: cat.name, p: pct(cat.commission) })}</span><button type="button" className="textbtn" onClick={() => setPicking(true)}>{t("calc.what.change")}</button></p>}
        {uzum && picking && <CategoryPicker label={t("item.category")} value={null} popular={popular} onPick={pickCat} />}
        {!uzum && <PercentField label={t("table.commission")} hint={t("table.commission.hint")} value={commission} onChange={setCommission} />}
        <details className="more-fields">
          <summary>{t("hand.more")}</summary>
          <div className="body">
            <Choice legend={t("connect.market")} value={market} onChange={setMarket} options={OFFERED.map((value) => ({ value, label: t(`market.${value}`) }))} />
            {uzum && (
              <div className="field">
                <label htmlFor="sahifa">{t("hand.link")}</label>
                <input id="sahifa" className="input" type="text" inputMode="url" autoComplete="off" autoCapitalize="off" spellCheck={false} maxLength={600} value={link} aria-describedby="sahifah" aria-invalid={result?.error === "hand.badlink" || undefined} onChange={(e) => { setLink(e.currentTarget.value); setResult(null); }} />
                <span className="hint" id="sahifah">{t("hand.link.hint")}</span>
              </div>
            )}
            {own && <MoneyField label={t("table.delivery")} hint={t("table.delivery.hint")} value={delivery} onChange={setDelivery} />}
            <fieldset className="foebox">
              <legend>{t("hand.foes")}</legend>
              {foes.map((f, i) => (
                <div className="halves" key={i}>
                  <div className="field"><label htmlFor={`foe${i}`}>{t("hand.foe.name", { n: i + 1 })}</label><input id={`foe${i}`} className="input" maxLength={120} autoComplete="off" value={f.name} onChange={(e) => set(i, { name: e.currentTarget.value })} /></div>
                  <MoneyField label={t("rival.price")} value={f.price} onChange={(v) => set(i, { price: v })} />
                </div>
              ))}
              {foes.length < FOES && <div><button type="button" className="textbtn" onClick={() => setFoes((all) => [...all, { name: "", price: null }])}>{t("hand.foe.more")}</button></div>}
            </fieldset>
          </div>
        </details>
        {/* Yozib turganida chiqqan javob klaviatura ostida qolib ketmasin: telefonda natija tugmadan oldin turadi. */}
        <div className="inline"><Answer inline price={price} inputs={inputs} foes={known} margin={margin} />{quote && <QuoteView q={q} quote={quote} most={3} />}</div>
        <p className="err" role="alert">{result?.error && (result.error !== "hand.need" || missing.length > 0) && <>{t(result.error)}{missing.length > 0 && result.error === "hand.need" && ` ${missing.map((m) => t(m).replace(/\?$/, "")).join(", ")}.`}</>}</p>
        <div className="row"><button className="btn" disabled={pending} aria-busy={pending}>{t("hand.save")}</button></div>
      </form>
      <div className="beside stack">{(price || !quote) && <Answer price={price} inputs={inputs} foes={known} margin={margin} />}{quote && <section className="sheet"><QuoteView q={q} quote={quote} most={4} /></section>}</div>
    </div>
  );
}

function Answer({ price, inputs, foes, margin, inline = false }: { /** Shakl ichida: yozilmaguncha joy egallamaydi. */ inline?: boolean; price: number | null; inputs: CostInputs | null; foes: { name: string; price: number }[]; margin: number }) {
  const t = useT();
  const lowest = foes.length > 0 ? Math.min(...foes.map((f) => f.price)) : null;
  if (!price) {
    return inline ? null : <section className="sheet wait"><Art kind="empty" /><h2>{t("calc.waiting")}</h2><p>{t("hand.waiting")}</p></section>;
  }
  const floor = inputs ? floorPrice(inputs) : null;
  const now = inputs ? breakdown(inputs, price) : null;
  const gap = lowest === null ? null : gapOf(price, lowest);
  // Hozir yozilgan narx hozir ko'rilgan narx: eskirish tekshiruviga tushmaydi.
  const rivals = foes.map((f, id) => ({ id, price: f.price, prev: null, changed_at: null, seen_at: new Date(0).toISOString(), in_stock: true, title: f.name, seller: f.name, source: "hand" as const, url: null, fresh: true, days: [] }));
  const advice = advise({ inputs, price, dayStart: price, movesToday: 0, rule: "cheaper", margin, rivals, now: 0 });
  const best = inputs && floor?.ok ? suggest(inputs, margin) : null;
  // Tushirish tavsiya qilinsa, buning narxi ham aytiladi.
  const times = inputs && advice.kind === "move" && advice.price < price ? comparePrices(inputs, price, advice.price).salesTimes10 : null;
  const state = now && verdictOf(now);
  return (
    <section className={inline ? "stack" : "sheet stack"} style={{ gap: 18 }} aria-live={inline ? "off" : "polite"}>
      <dl className="three">
        <div><dt>{t("item.now")}</dt><dd><Som n={price} /></dd></div>
        <div><dt>{t("item.low")}</dt><dd>{lowest === null ? <span className="unknown">{t("item.low.none")}</span> : <><Som n={lowest} />{gap !== 0 && <small className={gap! > 0 ? "attention" : "unknown"}>{t(gap! > 0 ? "item.you.dearer" : "item.you.cheaper", { p: pctNum(Math.abs(gap!)) })}</small>}</>}</dd></div>
        <div><dt>{t(now && now.profit < 0 ? "item.loss" : "item.left")}</dt><dd className={now && now.profit < 0 ? "loss" : ""}>{now ? <Som n={Math.abs(now.profit)} /> : <span className="unknown">{t("item.low.none")}</span>}</dd></div>
      </dl>
      {!inputs && <p>{t("hand.nocost")}</p>}
      {floor && !floor.ok && <div className="verdict loss"><b>{t("res.none")}</b><span>{t("res.none.text")}</span></div>}
      {floor?.ok && lowest !== null && <AdviceCard advice={advice} rivals={rivals} demo losing={state === "loss"} onTrust={() => undefined} more={times !== null && times > 10 ? <Times n={times} /> : null} />}
      {floor?.ok && lowest === null && best && <div className="advice"><p><b>{t("item.alone")}</b><span className="muted">{t("item.alone.text", { price: t.som(best.price), p: pctNum(Math.round(best.margin / 10) * 10) })}</span></p></div>}
      {floor?.ok && <p className="muted">{t("hand.assumed", { ads: pct(inputs!.ads), returns: pct(inputs!.returns) })}</p>}
    </section>
  );
}
