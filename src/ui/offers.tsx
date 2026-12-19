"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { watchOffer, type Outcome } from "../../app/actions";
import { atLeast, momentName, num, times10 } from "@/i18n/format";
import type { OffersView, OfferView } from "@/server/offers";
import { useT } from "./i18n";
import { Som } from "./parts";

/** Ochiq do'kon sahifalaridan topilgan narxlar. Raqobatchi qilib qo'shish har doim sotuvchining qarori. */
export function Offers({ productId, offers, demo }: { productId: number; offers: OffersView; demo: boolean }) {
  const t = useT();
  const router = useRouter();
  const waiting = !demo && offers.looked < offers.shops;
  // Yangi tovar birinchi daqiqalarda qidiriladi: natija sahifani yangilamasdan chiqadi. Ko'rinmay turgan sahifa so'ramaydi.
  useEffect(() => {
    if (!waiting) return;
    let left = 12;
    const id = setInterval(() => { if (left-- <= 0) clearInterval(id); else if (!document.hidden) router.refresh(); }, 15_000);
    return () => clearInterval(id);
  }, [waiting, router]);
  const same = offers.list.filter((o) => o.same), alike = offers.list.filter((o) => !o.same);
  // Bitta sotuvchi bo'lsa, uni eng ko'p deb aytib bo'lmaydi.
  const counted = same.filter((o) => o.orders && o.inStock && !o.odd).sort((a, b) => b.orders! - a.orders! || a.price - b.price);
  const top = counted.length > 1 ? counted[0]! : null;
  return (
    <section className="sheet stack" aria-labelledby="dokonlarda">
      <div className="stack tight">
        <h2 id="dokonlarda">{t("offer.title")}</h2>
        <p className="muted">{offers.alias && <>{t("offer.alias", { name: offers.alias })} </>}{offers.list.length > 0 ? t("offer.lead", { n: num(new Set(offers.list.map((o) => o.shop)).size) }) : offers.looked < offers.shops ? t("offer.wait") : t("offer.none", { n: num(offers.shops) })}</p>
        {top && <p className="finding">{t("offer.top", { shop: top.shop, n: atLeast(top.orders!), price: t.som(top.price) })}</p>}
      </div>
      {same.length > 0 && <ul className="rivals">{same.map((o) => <li key={o.id}><Row productId={productId} o={o} demo={demo} /></li>)}</ul>}
      {alike.length > 0 && (
        <details>
          <summary>{t("offer.more")} {num(alike.length)}</summary>
          <div className="body stack"><p className="muted">{t("offer.alike.text")}</p><ul className="rivals">{alike.map((o) => <li key={o.id}><Row productId={productId} o={o} demo={demo} /></li>)}</ul></div>
        </details>
      )}
    </section>
  );
}

export function Row({ productId, o, demo }: { productId: number; o: OfferView; demo: boolean }) {
  const t = useT();
  const [pending, start] = useTransition();
  const [error, setError] = useState<Outcome["error"]>();
  const signs = [t("offer.when", { when: momentName(t.lang, o.seen_at) }), !o.inStock && t("offer.out"), o.orders ? t("offer.orders", { n: atLeast(o.orders) }) : false, o.week ? t("offer.week", { n: num(o.week) }) : false, o.rating ? t("offer.rating", { n: times10(o.rating) }) : false, o.reviews ? t("offer.reviews", { n: num(o.reviews) }) : false, o.odd && t("offer.odd")].filter(Boolean).join(", ");
  return (
    <div className="row between offer" aria-busy={pending}>
      <a className="who" href={o.url} target="_blank" rel="noreferrer noopener">{o.shop}<small>{o.title}</small><small>{signs}</small></a>
      <span className="stack tight">
        <Som n={o.price} className="sum" />
        {o.watched ? <small className="muted">{t("offer.watched")}</small> : !demo && (
          <button type="button" className="btn soft small" disabled={pending} onClick={() => start(async () => setError((await watchOffer(productId, o.id).catch((): Outcome => ({ ok: false, error: "error.save" }))).error))}>{t("offer.watch")}<span className="vh">: {o.shop}, {o.title}</span></button>
        )}
      </span>
      {error && <span className="err" role="alert">{t(error)}</span>}
    </div>
  );
}
