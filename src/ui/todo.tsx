"use client";
import Link from "next/link";
import { useState } from "react";
import { num } from "@/i18n/format";
import { effort } from "@/core/effort";
import type { Task } from "@/server/todo";
import { useT } from "./i18n";
import { StateIcon } from "./icons";
import { CopyButton } from "./parts";

const FIRST = 3;
/** Narxni bundan ko'p ko'tarish sotuvni qiyinlashtiradi: nusxalashga avval zararsiz narx beriladi. */
const steep = (x: { price: number; to: number | null }) => x.to !== null && x.to * 10 > x.price * 13;
const TONE = { size: "loss", loss: "loss", check: "attention", rival: "attention", far: "attention", fair: "unknown", hold: "attention", thin: "attention", promo: "unknown", cost: "unknown" } as const;

/** Do'kondagi hamma tekshiruvdan chiqqan bitta ro'yxat. Narxni odam o'zi qo'yadi, biz nusxalab beramiz. */
export function Todo({ tasks, fees, base }: { tasks: Task[]; fees: { now: number; after: number }; base: "/namuna" | "/dokon" }) {
  const t = useT();
  const [all, setAll] = useState(false);
  const shown = all ? tasks : tasks.slice(0, FIRST);
  return (
    <section className="sheet stack todobox">
      <h2>{t("todo.title")}</h2>
      {tasks.length === 0 ? <p className="muted">{t("todo.none")}</p> : <ol className="todo">{shown.map((x) => <li key={"id" in x ? `${x.kind}${x.id}` : x.kind}><Row x={x} fees={fees} base={base} /></li>)}</ol>}
      {!all && tasks.length > FIRST && <div><button type="button" className="btn soft small" onClick={() => setAll(true)}>{t("shop.more", { n: num(tasks.length - FIRST) })}</button></div>}
    </section>
  );
}

function Row({ x, fees, base }: { x: Task; fees: { now: number; after: number }; base: string }) {
  const t = useT();
  const tone = TONE[x.kind];
  const raise = x.kind === "rival" && x.to !== null && x.to > x.price;
  const icon = <span className={`mark-of ${raise ? "ok" : tone}`}><StateIcon state={raise ? "ok" : tone} /></span>;
  if (x.kind === "promo" || x.kind === "cost") {
    const text = x.kind === "cost" ? t("todo.cost.text") : (["good", "weak", "bad", "unknown"] as const).filter((k) => x[k] > 0).map((k) => t(`todo.promo.${k}`, { n: x[k] })).join(" ");
    const to = x.kind === "promo" ? `${base}/tovarlar?f=promo` : base === "/dokon" ? "/dokon/tannarx" : `${base}/tovarlar?f=unknown`;
    return (
      <>
        {icon}
        <p><b>{x.kind === "cost" ? t(x.part === 0 ? "todo.cost" : x.count === 0 ? "todo.cost.part" : "todo.cost.both", { n: num(x.count || x.part), m: num(x.part) }) : t("todo.promo", { n: num(x.good + x.weak + x.bad + x.unknown) })}</b><span>{text}</span></p>
        <Link className="btn soft small" href={to}>{t(x.kind === "cost" ? "todo.write" : "todo.see")}</Link>
      </>
    );
  }
  const times = (x.kind === "rival" && !raise) || x.kind === "far" ? effort(x) : null;
  const som = (n: number | null) => (n === null ? "" : t.som(n));
  const v = { price: t.som(x.price), floor: som(x.floor), profit: t.som(Math.abs(x.profit)), to: som(x.to), gain: som(x.gain), rival: som(x.rival), mid: som(x.mid), now: t.som(fees.now), after: t.som(fees.after), k: times === null ? "" : String(times).replace(".", ",") };
  // Bozor noma'lum bo'lsa, buni yashirmaymiz: son faqat o'z xarajatingizdan chiqqan.
  const why = x.kind !== "loss" ? (raise ? "todo.raise.text" : x.kind === "check" && x.rival !== null && x.rival > x.price ? "todo.check.up" : x.kind === "fair" ? (x.rival !== null ? "todo.fair.rival" : x.gain === null ? "todo.fair.nocost" : "todo.fair.text") : x.step ? "todo.thin.step" : `todo.${x.kind}.text` as const)
    : x.floor === null ? "todo.loss.none" : x.gain !== null ? "todo.loss.market" : x.rival !== null ? "todo.loss.hold" : "todo.loss.alone";
  const value = x.kind === "loss" && x.gain === null && x.floor !== null && steep(x) ? x.floor : x.to;
  return (
    <>
      {icon}
      <div>
        <Link href={`${base}/${x.id}`} transitionTypes={["ichkari"]}>{x.title}{x.count > 1 ? `, ${t("todo.variants", { n: x.count })}` : x.variant ? `, ${x.variant}` : ""}</Link>
        <b>{t(x.kind === "loss" && x.sold === 0 ? "todo.loss.unsold" : raise ? "todo.raise" : (x.kind === "rival" || x.kind === "far") && x.rival === x.price ? "todo.rival.equal" : x.kind === "far" ? "todo.rival" : `todo.${x.kind}`, v)}</b>
        <span>{t(why, v)}</span>
      </div>
      {/* Bir nechta turi bo'lsa, bitta narx hammasiga to'g'ri kelmaydi: tovar sahifasida ko'riladi. */}
      {value !== null && x.count === 1 && x.kind !== "far" ? <CopyButton value={value} short /> : <Link className="btn soft small" href={`${base}/${x.id}`} transitionTypes={["ichkari"]}>{t("todo.see")}</Link>}
    </>
  );
}
