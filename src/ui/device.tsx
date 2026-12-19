"use client";
import { useState, useTransition } from "react";
import { dropDevice, newDevice } from "../../app/actions";
import { useT } from "./i18n";

/** Kod bir marta ko'rsatiladi: sahifa yangilansa, u qaytib chiqmaydi. */
export function DeviceCode() {
  const t = useT();
  const [code, setCode] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  return (
    <div className="stack tight">
      {code ? (
        <>
          <label className="field"><span>{t("extp.code.once")}</span><input className="input" readOnly value={code} onFocus={(e) => e.currentTarget.select()} /></label>
          <div><button type="button" className="btn small" onClick={() => navigator.clipboard?.writeText(code).then(() => setCopied(true), () => undefined)}><span aria-live="polite">{t(copied ? "copied" : "extp.code.copy")}</span></button></div>
        </>
      ) : (
        <>
          <p className="muted">{t("extp.code.text")}</p>
          <div><button type="button" className="btn small" disabled={pending} onClick={() => start(async () => { const c = await newDevice().catch(() => null); setCode(c); setFailed(c === null); })}>{t("extp.code.new")}</button></div>
        </>
      )}
      {failed && <p className="err" role="alert">{t("error.save")}</p>}
    </div>
  );
}
export function DeviceGone({ id }: { id: number }) {
  const t = useT();
  const [pending, start] = useTransition();
  return <button type="button" className="textbtn" disabled={pending} onClick={() => start(async () => { await dropDevice(id).catch(() => undefined); })}>{t("extp.drop")}</button>;
}
