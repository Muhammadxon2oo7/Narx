"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { FEATURES, includes, monthly, PLANS, yearly, type PlanId } from "@/core/plans";
import { num } from "@/i18n/format";
import type { MessageKey } from "@/i18n/format";
import { pickPlan } from "../../app/actions";
import { useT } from "./i18n";

/** To'rt paket. Kirgan odam birini tanlab qo'yadi, pul olinmaydi. */
export function Plans({ member = false, chosen = null, suits = null, brief = false }: { member?: boolean; chosen?: PlanId | null; suits?: PlanId | null; /** Bosh sahifada: tugmalarsiz. */ brief?: boolean }) {
  const t = useT();
  const [year, setYear] = useState(false);
  const [now, setNow] = useState(chosen);
  const [error, setError] = useState<MessageKey | null>(null);
  const [busy, start] = useTransition();
  const pick = (id: PlanId) => start(async () => {
    setError(null);
    const r = await pickPlan(id);
    if (r.ok) setNow(id);
    else setError(r.error ?? "error.save");
  });
  return (
    <div className="stack">
      <div className="seg period" role="group" aria-label={t("plan.period")}>
        <button type="button" aria-pressed={!year} onClick={() => setYear(false)}>{t("plan.month")}</button>
        <button type="button" aria-pressed={year} onClick={() => setYear(true)}>{t("plan.year")}</button>
      </div>
      <ul className="plans">
        {PLANS.map((p, i) => {
          const own = FEATURES.filter((f) => f.from === p.id);
          return (
            <li key={p.id} className={p.id === (suits ?? "pro") ? "main" : undefined}>
              <div className="stack tight">
                <h3>{t(`plan.${p.id}`)}{suits === p.id ? <small>{t("plan.suits")}</small> : p.id === "pro" && suits === null && <small>{t("plan.main")}</small>}</h3>
                <p className="sum"><b>{num(monthly(p.price, year))}</b> <span>{t("plan.per")}</span></p>
                <p className="muted">{p.price === 0 ? t("plan.free.always") : year ? t("plan.total", { sum: t.som(yearly(p.price)) }) : t(`plan.for.${p.id}`)}</p>
              </div>
              <ul>
                <li><b>{t("plan.goods", { n: num(p.goods) })}</b></li>
                {i > 1 && <li>{t("plan.plus", { name: t(`plan.${PLANS[i - 1]!.id}`) })}</li>}
                {own.map((f) => <li key={f.id}>{t(`plan.f.${f.id}`)}{"soon" in f && <small>{t("plan.soon")}</small>}</li>)}
              </ul>
              {!brief && (member
                ? <button type="button" className={now === p.id ? "btn soft" : "btn"} aria-pressed={now === p.id} disabled={busy || now === p.id} onClick={() => pick(p.id)}>{t(now === p.id ? "plan.chosen" : "plan.pick")}</button>
                : <Link className={p.id === "pro" ? "btn" : "btn soft"} href="/dokon/ulash" transitionTypes={["yon"]}>{t("plan.begin")}</Link>)}
            </li>
          );
        })}
      </ul>
      {error && <p className="err" role="alert">{t(error)}</p>}
      {now && !brief && <p className="muted" role="status">{t("plan.saved", { name: t(`plan.${now}`) })}</p>}
    </div>
  );
}

/** Nima qaysi paketda borligi, bitta jadvalda. */
export function PlanTable() {
  const t = useT();
  return (
    <div className="tablebox">
      <table className="table plantable">
        <caption className="vh">{t("plan.compare")}</caption>
        <thead><tr><th scope="col">{t("plan.what")}</th>{PLANS.map((p) => <th scope="col" key={p.id}>{t(`plan.${p.id}`)}</th>)}</tr></thead>
        <tbody>
          <tr><th scope="row">{t("plan.count")}</th>{PLANS.map((p) => <td key={p.id}>{num(p.goods)}</td>)}</tr>
          {FEATURES.map((f) => (
            <tr key={f.id}><th scope="row">{t(`plan.f.${f.id}`)}</th>{PLANS.map((p) => <td key={p.id}>{includes(p.id, f.from) ? "soon" in f ? <span className="none">{t("plan.soon")}</span> : <b>{t("plan.yes")}</b> : <span className="none">{t("plan.no")}</span>}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
