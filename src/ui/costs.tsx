"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { saveItem, type Outcome } from "../../app/actions";
import { num } from "@/i18n/format";
import type { CostAsk } from "@/server/costs";
import { useT } from "./i18n";
import { Art } from "./icons";
import { MoneyInput } from "./parts";

const PAGE = 30;
/** Tannarxlar bitta ekranda ketma-ket yoziladi: Enter saqlaydi va keyingisiga o'tkazadi. */
export function Costs({ asks }: { asks: CostAsk[] }) {
  const t = useT();
  // Saqlangan qator ro'yxatdan yo'qolmaydi: yozayotgan odamning ko'zi oldida hech narsa sakramasin.
  const [list] = useState(asks);
  const [done, setDone] = useState<ReadonlySet<number>>(new Set());
  const [shown, setShown] = useState(PAGE);
  const left = list.length - done.size;
  if (list.length === 0) {
    return (
      <section className="sheet wait">
        <Art kind="done" /><h1>{t("costs.none")}</h1><p>{t("costs.none.text")}</p>
      </section>
    );
  }
  return (
    <>
      <header className="stack tight">
        <h1>{t("costs.title")}</h1>
        <p className="lead">{t("costs.lead")}</p>
        <p className="muted" role="status">{left > 0 ? t("costs.left", { n: num(left) }) : t("costs.none")}</p>
      </header>
      <ul className="items">{list.slice(0, shown).map((a) => <li key={a.id}><Ask a={a} onDone={() => setDone((s) => new Set(s).add(a.id))} /></li>)}</ul>
      {list.length > shown && <button type="button" className="btn soft" onClick={() => setShown(shown + PAGE)}>{t("shop.more", { n: num(Math.min(PAGE, list.length - shown)) })}</button>}
      {left === 0 && <div><Link className="btn" href="/dokon" transitionTypes={["orqaga"]}>{t("nav.shop")}</Link></div>}
    </>
  );
}

function Ask({ a, onDone }: { a: CostAsk; onDone: () => void }) {
  const t = useT();
  const id = `t${a.id}`;
  const [cost, setCost] = useState<number | null>(null);
  const [saved, setSaved] = useState<number | null>(null);
  const [error, setError] = useState<Outcome["error"]>();
  const [pending, start] = useTransition();
  return (
    <form className="ask-cost" aria-busy={pending} onSubmit={(e) => {
      e.preventDefault();
      if (!cost || cost === saved) return;
      const inputs = [...document.querySelectorAll<HTMLInputElement>(".ask-cost input")];
      inputs[inputs.findIndex((x) => x.id === id) + 1]?.focus();
      start(async () => {
        const out = await saveItem(a.id, { cost }, a.all).catch((): Outcome => ({ ok: false, error: "error.save" }));
        setError(out.error);
        if (out.ok) { setSaved(cost); onDone(); }
      });
    }}>
      <label htmlFor={id}>
        <b>{a.title}</b>
        <small>{[`${t("item.now")} ${t.som(a.price)}`, a.note, a.variants > 1 && t("shop.variants", { n: a.variants })].filter(Boolean).join(", ")}</small>
        {a.cabinet !== null && <small className="attention">{t("costs.cabinet", { price: t.som(a.cabinet) })}</small>}
      </label>
      <MoneyInput id={id} value={cost} onChange={(v) => { setCost(v); setError(undefined); }} invalid={error !== undefined} describedBy={`${id}s`} />
      <button className="btn soft small" disabled={!cost || cost === saved || pending}>{t("save")}</button>
      <span className="saving muted" id={`${id}s`} role="status">
        {error ? <span className="err">{t(error)}</span> : saved !== null && saved === cost ? t("saved")
          : cost !== null && cost < 1_000 ? <button type="button" className="textbtn" onClick={() => setCost(cost * 1_000)}>{t("thousand.fix", { price: t.som(cost * 1_000) })}</button>
          : cost === null && a.cabinet !== null ? <button type="button" className="textbtn" onClick={() => setCost(a.cabinet)}>{t("costs.cabinet.yes")}</button>
          : cost !== null && cost >= a.price ? <span className="attention">{t("costs.high")}</span> : null}
      </span>
    </form>
  );
}
