"use client";
import { useActionState, useId, useRef, useState, useTransition } from "react";
import { connectShop, deleteAccount, importCosts, importRivals, leave, saveSettings, unplugShop, type Outcome } from "../../app/actions";
import type { User } from "@/db/repo";
import { num, pct } from "@/i18n/format";
import type { PayoutKey, TaxRegime } from "@/tariffs";
import type { FeePack } from "@/tariffs/fees";
import { useT } from "./i18n";
import { Choice } from "./parts";

export function ConnectForm() {
  const t = useT();
  const id = useId();
  const [result, action, pending] = useActionState(connectShop, null);
  return (
    <form action={action} className="stack" style={{ gap: 18 }}>
      <div className="field">
        <label htmlFor={id}>{t("connect.key")}</label>
        {/* Kalit ekranda ko'rinmaydi, brauzer uni eslab qolmaydi, javobda qaytib kelmaydi. */}
        <input id={id} className="input" name="key" type="password" autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={4096} aria-invalid={result?.ok === false || undefined} aria-describedby={`${id}e`} />
      </div>
      <label className="check"><input type="checkbox" name="agree" /><span>{t("connect.agree")}</span></label>
      <p className="err" id={`${id}e`} role="alert">{result?.error && t(result.error)}</p>
      <div><button className="btn" disabled={pending} aria-busy={pending}>{t(pending ? "connect.wait" : "connect.submit")}</button></div>
    </form>
  );
}

const FILES = { costs: { send: importCosts, done: "shop.costs.done" }, rivals: { send: importRivals, done: "rcsv.done" } } as const;
/** To'ldirilgan jadvalni qaytarish: tanlangan zahoti yuboriladi. */
export function FileBack({ kind }: { kind: keyof typeof FILES }) {
  const t = useT();
  const id = useId();
  const [result, action, pending] = useActionState(FILES[kind].send, null);
  const form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} action={action} className="stack tight">
      <div className="pickfile">
        <input id={id} type="file" name="file" accept=".csv,.xlsx,text/csv" disabled={pending} onChange={(e) => e.currentTarget.files?.length && form.current?.requestSubmit()} />
        <label htmlFor={id} className="btn small" aria-busy={pending}>{t("shop.file")}</label>
      </div>
      <p role="status">
        {result && (result.ok ? t(FILES[kind].done, { n: num(result.count!) }) : <span className="err">{t(result.error!)}</span>)}
        {result?.ok && result.skipped!.length > 0 && ` ${t("shop.costs.skipped", { n: result.skipped!.length, rows: result.skipped!.join(", ") })}`}
      </p>
    </form>
  );
}

type Prefs = Pick<User, "tax_regime" | "payout" | "ads" | "returns" | "margin" | "notify" | "step">;
/** Har tanlov darhol saqlanadi, alohida tugma yo'q. */
export function PrefsForm({ user, fees }: { user: Prefs; fees: FeePack }) {
  const t = useT();
  const [v, setV] = useState(user);
  const [result, setResult] = useState<Outcome | null>(null);
  const [, start] = useTransition();
  const put = (patch: Partial<Prefs>) => {
    const before = v;
    setV({ ...v, ...patch });
    setResult(null);
    start(async () => {
      const r = await saveSettings(patch as Parameters<typeof saveSettings>[0]).catch((): Outcome => ({ ok: false, error: "error.save" }));
      if (!r.ok) setV(before);
      setResult(r);
    });
  };
  const percent = (list: number[], now: number) => [...new Set([...list, now])].sort((a, b) => a - b).map((x) => ({ value: x, label: pct(x) }));
  return (
    <div className="stack" style={{ gap: 24 }}>
      <Choice legend={t("settings.margin")} value={v.margin} onChange={(margin) => put({ margin })} options={percent([1_000, 1_500, 2_000, 2_500, 3_000], v.margin)} />
      <Choice<TaxRegime> legend={t("set.tax")} value={v.tax_regime} onChange={(tax_regime) => put({ tax_regime })} note={t("set.tax.note", { p: pct(fees.tax[v.tax_regime]) })} options={(["yatt", "self", "company", "unknown"] as const).map((k) => ({ value: k, label: t(`set.tax.${k}`) }))} />
      <Choice legend={t("set.ads")} value={v.ads} onChange={(ads) => put({ ads })} options={percent([0, 300, 500, 1_000, 1_500, 2_000], v.ads)} />
      <Choice legend={t("set.returns")} value={v.returns} onChange={(returns) => put({ returns })} options={percent([0, 300, 500, 1_000, 2_000], v.returns).map((o) => ({ ...o, label: String(o.value / 100) }))} />
      <Choice<PayoutKey> legend={t("set.payout")} value={v.payout} onChange={(payout) => put({ payout })} options={fees.payout.map((p) => ({ value: p.key, label: t(`set.payout.${p.key}`) }))} />
      <label className="check"><input type="checkbox" checked={v.notify === 1} onChange={(e) => put({ notify: e.currentTarget.checked ? 1 : 0 })} /><span>{t("settings.notify")}</span></label>
      {v.notify === 1 && <Choice legend={t("set.step")} value={v.step} onChange={(step) => put({ step })} note={t("set.step.note")} options={percent([100, 300, 500, 1_000], v.step)} />}
      <p className="saving muted" role="status">{result && (result.ok ? t("saved") : <span className="err">{t(result.error!)}</span>)}</p>
    </div>
  );
}

/** Qaytarib bo'lmaydigan amal: avval nima yo'qolishi aytiladi, keyin ikkinchi bosish. */
export function Danger({ label, sure, yes, run }: { label: string; sure: string; yes: string; run: () => Promise<unknown> }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  if (!open) return <button type="button" className="textbtn" onClick={() => setOpen(true)}>{label}</button>;
  return (
    <div className="verdict loss" role="group" aria-label={label}>
      <span>{sure}</span>
      <div className="row">
        <button type="button" className="btn bad small" disabled={pending} onClick={() => start(async () => { await run(); })}>{yes}</button>
        <button type="button" className="btn soft small" autoFocus onClick={() => setOpen(false)}>{t("cancel")}</button>
      </div>
    </div>
  );
}
export function Unplug({ id, name }: { id: number; name: string }) {
  const t = useT();
  return <Danger label={t("settings.unplug")} sure={t("settings.unplug.sure", { name })} yes={t("settings.unplug.yes")} run={() => unplugShop(id)} />;
}
export function Account({ guest }: { guest: boolean }) {
  const t = useT();
  return (
    <div className="stack tight">
      {/* Mehmonda chiqish ma'lumotni yo'qotadi: unga faqat ochiq aytilgan o'chirish tugmasi qoladi. */}
      {!guest && <form action={leave}><button className="textbtn">{t("settings.logout")}</button></form>}
      <Danger label={t("settings.delete")} sure={t("settings.delete.sure")} yes={t("settings.delete.yes")} run={deleteAccount} />
    </div>
  );
}
