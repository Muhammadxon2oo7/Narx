"use client";
import Link from "next/link";
import { useId, useState } from "react";
import { dayName, num, times10 } from "@/i18n/format";
import type { Stats, ItemStat } from "@/server/stats";
import { useT } from "./i18n";
import { CopyButton, Som } from "./parts";

const round = (n: number) => Math.round(n / 100) * 100;

export function StatsScreen({ stats, base }: { stats: Stats; base: "/dokon" | "/namuna" }) {
  const t = useT();
  const { week } = stats;
  const gap = week?.before == null ? null : round(week.sum - week.before);
  const item = (i: Pick<ItemStat, "id" | "title" | "variant">) => <Link className="who" href={`${base}/${i.id}`}>{i.title}{i.variant && <small>{i.variant}</small>}</Link>;
  const list = (title: string, items: ItemStat[], tone: "ok" | "loss") => items.length > 0 && (
    <section className="sheet stack">
      <h2>{title}</h2>
      <ul className="rivals">{items.map((i) => <li key={i.id} className="row between" style={{ flexWrap: "nowrap" }}><span className="stack" style={{ gap: 2 }}>{item(i)}<span className="muted">{t("stats.sold", { n: num(i.sold) })}</span></span><Som n={round(i.kept)} className={`sum ${tone}`} /></li>)}</ul>
    </section>
  );
  return (
    <div className="stack" style={{ gap: 20 }}>
      {week ? (
        <section className="stack tight">
          <p className="legend">{t(week.sum < 0 ? "stats.week.loss" : "stats.week")}</p>
          <Som n={Math.abs(round(week.sum))} className={`big ${week.sum < 0 ? "loss" : ""}`} />
          {gap !== null && <p>{gap === 0 ? t("stats.week.same") : t(gap > 0 ? "stats.week.more" : "stats.week.less", { sum: t.som(Math.abs(gap)) })}</p>}
          <p className="muted">{t("stats.week.note")}{week.missed > 0 && ` ${t("stats.week.partial", { n: num(week.missed) })}`}</p>
        </section>
      ) : <section className="sheet wait"><h2>{t("stats.wait")}</h2><p>{t("stats.wait.text", { n: stats.days })}</p></section>}
      {stats.daily.length >= 7 && <Daily days={stats.daily} />}
      {(stats.top.length > 0 || stats.low.length > 0) && <div className="duo">{list(t("stats.top"), stats.top, "ok")}{list(t("stats.low"), stats.low, "loss")}</div>}

      <section className="sheet stack">
        <h2>{t("stats.best")}</h2>
        {stats.best.length === 0 ? <p className="muted">{t("stats.best.none")}</p> : (
          <>
            <ul className="rivals">
              {stats.best.map(({ id, title, variant, price, found: { best, current, levels, same } }) => (
                <li key={id} className="stack tight">
                  {item({ id, title, variant })}
                  <p>{same ? t("stats.best.same")
                    : best.price === price ? t("stats.best.stay", { price: t.som(price), sum: t.som(round(best.perDay)) })
                    : current ? t("stats.best.change", { price: t.som(best.price), sum: t.som(round(best.perDay)), now: t.som(price), left: t.som(round(current.perDay)) })
                    : t("stats.best.unknown", { price: t.som(best.price), sum: t.som(round(best.perDay)) })}</p>
                  <ul className="levels">
                    {levels.map((l) => (
                      <li key={l.price}>
                        <span>{num(l.price)}</span>
                        <i aria-hidden="true"><b className={l.perDay < 0 ? "loss" : l === best || l.price === best.price ? "yours" : ""} style={{ width: `${Math.max(2, (Math.abs(l.perDay) / Math.max(...levels.map((x) => Math.abs(x.perDay)), 1)) * 100)}%` }} /></i>
                        <span>{num(round(l.perDay))}<small>{t("stats.best.days", { n: l.days })}</small></span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
            <p className="muted">{t("stats.best.note")}</p>
          </>
        )}
      </section>

      <section className="sheet stack" id="ozgarishlar">
        <h2>{t("stats.changes")}</h2>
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
      </section>
    </div>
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
    <section className="sheet stack">
      <h2>{t("stats.daily")}</h2>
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
    </section>
  );
}
