"use client";
import type { Som } from "@/core/money";
import { RATING, type Worth } from "@/core/worth";
import { fromLine } from "@/i18n/advice";
import { atLeast, dayName, num, times10 } from "@/i18n/format";
import type { KinOffer } from "@/server/kin";
import { shopName } from "@/sources/registry";
import { Fold } from "./fold";
import { useT } from "./i18n";

const plus = (n: Som) => `${n > 0 ? "+" : "\u2212"}${num(Math.abs(n))}`;

/** Bozorga mos narx qayerdan chiqqani: qaysi do'kondagi qaysi tovarlardan, reyting qancha qo'shgani va hamma manzil. */
export function WorthParts({ w, price, to = null, goods }: { w: Worth; /** Hozirgi narx. */ price: Som; /** Foyda yoki zarar chegarasi sabab boshqa narx tavsiya qilingan bo'lsa. */ to?: Som | null; /** Hisobga kirgan tovarlar. */ goods: KinOffer[] }) {
  const t = useT();
  const last = to ?? w.price, r = w.rating;
  const [from, till] = [Math.min(w.low, price, last), Math.max(w.high, price, last)];
  const at = (n: number) => `${till === from ? 50 : 2 + (96 * (n - from)) / (till - from)}%`;
  const list = [...goods].sort((a, b) => a.price - b.price);
  return (
    <div className="stack worth">
      <p className="muted">{t("worth.lead", { n: num(w.peers), low: t.som(w.low), high: t.som(w.high) })} {t("worth.from", { list: fromLine(t, w.from) })}</p>
      <div className="span" aria-hidden="true"><i style={{ left: at(w.low), right: `calc(100% - ${at(w.high)})` }} /><b className="now" style={{ left: at(price) }} /><b className="to" style={{ left: at(last) }} /></div>
      <ul className="parts">
        <li><span className="key">{t("worth.mid")}</span><span className="dots" aria-hidden="true" /><span>{num(w.mid)}</span></li>
        {r && r.som !== 0 && <li><span className="key">{t("worth.rating")}<small>{t("worth.pair", { a: times10(r.own), b: times10(r.them) })}</small></span><span className="dots" aria-hidden="true" /><span className={r.som > 0 ? "up" : "down"}>{plus(r.som)}</span></li>}
        {last !== w.price && <li><span className="key">{t("worth.wish")}</span><span className="dots" aria-hidden="true" /><span className={last > w.price ? "up" : "down"}>{plus(last - w.price)}</span></li>}
        {last !== w.mid && <li className="total"><span className="key yours">{t(last !== w.price ? "worth.total" : "worth.fit")}</span><span className="dots" aria-hidden="true" /><span>{num(last)}</span></li>}
      </ul>
      <p className="muted">{r ? t("worth.proof", { n: num(RATING.goods), p: Math.round((Math.exp(RATING.per / 10) - 1) * 100) }) : t("worth.norating")} {t("worth.others")}</p>
      {w.days !== null && <p className="muted">{t("worth.days", { n: num(w.days) })}</p>}
      {list.length > 0 && (
        <div className="folds inner">
          <Fold title={t("worth.goods")} value={num(list.length)}>
            <ul className="sourced">
              {list.map((o) => (
                <li key={o.id}>
                  <b>{num(o.price)}</b>
                  <span>{o.url ? <a href={o.url} target="_blank" rel="noreferrer noopener">{o.title}</a> : o.title}<small>{[shopName(o.source ?? "uzum"), o.orders ? t("offer.orders", { n: atLeast(o.orders) }) : null, dayName(t.lang, o.seen_at.slice(0, 10))].filter(Boolean).join(", ")}</small></span>
                </li>
              ))}
            </ul>
          </Fold>
        </div>
      )}
    </div>
  );
}
