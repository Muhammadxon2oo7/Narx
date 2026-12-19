"use client";
import Link from "next/link";
import { useState } from "react";
import { atLeast, num, signed } from "@/i18n/format";
import type { KinBoard, KinGood, KinShop } from "@/server/kin";
import { useT } from "./i18n";
import { Pic } from "./pic";
import { Head, SortSelect, sorted, useOrder, type Column } from "./table";

type GoodKey = "title" | "orders" | "week" | "price" | "yours" | "gap";
const GOODS: Column<GoodKey>[] = [
  { key: "title", label: "kb.good", first: "up" }, { key: "orders", label: "kb.orders", n: true }, { key: "week", label: "kb.week", n: true },
  { key: "price", label: "kb.price", n: true }, { key: "yours", label: "kb.yours" }, { key: "gap", label: "g.gap", n: true },
];
const goodOf = (x: KinGood, k: GoodKey) => (k === "yours" ? x.yours.title : x[k]);
type ShopKey = "name" | "orders" | "week" | "goods" | "gap";
const SHOPS: Column<ShopKey>[] = [
  { key: "name", label: "kb.shop", first: "up" }, { key: "orders", label: "kb.orders", n: true }, { key: "week", label: "kb.week", n: true }, { key: "goods", label: "foe.goods", n: true }, { key: "gap", label: "foe.gap", n: true },
];
const PAGE = 10, SHOPS_PAGE = 6;

/** O'xshash tovarlar, yonida sizniki: rasmi, narxi va buyurtma soni. Raqobatchi qo'shilmagan do'konda ham ko'rinadi. */
export function KinGoods({ list, base }: { list: KinBoard["goods"]; base: "/dokon" | "/namuna" }) {
  const t = useT();
  const [all, setAll] = useState(false);
  const { order, pick, setOrder } = useOrder(GOODS);
  const rows = sorted(list, order, goodOf);
  return (
    <section className="stack tight" aria-labelledby="kb-tovar">
      <div className="head"><h2 id="kb-tovar">{t("kb.goods")}</h2><SortSelect columns={GOODS} order={order} setOrder={setOrder} /></div>
      <div className="tablebox">
        <table className="table kb" role="table">
          <caption className="vh">{t("kb.goods")}</caption>
          <Head columns={GOODS} order={order} pick={pick} />
          <tbody role="rowgroup">
            {(all ? rows : rows.slice(0, PAGE)).map((x) => (
              <tr role="row" key={x.key}>
                <th role="rowheader" scope="row"><div className="twin"><Pic src={x.image} /><a href={x.url} target="_blank" rel="noreferrer noopener">{x.title}<small>{x.shop}</small></a></div></th>
                <td role="cell" className="n" data-l={t("kb.orders")}><b>{atLeast(x.orders)}</b></td>
                <td role="cell" className="n" data-l={t("kb.week")}>{x.week === null ? <span className="none" aria-hidden="true" /> : num(x.week)}</td>
                <td role="cell" className="n" data-l={t("kb.price")}>{num(x.price)}</td>
                <td role="cell" className="wide" data-l={t("kb.yours")}><div className="twin"><Pic src={x.yours.image} /><span><Link href={`${base}/${x.yours.id}#omillar`} transitionTypes={["ichkari"]}>{x.yours.title}</Link><small>{num(x.yours.price)}{x.yours.orders !== null && `, ${t("offer.orders", { n: atLeast(x.yours.orders) })}`}</small></span></div></td>
                <td role="cell" className="n" data-l={t("g.gap")}>{x.gap === 0 ? t("gap.same") : <span className={x.gap > 0 ? "attention" : ""}>{signed(x.gap)}</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!all && rows.length > PAGE && <div><button type="button" className="btn soft small" onClick={() => setAll(true)}>{t("shop.more", { n: num(rows.length - PAGE) })}</button></div>}
    </section>
  );
}

export function Shops({ list }: { list: KinShop[] }) {
  const t = useT();
  const [all, setAll] = useState(false);
  const { order, pick, setOrder } = useOrder(SHOPS);
  const rows = sorted(list, order, (x, k) => x[k]);
  if (list.length === 0) return null;
  return (
    <section className="stack tight" aria-labelledby="kb-dokon">
      <div className="head"><h2 id="kb-dokon">{t("kb.shops")}</h2><SortSelect columns={SHOPS} order={order} setOrder={setOrder} /></div>
      <div className="tablebox">
        <table className="table kb" role="table">
          <caption className="vh">{t("kb.shops")}</caption>
          <Head columns={SHOPS} order={order} pick={pick} />
          <tbody role="rowgroup">
            {(all ? rows : rows.slice(0, SHOPS_PAGE)).map((x) => (
              <tr role="row" key={x.key}>
                <th role="rowheader" scope="row"><b>{x.name}</b></th>
                <td role="cell" className="n" data-l={t("kb.orders")}>{atLeast(x.orders)}</td>
                <td role="cell" className="n" data-l={t("kb.week")}>{x.week === 0 ? <span className="none" aria-hidden="true" /> : num(x.week)}</td>
                <td role="cell" className="n" data-l={t("foe.goods")}>{num(x.goods)}</td>
                <td role="cell" className="n" data-l={t("foe.gap")}>{x.gap === 0 ? t("gap.same") : <span className={x.gap > 0 ? "attention" : ""}>{signed(x.gap)}</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!all && rows.length > SHOPS_PAGE && <div><button type="button" className="btn soft small" onClick={() => setAll(true)}>{t("shop.more", { n: num(rows.length - SHOPS_PAGE) })}</button></div>}
      <p className="muted">{t("kb.note")}</p>
    </section>
  );
}
