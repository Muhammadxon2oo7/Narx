"use client";
import { dayName } from "@/i18n/format";
import type { FeePack } from "@/tariffs/fees";
import { useT } from "./i18n";

export function Sources({ fees, bare = false }: { fees: FeePack; /** Sarlavhasi tashqarida turibdi. */ bare?: boolean }) {
  const t = useT();
  return (
    <div>
      {!bare && <h3>{t("src.title")}</h3>}
      <ul className="sources">
        {(["commission", "fees", "tax"] as const).map((k) => {
          const s = fees.sources[k];
          return (
            <li key={k}>
              {t(`src.${k}`)}
              <br />
              <span className="muted">
                {t("src.dates", { from: dayName(t.lang, s.effectiveFrom, true), checked: dayName(t.lang, s.checkedOn, true) })}.{" "}
                <a href={s.source} target="_blank" rel="noreferrer noopener">{t("src.open")}<span className="vh">: {t(`src.${k}`)}</span></a>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
