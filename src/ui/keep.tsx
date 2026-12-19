"use client";
import { useState, useTransition } from "react";
import { keepLink } from "../../app/actions";
import { useT } from "./i18n";

/** Kirmagan odamga: ma'lumoti qayerda turgani va uni yo'qotmaslik yo'li. */
export function KeepBar({ bot }: { bot: string | null }) {
  const t = useT();
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();
  return (
    <div className="banner" role="note">
      <p><b>{t("keep.title")}</b><br /><span className="muted">{t("keep.text")}</span>{failed && <><br /><span className="err" role="alert">{t("error.busy")}</span></>}</p>
      {bot && <button type="button" className="btn small" disabled={pending} aria-busy={pending} onClick={() => start(async () => {
        const token = await keepLink();
        if (token) location.assign(`https://t.me/${bot}?start=k-${token}`);
        else setFailed(true);
      })}>{t("keep.go")}</button>}
    </div>
  );
}
