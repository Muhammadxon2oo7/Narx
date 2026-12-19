"use client";
import { num, times10, atLeast, momentName, type Translator } from "@/i18n/format";
import { factorLine } from "@/i18n/factor";
import { ENOUGH_PEERS, type Factor } from "@/core/factors";
import type { KinView } from "@/server/kin";
import { useT } from "./i18n";
import { StateIcon } from "./icons";
import { Row } from "./offers";

const TONE = { behind: "attention", even: "unknown", ahead: "ok" } as const;

/** Sotuvga nima ta'sir qilyapti: tovar shu bo'limdagi o'xshashlari bilan yonma-yon. */
export function Factors({ kin, productId, demo }: { kin: KinView; productId: number; demo: boolean }) {
  const t = useT();
  const { own, found: f, list } = kin;
  const first = f.factors.find((x) => x.id === f.first);
  const seen = list.map((o) => o.seen_at).sort().at(-1);
  const head = (text: string) => <section className="sheet stack" aria-labelledby="omillar"><div className="stack tight"><h2 id="omillar">{t("fx.title")}</h2><p className="muted">{text}</p></div></section>;
  if (list.length === 0) return head(t(!kin.looked ? "fx.wait" : own ? "fx.none" : "fx.nopage"));
  return (
    <section className="sheet stack" aria-labelledby="omillar">
      <div className="stack tight">
        <h2 id="omillar">{t("fx.title")}</h2>
        <p className="muted">{t("fx.lead", { n: num(list.length) })} {f.place !== null && f.leaders > 0 && t("fx.lead.place", { n: num(f.place), m: num(f.known + 1) })}</p>
      </div>
      {f.leaders === 0 ? <p className="muted">{f.known >= ENOUGH_PEERS ? t("fx.zero", { n: num(f.known) }) : t("fx.few", { n: num(f.known) })}</p> : (
        <>
          <p className="finding">{first ? <><b>{t(`fx.first.${first.id}`)}</b> {factorLine(t, first)}.{first.id !== "stock" && ` ${t(first.proven ? "fx.proven" : "fx.unproven")}`}</> : t(f.leads ? "fx.leads" : "fx.fine")}</p>
          <Strip kin={kin} t={t} />
          <table className="fx">
            <caption className="vh">{t("fx.title")}</caption>
            <thead><tr><th scope="col">{t("fx.col")}</th><th scope="col">{t("fx.own")}</th><th scope="col">{t("fx.top")}</th><th scope="col">{t("fx.rest")}</th></tr></thead>
            <tbody>
              <tr>
                <th scope="row"><span>{t("fx.orders")}</span></th>
                <td>{own?.orders == null ? t("g.unknown") : atLeast(own.orders)}{own?.week ? <small>{t("fx.week", { n: num(own.week) })}</small> : null}</td>
                <td>{atLeast(f.topOrders!)}</td><td />
              </tr>
              {f.factors.filter((x) => x.top !== null).map((x) => <Line key={x.id} x={x} t={t} />)}
            </tbody>
          </table>
        </>
      )}
      <p className="muted">{t("fx.note")}{seen && ` ${t("offer.when", { when: momentName(t.lang, seen) }).replace(/^./, (c) => c.toUpperCase())}.`}</p>
      <details>
        <summary>{t("fx.list")} {num(list.length)}</summary>
        <div className="body stack"><p className="muted">{t("fx.list.text")}</p><ul className="rivals">{list.map((o) => <li key={o.id}><Row productId={productId} o={o} demo={demo} /></li>)}</ul></div>
      </details>
    </section>
  );
}

/** Jadvalda birlik satr nomida turadi: har katakda takrorlanmaydi. */
const bare = (id: Factor["id"], n: number) => (id === "rating" ? times10(n) : num(n));
function Line({ x, t }: { x: Factor; t: Translator }) {
  return (
    <tr className={x.state}>
      <th scope="row"><span className={`mark-of ${TONE[x.state]}`}><StateIcon state={TONE[x.state]} /><span className="vh">{t(`fx.state.${x.state}`)}</span></span><span>{t(`fx.${x.id}`)}</span></th>
      <td>{bare(x.id, x.own)}</td>
      <td>{bare(x.id, x.top!)}</td>
      <td>{x.rest === null ? "" : bare(x.id, x.rest)}</td>
    </tr>
  );
}

/** Qaysi narxda ko'proq olinyapti: o'rni narxni, kattaligi buyurtma sonini bildiradi. Sonlari pastdagi jadval va ro'yxatda. */
function Strip({ kin, t }: { kin: KinView; t: Translator }) {
  const peers = kin.list.filter((o) => o.orders !== null);
  const price = kin.own?.price ?? kin.found.factors.find((f) => f.id === "price")!.own;
  const all = [...peers.map((o) => o.price), price];
  const [lo, hi] = [Math.min(...all), Math.max(...all)];
  // Narx ko'paytma bo'yicha farq qiladi: arzonlari bir joyga tiqilib qolmasin.
  const at = (p: number) => (hi === lo ? 50 : 4 + (92 * Math.log(p / lo)) / Math.log(hi / lo));
  const most = Math.max(...peers.map((o) => o.orders!), kin.own?.orders ?? 0, 1);
  const size = (n: number) => `${Math.round(9 + 27 * Math.sqrt(n / most))}px`;
  return (
    <figure className="crowd" aria-hidden="true">
      <div>
        {peers.map((o) => <i key={o.id} style={{ left: `${at(o.price)}%`, ["--s" as string]: size(o.orders!) }} title={`${t.som(o.price)}, ${t("offer.orders", { n: atLeast(o.orders!) })}`} />)}
        <i className="you" style={{ left: `${at(price)}%`, ["--s" as string]: size(kin.own?.orders ?? 0) }} />
      </div>
      <figcaption className="muted"><span>{t.som(lo)}</span><span>{t("fx.crowd")}</span><span>{t.som(hi)}</span></figcaption>
    </figure>
  );
}
