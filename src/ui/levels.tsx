"use client";
import { num } from "@/i18n/format";
import type { Stats } from "@/server/stats";
import { useT } from "./i18n";

const round = (n: number) => Math.round(n / 100) * 100;
/** Sinalgan har narxda kuniga qancha qolgani: uzunlik pulga teng. */
export function Levels({ found: { levels, best } }: { found: Stats["best"][number]["found"] }) {
  const t = useT();
  const most = Math.max(...levels.map((x) => Math.abs(x.perDay)), 1);
  return (
    <ul className="levels">
      {levels.map((l) => (
        <li key={l.price}>
          <span>{num(l.price)}</span>
          <i aria-hidden="true"><b className={l.perDay < 0 ? "loss" : l.price === best.price ? "yours" : ""} style={{ width: `${Math.max(2, (Math.abs(l.perDay) / most) * 100)}%` }} /></i>
          <span>{num(round(l.perDay))}<small>{t("stats.best.days", { n: l.days })}</small></span>
        </li>
      ))}
    </ul>
  );
}
