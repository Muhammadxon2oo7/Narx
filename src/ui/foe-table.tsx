"use client";
import Link from "next/link";
import { useState } from "react";
import { dayName, num, signed } from "@/i18n/format";
import type { Foe, FoesView } from "@/server/foes";
import { Bars } from "./daily";
import { useT } from "./i18n";
import { Head, SortSelect, sorted, useOrder, type Column } from "./table";

type Key = "name" | "goods" | "cheaper" | "gap" | "moves";
const COLUMNS: Column<Key>[] = [
  { key: "name", label: "m.seller", first: "up" },
  { key: "goods", label: "foe.goods", n: true },
  { key: "cheaper", label: "m.f.cheaper", n: true },
  { key: "gap", label: "foe.gap", n: true },
  { key: "moves", label: "foe.moves", n: true },
];
const PAGE = 8;
const value = (f: Foe, key: Key) => (key === "moves" ? f.down + f.up : f[key]);

/** Kim bilan raqobat qilyapsiz: har do'kon bitta qatorda. Nomi bosilsa, uning hamma tovari ochiladi. */
export function FoeTable({ foes, base }: { foes: Foe[]; base: "/namuna" | "/dokon" }) {
  const t = useT();
  const [all, setAll] = useState(false);
  const { order, pick, setOrder } = useOrder(COLUMNS);
  const list = sorted(foes, order, value);
  // Hech kim narxini o'zgartirmagan bo'lsa, bir xil so'z takrorlangan ustun chizilmaydi.
  const moved = foes.some((f) => f.down + f.up > 0);
  const columns = moved ? COLUMNS : COLUMNS.filter((c) => c.key !== "moves");
  return (
    <section className="stack tight" aria-labelledby="dokonlar">
      <div className="head"><h2 id="dokonlar">{t("foe.title")}</h2><SortSelect columns={columns} order={order} setOrder={setOrder} /></div>
      <div className="tablebox">
        <table className="table foes sellers" role="table">
          <caption className="vh">{t("foe.title")}</caption>
          <Head columns={columns} order={order} pick={pick} />
          <tbody role="rowgroup">
            {(all ? list : list.slice(0, PAGE)).map((f) => (
              <tr role="row" key={f.key}>
                <th role="rowheader" scope="row"><div className="what"><Link href={`${base}/bozor?q=${encodeURIComponent(f.name)}`} transitionTypes={["yon"]}>{f.name}</Link></div></th>
                <td role="cell" className="n" data-l={t("foe.goods")}>{num(f.goods)}</td>
                <td role="cell" className="n" data-l={t("m.f.cheaper")}><span className={f.cheaper > 0 ? "attention" : ""}>{num(f.cheaper)}</span></td>
                <td role="cell" className="n" data-l={t("foe.gap")}>{f.gap === null ? <span className="none">{t("rival.stale")}</span> : f.gap === 0 ? t("gap.same") : <span className={f.gap > 0 ? "attention" : ""}>{signed(f.gap)}</span>}</td>
                {moved && <td role="cell" className="n" data-l={t("foe.moves")}>{f.down + f.up === 0 ? <span className="none">{t("m.same")}</span> : [f.down > 0 && t("foe.down", { n: f.down }), f.up > 0 && t("foe.up", { n: f.up })].filter(Boolean).join(", ")}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!all && list.length > PAGE && <div><button type="button" className="btn soft small" onClick={() => setAll(true)}>{t("shop.more", { n: num(list.length - PAGE) })}</button></div>}
      <p className="muted">{t("foe.gap.note")}</p>
    </section>
  );
}

/** Sizdan arzon raqobatchi nechta tovarda bo'lgan, kunma-kun. */
export function Pressure({ days }: { days: FoesView["days"] }) {
  const t = useT();
  const last = days.at(-1);
  const first = days[0];
  return (
    <section className="sheet stack" aria-labelledby="bosim">
      <h2 id="bosim">{t("foe.days")}</h2>
      {!last || !first || days.length < 2 ? <p className="muted">{t("race.first")}</p> : (
        <>
          <p>{t(last.dear === first.dear ? "foe.days.same" : last.dear > first.dear ? "foe.days.more" : "foe.days.less", { a: first.dear, b: last.dear, day: dayName(t.lang, first.day) })}</p>
          <Bars days={days.map((d) => ({ day: d.day, value: d.dear }))} most={Math.max(...days.map((d) => d.of))} tone="warn" text={(i) => t("foe.day", { day: dayName(t.lang, days[i]!.day), n: days[i]!.dear, of: days[i]!.of })} />
        </>
      )}
    </section>
  );
}
