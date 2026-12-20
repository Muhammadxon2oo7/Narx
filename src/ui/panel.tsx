import Link from "next/link";
import type { Factor } from "@/core/factors";
import { gapOf } from "@/core/portfolio";
import { factorLine } from "@/i18n/factor";
import { momentName, num, signed, type MessageKey, type Translator } from "@/i18n";
import type { Move, Overview, Place } from "@/server/overview";
import { Pic } from "./pic";
import { Spark } from "./spark";

export type Base = "/namuna" | "/dokon";
const ROWS = 8, NEWS = 6;

/** Raqobatchi kuzatilmagan do'konda ham ma'lum bo'lgan sonlar: savdosi, o'xshashlariga nisbatan narxi va qoldig'i. */
function OwnTiles({ t, o, base }: { t: Translator; o: Overview; base: Base }) {
  const count = (key: "above" | "ending", n: number) => (
    <li key={key}>
      <Link className="tile" href={`${base}/tovarlar?f=${key}`} transitionTypes={["yon"]}>
        <span>{t(`kpi.${key}`)}</span>
        <b className={n > 0 ? "attention" : ""}>{num(n)}<small>{t("kpi.of", { n: num(o.groups) })}</small></b>
        <i className="meter attention" aria-hidden="true"><i style={{ width: `${o.groups === 0 ? 0 : (n / o.groups) * 100}%` }} /></i>
        <span className="muted">{t(`kpi.${key}.text`)}</span>
      </Link>
    </li>
  );
  return (
    <ul className="tiles">
      <li><Link className="tile" href="/tahlil?b=savdo" transitionTypes={["yon"]}><span>{t("kpi.sold")}</span>{o.sold30 === null ? <b>{t("kpi.none")}</b> : <b>{t("pcs", { n: num(o.sold30) })}</b>}<span className="muted">{o.income30 !== null ? t("kpi.sold.text", { sum: t.som(Math.round(o.income30 / 1_000) * 1_000) }) : o.sold30 !== null && o.sold30 >= 30 && t("kpi.sold.day", { n: num(Math.round(o.sold30 / 30)) })}</span></Link></li>
      {count("above", o.above)}
      {count("ending", o.ending)}
      <Left t={t} o={o} />
    </ul>
  );
}
/** Tannarx yozilmagan bo'lsa, foyda o'rniga nechta tovarda yozilmagani turadi: shu son ustida ish qilsa bo'ladi. */
const Left = ({ t, o }: { t: Translator; o: Overview }) => o.left30 === null && o.nocost > 0 ? (
  <li>
    <Link className="tile" href="/dokon/tannarx" transitionTypes={["yon"]}>
      <span>{t("kpi.nocost")}</span>
      <b className="attention">{num(o.nocost)}<small>{t("kpi.of", { n: num(o.groups) })}</small></b>
      <i className="meter attention" aria-hidden="true"><i style={{ width: `${(o.nocost / o.groups) * 100}%` }} /></i>
      <span className="muted">{t("kpi.nocost.text")}</span>
    </Link>
  </li>
) : (
  <li>
    <Link className="tile" href="/tahlil" transitionTypes={["yon"]}>
      <span>{t(o.left30 !== null && o.left30 < 0 ? "kpi.left.loss" : "kpi.left")}</span>
      {o.left30 === null ? <b>{t("kpi.none")}</b> : <b className={o.left30 < 0 ? "sum loss" : "sum"}>{num(Math.round(Math.abs(o.left30) / 1_000) * 1_000)}<small>{t("som", { n: "" }).trim()}</small></b>}
      <span className="muted">{t(o.left30 !== null ? "kpi.left.text" : "shop.left30.none")}</span>
    </Link>
  </li>
);

/** Sotilayotgan tovarlarning o'xshashlaridan orqada qolgan joyi, har biriga bittadan. */
export function Weak({ t, list, base }: { t: Translator; list: { id: number; title: string; image: string | null; place: number | null; known: number; factor: Factor }[]; base: Base }) {
  return (
    <section className="sheet stack" aria-labelledby="xalaqit">
      <div className="head"><h2 id="xalaqit">{t("fx.home")}</h2><Link className="textbtn" href="/tahlil/omil">{t("shop.all")}</Link></div>
      <p className="muted">{t("fx.home.text")}</p>
      <ul className="weak">
        {list.map((x) => (
          <li key={x.id}>
            <Link href={`${base}/${x.id}#omillar`} transitionTypes={["ichkari"]}><Pic src={x.image} /><span className="txt"><b>{x.title}</b><span>{factorLine(t, x.factor)}</span></span></Link>
            {x.place !== null && <small className="muted">{t("fx.place", { n: num(x.place), m: num(x.known + 1) })}</small>}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** To'rt savolga to'rt son. Har biri bosilsa, o'sha tovarlarning o'zi ochiladi. */
export function Tiles({ t, o, base }: { t: Translator; o: Overview; base: Base }) {
  if (o.rivals.all === 0) return <OwnTiles t={t} o={o} base={base} />;
  const tiles: { key: MessageKey; n: number; tone: string; f: "dear" | "raise" | "loss" }[] = [
    { key: "kpi.dear", n: o.dear, tone: "attention", f: "dear" },
    { key: "kpi.raise", n: o.raise, tone: "ok", f: "raise" },
    { key: "kpi.loss", n: o.loss, tone: "loss", f: "loss" },
  ];
  return (
    <ul className="tiles">
      {tiles.map(({ key, n, tone, f }) => (
        <li key={f}>
          <Link className="tile" href={`${base}/tovarlar?f=${f}`} transitionTypes={["yon"]}>
            <span>{t(key)}</span>
            <b className={n > 0 ? tone : ""}>{num(n)}<small>{t("kpi.of", { n: num(o.groups) })}</small></b>
            <i className={`meter ${tone}`} aria-hidden="true"><i style={{ width: `${o.groups === 0 ? 0 : (n / o.groups) * 100}%` }} /></i>
            <span className="muted">{n > 0 && o.worth[f] ? t(`kpi.${f}.sum`, { sum: t.som(o.worth[f].high) }) : t(`${key}.text` as MessageKey)}</span>
          </Link>
        </li>
      ))}
      <Left t={t} o={o} />
    </ul>
  );
}

/**
 * Har tovar bozorda qayerda turibdi. Hamma qator bitta o'qda: nol nuqta eng arzon raqobatchi, birlik foiz.
 * Shuning uchun 29 mingli chexol bilan 249 mingli choyshabni bir qarashda solishtirsa bo'ladi.
 */
export function Places({ t, places, base }: { t: Translator; places: Place[]; base: Base }) {
  const shown = places.slice(0, ROWS);
  const ratio = (v: number, p: Place) => v / p.low - 1;
  const all = shown.flatMap((p) => [ratio(p.price, p), ratio(p.high, p), ...(p.to === null ? [] : [ratio(p.to, p)])]);
  const lo = Math.max(-0.3, Math.min(-0.06, ...all) - 0.02);
  const hi = Math.min(0.6, Math.max(0.12, ...all) + 0.02);
  const at = (r: number) => `${(Math.min(1, Math.max(0, (r - lo) / (hi - lo))) * 100).toFixed(2)}%`;
  return (
    <section className="sheet stack" aria-labelledby="orin">
      <div className="head"><h2 id="orin">{t("place.title")}</h2>{places.length > ROWS && <Link className="textbtn" href={`${base}/tovarlar`}>{t("shop.all")}</Link>}</div>
      <ul className="keys" aria-hidden="true">
        <li><i className="dot-you" />{t("place.you")}</li><li><i className="bar-them" />{t("place.them")}</li><li><i className="dot-to" />{t("place.to")}</li><li><i className="tick-floor" />{t("place.floor")}</li>
      </ul>
      <ul className="places" style={{ ["--zero" as string]: at(0) }}>
        {shown.map((p) => {
          const gap = gapOf(p.price, p.low);
          const floor = p.floor === null ? null : ratio(p.floor, p);
          return (
            <li key={p.id}>
              <Link href={`${base}/${p.id}`} transitionTypes={["ichkari"]}>
                <span className="name">{p.title}{p.variant && <small>{p.variant}</small>}</span>
                <span className="strip" aria-hidden="true">
                  <i className="bar-them" style={{ left: at(0), right: `calc(100% - ${at(ratio(p.high, p))})` }} />
                  {floor !== null && floor > lo && <i className="tick-floor" style={{ left: at(floor) }} />}
                  {p.to !== null && p.to !== p.price && <i className="dot-to" style={{ left: at(ratio(p.to, p)) }} />}
                  <i className="dot-you" style={{ left: at(ratio(p.price, p)) }} />
                </span>
                <b className={gap > 0 ? "attention" : ""}>{gap === 0 ? t("gap.same") : signed(gap)}</b>
                <span className="tip">
                  <span>{t("place.you")}<b>{t.som(p.price)}</b></span>
                  <span>{t("place.them")}<b>{p.low === p.high ? t.som(p.low) : t("place.range", { low: num(p.low), high: t.som(p.high) })}</b></span>
                  {p.floor !== null && <span>{t("place.floor")}<b>{t.som(p.floor)}</b></span>}
                  {p.to !== null && <span>{t("place.to")}<b>{t.som(p.to)}</b></span>}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="scale muted" aria-hidden="true"><span>{t("place.cheaper")}</span><span>{t("place.dearer")}</span></p>
    </section>
  );
}

/** Eng ko'p foyda keltirayotgan tovarlar: ulushi ustunda, yo'nalishi chiziqda. */
export function Tops({ t, tops, base, bySold = false }: { /** Tannarx yozilmagan: foyda emas, sotuv soni bo'yicha. */ bySold?: boolean; t: Translator; tops: { id: number; title: string; kept: number; sold: number; share: number; trend: number[] }[]; base: Base }) {
  const size = (x: (typeof tops)[number]) => (bySold ? x.sold : x.kept);
  const most = Math.max(...tops.map(size), 1);
  return (
    <section className="sheet stack" aria-labelledby="tops">
      <div className="head"><h2 id="tops">{t(bySold ? "tops.sold" : "tops.title")}</h2><Link className="textbtn" href={bySold ? `${base}/tovarlar` : "/tahlil/foyda"}>{t("shop.all")}</Link></div>
      <ul className="tops">
        {tops.map((x) => (
          <li key={x.id}>
            <Link href={`${base}/${x.id}`} transitionTypes={["ichkari"]}><span>{x.title}</span><Spark values={x.trend} tone="yours" /><b>{bySold ? t("pcs", { n: num(x.sold) }) : num(Math.round(x.kept / 1_000) * 1_000)}</b></Link>
            <i aria-hidden="true"><i style={{ width: `${(size(x) / most) * 100}%` }} /></i>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Kim, qachon, qanchaga o'zgartirgani. Yoniga sizning narxingiz qo'yiladi: taqqoslash uchun boshqa joyga o'tilmaydi. */
export function Moves({ t, moves, base }: { t: Translator; moves: Move[]; base: Base }) {
  return (
    <section className="sheet stack" aria-labelledby="yangilik">
      <div className="head"><h2 id="yangilik">{t("moves.title")}</h2>{moves.length > 0 && <Link className="textbtn" href={`${base}/bozor`}>{t("moves.all")}</Link>}</div>
      {moves.length === 0 ? <p className="muted">{t("moves.none")}</p> : (
        <ul className="moves">
          {moves.slice(0, NEWS).map((m) => (
            <li key={m.id}>
              <Link href={`${base}/${m.product}`} transitionTypes={["ichkari"]}><b>{m.seller}</b><small>{m.title}</small></Link>
              <span className="sum"><span className="vh">{t(m.now < m.was ? "moves.down" : "moves.up")} </span>{num(m.was)} <span aria-hidden="true">→</span> <b>{num(m.now)}</b><small>{signed(gapOf(m.now, m.was))}</small></span>
              <small className="muted">{momentName(t.lang, m.at)}</small>
              <small className={`muted ${m.now < m.yours ? "attention" : ""}`}>{t(m.now < m.yours ? "moves.cheaper" : "moves.dearer", { price: t.som(m.yours) })}</small>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
