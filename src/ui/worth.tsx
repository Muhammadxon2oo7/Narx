"use client";
import type { Som } from "@/core/money";
import type { Trait, Worth } from "@/core/worth";
import { atLeast, num, times10, type Translator } from "@/i18n/format";
import { useT } from "./i18n";

const said = (t: Translator, x: Trait) => {
  const show = (n: number) => (x.id === "rating" ? times10(n) : x.id === "orders" ? atLeast(n) : num(n));
  return x.them === null ? t("worth.stock.days", { n: num(x.own) }) : t("worth.pair", { a: show(x.own), b: show(x.them) });
};
const plus = (n: Som) => `${n > 0 ? "+" : "\u2212"}${num(Math.abs(n))}`;

/** Bozorga mos narx nimadan yig'ilgani: o'xshashlarining o'rtasidan boshlanadi, har omil qancha qo'shgani yoki ayirgani ko'rinadi. */
export function WorthParts({ w, price, to = null, hint }: { w: Worth; /** Hozirgi narx. */ price: Som; /** Foyda yoki zarar chegarasi sabab boshqa narx tavsiya qilingan bo'lsa. */ to?: Som | null; hint?: string | undefined }) {
  const t = useT();
  const moved = w.traits.filter((x) => x.som !== 0), held = w.traits.filter((x) => x.held), even = w.traits.filter((x) => x.som === 0 && !x.held);
  const [from, till] = [Math.min(w.low, price, w.price, to ?? w.price), Math.max(w.high, price, w.price, to ?? w.price)];
  const names = (list: Trait[]) => list.map((x) => t(`worth.${x.id}`).toLowerCase()).join(", ");
  const at = (n: number) => `${till === from ? 50 : 2 + (96 * (n - from)) / (till - from)}%`;
  return (
    <div className="stack worth">
      <p className="muted">{t("worth.lead", { n: num(w.peers), m: num(w.shops), low: t.som(w.low), high: t.som(w.high) })}</p>
      <div className="span" aria-hidden="true"><i style={{ left: at(w.low), right: `calc(100% - ${at(w.high)})` }} /><b className="now" style={{ left: at(price) }} /><b className="to" style={{ left: at(to ?? w.price) }} /></div>
      {(moved.length > 0 || (to !== null && to !== w.price)) && <ul className="parts">
        <li><span className="key">{t("worth.mid")}</span><span className="dots" aria-hidden="true" /><span>{num(w.mid)}</span></li>
        {moved.map((x) => (
          <li key={x.id}><span className="key">{t(`worth.${x.id}`)}<small>{said(t, x)}</small></span><span className="dots" aria-hidden="true" /><span className={x.som > 0 ? "up" : "down"}>{plus(x.som)}</span></li>
        ))}
        {to !== null && to !== w.price && <li><span className="key">{t("worth.wish")}</span><span className="dots" aria-hidden="true" /><span className={to > w.price ? "up" : "down"}>{plus(to - w.price)}</span></li>}
        <li className="total"><span className="key yours">{t(to !== null && to !== w.price ? "worth.total" : "worth.fit")}</span><span className="dots" aria-hidden="true" /><span>{num(to ?? w.price)}</span></li>
      </ul>}
      {even.length > 0 && <p className="muted">{t("worth.even", { list: names(even) })}</p>}
      {held.length > 0 && <p className="muted">{t("worth.held", { list: names(held) })}</p>}
      {hint && <p className="muted">{hint}</p>}
    </div>
  );
}
