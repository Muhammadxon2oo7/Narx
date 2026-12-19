"use client";
import { useT } from "@/ui/i18n";
import { Art } from "@/ui/icons";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const t = useT();
  return (
    <div className="wrap"><section className="sheet wait" role="alert"><Art kind="broken" /><h1>{t("error.title")}</h1><p>{t("error.text")}</p><button type="button" className="btn" onClick={reset}>{t("error.retry")}</button></section></div>
  );
}
