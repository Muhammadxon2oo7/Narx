"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { addRival, removeRival, updateRival, type Outcome } from "../../app/actions";
import { cheapest, RULES, type Advice, type Rule } from "@/core/advice";
import { momentName } from "@/i18n/format";
import type { RivalView } from "@/server/watch";
import { useT } from "./i18n";
import { CopyButton, Choice, MoneyField, Som } from "./parts";

/** Bitta asosiy maslahat: nima qilish kerak va nega. Raqobatchi bo'lmasa null qaytadi, sahifa o'z tavsiyasini ko'rsatadi. */
export function AdviceCard({ advice, rivals, demo, onTrust }: { advice: Advice; rivals: RivalView[]; demo: boolean; onTrust: (id: number) => void }) {
  const t = useT();
  const line = (head: string, text: string, extra?: React.ReactNode) => (
    <div className="row between"><p><b>{head}</b><br /><span className="muted">{text}</span></p>{extra}</div>
  );
  switch (advice.kind) {
    case "move": {
      const text = [advice.rival === null ? t("item.suggest.text", { profit: t.som(advice.profit) }) : t("advice.move.text", { rival: t.som(advice.rival), profit: t.som(advice.profit) }), advice.limited && t("advice.limited")].filter(Boolean).join(" ");
      return line(t("advice.move", { price: t.som(advice.price) }), text, <CopyButton value={advice.price} />);
    }
    case "stay": return advice.rival === null ? null : line(t("advice.stay"), t("advice.stay.text", { rival: t.som(advice.rival) }));
    case "below_floor": return line(t("advice.below_floor"), t("advice.below_floor.text", { rival: t.som(advice.rival), price: t.som(advice.price) }));
    case "wait": return line(t("advice.wait"), t("advice.wait.text", { price: t.som(advice.price) }));
    case "no_rival": return advice.stale ? line(t("advice.stale"), t("advice.stale.text")) : null;
    case "ask": {
      const who = rivals.find((r) => r.price === advice.rival && r.prev === advice.prev);
      return line(t("advice.ask"), t("advice.ask.text", { prev: t.som(advice.prev), rival: t.som(advice.rival) }), !demo && who && <button type="button" className="btn soft small" onClick={() => onTrust(who.id)}>{t("advice.trust")}</button>);
    }
    default: return null;
  }
}

export function Rivals({ productId, rivals, rule, onRule, now, demo }: { productId: number; rivals: RivalView[]; rule: Rule; onRule: (r: Rule) => void; now: number; demo: boolean }) {
  const t = useT();
  const [adding, setAdding] = useState(false);
  const live = rivals.filter((r) => r.in_stock && r.fresh).map((r) => r.price);
  const [low, high] = [Math.min(...live), Math.max(...live)];
  const first = cheapest(rivals, now)?.id;
  return (
    <section className="sheet stack" style={{ gap: 18 }} id="raqobatchilar">
      <div className="stack tight">
        <h2>{t("rival.title")}</h2>
        <p className="muted">{live.length > 1 && low < high ? t("rival.range", { low: t.som(low), high: t.som(high) }) : live.length > 0 ? t("rival.one", { price: t.som(low) }) : t("rival.lead")}</p>
      </div>
      {rivals.length > 0 && <ul className="rivals">{rivals.map((r) => <li key={r.id}><Row r={r} best={r.id === first} demo={demo} /></li>)}</ul>}
      {rivals.length > 0 && (
        <Choice legend={t("rule.title")} value={rule} onChange={onRule} note={t("rule.note")} options={RULES.map((value) => ({ value, label: t(`rule.${value}`) }))} />
      )}
      {demo ? <p className="muted">{t("item.demo.nosave")}</p> : adding ? <AddForm productId={productId} onDone={() => setAdding(false)} /> : (
        <div className="stack tight">
          <div><button type="button" className={rivals.length > 0 ? "btn soft small" : "btn small"} onClick={() => setAdding(true)}>{t("rival.add")}</button></div>
          {rivals.length > 0 && <p className="muted">{t("rival.auto")} <Link className="textbtn" href="/kengaytma">{t("rival.auto.link")}</Link></p>}
        </div>
      )}
    </section>
  );
}

function Row({ r, best, demo }: { r: RivalView; best: boolean; demo: boolean }) {
  const t = useT();
  const [edit, setEdit] = useState(false);
  const [price, setPrice] = useState<number | null>(null);
  const [pending, start] = useTransition();
  const [error, setError] = useState<Outcome["error"]>();
  const run = (job: () => Promise<Outcome>) => start(async () => {
    const out = await job().catch((): Outcome => ({ ok: false, error: "error.save" }));
    setError(out.error);
    if (out.ok) { setEdit(false); setPrice(null); }
  });
  const name = r.seller ?? r.title;
  const signs = [t(`rival.${r.source}`, { when: momentName(t.lang, r.seen_at) }), !r.fresh && t("rival.stale"), !r.in_stock && t("rival.out"), r.prev !== null && r.prev !== r.price && t("rival.was", { price: t.som(r.prev) })].filter(Boolean).join(", ");
  return (
    <div className="stack tight" aria-busy={pending}>
      <div className="row between" style={{ flexWrap: "nowrap", alignItems: "baseline" }}>
        <span className="who">{name}</span>
        <Som n={r.price} className={best ? "sum best" : "sum"} />
      </div>
      <span className="muted">{signs}</span>
      {!demo && (edit ? (
        <form className="stack tight" onSubmit={(e) => { e.preventDefault(); if (price) run(() => updateRival(r.id, price)); }}>
          <MoneyField label={t("rival.newprice", { name })} value={price} onChange={setPrice} />
          <div className="row"><button className="btn small" disabled={!price || pending}>{t("save")}</button><button type="button" className="textbtn" onClick={() => setEdit(false)}>{t("cancel")}</button></div>
        </form>
      ) : (
        <div className="row small">
          {r.url && <a className="textbtn" href={r.url} target="_blank" rel="noreferrer">{t("rival.open")}</a>}
          <button type="button" className="textbtn" onClick={() => setEdit(true)}>{t("rival.update")}</button>
          <button type="button" className="textbtn" disabled={pending} onClick={() => run(() => removeRival(r.id))}>{t("rival.remove")}</button>
        </div>
      ))}
      {error && <span className="err" role="alert">{t(error)}</span>}
    </div>
  );
}

function AddForm({ productId, onDone }: { productId: number; onDone: () => void }) {
  const t = useT();
  const [price, setPrice] = useState<number | null>(null);
  const [link, setLink] = useState("");
  const [pending, start] = useTransition();
  const [error, setError] = useState<Outcome["error"]>();
  return (
    <form className="stack" onSubmit={(e) => {
      e.preventDefault();
      if (!price) return;
      start(async () => {
        const out = await addRival(productId, link, price).catch((): Outcome => ({ ok: false, error: "error.save" }));
        if (out.ok) onDone();
        else setError(out.error);
      });
    }}>
      <div className="field">
        <label htmlFor="rlink">{t("rival.link")}</label>
        <input id="rlink" className="input" type="text" inputMode="url" autoComplete="off" autoCapitalize="off" spellCheck={false} maxLength={600} value={link} aria-describedby="rlinkh" aria-invalid={error === "rival.badlink" || undefined} onChange={(e) => { setLink(e.currentTarget.value); setError(undefined); }} />
        <span className="hint" id="rlinkh">{t("rival.link.hint")}</span>
      </div>
      <MoneyField label={t("rival.price")} value={price} onChange={setPrice} />
      {error && <p className="err" role="alert">{t(error)}</p>}
      <div className="row"><button className="btn small" disabled={!price || pending} aria-busy={pending}>{t("rival.add")}</button><button type="button" className="textbtn" onClick={onDone}>{t("cancel")}</button></div>
    </form>
  );
}
