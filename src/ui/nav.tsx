"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTransition } from "react";
import { setLang } from "../../app/actions";
import type { Lang, MessageKey } from "@/i18n/format";
import { useT } from "./i18n";
import { BellIcon, CalcIcon, GearIcon, ShopIcon, StatsIcon } from "./icons";

const ITEMS: { key: MessageKey; href: string; match: (p: string) => boolean; Icon: () => React.ReactNode }[] = [
  { key: "nav.calc", href: "/", match: (p) => p === "/" || p === "/hisob", Icon: CalcIcon },
  { key: "nav.shop", href: "/dokon", match: (p) => p.startsWith("/dokon") || p.startsWith("/namuna"), Icon: ShopIcon },
  { key: "nav.stats", href: "/tahlil", match: (p) => p === "/tahlil", Icon: StatsIcon },
  { key: "nav.alerts", href: "/xabarlar", match: (p) => p === "/xabarlar", Icon: BellIcon },
  { key: "nav.settings", href: "/sozlamalar", match: (p) => p === "/sozlamalar", Icon: GearIcon },
];

export function Nav({ kind, unseen }: { kind: "nav" | "tabs"; unseen: number }) {
  const t = useT();
  const path = usePathname();
  return (
    <nav className={kind} aria-label={t(kind === "nav" ? "nav.main" : "nav.bottom")}>
      {ITEMS.map(({ key, href, match, Icon }) => (
        <Link key={href} href={href} transitionTypes={["yon"]} aria-current={match(path) ? "page" : undefined}>
          {kind === "tabs" && <Icon />}
          {t(key)}
          {href === "/xabarlar" && unseen > 0 && <span className="dot"><span className="vh">{unseen}</span></span>}
        </Link>
      ))}
    </nav>
  );
}

const SHORT: { code: Lang; label: string; name: string }[] = [
  { code: "uz", label: "O\u02BBz", name: "O\u02BBzbekcha" },
  { code: "uzc", label: "Ўз", name: "Ўзбекча" },
  { code: "ru", label: "Рус", name: "Русский" },
];
export function LangSwitch() {
  const t = useT();
  const [pending, start] = useTransition();
  return (
    <div className="lang" role="group" aria-label={t("lang.label")} aria-busy={pending}>
      {SHORT.map((l) => (
        <button type="button" key={l.code} aria-pressed={t.lang === l.code} onClick={() => start(() => setLang(l.code))}>
          <span aria-hidden="true">{l.label}</span><span className="vh">{l.name}</span>
        </button>
      ))}
    </div>
  );
}
