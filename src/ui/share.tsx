"use client";
import { useT } from "./i18n";
import { inTelegram, tell } from "./telegram";

/** Havola Telegram'da rasm bo'lib ochiladi. Ichida tannarx ham bor, buni oldindan aytamiz. */
export function ShareButton({ code, text }: { code: string; text: string }) {
  const t = useT();
  return (
    <button
      type="button"
      className="btn small"
      title={t("share.note")}
      onClick={() => {
        const path = `/share/url?url=${encodeURIComponent(`${location.origin}/kalkulyator?h=${code}`)}&text=${encodeURIComponent(text)}`;
        if (inTelegram()) tell("web_app_open_tg_link", { path_full: path });
        else window.open(`https://t.me${path}`, "_blank", "noopener,noreferrer");
      }}
    >
      {t("share")}
    </button>
  );
}
