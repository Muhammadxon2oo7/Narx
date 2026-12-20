import Form from "next/form";
import Link from "next/link";
import { impactText, LOOK_KEYS, lookFrom } from "@/analysis/arrange";
import type { Result } from "@/analysis/types";
import { dayName, momentName, type Translator } from "@/i18n/format";
import { sourceLabel } from "@/sources/registry";
import { ResultTable } from "./result-table";

/** Bitta savolning sahifasi: javob, jadval, keyin nimaga asoslangani. Hamma modul shu bitta ko'rinishdan o'tadi. */
export function ResultScreen({ t, result: r, params, real }: { t: Translator; result: Result; params: Record<string, string>; real: boolean }) {
  const asked = new Set(r.fields?.map((f) => f.id));
  const extra = Object.entries(params).filter(([k]) => asked.has(k) && !(LOOK_KEYS as readonly string[]).includes(k));
  return (
    <>
      <div className="stack tight">
        <div className="noprint"><Link className="textbtn" transitionTypes={["orqaga"]} href="/tahlil">{t("nav.stats")}</Link></div>
        <header className="answer">
          <h1>{t(`an.q.${r.id}`)}</h1>
          <p className="lead">{r.headline}</p>
          {r.impact && <p><b>{impactText(t, r.impact)}</b> <span className="muted">{t(`an.kind.${r.impact.kind}`)}, {t("an.per30")}.{r.impact.low < 0 && ` ${t("an.if", { n: t.som(-r.impact.low) })}`}</span></p>}
        </header>
      </div>
      {r.fields && (
        <Form action={`/tahlil/${r.id}`} className="sheet inputs noprint" scroll={false}>
          {r.fields.map((f) => (
            <div className="field" key={f.id}>
              <label htmlFor={`m-${f.id}`}>{f.label}</label>
              {f.kind === "choice" ? <select id={`m-${f.id}`} className="input" name={f.id} defaultValue={f.value}>{f.options!.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
                : <input id={`m-${f.id}`} className="input" name={f.id} defaultValue={f.value} inputMode="decimal" autoComplete="off" aria-describedby={f.hint ? `h-${f.id}` : undefined} />}
              {f.hint && <small id={`h-${f.id}`} className="muted">{f.hint}</small>}
            </div>
          ))}
          <button className="btn" type="submit">{t("an.im.go")}</button>
        </Form>
      )}
      {r.empty ? <section className="sheet wait"><h2>{r.headline}</h2><p>{r.empty}</p>{real && r.ask === "cost" && <Link className="btn small" href="/dokon/tannarx">{t("g.do.cost")}</Link>}</section>
        : <ResultTable key={extra.join()} result={{ id: r.id, columns: r.columns, rows: r.rows }} look={lookFrom(params)} extra={extra} base={real ? "/dokon" : "/namuna"} real={real} />}
      <section className="basis">
        <h2>{t("an.basis")}</h2>
        <dl>
          <div><dt>{t("an.x.how")}</dt><dd>{t(`an.how.${r.id}`)}</dd></div>
          <div><dt>{t("an.x.sources")}</dt><dd>{r.sources.map((s) => sourceLabel(t, s)).join(", ")}. <Link href="/manbalar">{t("an.x.more")}</Link></dd></div>
          {/* Javob bo'lmasa, uning vaqti va ishonchi ham yo'q. */}
          {!r.empty && r.asOf !== null && <div><dt>{t("an.x.asof")}</dt><dd>{r.asOf.length > 10 ? momentName(t.lang, r.asOf) : dayName(t.lang, r.asOf, true)}</dd></div>}
          {!r.empty && <div><dt>{t("an.c.sure")}</dt><dd><span className={`sure ${r.confidence}`}>{t(`an.sure.${r.confidence}`)}</span>. {t(`an.sure.${r.confidence}.why`)}</dd></div>}
          {r.assumptions.length > 0 && <div><dt>{t("an.x.assume")}</dt><dd><ul>{r.assumptions.map((a) => <li key={a}>{a}</li>)}</ul></dd></div>}
        </dl>
      </section>
    </>
  );
}
