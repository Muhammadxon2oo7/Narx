"use client";
import Link from "next/link";
import { useState } from "react";
import { COST_KEYS, type CostKey } from "@/core/calc";
import { dayName, num, pctNum, signed, times10 } from "@/i18n/format";
import type { FoesView } from "@/server/foes";
import type { MarketTypes } from "@/server/market-view";
import type { ItemStat, Stats } from "@/server/stats";
import { Daily } from "./daily";
import { FoeTable, Pressure } from "./foe-table";
import { useT } from "./i18n";
import { Levels } from "./levels";
import { MarketTypesView } from "./market";
import { CopyButton, Parts, Som } from "./parts";

const round = (n: number) => Math.round(n / 100) * 100;
/** Oylik summalar taxminiy, shuning uchun minggacha yaxlitlanadi. */
const rough = (n: number) => Math.round(n / 1_000) * 1_000;
const FIRST = 5;

const VIEWS = ["raqobat", "savdo", "sinov"] as const;
type StatsView = (typeof VIEWS)[number];
interface Props { stats: Stats; foes: FoesView; market: MarketTypes | null; base: "/dokon" | "/namuna"; view: StatsView }

/** Uch savol, uch ekran: raqobatchilar nima qilyapti, savdodan nima qolyapti, narxni o'zgartirish nima berdi. */
export function StatsScreen(p: Props) {
  return p.view === "raqobat" ? <Foes {...p} /> : p.view === "savdo" ? <Sales {...p} /> : <Trials {...p} />;
}
const TABS = ["savollar", ...VIEWS] as const;
export function StatsNav({ view }: { view: (typeof TABS)[number] }) {
  const t = useT();
  return (
    <nav className="seg views" aria-label={t("stats.views")}>
      {TABS.map((v) => <Link key={v} href={v === TABS[0] ? "/tahlil" : `/tahlil?b=${v}`} replace scroll={false} aria-current={v === view ? "page" : undefined}>{t(`stats.v.${v}`)}</Link>)}
    </nav>
  );
}

const Tile = ({ label, value, tone = "", note }: { label: string; value: string; tone?: string; note: string }) => <li><div className="tile"><span>{label}</span><b className={tone}>{value}</b><span className="muted">{note}</span></div></li>;

function Foes({ foes: f, market, base }: Props) {
  const t = useT();
  if (f.watched === 0) {
    return (
      <div className="board">
        <div><section className="sheet stack"><h2>{t("none.title")}</h2><p>{t("none.text")}</p><div><Link className="btn small" href={`${base}/tovarlar?f=bare`}>{t("none.go")}</Link></div></section></div>
        {market && <div><MarketTypesView market={market} /></div>}
      </div>
    );
  }
  return (
    <>
      <ul className="tiles">
        <Tile label={t("foe.k.gap")} value={f.gap === null ? t("kpi.none") : f.gap === 0 ? t("gap.same") : signed(f.gap)} tone={f.gap !== null && f.gap > 0 ? "attention" : ""} note={t(f.gap === null || f.gap === 0 ? "foe.k.gap.same" : f.gap > 0 ? "foe.k.gap.dear" : "foe.k.gap.cheap")} />
        <Tile label={t("foe.k.down")} value={t("foe.times", { n: f.down })} note={t(f.since > 1 ? "foe.k.days" : "foe.k.days.new", { n: f.since })} />
        <Tile label={t("foe.k.up")} value={t("foe.times", { n: f.up })} note={t(f.since > 1 ? "foe.k.days" : "foe.k.days.new", { n: f.since })} />
        <Tile label={t("foe.k.watch")} value={num(f.foes.length)} note={t("foe.k.watch.text", { n: f.watched })} />
      </ul>
      <div className="board">
        <div><FoeTable foes={f.foes} base={base} /></div>
        <div>
          <Pressure days={f.days} />
          {market && <MarketTypesView market={market} />}
        </div>
      </div>
    </>
  );
}

function Sales({ stats, base }: Props) {
  const t = useT();
  const { month, week } = stats;
  const gap = week?.before == null ? null : round(week.sum - week.before);
  const waiting = stats.live && !week;
  if (!month || month.sold === 0) return <section className="sheet wait"><h2>{t("stats.none")}</h2><p>{t(stats.live ? "shop.left30.none" : "stats.none.text")}</p></section>;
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
      <ul className="tiles">
        <Tile label={t(left < 0 ? "stats.month.loss" : "stats.month")} value={num(Math.abs(rough(left)))} tone={left < 0 ? "loss" : ""} note={t("stats.k.left", { p: left < 0 ? "0" : share(left, revenue) })} />
        <Tile label={t("stats.k.revenue")} value={num(rough(revenue))} note={t("stats.k.now")} />
        <Tile label={t("stats.k.sold")} value={num(sold)} note={missed > 0 ? t("stats.month.missed", { n: num(missed) }) : t("stats.k.all")} />
        <Tile label={t(week && week.sum < 0 ? "stats.week.loss" : "stats.week")} value={week ? num(Math.abs(round(week.sum))) : t("kpi.none")} tone={week && week.sum < 0 ? "loss" : ""}
          note={week ? [gap !== null && (gap === 0 ? t("stats.week.same") : t(gap > 0 ? "stats.week.more" : "stats.week.less", { sum: t.som(Math.abs(gap)) })), week.missed > 0 && t("stats.week.partial", { n: num(week.missed) })].filter(Boolean).join(". ") : waiting ? t("stats.wait.text", { n: Math.max(1, 7 - stats.days) }) : t("stats.k.keyonly")} />
      </ul>
      <div className="board">
        <div>
          {stats.daily.length >= 7 && <section className="sheet stack"><h2>{t("daily.title")}</h2><Daily days={stats.daily} /><p className="muted">{t("stats.week.note")}</p></section>}
          <section className="sheet stack">
            <h2>{t("stats.items")}</h2>
            <p>{[main > 0 && items.length > 3 && t("stats.items.main", { n: main, p: pctNum(mainShare * 100) }), losing > 0 && t("stats.items.loss", { n: losing })].filter(Boolean).join(" ")}</p>
            <Items items={items} base={base} />
          </section>
        </div>
        <div>
          <section className="sheet stack">
            <h2>{t("stats.parts")}</h2>
            <p>{left < 0 ? t("stats.parts.loss", { sum: t.som(rough(-left)), a: name(top.key) }) : t("stats.parts.text", { p: share(left, revenue), a: name(top.key) })}</p>
            <Parts b={b} title="" />
          </section>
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
        </div>
      </div>
    </>
  );
}

function Trials({ stats, base }: Props) {
  const t = useT();
  const [all, setAll] = useState(false);
  const item = (i: { id: number; title: string; variant: string | null }) => <Link className="who" href={`${base}/${i.id}`}>{i.title}{i.variant && <small>{i.variant}</small>}</Link>;
  // Hozirgi narxi eng yaxshisi bo'lgan tovarda qiladigan ish yo'q: oldinda faqat farq qilganlari.
  const worth = stats.best.filter((b) => !b.found.same && b.found.best.perDay > 0 && b.found.best.price !== b.price);
  return (
    <div className="board even">
      <div>
        <section className="sheet stack" id="ozgarishlar">
          <div className="head"><h2>{t("stats.changes")}</h2><span className="muted">{t("stats.changes.count", { n: stats.changes.length })}</span></div>
          {stats.changes.length === 0 ? <p className="muted">{t("stats.changes.none")}</p> : (
            <>
              <ul className="rivals">
                {stats.changes.slice(0, all ? undefined : 6).map((c) => (
                  <li key={c.id} className="stack tight">
                    <div className="row between">{item({ ...c, id: c.product_id })}<span className="sum">{num(c.was)} <span aria-hidden="true">→</span><span className="vh">,</span> {num(c.price)}</span></div>
                    <p>{c.effect ? t("stats.effect", { a: times10(c.effect.before10), b: times10(c.effect.after10), x: t.som(round(c.effect.perDayBefore)), y: t.som(round(c.effect.perDayAfter)) }) : <span className="muted">{t("stats.effect.wait")}</span>}</p>
                    <div className="row between"><span className="muted">{dayName(t.lang, c.day)}{c.byAdvice && `, ${t("stats.advised")}`}</span>{c.wasGood && c.effect && c.effect.perDayAfter < c.effect.perDayBefore && <CopyButton value={c.was} label={t("stats.was")} />}</div>
                  </li>
                ))}
              </ul>
              {!all && stats.changes.length > 6 && <div><button type="button" className="btn soft small" onClick={() => setAll(true)}>{t("shop.more", { n: num(stats.changes.length - 6) })}</button></div>}
              <p className="muted">{t("stats.effect.note")}</p>
            </>
          )}
        </section>
      </div>
      <div>
        <section className="sheet stack">
          <h2>{t("stats.best")}</h2>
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
                      <Link className="btn soft small" href={`${base}/${id}`} transitionTypes={["ichkari"]}>{t("todo.see")}</Link>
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
        </section>
      </div>
    </div>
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
