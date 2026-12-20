"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";
import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { setLang } from "../../app/actions";
import type { Lang, MessageKey } from "@/i18n/format";
import { useT } from "./i18n";
import { AddIcon, BellIcon, CalcIcon, GearIcon, GoodsIcon, MarketIcon, SearchIcon, ShopIcon, StatsIcon } from "./icons";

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
    tools: [{ key: "nav.calc", href: "/kalkulyator", on: /^\/kalkulyator$/, Icon: CalcIcon }, ...(guest ? [] : [add]), { key: "nav.settings", href: "/sozlamalar", on: /^\/sozlamalar$/, Icon: GearIcon }],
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

const Palette = dynamic(() => import("./palette"), { ssr: false });
const never = () => () => {};
/** Ish joyida hamma narsaga nomi bilan o'tish: tugma yoki Ctrl+K. Ro'yxat kodi birinchi ochilganda yuklanadi. */
export function Search({ guest }: { guest: boolean }) {
  const t = useT();
  const path = usePathname();
  // Oyna yopilgani haqidagi xabar kech keladi: har ochilishning o'z raqami bor, eskisi yangisini yopib qo'ymaydi.
  const [open, setOpen] = useState(0);
  const show = () => { if (!document.querySelector(".palette[open]")) setOpen((n) => n + 1); };
  const [shut, setShut] = useState(0);
  const mac = useSyncExternalStore(never, () => /Mac|iPhone|iPad/.test(navigator.platform), () => null);
  const here = APP.test(path);
  useEffect(() => {
    if (!here) return;
    const key = (e: KeyboardEvent) => {
      if (e.code !== "KeyK" || !(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey) return;
      e.preventDefault();
      show();
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [here]);
  if (!here) return null;
  const { work, tools } = menu(path, guest);
  return (
    <>
      <button type="button" className="find" aria-haspopup="dialog" aria-keyshortcuts="Control+K Meta+K" onClick={show}>
        <SearchIcon /><span>{t("pal.open")}</span>{mac !== null && <kbd aria-hidden="true">{mac ? "\u2318K" : "Ctrl K"}</kbd>}
      </button>
      {open > shut && <Palette key={open} pages={[...work, ...tools, { key: "market.more", href: "/manbalar" }]} demo={guest || path.startsWith("/namuna")} onClose={() => setShut(open)} />}
    </>
  );
}

/** Namunada yurgan odamga bitta taklif, hamma sahifada bir joyda. Telefonda shu ish pastki menyuda. */
export function Start({ guest }: { guest: boolean }) {
  const t = useT();
  const path = usePathname();
  return guest && APP.test(path) && path !== "/dokon/ulash" ? <Link className="btn small start" href="/dokon/ulash" transitionTypes={["yon"]}>{t("shop.demo.connect")}</Link> : null;
}

/** Telegram akkaunti ochilmagan brauzerda hamma sahifada turadi: botda ulangan do'kon shu yo'l bilan saytda ham ochiladi. */
export function SignIn() {
  const t = useT();
  const path = usePathname();
  return path === "/kirish" || path === "/tg" ? null : <Link className="btn soft small signin" href="/kirish" transitionTypes={["yon"]}>{t("ask.nav")}</Link>;
}

/** Ish joyidan tashqarida yuqoridagi qisqa menyu. */
export function TopNav({ guest }: { guest: boolean }) {
  const t = useT();
  const path = usePathname();
  if (APP.test(path)) return null;
  const list = [[guest ? "nav.demo" : "nav.shop", guest ? "/namuna" : "/dokon"], ["nav.calc", "/kalkulyator"], ["plan.title", "/tariflar"], ["market.more", "/manbalar"]] as const;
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
