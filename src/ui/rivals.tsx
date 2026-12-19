"use client";
import Link from "next/link";
import { useState, useTransition, type ReactNode } from "react";
import { addRival, removeRival, updateRival, type Outcome } from "../../app/actions";
import { cheapest, RULES, type Advice, type Rule } from "@/core/advice";
import { adviceText } from "@/i18n/advice";
import { momentName } from "@/i18n/format";
import type { RivalView } from "@/server/watch";
import { useT } from "./i18n";
import { CopyButton, Choice, MoneyField, Som } from "./parts";

/** Bitta asosiy maslahat: nima qilish kerak va nega. Raqobatchi bo'lmasa null qaytadi, sahifa o'z tavsiyasini ko'rsatadi. */
export function AdviceCard({ advice, rivals, demo, onTrust, more, losing = false, onSet }: { advice: Advice; rivals: RivalView[]; demo: boolean; /** Hozirgi narx zarar qilyapti. */ losing?: boolean; /** Narxini egasi yozadigan tovarda: kabinetda qo'yib bo'lgach shu bosiladi. */ onSet?: ((price: number) => void) | undefined; onTrust: (id: number) => void; more?: ReactNode }) {
  const t = useT();
  // Zarardagi tovarga "ergashmang" deyish kam: undan chiqish narxi ham aytiladi.
  const out = losing && advice.kind === "below_floor" ? advice : null;
  const said = out ? { head: t("advice.out", { price: t.som(out.price) }), text: t("advice.out.text", { rival: t.som(out.rival) }) } : adviceText(t, advice);
  if (!said) return null;
  const who = advice.kind === "ask" && advice.prev !== null && !demo ? rivals.find((r) => r.price === advice.rival && r.prev === advice.prev) : undefined;
  return (
    <div className="row between advice">
      <p><b>{said.head}</b><span className="muted">{said.text}{more && <> {more}</>}</span></p>
      {(advice.kind === "move" || out) && <CopyButton value={advice.kind === "move" ? advice.price : out!.price} />}
      {(advice.kind === "move" || out) && onSet && <button type="button" className="textbtn" onClick={() => onSet(advice.kind === "move" ? advice.price : out!.price)}>{t("hand.placed")}</button>}
      {who && <button type="button" className="btn soft small" onClick={() => onTrust(who.id)}>{t("advice.trust")}</button>}
    </div>
  );
}

export function Rivals({ productId, rivals, rule, onRule, now, demo }: { productId: number; rivals: RivalView[]; rule: Rule; onRule: (r: Rule) => void; now: number; demo: boolean }) {
  const t = useT();
  const [adding, setAdding] = useState(false);
  const live = rivals.filter((r) => r.in_stock && r.fresh).map((r) => r.price);
  const [low, high] = [Math.min(...live), Math.max(...live)];
  const first = cheapest(rivals, now)?.id;
  return (
    <div className="stack" style={{ gap: 18 }}>
      <p className="muted">{live.length > 1 && low < high ? t("rival.range", { low: t.som(low), high: t.som(high) }) : live.length > 0 ? t("rival.one", { price: t.som(low) }) : t("rival.lead")}</p>
      {rivals.length > 0 && <ul className="rivals">{rivals.map((r) => <li key={r.id}><Row r={r} best={r.id === first} demo={demo} /></li>)}</ul>}
      {rivals.length > 0 && (
        <Choice legend={t("rule.title")} value={rule} onChange={onRule} note={t("rule.note")} options={RULES.map((value) => ({ value, label: t(`rule.${value}`) }))} />
      )}
      {demo ? <p className="muted">{t("item.demo.nosave")}</p> : adding ? <AddForm productId={productId} onDone={() => setAdding(false)} /> : (
        <div className="stack tight">
          <div><button type="button" className={rivals.length > 0 ? "btn soft small" : "btn small"} onClick={() => setAdding(true)}>{t("rival.add")}</button></div>
          <div><Link className="textbtn" href="/dokon/raqobatchilar">{t("rival.many")}</Link></div>
          {rivals.length > 0 && <p className="muted">{t("rival.auto")} <Link className="textbtn" href="/kengaytma">{t("rival.auto.link")}</Link></p>}
        </div>
      )}
    </div>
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
