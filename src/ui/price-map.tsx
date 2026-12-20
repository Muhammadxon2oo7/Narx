import type { TraitId } from "@/core/worth";
import { num, type Translator } from "@/i18n";
import { StateIcon } from "./icons";

export interface PriceMapData {
  floor: number;
  rivals: number[];
  /** Bozorga qaramasdan qo'yilgan ikki narx va tavsiya. */
  high: { price: number; cheaper: number };
  low: { price: number; loss: number };
  advice: { price: number; profit: number; /** Eng arzon do'kondan yuqori bo'lsa, sababi. */ above?: TraitId };
}

/**
 * Bitta tovar, bitta narx o'qi. Hamma qator bir xil masshtabda: bozordagi do'konlar, taxminan qo'yilgan narxlar va tavsiya.
 * Har nuqtaning narxi yonida yozilgan, shuning uchun chizmaning o'zi ekran o'quvchidan yashirilgan.
 */
export function PriceMap({ data: { floor, rivals, high, low, advice }, t }: { data: PriceMapData; t: Translator }) {
  const all = [floor, high.price, low.price, advice.price, ...rivals];
  const [min, max] = [Math.min(...all), Math.max(...all)];
  const room = (max - min) * 0.1;
  const at = (n: number) => `${(((n - min + room) / (max - min + room * 2)) * 100).toFixed(2)}%`;
  const lane = (kind: "shops" | "attention" | "loss" | "ok", name: string, prices: number[], note: string) => (
    <li className={kind}>
      <span className="who">{kind === "shops" ? <i className="pin" aria-hidden="true" /> : <span className={`mark-of ${kind}`}><StateIcon state={kind} /></span>}{name}</span>
      <b>{prices.length > 4 ? t("map.span", { low: num(Math.min(...prices)), high: num(Math.max(...prices)) }) : prices.map(num).join(", ")}</b>
      <span className="axis" aria-hidden="true">
        {kind !== "shops" && rivals.map((p) => <i className="tick" key={p} style={{ left: at(p) }} />)}
        {prices.map((p) => <i className="pin" key={p} style={{ left: at(p) }} />)}
      </span>
      <small>{note}</small>
    </li>
  );
  const over = advice.price - Math.min(...rivals), profit = t.som(advice.profit);
  return (
    <ul className="pricemap" style={{ ["--floor" as string]: at(floor) }}>
      {lane("shops", t("map.shops"), rivals, t("map.shops.text"))}
      {lane("attention", t("map.high"), [high.price], t("map.high.text", { n: high.cheaper }))}
      {lane("loss", t("map.low"), [low.price], t("map.low.text", { n: t.som(low.loss) }))}
      {lane("ok", t("map.advice"), [advice.price], over > 0 && advice.above ? t("map.advice.above", { d: t.som(over), why: t(`above.${advice.above}`), n: profit }) : t("map.advice.text", { n: profit }))}
      <li className="edge"><i aria-hidden="true" />{t("map.floor", { price: t.som(floor) })}</li>
    </ul>
  );
}
