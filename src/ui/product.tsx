"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { dropGood, saveItem, saveRule, setPrice as putPrice, trustRival, type Outcome } from "../../app/actions";
import { advise, type Rule } from "@/core/advice";
import { breakdown, COST_KEYS, floorPrice, type CostInputs, type CostKey } from "@/core/calc";
import { ASSUMED_LITRES, ASSUMPTION_RANGES } from "@/core/form";
import { checkOldPrice, guessDiscountStart } from "@/core/oldPrice";
import { comparePrices, floorRange, suggest, verdictOf } from "@/core/scenarios";
import { middle } from "@/core/factors";
import { gapOf } from "@/core/portfolio";
import { counted } from "@/core/worth";
import { dayName, num, pct, pctNum, times10 } from "@/i18n/format";
import type { MarketView } from "@/market/pack";
import type { ProductView } from "@/server/board";
import type { KinView } from "@/server/kin";
import type { OffersView } from "@/server/offers";
import type { Proof } from "@/server/stats";
import { logisticsFrom, type FeePack } from "@/tariffs/fees";
import type { PickedCategory } from "@/server/picked";
import { CategoryPicker } from "./category-picker";
import { DiscountCheck, PromoCheck, Times } from "./checks";
import { useT } from "./i18n";
import { NoKin } from "./factors";
import { Fold } from "./fold";
import { Danger } from "./forms";
import { StateIcon } from "./icons";
import { MarketFold } from "./market";
import { CopyButton, MoneyField, Parts, Som } from "./parts";
import { Levels } from "./levels";
import { Offers } from "./offers";
import { PriceLine } from "./price-line";
import { Race } from "./race";
import { AdviceCard, Rivals } from "./rivals";
import { Sources } from "./sources";
import { Versus } from "./versus";
import { WorthParts } from "./worth";

const round = (n: number) => Math.round(n / 100) * 100;
type Patch = Parameters<typeof saveItem>[1];

export function ProductScreen({ view, proof, fees, market, margin, demo, popular, category, offers = null, kin = null }: { offers?: OffersView | null; kin?: KinView | null; view: ProductView; proof?: Proof; fees: FeePack; market: MarketView; margin: number; demo: boolean; popular: PickedCategory[]; category: PickedCategory | null }) {
  const t = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [saved, setSaved] = useState<Outcome | null>(null);
  const [cost, setCost] = useState(view.cost ?? (view.costDoubt ? null : view.uzumCost));
  const [litres, setLitres] = useState(view.litres);
  const [cat, setCat] = useState(category);
  const [price, setPrice] = useState(view.price);
  const [own, setOwn] = useState<number | null>(view.price);
  const [rule, setRule] = useState(view.rule);
  // Birorta turining tannarxi ma'lum bo'lsa, ustidan yozib yubormaslik uchun belgi o'zi qo'yilmaydi.
  const [all, setAll] = useState(view.siblings.length > 0 && view.siblings.every((s) => s.cost === null));

  const save = (patch: Patch) => {
    if (demo) return;
    start(async () => {
      setSaved(await saveItem(view.id, patch, all && patch.cost !== undefined).catch((): Outcome => ({ ok: false, error: "error.save" })));
      router.refresh();
    });
  };
  // Server hisobi asos, ekrandagi o'zgarish uning ustiga darhol qo'yiladi: odam natijani kutmaydi.
  const uzum = view.market === "uzum";
  const factCommission = view.origins.commission !== undefined && view.origins.commission !== "table";
  const factLogistics = !uzum || view.sized || view.noSize || view.origins.logistics === "sales";
  const commission = factCommission ? view.base!.commission : cat?.commission;
  const logistics = factLogistics || litres === view.litres ? view.base?.logistics : logisticsFrom(fees.logistics, litres ?? ASSUMED_LITRES);
  const inputs: CostInputs | null =
    cost && commission !== undefined ? { ...(view.base ?? blank(fees)), cost, commission, ...(logistics !== undefined && { logistics, returnCost: logistics }) } : null;
  const floor = inputs ? floorPrice(inputs) : null;
  const now = inputs ? breakdown(inputs, view.price) : null;
  const verdict = now && verdictOf(now);
  const state = verdict ?? "unknown";
  // O'lchami yozilmagan tovarda eng yuqori yetkazish haqi turadi. Uni narx bilan qoplash emas, o'lchamni yozish kerak.
  const sizedLogistics = logisticsFrom(fees.logistics, ASSUMED_LITRES);
  const ifSized = view.noSize && inputs ? breakdown({ ...inputs, logistics: sizedLogistics, returnCost: sizedLogistics }, view.price).profit : null;
  const sizeFirst = ifSized !== null && ifSized > 0;
  const best = inputs && floor?.ok && !sizeFirst ? suggest(inputs, margin) : null;
  const advice = advise({ inputs, price: view.price, dayStart: view.dayStart, movesToday: view.movesToday, rule, margin, rivals: view.rivals, market: view.worth, now: view.now });
  // Raqobatchi qo'shilgan bo'lsa, tavsiya bitta va u qoidaga bo'ysunadi: ikki xil raqam odamni adashtiradi.
  // Raqobatchi yo'q, lekin o'xshashlari topilgan bo'lsa, tavsiya o'shalardan chiqadi.
  const alike = advice.kind === "fair" ? advice.rival === null : "by" in advice && advice.by === "market";
  const ruled = !sizeFirst && (alike || advice.kind === "fair" || (advice.kind === "wait" && view.worth !== null) || (view.rivals.length > 0 && (advice.kind !== "no_rival" || advice.stale))) && !(rule === "keep" && advice.kind === "stay");
  const act = (job: () => Promise<Outcome>) => start(async () => { await job().catch(() => undefined); router.refresh(); });
  const pickRule = (r: Rule) => { setRule(r); if (!demo) act(() => saveRule(view.id, r)); };
  const range = inputs ? floorRange(inputs, [...((view.origins.ads ?? "assumed") === "assumed" ? [ASSUMPTION_RANGES.ads] : []), ...(view.origins.returns === "assumed" ? [ASSUMPTION_RANGES.returns] : [])]) : null;
  const notes: Partial<Record<CostKey, string>> = {
    goods: cost === view.uzumCost && view.cost === null ? t("origin.uzum") : t("origin.you"),
    commission: t(`origin.${factCommission ? view.origins.commission! : "table"}`),
    logistics: t(`origin.${factLogistics ? (view.origins.logistics ?? "assumed") : litres === null ? "assumed" : "table"}`),
    ads: t(`origin.${view.origins.ads ?? "assumed"}`),
    returns: t(`origin.${view.origins.returns ?? "assumed"}`),
  };
  // O'lchanmagan xarajatlar foydaning yonida nomi bilan turadi: taxmin aniq son bo'lib ko'rinmasin.
  const guessed = inputs ? (["logistics", "ads", "returns"] as const).filter((k) => notes[k] === t("origin.assumed") && inputs[k] > 0).map((k) => t(`guess.${k}`)) : [];
  /** Arzonlashtirish tavsiya qilinsa, buning narxi ham aytiladi: shuncha foyda uchun qancha ko'p sotish kerak. */
  const dearer = (to: number) => {
    const times = inputs && to < view.price ? comparePrices(inputs, view.price, to).salesTimes10 : null;
    if (times === null || times <= 10) return null;
    // Sotuvi ma'lum bo'lsa, barobar emas, dona aytiladi: uni tekshirib ko'rish oson.
    const sold = view.sold30 ?? 0;
    const need = Math.ceil((sold * breakdown(inputs!, view.price).profit) / breakdown(inputs!, to).profit);
    return sold > 0 && times <= 100 ? <span>{t("cut.count", { a: num(sold), b: num(need) })}</span> : <Times n={times} />;
  };
  const hand = view.byHand && !demo;
  const move = (to: number) => start(async () => {
    setSaved(await putPrice(view.id, to).catch((): Outcome => ({ ok: false, error: "error.save" })));
    setOwn(to);
    setPrice(to);
    router.refresh();
  });
  const needCost = !cost;
  // Tannarxi yo'q tovarda forma birinchi turadi va yozish paytida joyidan qimirlamaydi.
  const [formFirst] = useState(needCost);
  // Birinchi raqobatchi yozilgach bo'lim qo'l ostida yopilib qolmasin.
  const [rivalsFirst] = useState(view.rivals.length === 0 && !needCost);
  const data = (
    <div className="stack" style={{ gap: 20 }}>
      {hand && (
        <form className="stack tight" onSubmit={(e) => { e.preventDefault(); if (own) move(own); }}>
          <MoneyField label={t("hand.price")} hint={t("hand.price.hint")} value={own} onChange={(v) => { setOwn(v); setSaved(null); }} />
          <div><button className="btn small" disabled={!own || own === view.price || pending} aria-busy={pending}>{t("save")}</button></div>
        </form>
      )}
      <form className="stack tight" onSubmit={(e) => { e.preventDefault(); if (cost) save({ cost }); }}>
        <MoneyField label={t("item.cost")} hint={view.cost === null && view.uzumCost ? t(view.costDoubt ? "item.cost.doubt" : "item.cost.uzum", { price: t.som(view.uzumCost) }) : t("item.cost.hint")} value={cost} onChange={(v) => { setCost(v); setSaved(null); }} />
        {!demo && view.siblings.length > 0 && <label className="check"><input type="checkbox" checked={all} onChange={(e) => setAll(e.currentTarget.checked)} /><span>{t("item.cost.all", { n: view.siblings.length })}</span></label>}
        {!demo && <div><button className="btn small" disabled={!cost || (cost === view.cost && !all) || pending} aria-busy={pending}>{t("save")}</button></div>}
      </form>
      {hand && uzum && <LinkField page={view.page} busy={pending} save={(link) => save({ link })} />}
      {uzum && !factCommission && <CategoryPicker label={t("item.category")} value={cat} popular={popular} onPick={(c) => { setCat(c); if (c?.id) save({ category_id: c.id }); }} />}
      {!factLogistics && <LitreField value={litres} onChange={setLitres} onCommit={(v) => save({ litres: v })} fees={fees} />}
      {!uzum && view.base && <p className="muted">{t("item.terms", { p: pct(view.base.commission), fee: t.som(view.base.logistics) })} {!demo && <Link className="textbtn" href={`/dokon/ulash?d=${view.shopId}`}>{t("item.terms.change")}</Link>}</p>}
      <p className="saving muted" role="status">{demo ? t("item.demo.nosave") : saved ? <span className={saved.ok ? "" : "err"}>{t(saved.ok ? "saved" : saved.error!)}</span> : null}</p>
      {hand && <div><Danger label={t("hand.drop")} sure={t("hand.drop.sure")} yes={t("hand.drop.yes")} run={() => dropGood(view.id)} /></div>}
    </div>
  );
  const live = view.rivals.filter((r) => r.in_stock && r.fresh).map((r) => r.price);
  const lowest = live.length > 0 ? Math.min(...live) : null;
  const gap = lowest === null ? null : gapOf(view.price, lowest);
  // Raqobatchi kuzatilmasa, o'rniga o'xshashlarining o'rtacha narxi turadi va shunday deb yoziladi.
  const peers = view.worth?.mid ?? (kin ? middle(counted(kin).map((o) => o.price)) : null);
  const kinGap = peers === null ? 0 : gapOf(view.price, peers);
  const risky = view.oldPrice === "too_high";
  // Sahifada bitta tavsiya narx bor: kartadagi va chiziqdagi son har doim bir xil.
  const aim = ruled ? (advice.kind === "move" || advice.kind === "fair" || (advice.kind === "below_floor" && state === "loss") ? advice.price : null) : (best?.price ?? null);
  // Kunlik chegara narxni bo'lib beradi, ro'yxat esa oxirgi narxni tushuntiradi: foyda uchun ko'tarilgani alohida qator.
  const whole = advice.kind === "move" && advice.held && !advice.limited ? advice.price : null;
  const base = demo ? "/namuna" : "/dokon";
  const last = proof?.last ?? null;
  // Uzumning o'zi yozgan sonlar. Yo'g'i aytilmaydi.
  const facts = [
    view.sold30 !== null && t("item.sold.month", { n: num(view.sold30) }),
    view.soldAll !== null && view.soldAll > (view.sold30 ?? 0) && t("item.sold.all", { n: num(view.soldAll) }),
    Boolean(view.returnedAll) && t("item.sold.back", { n: num(view.returnedAll!) }),
    view.rating !== null && t("offer.rating", { n: times10(view.rating) }),
  ].filter(Boolean) as string[];
  return (
    <>
      <header className="pagehead">
        <Link className="textbtn" transitionTypes={["orqaga"]} href={`${base}/tovarlar`}>{t("nav.goods")}</Link>
        <h1>{view.title}</h1>
        {view.siblings.length === 0 ? view.variant && <p className="muted">{view.variant}</p> : (
          <nav className="filters" aria-label={t("item.variants")}>
            {view.siblings.map((s) => <Link className="chip" key={s.id} href={`${base}/${s.id}`} replace transitionTypes={["yon"]} aria-current={s.id === view.id ? "page" : undefined}>{s.state !== "unknown" && <StateIcon state={s.state} />}{s.variant ?? s.id}</Link>)}
          </nav>
        )}
      </header>
      {kin && kin.list.length > 0 && <Versus kin={kin} price={view.price} title={view.title} productId={view.id} demo={demo} />}
      <div className="decide">
        <div>
        <section className="sheet stack" style={{ gap: 20 }} aria-label={t("place.to")}>
          <dl className="three">
            <div><dt>{t("item.now")}</dt><dd><Som n={view.price} /></dd></div>
            <div><dt>{t(lowest === null && peers !== null ? "item.kin.mid" : "item.low")}</dt><dd>{lowest === null ? peers !== null ? <><Som n={peers} />{kinGap !== 0 && <small className={kinGap > 0 ? "attention" : "unknown"}>{t(kinGap > 0 ? "item.you.dearer" : "item.you.cheaper", { p: pctNum(Math.abs(kinGap)) })}</small>}</> : <span className="unknown">{t("item.low.none")}</span> : <><Som n={lowest} />{gap !== 0 && <small className={gap! > 0 ? "attention" : "unknown"}>{t(gap! > 0 ? "item.you.dearer" : "item.you.cheaper", { p: pctNum(Math.abs(gap!)) })}</small>}</>}</dd></div>
            <div><dt>{t(now && now.profit < 0 ? "item.loss" : "item.left")}</dt><dd className={now && now.profit < 0 ? "loss" : ""}>{now ? <><Som n={Math.abs(now.profit)} />{guessed.length > 0 && <small className="unknown">{t("item.guess", { list: guessed.join(", ") })}</small>}</> : <a className="textbtn todo" href="#malumot">{t(needCost ? "g.do.cost" : "g.do.category")}</a>}</dd></div>
          </dl>
          {facts.length > 0 && <p className="muted">{facts.join(", ").replace(/^./, (c) => c.toUpperCase())}.</p>}
          {view.noSize && <div className="verdict loss"><b><StateIcon state="loss" />{t("item.nosize")}</b><span>{t("item.nosize.text", { now: t.som(fees.logistics.noDimensions), after: t.som(sizedLogistics) })}{sizeFirst && ` ${t("item.nosize.left", { profit: t.som(ifSized) })}`}</span></div>}
          {!inputs && !formFirst && <p>{t(needCost ? "shop.needcost" : "shop.needcommission")}</p>}
          {inputs && floor && !floor.ok && <div className="verdict loss"><b>{t("res.none")}</b><span>{t("res.none.text")}</span></div>}
          {ruled && (alike || advice.kind === "fair" || advice.kind === "wait" || (inputs && floor?.ok)) && (!floor || floor.ok) && <AdviceCard advice={advice} rivals={view.rivals} demo={demo} losing={state === "loss"} onTrust={(id) => act(() => trustRival(id))} more={advice.kind === "move" ? dearer(advice.price) : null} onSet={hand ? move : undefined} />}
          {view.worth && alike && <section className="stack tight"><h3>{t("worth.title")}</h3><WorthParts w={view.worth} price={view.price} to={whole} goods={kin ? counted(kin) : []} /></section>}
          {best && !ruled && (
            <div className="row between advice">
              <p><b>{peers === null ? t("item.alone") : t("item.alone.kin", { price: t.som(peers) })}</b><span className="muted">{t("item.alone.text", { price: t.som(best.price), p: pctNum(Math.round(best.margin / 10) * 10) })}</span></p>
              <a className="btn small" href="#raqobatchilar">{t("rival.add")}</a>
            </div>
          )}
          {last && <p>{t("item.last", { was: t.som(last.was), price: t.som(last.price), day: dayName(t.lang, last.day) })} <span className="muted">{last.effect ? <>{t("stats.effect", { a: times10(last.effect.before10), b: times10(last.effect.after10), x: t.som(round(last.effect.perDayBefore)), y: t.som(round(last.effect.perDayAfter)) })}{last.price < last.was && last.effect.perDayAfter < last.effect.perDayBefore && aim !== null && aim < view.price && <b className="attention"> {t("item.last.care")}</b>}</> : t("stats.effect.wait")}</span></p>}
          {view.promo && <Promo view={view} inputs={inputs} />}
        </section>
          {formFirst && <section className="sheet stack" id="malumot"><h2>{t("item.data")}</h2>{data}</section>}
          {inputs && floor?.ok && (
            <section className="sheet stack" style={{ gap: 18 }}>
              <PriceLine inputs={inputs} floor={floor.price} suggested={aim} value={price} onChange={setPrice} />
              {verdict && <Why state={verdict} inputs={inputs} price={view.price} floor={floor.price} />}
              <div className="folds">
                <Fold title={t("more.title")}><Parts b={breakdown(inputs, price)} notes={notes} />{range && range.low !== range.high && <p className="muted">{t("res.range.short", { low: t.som(range.low), high: t.som(range.high) })}</p>}{uzum && <Sources fees={fees} />}</Fold>
                <Fold title={t("cut.title")}><DiscountCheck inputs={inputs} price={price} /></Fold>
                <Fold title={t("promo.title")}><PromoCheck inputs={inputs} price={price} floor={floor.price} initial={view.promo?.price ?? null} /></Fold>
              </div>
            </section>
          )}
        </div>
        <div>
          {/* Yolg'iz va o'zgarmagan narxning tekis chizig'i hech nima aytmaydi. */}
          {(view.rivals.length > 0 || floor?.ok || view.history.some((h) => h.low !== view.price || h.high !== view.price)) && <Race history={view.history} rivals={view.rivals} price={view.price} floor={floor?.ok ? floor.price : null} now={view.now} />}
          {kin && kin.list.length === 0 && !offers?.list.length && <NoKin kin={kin} demo={demo} />}
          {view.worth && !alike && <section className="sheet folds"><Fold title={t("worth.other")} value={t.som(view.worth.mid)}><WorthParts w={view.worth} price={view.price} goods={kin ? counted(kin) : []} /></Fold></section>}
          {/* Brendsiz tovar nomi bo'yicha topilmaydi: o'xshashlari ko'rsatilgan bo'lsa, bo'sh bo'lim chalg'itadi. */}
          {offers && (offers.list.length > 0 || !kin?.list.length) && <Offers productId={view.id} offers={offers} demo={demo} />}
          <section className="sheet folds">
            <Fold id="raqobatchilar" title={t("rival.edit")} open={rivalsFirst} value={view.rivals.length > 0 ? t("stats.changes.count", { n: view.rivals.length }) : t("rival.none")}>
              <Rivals productId={view.id} rivals={view.rivals} rule={rule} onRule={pickRule} now={view.now} demo={demo} />
            </Fold>
            {!formFirst && <Fold id="malumot" title={t("item.data")} value={view.cost === null ? t("item.cost.none") : t("item.cost.value", { price: t.som(view.cost) })}>{data}</Fold>}
            {proof?.best && <Fold title={t("stats.best.short")} value={t("stats.best.at", { price: t.som(proof.best.found.best.price) })}><Levels found={proof.best.found} /><p className="muted">{t("stats.best.note")}</p></Fold>}
            <MarketFold view={market} price={view.price} />
            <Fold title={t("old.title")} tone={risky ? "attention" : ""} value={t(`old.${view.oldPrice}`)}><OldPrice view={view} demo={demo} save={save} /></Fold>
          </section>
          <p className="muted">{t("res.advice")}</p>
        </div>
      </div>
    </>
  );
}

/** Uzumning haqiqiy taklifi: kirishdan oldin nima qolishi aytiladi. */
function Promo({ view, inputs }: { view: ProductView; inputs: CostInputs | null }) {
  const t = useT();
  const p = view.promo!;
  const day = dayName(t.lang, p.until);
  if (p.joined) return <p className="muted">{t("item.promo.joined", { day })}</p>;
  if (p.price === null) return null;
  const b = inputs && breakdown(inputs, p.price);
  const state = b ? verdictOf(b) : "unknown";
  return (
    <div className={`verdict ${b ? state : ""}`}>
      <b><StateIcon state={state} />{t("item.promo", { price: t.som(p.price) })}</b>
      <span>{t("item.promo.until", { day })} {b && (b.profit < 0 ? t("cut.loss", { loss: t.som(-b.profit) }) : t("res.suggest.note", { profit: t.som(b.profit) }))}</span>
    </div>
  );
}

/** Komissiyasi hali noma'lum tovar: toifa tanlangan zahoti hisoblash uchun qolgan qiymatlar. */
const blank = (fees: FeePack): CostInputs => {
  const logistics = logisticsFrom(fees.logistics, ASSUMED_LITRES);
  return { cost: 0, commission: 0, logistics, ads: 500, tax: fees.tax.yatt, returns: 500, returnCost: logistics, unsellable: 0, payoutFee: 0, other: 0, capitalMonthly: 0, capitalDays: 0 };
};

function Why({ state, inputs, price, floor }: { state: ReturnType<typeof verdictOf>; inputs: CostInputs; price: number; floor: number }) {
  const t = useT();
  const b = breakdown(inputs, price);
  const [a, c] = [...COST_KEYS].sort((x, y) => b.parts[y] - b.parts[x]);
  const name = (k: CostKey) => t(`part.${k}`).replace(/^./, (x) => x.toLowerCase());
  const share = Math.round(((b.parts[a!] + b.parts[c!]) * 100) / price) * 100;
  return (
    <div className="why">
      <h3>{t("item.why")}</h3>
      <p>{t(`item.why.${state}`, { gap: t.som(Math.abs(price - floor)), a: name(a!), b: name(c!), p: pctNum(share), m: pctNum(Math.round(b.margin / 10) * 10) })}</p>
    </div>
  );
}

/** Qo'lda yozilgan tovarning Uzumdagi sahifasi: havolasi berilsa, reytingi, sharhi va buyurtmasi ham solishtiriladi. */
function LinkField({ page, busy, save }: { page: number | null; busy: boolean; save: (link: string) => void }) {
  const t = useT();
  const id = useId();
  const [link, setLink] = useState("");
  return (
    <form className="stack tight" onSubmit={(e) => { e.preventDefault(); if (link.trim()) { save(link); setLink(""); } }}>
      <div className="field">
        <label htmlFor={id}>{t("hand.link")}</label>
        <input id={id} className="input" type="text" inputMode="url" autoComplete="off" autoCapitalize="off" spellCheck={false} maxLength={600} value={link} aria-describedby={`${id}h`} onChange={(e) => setLink(e.currentTarget.value)} />
        <span className="hint" id={`${id}h`}>{t(page === null ? "hand.link.hint" : "hand.link.set", { n: String(page ?? "") })}</span>
      </div>
      <div><button className="btn small" disabled={!link.trim() || busy} aria-busy={busy}>{t("save")}</button></div>
    </form>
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
      <span className="hint" id={`${id}h`}>{t("set.size.litres", { n: num(value ?? ASSUMED_LITRES), fee: t.som(logisticsFrom(fees.logistics, value ?? ASSUMED_LITRES)) })}{value === null && ` (${t("assumed")})`}</span>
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
  const tone = { too_high: "attention", fits: "ok", fits_so_far: "attention", start_unknown: "", no_history: "", not_shown: "" }[check.status];
  const vars = { lowest: check.lowest === null ? "" : t.som(check.lowest), n: check.daysSeen, day: "lowestDay" in check ? dayName(t.lang, check.lowestDay) : "" };
  return (
    <div className="stack">
      <p className="muted">{t("old.lead")}</p>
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
        <b>{tone && <StateIcon state={tone as "ok" | "attention"} />}{t(`old.${check.status}`)}</b>
        <span>{t(`old.${check.status}.text`, vars)}</span>
      </div>
      {old !== null && <p className="muted">{t("old.law")}</p>}
    </div>
  );
}
