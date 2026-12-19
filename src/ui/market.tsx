"use client";
import Link from "next/link";
import { monthName, num, signed, type MessageKey } from "@/i18n/format";
import { SOURCE, type MarketView, type TypeChange } from "@/market/pack";
import type { MarketTypes } from "@/server/market-view";
import { Fold } from "./fold";
import { useT } from "./i18n";

/** Bir yil oldingi narxning bugungi teng qiymati. Yuzgacha yaxlitlanadi: bu o'rtacha, aniq narx emas. */
const grown = (price: number, year: number) => Math.round((price * (10_000 + year)) / 1_000_000) * 100;

function Note({ month }: { month: string }) {
  const t = useT();
  return (
    <p className="muted">
      {t("market.note", { month: monthName(t.lang, month) })}{" "}
      <a className="textbtn" href={SOURCE} target="_blank" rel="noreferrer noopener">siat.stat.uz</a>{", "}
      <Link className="textbtn" href="/manbalar">{t("market.more")}</Link>
    </p>
  );
}

/** Shu turdagi tovar bozorda qanday o'zgargani. Tavsiyaga kirmaydi, faqat fon. */
export function MarketFold({ view: { type, all, store, month }, price }: { view: MarketView; price: number }) {
  const t = useT();
  const main = type ?? all;
  if (!main) return null;
  const group = (c: TypeChange) => t(`market.g.${c.code}` as MessageKey);
  return (
    <Fold title={t("market.title")} value={t("market.value", { p: signed(main.year) })}>
      <div className="stack tight">
        {type ? (
          <>
            <p><b>{type.name}</b><br />{type.month === null ? t("market.type.year", { year: signed(type.year) }) : t("market.type", { year: signed(type.year), month: signed(type.month) })}</p>
            {type.year > 0 && <p>{t("market.same", { price: t.som(price), now: t.som(grown(price, type.year)) })}</p>}
            {all && <p className="muted">{t("market.all", { name: group(all), p: signed(all.year) })}</p>}
          </>
        ) : <p>{t("market.none", { name: group(main), p: signed(main.year) })}</p>}
        {store && <p><b>{store.name}</b><br />{store.before === null ? t("market.store.now", { price: t.som(store.price) }) : t("market.store", { price: t.som(store.price), before: t.som(store.before) })}</p>}
        <Note month={month} />
      </div>
    </Fold>
  );
}

/** Tahlil sahifasida: do'kondagi turlar bir yilda qancha o'zgargani. */
export function MarketTypesView({ market: { types, all, month } }: { market: MarketTypes }) {
  const t = useT();
  const shown = types.slice(0, 4);
  const most = Math.max(...shown.map((x) => Math.abs(x.year)), 1);
  return (
    <section className="sheet stack">
      <h2>{t("market.types")}</h2>
      {all && <p>{t("market.types.text", { name: t(`market.g.${all.code}` as MessageKey), p: signed(all.year) })}</p>}
      <ul className="ranks">
        {shown.map((x) => (
          <li key={x.code}>
            <span className="who">{x.name}</span>
            <span className="sum">{signed(x.year)}</span>
            <i aria-hidden="true"><b className="flat" style={{ width: `${Math.max(1, (Math.abs(x.year) / most) * 100)}%` }} /></i>
            <small>{x.month === null ? t("market.types.count", { n: num(x.count) }) : t("market.types.line", { n: num(x.count), month: signed(x.month) })}</small>
          </li>
        ))}
      </ul>
      <Note month={month} />
    </section>
  );
}
