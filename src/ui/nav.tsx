"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTransition } from "react";
import { setLang } from "../../app/actions";
import type { Lang, MessageKey } from "@/i18n/format";
import { useT } from "./i18n";
import { AddIcon, BellIcon, CalcIcon, GearIcon, GoodsIcon, MarketIcon, ShopIcon, StatsIcon } from "./icons";

interface Item { key: MessageKey; href: string; on: RegExp; Icon: () => React.ReactNode }
/** Ish joyi: bu sahifalarda yon menyu turadi. Qolganlari (bosh sahifa, manbalar) oddiy o'qiladigan sahifa. */
const APP = /^\/(namuna|dokon|tahlil|xabarlar|sozlamalar|kalkulyator|kengaytma)(\/|$)/;

/** Namunani ko'rayotgan egasi ham namuna ichida yuradi: bo'limlar bir do'kondan ikkinchisiga sakramaydi. */
function menu(path: string, guest: boolean): Record<"work" | "tools" | "tabs", Item[]> {
  const base = guest || path.startsWith("/namuna") ? "/namuna" : "/dokon";
  const work: Item[] = [
    { key: "nav.home", href: base, on: /^\/(namuna|dokon)$/, Icon: ShopIcon },
    { key: "nav.goods", href: `${base}/tovarlar`, on: /^\/(namuna|dokon)\/(tovarlar|tannarx|\d+)$/, Icon: GoodsIcon },
    { key: "nav.market", href: `${base}/bozor`, on: /^\/(namuna|dokon)\/(bozor|raqobatchilar)$|^\/kengaytma$/, Icon: MarketIcon },
    { key: "nav.stats", href: "/tahlil", on: /^\/tahlil(\/|$)/, Icon: StatsIcon },
    { key: "nav.alerts", href: "/xabarlar", on: /^\/xabarlar$/, Icon: BellIcon },
  ];
  const add: Item = { key: guest ? "nav.add" : "nav.more", href: "/dokon/ulash", on: /^\/dokon\/ulash$/, Icon: AddIcon };
  return {
    work,
    tools: [{ key: "nav.calc", href: "/kalkulyator", on: /^\/kalkulyator$/, Icon: CalcIcon }, add, { key: "nav.settings", href: "/sozlamalar", on: /^\/sozlamalar$/, Icon: GearIcon }],
    // Telefonda beshta joy bor. Kirmagan odamga xabar emas, do'kon qo'shish kerakroq.
    tabs: guest ? [...work.slice(0, 4), { ...add, key: "nav.add.short" }] : work,
  };
}

function Row({ item: { key, href, on, Icon }, path, unseen }: { item: Item; path: string; unseen: number }) {
  const t = useT();
  return (
    <Link href={href} transitionTypes={["yon"]} aria-current={on.test(path) ? "page" : undefined}>
      <Icon />{t(key)}
      {href === "/xabarlar" && unseen > 0 && <span className="dot"><span className="vh">{unseen}</span></span>}
    </Link>
  );
}

export function Side({ unseen, guest, shop }: { unseen: number; guest: boolean; shop: string | null }) {
  const t = useT();
  const path = usePathname();
  if (!APP.test(path)) return null;
  const { work, tools } = menu(path, guest);
  const demo = guest || path.startsWith("/namuna");
  return (
    <aside className="side">
      <p className="which"><b>{demo ? t("shop.demo.name") : shop}</b>{demo && <small>{t("side.demo")}</small>}</p>
      <nav aria-label={t("nav.main")}>{work.map((x) => <Row key={x.href} item={x} path={path} unseen={unseen} />)}</nav>
      <nav aria-label={t("nav.tools")}>{tools.map((x) => <Row key={x.href} item={x} path={path} unseen={0} />)}</nav>
    </aside>
  );
}

/** Ish joyidan tashqarida yuqoridagi qisqa menyu. */
export function TopNav({ guest }: { guest: boolean }) {
  const t = useT();
  const path = usePathname();
  if (APP.test(path)) return null;
  const list = [[guest ? "nav.demo" : "nav.shop", guest ? "/namuna" : "/dokon"], ["nav.calc", "/kalkulyator"], ["market.more", "/manbalar"]] as const;
  return <nav className="nav" aria-label={t("nav.main")}>{list.map(([key, href]) => <Link key={href} href={href} transitionTypes={["yon"]} aria-current={path === href ? "page" : undefined}>{t(key)}</Link>)}</nav>;
}

export function Tabs({ unseen, guest }: { unseen: number; guest: boolean }) {
  const t = useT();
  const path = usePathname();
  return <nav className="tabs" aria-label={t("nav.bottom")}>{menu(path, guest).tabs.map((x) => <Row key={x.href} item={x} path={path} unseen={unseen} />)}</nav>;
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
