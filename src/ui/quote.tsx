"use client";
import { useEffect, useState } from "react";
import { momentName, num } from "@/i18n/format";
import type { Quote } from "@/server/ready";
import { useT } from "./i18n";
import { Som } from "./parts";
import { Pic } from "./pic";

export async function askQuote(q: string, signal?: AbortSignal): Promise<Quote | "busy" | null> {
  const r = await fetch(`/api/narx?q=${encodeURIComponent(q)}`, signal ? { signal } : {});
  return r.ok ? ((await r.json()) as Quote) : r.status === 429 ? "busy" : null;
}
/** Nom yozilayotganda bozordagi narxi. Topilmasa yoki javob kelmasa, null: yozishga xalaqit bermaydi. */
export function useQuote(q: string): Quote | null {
  const [got, setGot] = useState<{ q: string; quote: Quote } | null>(null);
  useEffect(() => {
    if (q.length < 3) return;
    const stop = new AbortController();
    const timer = setTimeout(() => { askQuote(q, stop.signal).then((x) => { if (x && x !== "busy") setGot({ q, quote: x }); }, () => undefined); }, 500);
    return () => { clearTimeout(timer); stop.abort(); };
  }, [q]);
  return q.length >= 3 && got && got.quote.n > 0 ? got.quote : null;
}

/** Tovarning bozordagi narxi: o'rtasi, yarmi turgan oraliq va qaysi do'kondagi qaysi tovardan chiqqani. */
export function QuoteView({ q, quote, most = 6 }: { q: string; quote: Quote; most?: number }) {
  const t = useT();
  const p = quote.price;
  return (
    <div className="quote">
      <div className="stack tight">
        <h2>{q}</h2>
        <p className="muted">{quote.missing && <>{t("find.missing", { name: quote.missing })} </>}{t(quote.strict ? "find.strict" : "find.near")}: {t("find.from", { n: num(quote.n), m: quote.from.length })}</p>
      </div>
      {p ? (
        <div className="midprice">
          <p><span>{t("find.mid")}</span><b><Som n={p.mid} /></b></p>
          {p.high > p.low && <>
            <span className="half" aria-hidden="true"><i style={{ left: `${Math.round(((p.mid - p.low) / (p.high - p.low)) * 100)}%` }} /></span>
            <p className="muted">{t(quote.few ? "find.all" : "find.span", { low: num(p.low), high: num(p.high) })}</p>
          </>}
        </div>
      ) : <p>{quote.vague ? t("find.vague") : t("find.few", { n: quote.n })}</p>}
      <ul className="hits">
        {quote.list.slice(0, most).map((o) => (
          <li key={o.url}>
            <a href={o.url} target="_blank" rel="noreferrer noopener nofollow">
              <Pic src={o.image} />
              <span className="txt"><span>{o.title}</span><small>{o.shop}{o.orders ? `, ${t("offer.orders", { n: num(o.orders) })}` : ""}</small></span>
              <b>{num(o.price)}</b>
            </a>
          </li>
        ))}
      </ul>
      <p className="muted">{t("offer.when", { when: momentName(t.lang, quote.list.map((o) => o.seen_at).sort().at(-1)!) }).replace(/^./, (c) => c.toUpperCase())}.</p>
    </div>
  );
}
