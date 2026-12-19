"use client";
import { useState } from "react";
import type { CostInputs } from "@/core/calc";
import { comparePrices, discountedPrice, maxDiscount } from "@/core/scenarios";
import { pct, times10 } from "@/i18n/format";
import { useT } from "./i18n";
import { StateIcon } from "./icons";
import { Choice, MoneyField } from "./parts";

/** 10 barobardan oshsa aniq son aldaydi: bunga yetib bo'lmaydi. */
export function Times({ n }: { n: number }) {
  const t = useT();
  return <span>{n > 100 ? t("cut.times.many") : t("cut.times", { x: times10(n) })}</span>;
}

/** Chegirma va aksiya: ikkalasi ham "narx pasaysa nima bo'ladi" degan bitta savol. */
export function DiscountCheck({ inputs, price }: { inputs: CostInputs; price: number }) {
  const t = useT();
  const [cut, setCut] = useState<number>(1_000);
  const c = comparePrices(inputs, price, discountedPrice(price, cut));
  const most = maxDiscount(inputs, price);
  return (
    <div className="stack">
      <Choice legend={t("cut.pick")} value={cut} onChange={setCut} options={[500, 1_000, 1_500, 2_000, 3_000].map((v) => ({ value: v, label: pct(v) }))} />
      <div className={`verdict ${c.verdict}`} role="status">
        <b><StateIcon state={c.verdict} />{t("cut.price", { price: t.som(c.after.price) })}</b>
        <span>{c.verdict === "loss" ? t("cut.loss", { loss: t.som(-c.after.profit) }) : t("cut.left", { now: t.som(c.after.profit), was: t.som(c.before.profit) })}</span>
        {c.salesTimes10 !== null && <Times n={c.salesTimes10} />}
      </div>
      <p className="muted">{most === null ? t("cut.max.none") : t("cut.max", { p: pct(most) })}</p>
    </div>
  );
}

export function PromoCheck({ inputs, price, floor, initial = null }: { inputs: CostInputs; price: number; floor: number; initial?: number | null }) {
  const t = useT();
  const [promo, setPromo] = useState<number | null>(initial);
  const c = promo ? comparePrices(inputs, price, promo) : null;
  return (
    <div className="stack">
      <MoneyField label={t("promo.price")} hint={t("promo.lead")} value={promo} onChange={setPromo} />
      <div role="status">
        {c && (
          <div className={`verdict ${c.verdict}`}>
            <b><StateIcon state={c.verdict} />{t(`promo.${c.verdict}`)}</b>
            <span>{c.verdict === "loss" ? t("cut.loss", { loss: t.som(-c.after.profit) }) : t("cut.left", { now: t.som(c.after.profit), was: t.som(c.before.profit) })}</span>
            {c.verdict === "loss" && <span>{t("promo.need", { price: t.som(floor) })}</span>}
            {c.salesTimes10 !== null && c.salesTimes10 > 10 && <Times n={c.salesTimes10} />}
          </div>
        )}
      </div>
      <p className="muted">{t("promo.note")}</p>
    </div>
  );
}
