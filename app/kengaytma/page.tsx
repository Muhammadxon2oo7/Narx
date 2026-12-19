import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/db";
import { momentName, translator } from "@/i18n";
import { devices } from "@/server/devices";
import { currentLang, owner } from "@/server/web";
import { DeviceCode, DeviceGone } from "@/ui/device";

export async function generateMetadata(): Promise<Metadata> {
  return { title: translator(await currentLang())("extp.title") };
}
export default async function ExtensionPage() {
  const t = translator(await currentLang());
  const o = await owner();
  const list = o ? devices(db(), o.user.id) : [];
  return (
    <div className="wrap stack" style={{ gap: 24 }}>
      <header className="stack tight"><h1>{t("extp.title")}</h1><p className="lead">{t("extp.lead")}</p></header>
      <div className="duo">
        <section className="sheet stack" style={{ gap: 24 }}>
          <ol className="steps">
            {([1, 2, 3, 4] as const).map((n) => <li key={n}><b>{t(`extp.s${n}`)}</b><span className="muted">{t(`extp.s${n}.text`)}</span></li>)}
          </ol>
          <div><a className="btn" href="/api/kengaytma" download>{t("extp.download")}</a></div>
        </section>
        <div className="stack">
          <section className="sheet stack">
            <h2>{t("extp.code")}</h2>
            {o ? <DeviceCode /> : <><p>{t("connect.login.text")}</p><div><Link className="btn small" href="/dokon/ulash">{t("shop.demo.connect")}</Link></div></>}
            {list.length > 0 && (
              <ul className="rivals">
                {list.map((d) => (
                  <li key={d.id} className="row between"><span>{d.used_at ? t("extp.used", { when: momentName(t.lang, d.used_at) }) : t("extp.unused", { when: momentName(t.lang, d.created_at) })}</span><DeviceGone id={d.id} /></li>
                ))}
              </ul>
            )}
          </section>
          <section className="sheet stack">
            <h2>{t("extp.how")}</h2>
            <ul className="stack">{([1, 2, 3] as const).map((n) => <li key={n}>{t(`extp.p${n}`)}</li>)}</ul>
          </section>
        </div>
      </div>
    </div>
  );
}
