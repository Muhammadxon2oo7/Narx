import type { Health } from "@/collect/store";
import { dayName, momentName, num, type Translator } from "@/i18n";
import type { MessageKey } from "@/i18n/uz";
import type { Group, Source } from "@/sources/registry";

const label = (t: Translator, name: string) => (/^(?:so|mnb)\./.test(name) ? t(name as MessageKey) : name);

/** O'qilayotgan do'konlar: hozirgi holati, nechta narx va qachon o'qilgani. Hammasi o'lchangan son. */
export function SourceTable({ t, list, live }: { t: Translator; list: readonly Source[]; live: Health[] }) {
  const of = (s: Source) => live.find((x) => x.id === s.id);
  return (
    <div className="tablebox">
      <table className="table srcs" role="table">
        <thead role="rowgroup"><tr role="row">
          <th role="columnheader" scope="col">{t("so.c.shop")}</th><th role="columnheader" scope="col">{t("so.c.state")}</th>
          <th role="columnheader" scope="col" className="n">{t("so.c.count")}</th><th role="columnheader" scope="col" className="n">{t("so.c.last")}</th>
        </tr></thead>
        <tbody role="rowgroup">
          {[...list].sort((a, b) => Number(Boolean(of(a)?.stopped_at)) - Number(Boolean(of(b)?.stopped_at)) || (of(b)?.offers ?? 0) - (of(a)?.offers ?? 0)).map((s) => {
            const h = of(s), off = Boolean(h?.stopped_at);
            return (
              <tr role="row" key={s.id}>
                <th role="rowheader" scope="row"><b>{label(t, s.name)}</b></th>
                <td role="cell" data-l={t("so.c.state")}><span className={`light ${off ? "yellow" : h?.read_at ? "green" : "idle"}`}>{t(off ? "so.st.wait" : h?.read_at ? "so.st.on" : "so.st.queue")}</span>{off && <small>{t(`so.stop.${h!.stop === "blocked" || h!.stop === "robots" || h!.stop === "shape" ? h!.stop : "down"}`)}</small>}</td>
                <td role="cell" className="n" data-l={t("so.c.count")}>{num(h?.offers ?? 0)}</td>
                <td role="cell" className="n" data-l={t("so.c.last")}>{h?.read_at ? momentName(t.lang, h.read_at) : <span className="none">{t("so.none")}</span>}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
/** Har manba haqida bir-ikki gap: nima beradi, nega olinadi yoki olinmaydi, shartlari qayerda. */
export function SourceWhy({ t, list, light = false }: { t: Translator; list: readonly Source[]; light?: boolean }) {
  return (
    <dl className="promise">
      {list.map((s) => (
        <div key={s.id}>
          <dt>{label(t, s.name)}{light && <span className={`light ${s.light}`}>{t(s.approved ? "light.approved" : `light.${s.light}`)}</span>}</dt>
          <dd>{s.group !== "shops" && <>{t(s.gives)}. </>}{t(s.why)}{s.every && s.group !== "shops" && <> {t(`every.${s.every}`)}.</>}{s.terms && <> <a href={s.terms} target="_blank" rel="noreferrer noopener">{t("so.terms")}<span className="vh">: {label(t, s.name)}</span></a>, {t("so.checked", { day: dayName(t.lang, s.checked) })}</>}</dd>
        </div>
      ))}
    </dl>
  );
}
export const groupOf = (all: readonly Source[], g: Group) => {
  const rank = { green: 0, yellow: 1, red: 2 } as const;
  return all.filter((s) => s.group === g).sort((a, b) => rank[a.light] - rank[b.light] || Number(b.wired) - Number(a.wired));
};
