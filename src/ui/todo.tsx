"use client";
import Link from "next/link";
import { useState } from "react";
import { num } from "@/i18n/format";
import type { Task } from "@/server/todo";
import { useT } from "./i18n";
import { StateIcon } from "./icons";
import { CopyButton } from "./parts";

const FIRST = 4;
/** Narxni bundan ko'p ko'tarish sotuvni qiyinlashtiradi: nusxalashga avval zararsiz narx beriladi. */
const steep = (x: { price: number; to: number | null }) => x.to !== null && x.to * 10 > x.price * 13;
const TONE = { size: "loss", loss: "loss", check: "attention", rival: "attention", thin: "attention", promo: "unknown", cost: "unknown" } as const;

/** Do'kondagi hamma tekshiruvdan chiqqan bitta ro'yxat. Narxni odam o'zi qo'yadi, biz nusxalab beramiz. */
export function Todo({ tasks, fees, base }: { tasks: Task[]; fees: { now: number; after: number }; base: "/namuna" | "/dokon" }) {
  const t = useT();
  const [all, setAll] = useState(false);
  if (tasks.length === 0) return null;
  const shown = all ? tasks : tasks.slice(0, FIRST);
  return (
    <section className="sheet stack">
      <h2>{t("todo.title")}</h2>
      <ol className="todo">{shown.map((x) => <li key={"id" in x ? `${x.kind}${x.id}` : x.kind}><Row x={x} fees={fees} base={base} /></li>)}</ol>
      {shown.some((x) => x.kind === "loss" && steep(x)) && <p className="muted">{t("todo.steep")}</p>}
      {!all && tasks.length > FIRST && <div><button type="button" className="btn soft small" onClick={() => setAll(true)}>{t("shop.more", { n: num(tasks.length - FIRST) })}</button></div>}
    </section>
  );
}

function Row({ x, fees, base }: { x: Task; fees: { now: number; after: number }; base: string }) {
  const t = useT();
  const tone = TONE[x.kind];
  const icon = <span className={`mark-of ${tone}`}><StateIcon state={tone} /></span>;
  if (x.kind === "promo" || x.kind === "cost") {
    const text = x.kind === "cost" ? t("todo.cost.text") : (["good", "bad", "unknown"] as const).filter((k) => x[k] > 0).map((k) => t(`todo.promo.${k}`, { n: x[k] })).join(" ");
    const to = x.kind === "promo" ? `${base}?f=promo#tovarlar` : base === "/dokon" ? "/dokon/tannarx" : `${base}?f=unknown#tovarlar`;
    return (
      <>
        {icon}
        <p><b>{x.kind === "cost" ? t(x.part === 0 ? "todo.cost" : x.count === 0 ? "todo.cost.part" : "todo.cost.both", { n: num(x.count || x.part), m: num(x.part) }) : t("todo.promo", { n: num(x.good + x.bad + x.unknown) })}</b><span>{text}</span></p>
        <Link className="btn soft small" href={to}>{t(x.kind === "cost" ? "todo.write" : "todo.see")}</Link>
      </>
    );
  }
  const v = { price: t.som(x.price), floor: x.floor === null ? "" : t.som(x.floor), profit: t.som(Math.abs(x.profit)), to: x.to === null ? "" : t.som(x.to), gain: x.gain === null ? "" : t.som(x.gain), rival: x.rival === null ? "" : t.som(x.rival), now: t.som(fees.now), after: t.som(fees.after) };
  const loss = x.kind === "loss" && x.floor !== null;
  const facts = loss ? [["now", x.price], ["floor", x.floor], ["want", x.to === x.floor ? null : x.to]] as const : [];
  return (
    <>
      {icon}
      <div>
        <Link href={`${base}/${x.id}`} transitionTypes={["ichkari"]}>{x.title}{x.count > 1 ? `, ${t("todo.variants", { n: x.count })}` : x.variant ? `, ${x.variant}` : ""}</Link>
        <b>{t(x.kind === "loss" && x.sold === 0 ? "todo.loss.unsold" : `todo.${x.kind}`, v)}</b>
        {loss ? <dl>{facts.map(([k, n]) => n !== null && <div key={k}><dt>{t(`todo.${k}`)}</dt><dd>{t.som(n)}</dd></div>)}</dl>
          : <span>{t(x.kind === "loss" ? "todo.loss.none" : `todo.${x.kind}.text`, v)}</span>}
      </div>
      {/* Bir nechta turi bo'lsa, bitta narx hammasiga to'g'ri kelmaydi: tovar sahifasida ko'riladi. */}
      {x.to !== null && x.count === 1 ? <CopyButton value={x.kind === "loss" && x.floor !== null && steep(x) ? x.floor : x.to} /> : <Link className="btn soft small" href={`${base}/${x.id}`} transitionTypes={["ichkari"]}>{t("todo.see")}</Link>}
    </>
  );
}
