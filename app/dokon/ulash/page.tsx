import type { Metadata } from "next";
import Link from "next/link";
import { translator } from "@/i18n";
import { accountName, currentLang, owner } from "@/server/web";
import { ConnectForm } from "@/ui/forms";

export async function generateMetadata(): Promise<Metadata> {
  return { title: translator(await currentLang())("connect.title") };
}
export default async function Connect() {
  const t = translator(await currentLang());
  const o = await owner();
  const bot = process.env.BOT_USERNAME;
  return (
    <div className="wrap stack" style={{ gap: 24 }}>
      <header className="stack tight"><h1>{t("connect.title")}</h1><p className="lead">{t("connect.lead")}</p></header>
      <div className="duo">
        <section className="sheet stack" style={{ gap: 24 }}>
          <ol className="steps">
            {([1, 2, 3, 4] as const).map((n) => <li key={n}><b>{t(`connect.s${n}`)}</b><span className="muted">{t(`connect.s${n}.text`)}</span></li>)}
          </ol>
          {o ? <><p className="muted">{t("account.now", { name: accountName(o.user) })}</p><ConnectForm /></> : (
            <div className="verdict">
              <b>{t("connect.login")}</b><span>{t("connect.login.text")}</span>
              <div className="row" style={{ marginTop: 8 }}>
                {bot && <a className="btn small" href={`https://t.me/${bot}`} rel="noreferrer">{t("connect.bot")}</a>}
                <Link className="btn soft small" href="/namuna">{t("connect.login.demo")}</Link>
              </div>
            </div>
          )}
        </section>
        <section className="sheet stack">
          <h2>{t("connect.promise")}</h2>
          <ul className="stack">{([1, 2, 3, 4] as const).map((n) => <li key={n}>{t(`connect.p${n}`)}</li>)}</ul>
          <p className="verdict attention">{t("connect.terms")}</p>
        </section>
      </div>
    </div>
  );
}
