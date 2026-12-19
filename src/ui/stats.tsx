"use client";
import Link from "next/link";
import { useId, useState } from "react";
import { COST_KEYS, type CostKey } from "@/core/calc";
import { dayName, num, pctNum, times10 } from "@/i18n/format";
import type { MarketTypes } from "@/server/market-view";
import type { ItemStat, Month, Stats } from "@/server/stats";
import { Fold } from "./fold";
import { useT } from "./i18n";
import { MarketTypesView } from "./market";
import { CopyButton, Parts, Som } from "./parts";

const round = (n: number) => Math.round(n / 100) * 100;
/** Oylik summalar taxminiy, shuning uchun minggacha yaxlitlanadi. */
const rough = (n: number) => Math.round(n / 1_000) * 1_000;
const FIRST = 5;

/** Yuqoridan pastga uch savol: qancha qoladi, pul qayerga ketadi, qaysi tovar keltiradi. Qolgani yig'ilgan turadi. */
export function StatsScreen({ stats, market, base }: { stats: Stats; market: MarketTypes | null; base: "/dokon" | "/namuna" }) {
  const t = useT();
  const { month, week } = stats;
  const gap = week?.before == null ? null : round(week.sum - week.before);
  const item = (i: { id: number; title: string; variant: string | null }) => <Link className="who" href={`${base}/${i.id}`}>{i.title}{i.variant && <small>{i.variant}</small>}</Link>;
  // Hozirgi narxi eng yaxshisi bo'lgan tovarda qiladigan ish yo'q: oldinda faqat farq qilganlari.
  const worth = stats.best.filter((b) => !b.found.same && b.found.best.price !== b.price);
  return (
    <div className="stack" style={{ gap: 20 }}>
      {month && month.sold > 0 ? <MonthView month={month} base={base} /> : (
        <section className="sheet wait"><h2>{t("stats.none")}</h2><p>{t(stats.live ? "shop.left30.none" : "stats.none.text")}</p></section>
      )}
      {market && <MarketTypesView market={market} />}
      {(stats.live || stats.changes.length > 0) && (
        <section className="sheet folds">
          {stats.live && (
            <Fold title={t("stats.week.short")} open={!week} value={week ? t.som(round(week.sum)) : t("stats.wait")} tone={week && week.sum < 0 ? "loss" : ""}>
              {week ? (
                <div className="stack tight">
                  <p><b>{t(week.sum < 0 ? "stats.week.loss" : "stats.week")}: {t.som(Math.abs(round(week.sum)))}</b></p>
                  {gap !== null && <p>{gap === 0 ? t("stats.week.same") : t(gap > 0 ? "stats.week.more" : "stats.week.less", { sum: t.som(Math.abs(gap)) })}</p>}
                  <p className="muted">{t("stats.week.note")}{week.missed > 0 && ` ${t("stats.week.partial", { n: num(week.missed) })}`}</p>
                </div>
              ) : <p>{t("stats.wait.text", { n: Math.max(1, 7 - stats.days) })}</p>}
              {stats.daily.length >= 7 && <Daily days={stats.daily} />}
            </Fold>
          )}
          <Fold id="ozgarishlar" title={t("stats.changes")} value={t("stats.changes.count", { n: stats.changes.length })}>
            {stats.changes.length === 0 ? <p className="muted">{t("stats.changes.none")}</p> : (
              <>
                <ul className="rivals">
                  {stats.changes.slice(0, 10).map((c) => (
                    <li key={c.id} className="stack tight">
                      <div className="row between">{item({ ...c, id: c.product_id })}<span className="sum">{num(c.was)} <span aria-hidden="true">→</span><span className="vh">,</span> {num(c.price)}</span></div>
                      <p>{c.effect ? t("stats.effect", { a: times10(c.effect.before10), b: times10(c.effect.after10), x: t.som(round(c.effect.perDayBefore)), y: t.som(round(c.effect.perDayAfter)) }) : <span className="muted">{t("stats.effect.wait")}</span>}</p>
                      <div className="row between"><span className="muted">{dayName(t.lang, c.day)}{c.byAdvice && `, ${t("stats.advised")}`}</span><CopyButton value={c.was} label={t("stats.was")} /></div>
                    </li>
                  ))}
                </ul>
                <p className="muted">{t("stats.effect.note")}</p>
              </>
            )}
          </Fold>
          <Fold title={t("stats.best")} value={t("stats.changes.count", { n: worth.length })}>
            {stats.best.length === 0 ? <p className="muted">{t("stats.best.none")}</p> : (
              <>
                {worth.length === 0 ? <p>{t("stats.best.calm")}</p> : (
                  <ul className="rivals">
                    {worth.map(({ id, title, variant, price, found: { best, current } }) => (
                      <li key={id} className="row between">
                        <div className="stack tight grow">
                          {item({ id, title, variant })}
                          <p>{current ? t("stats.best.change", { price: t.som(best.price), sum: t.som(round(best.perDay)), now: t.som(price), left: t.som(round(current.perDay)) })
                            : t("stats.best.unknown", { price: t.som(best.price), sum: t.som(round(best.perDay)) })}</p>
                        </div>
                        <CopyButton value={best.price} />
                      </li>
                    ))}
                  </ul>
                )}
                <details className="inner">
                  <summary>{t("stats.best.all")}</summary>
                  <div className="body">
                    <ul className="rivals">{stats.best.map((b) => <li key={b.id} className="stack tight">{item(b)}<Levels found={b.found} /></li>)}</ul>
                  </div>
                </details>
                <p className="muted">{t("stats.best.note")}</p>
              </>
            )}
          </Fold>
        </section>
      )}
    </div>
  );
}

function MonthView({ month, base }: { month: Month; base: string }) {
  const t = useT();
  const { revenue, left, sold, missed, parts, items, markets, main, mainShare } = month;
  const losing = items.filter((i) => i.kept < 0).length;
  const name = (k: CostKey) => t(`part.${k}`).replace(/^./, (x) => x.toLowerCase());
  // Tovarning o'zi doim eng katta bo'lak: u yangilik emas, undan keyingisi aytiladi.
  const top = parts.find((p) => p.key !== "goods") ?? parts[0]!;
  const b = { price: revenue, profit: left, margin: 0, parts: Object.fromEntries(COST_KEYS.map((k) => [k, parts.find((p) => p.key === k)?.sum ?? 0])) as Record<CostKey, number> };
  const share = (a: number, all: number) => pctNum(Math.round((a * 100) / all) * 100);
  const best = Math.max(...markets.map((m) => Math.abs(m.left)), 1);
  return (
    <>
      <section className="stack tight">
        <p className="legend">{t(left < 0 ? "stats.month.loss" : "stats.month")}</p>
        <Som n={Math.abs(rough(left))} className={`big ${left < 0 ? "loss" : ""}`} />
        <p className="muted">{t("stats.month.note", { n: num(sold), revenue: t.som(rough(revenue)) })}{missed > 0 && ` ${t("stats.month.missed", { n: num(missed) })}`}</p>
      </section>
      <div className="duo">
        <section className="sheet stack">
          <h2>{t("stats.parts")}</h2>
          <p>{left < 0 ? t("stats.parts.loss", { sum: t.som(rough(-left)), a: name(top.key) }) : t("stats.parts.text", { p: share(left, revenue), a: name(top.key) })}</p>
          <Parts b={b} title="" />
        </section>
        <section className="sheet stack">
          <h2>{t("stats.items")}</h2>
          <p>{[main > 0 && items.length > 3 && t("stats.items.main", { n: main, p: pctNum(mainShare * 100) }), losing > 0 && t("stats.items.loss", { n: losing })].filter(Boolean).join(" ")}</p>
          <Items items={items} base={base} />
        </section>
      </div>
      {markets.length > 1 && (
        <section className="sheet stack">
          <h2>{t("stats.markets")}</h2>
          <ul className="ranks">
            {markets.map((m) => (
              <li key={m.market}>
                <span className="who">{t(`market.${m.market}`)}</span>
                <Som n={rough(m.left)} className={`sum ${m.left < 0 ? "loss" : ""}`} />
                <i aria-hidden="true"><b className={m.left < 0 ? "loss" : ""} style={{ width: `${Math.max(1, (Math.abs(m.left) / best) * 100)}%` }} /></i>
                <small>{t("stats.markets.line", { p: share(m.left, m.revenue), n: num(m.sold) })}</small>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

/** Uzunligi pulga teng ustunlar: kim ko'p keltirishi o'qimasdan ko'rinadi. Zarar qilganlari doim ro'yxatda. */
function Items({ items, base }: { items: ItemStat[]; base: string }) {
  const t = useT();
  const [open, setOpen] = useState<readonly number[]>([]);
  // Foyda va zarar alohida turadi: bir tomonga o'sgan ikki xil ustun solishtirib bo'lmaydi.
  const good = items.filter((i) => i.kept >= 0);
  const bad = items.filter((i) => i.kept < 0).reverse();
  const groups = [{ list: good, first: FIRST }, { list: bad, first: 3 }];
  const most = Math.max(...items.map((i) => Math.abs(i.kept)), 1);
  return (
    <>
      {groups.map(({ list, first }, k) => list.length > 0 && (
        <div className="stack tight" key={k}>
          {k === 1 && <h3>{t("stats.items.bad")}</h3>}
          <ul className="ranks">
            {(open.includes(k) ? list : list.slice(0, first)).map((i) => (
              <li key={i.id}>
                <Link className="who" href={`${base}/${i.id}`} transitionTypes={["ichkari"]}>{i.title}</Link>
                <Som n={rough(i.kept)} className={`sum ${i.kept < 0 ? "loss" : ""}`} />
                <i aria-hidden="true"><b className={i.kept < 0 ? "loss" : ""} style={{ width: `${Math.max(1, (Math.abs(i.kept) / most) * 100)}%` }} /></i>
                <small>{t("stats.sold", { n: num(i.sold) })}</small>
              </li>
            ))}
          </ul>
          {!open.includes(k) && list.length > first && <div><button type="button" className="btn soft small" onClick={() => setOpen([...open, k])}>{t("shop.more", { n: num(list.length - first) })}</button></div>}
        </div>
      ))}
    </>
  );
}

function Levels({ found: { levels, best } }: { found: Stats["best"][number]["found"] }) {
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

/** Kunlik ustunlar: noldan yuqoriga qolgan pul, pastga zarar. Kun barmoq yoki klaviatura bilan tanlanadi. */
function Daily({ days }: { days: Stats["daily"] }) {
  const t = useT();
  const id = useId();
  const [picked, setPicked] = useState<number | null>(null);
  const i = Math.min(picked ?? days.length - 1, days.length - 1);
  const day = days[i]!;
  const high = Math.max(...days.map((d) => d.sum), 0);
  const low = Math.min(...days.map((d) => d.sum), 0);
  const span = high - low || 1;
  const text = t("stats.daily.day", { day: dayName(t.lang, day.day), sum: t.som(round(day.sum)), n: num(day.sold) });
  return (
    <div className="hist bars">
      <label htmlFor={id}><b>{text}</b><span className="vh">{t("stats.daily.pick")}</span></label>
      <div className="plot">
        <input id={id} type="range" min={0} max={days.length - 1} step={1} value={i} aria-valuetext={text} onChange={(e) => setPicked(Number(e.currentTarget.value))} />
        <div className="clip" aria-hidden="true" style={{ pointerEvents: "none" }}>
          <div>
            {days.map((d, n) => (
              <i key={d.day} className={`${d.sum < 0 ? "minus" : ""} ${n === i ? "on" : ""}`} style={{ top: `${((high - Math.max(d.sum, 0)) / span) * 100}%`, height: `max(2px, ${(Math.abs(d.sum) / span) * 100}%)`, left: `${(n / days.length) * 100}%`, width: `${100 / days.length}%` }} />
            ))}
          </div>
        </div>
      </div>
      <div className="ends muted"><span>{dayName(t.lang, days[0]!.day)}</span><span>{dayName(t.lang, days.at(-1)!.day)}</span></div>
    </div>
  );
}
