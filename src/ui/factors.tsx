"use client";
import { num, times10, atLeast, type Translator } from "@/i18n/format";
import type { Factor } from "@/core/factors";
import type { KinView } from "@/server/kin";
import { useFollow } from "./follow";
import { useT } from "./i18n";
import { StateIcon } from "./icons";

const TONE = { behind: "attention", even: "unknown", ahead: "ok" } as const;

/** O'xshashi topilmagan tovar: nega solishtirilmagani va nima kutish kerakligi. */
export function NoKin({ kin, demo = false }: { kin: KinView; demo?: boolean }) {
  const t = useT();
  const p = kin.progress;
  const wait = !demo && (p ? p.looked < p.shops : !kin.looked && p !== null);
  useFollow(wait);
  return <section className="sheet stack tight" aria-labelledby="omillar"><h2 id="omillar">{t("vs.title")}</h2><p className="muted">{p === null && !kin.looked ? t("fx.blind") : wait ? t("fx.wait", { n: num(p?.looked ?? 0), m: num(p?.shops ?? 0) }) : t("fx.none", { m: num(p?.shops ?? 1) })}</p></section>;
}

/** Sotuvga nima ta'sir qilyapti: tovar ko'p sotilganlarining va qolganlarining o'rtachasi bilan. */
export function FactorTable({ kin }: { kin: KinView }) {
  const t = useT();
  const { own, found: f } = kin;
  return (
    <>
      <Strip kin={kin} t={t} />
      <table className="fx">
        <caption className="vh">{t("fx.title")}</caption>
        <thead><tr><th scope="col">{t("fx.col")}</th><th scope="col">{t("fx.own")}</th><th scope="col">{t("fx.top")}</th><th scope="col">{t("fx.rest")}</th></tr></thead>
        <tbody>
          <tr>
            <th scope="row"><span>{t("fx.orders")}</span></th>
            <td>{own?.orders == null ? "" : atLeast(own.orders)}</td>
            <td>{atLeast(f.topOrders!)}</td><td />
          </tr>
          {f.factors.filter((x) => x.top !== null).map((x) => <Line key={x.id} x={x} t={t} />)}
        </tbody>
      </table>
      <p className="muted">{t("fx.note")}</p>
    </>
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
        {peers.map((o) => <i key={o.id} style={{ left: `${at(o.price).toFixed(2)}%`, ["--s" as string]: size(o.orders!) }} title={`${t.som(o.price)}, ${t("offer.orders", { n: atLeast(o.orders!) })}`} />)}
        <i className="you" style={{ left: `${at(price).toFixed(2)}%`, ["--s" as string]: size(kin.own?.orders ?? 0) }} />
      </div>
      <figcaption className="muted"><span>{t.som(lo)}</span><span>{t("fx.crowd")}</span><span>{t.som(hi)}</span></figcaption>
    </figure>
  );
}
