import Link from "next/link";
import { GROUPS } from "@/analysis/types";
import { impactText } from "@/analysis/arrange";
import type { Brief } from "@/analysis";
import type { SavedView } from "@/db/repo";
import { dayName, momentName, num, type Translator } from "@/i18n/format";
import { Fold } from "./fold";
import { Views } from "./views";

/** Bozor va raqobatchiga bevosita tegishli emas: bir marta ochib ko'riladigan hisoblar. */
const RARE: ReadonlySet<Brief["id"]> = new Set(["import", "yangi", "pul", "hafta", "kurs"]);

/** Tahlil bo'limining boshi: har qator bitta savol, yonida javobi. Batafsili savolning o'z sahifasida. */
export function Questions({ t, briefs, views }: { t: Translator; briefs: Brief[]; views: SavedView[] }) {
  const of = new Map(briefs.map((b) => [b.id, b]));
  // Hisoblab ko'riladigan savol javobsiz emas: u sotuvchi sonini kutadi.
  const ready = (id: Brief["id"]) => (of.get(id)?.count ?? 0) > 0 || id === "import";
  const names = Object.keys(GROUPS) as (keyof typeof GROUPS)[];
  // Har kuni kerak bo'lmaydigan hisoblar va ma'lumoti yetmagan savollar yopiq turadi: ro'yxat javobi bor savollardan iborat.
  const groups = names.map((g) => ({ g, ids: (GROUPS[g] as readonly Brief["id"][]).filter((id) => ready(id) && !RARE.has(id)) }));
  const rare = [...RARE].filter(ready), wait = names.flatMap((g) => (GROUPS[g] as readonly Brief["id"][]).filter((id) => !ready(id)));
  // Birorta javobning pulda ifodasi bo'lmasa, bo'sh ustun chizilmaydi.
  const money = groups.some((g) => g.ids.some((id) => of.get(id)?.impact));
  return (
    <>
      {views.length > 0 && <Views views={views} />}
      <div className="tablebox">
        <table className="table asks" role="table">
          <caption className="vh">{t("stats.v.savollar")}</caption>
          <thead role="rowgroup"><tr role="row">{(["an.c.ask", ...(money ? ["an.c.impact"] as const : []), "an.c.sure", "an.c.asof"] as const).map((k) => <th key={k} role="columnheader" scope="col">{t(k)}</th>)}</tr></thead>
          {groups.map(({ g, ids }) => ids.length > 0 && (
            <tbody role="rowgroup" key={g}>
              <tr role="row" className="group"><th role="rowheader" scope="rowgroup" colSpan={money ? 4 : 3}>{t(`an.g.${g}`)}</th></tr>
              {ids.map((id) => {
                const b = of.get(id);
                return b && (
                  <tr role="row" key={id}>
                    <th role="rowheader" scope="row"><Link href={`/tahlil/${id}`} transitionTypes={["ichkari"]}>{t(`an.q.${id}`)}</Link><span>{b.headline}</span></th>
                    {money && <td role="cell" data-l={b.impact ? t("an.c.impact") : undefined}>{b.impact ? <>{impactText(t, b.impact)}<small>{t(`an.kind.${b.impact.kind}`)}{b.impact.low < 0 && <>. {t("an.if", { n: t.som(-b.impact.low) })}</>}</small></> : null}</td>}
                    {/* Hisob chiqmagan savolda ishonch va vaqt haqida gapirishning ma'nosi yo'q. */}
                    <td role="cell" data-l={b.count > 0 ? t("an.c.sure") : undefined}>{b.count > 0 && <span className={`sure ${b.confidence}`}>{t(`an.sure.${b.confidence}`)}</span>}</td>
                    <td role="cell" data-l={b.count > 0 ? t("an.c.asof") : undefined}>{b.count === 0 || b.asOf === null ? null : b.asOf.length > 10 ? momentName(t.lang, b.asOf) : dayName(t.lang, b.asOf)}</td>
                  </tr>
                );
              })}
            </tbody>
          ))}
        </table>
      </div>
      {[{ g: "rare" as const, ids: rare }, { g: "wait" as const, ids: wait }].some((x) => x.ids.length > 0) && (
        <section className="sheet folds">
          {[{ g: "rare" as const, ids: rare }, { g: "wait" as const, ids: wait }].map(({ g, ids }) => ids.length > 0 && (
            <Fold key={g} title={t(`an.g.${g}`)} value={num(ids.length)}>
              <ul className="weak">{ids.map((id) => <li key={id}><Link href={`/tahlil/${id}`} transitionTypes={["ichkari"]}><span className="txt"><b>{t(`an.q.${id}`)}</b><small>{of.get(id)?.headline}</small></span></Link></li>)}</ul>
            </Fold>
          ))}
        </section>
      )}
      <p className="muted"><Link href="/tahlil/lugat">{t("an.dict")}</Link>. {t("an.dict.text")}</p>
    </>
  );
}
