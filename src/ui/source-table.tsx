import type { Health } from "@/collect/store";
import { dayName, momentName, num, type Translator } from "@/i18n";
import type { MessageKey } from "@/i18n/uz";
import { enabled, type Group, type Source } from "@/sources/registry";

const label = (t: Translator, name: string) => (/^(?:so|mnb)\./.test(name) ? t(name as MessageKey) : name);

/** Bir guruh manbalar. Do'konlarda yana o'lchangan ustunlar bor: nechta narx, nechtasi o'qilgan, qachon. */
export function SourceTable({ t, list, live }: { t: Translator; list: readonly Source[]; live?: Health[] }) {
  const shops = live !== undefined;
  return (
    <div className="tablebox">
      <table className="table srcs" role="table">
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader" scope="col">{t("so.c.name")}</th>
            <th role="columnheader" scope="col">{t("so.c.law")}</th>
            <th role="columnheader" scope="col">{t("so.c.via")}</th>
            {shops ? <><th role="columnheader" scope="col" className="n">{t("so.c.count")}</th><th role="columnheader" scope="col" className="n">{t("so.c.last")}</th></> : <th role="columnheader" scope="col">{t("so.c.every")}</th>}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {list.map((s) => {
            const h = live?.find((x) => x.id === s.id);
            const on = s.group === "shops" ? enabled(s.id) : s.wired;
            return (
              <tr role="row" key={s.id}>
                <th role="rowheader" scope="row"><b>{label(t, s.name)}</b><small>{t(s.gives)}</small></th>
                <td role="cell" className="law">
                  <span className={`light ${s.light}`}>{t(s.approved ? "light.approved" : `light.${s.light}`)}</span>
                  <small>{t(s.why)}{s.terms && <> <a href={s.terms} target="_blank" rel="noreferrer noopener">{t("so.terms")}<span className="vh">: {label(t, s.name)}</span></a>, {t("so.checked", { day: dayName(t.lang, s.checked) })}</>}</small>
                  {h?.stopped_at && <small className="attention">{t(`so.stop.${h.stop === "blocked" || h.stop === "robots" || h.stop === "shape" ? h.stop : "down"}`)}</small>}
                </td>
                <td role="cell" data-l={t("so.c.via")}>{on && s.via ? <>{t(`via.${s.via}`)}{shops && s.every && <small>{t(`every.${s.every}`)}</small>}</> : <span className="none">{t("so.off")}</span>}</td>
                {shops ? (
                  <>
                    <td role="cell" className="n" data-l={t("so.c.count")}>{h && h.offers > 0 ? num(h.offers) : on && <span className="none">0</span>}</td>
                    <td role="cell" className="n" data-l={t("so.c.last")}>{h?.stopped_at ? <span className="attention">{t("so.stopped")}</span> : h?.read_at ? momentName(t.lang, h.read_at) : on && <span className="none">{t("so.none")}</span>}</td>
                  </>
                ) : <td role="cell" data-l={t("so.c.every")}>{s.every ? t(`every.${s.every}`) : null}</td>}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
export const groupOf = (all: readonly Source[], g: Group) => {
  const rank = { green: 0, yellow: 1, red: 2 } as const;
  return all.filter((s) => s.group === g).sort((a, b) => rank[a.light] - rank[b.light] || Number(b.wired) - Number(a.wired));
};
