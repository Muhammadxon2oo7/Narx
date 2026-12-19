import type { Metadata } from "next";
import Link from "next/link";
import { isMarket, MARKETS } from "@/core/market";
import { translator } from "@/i18n";
import { accountName, currentLang, me } from "@/server/web";
import { ConnectForm } from "@/ui/forms";
import { TableForm } from "@/ui/table-form";

type Props = { searchParams: Promise<{ m?: string | string[]; d?: string | string[] }> };

export async function generateMetadata(): Promise<Metadata> {
  return { title: translator(await currentLang())("connect.title") };
}
/** Uzum kalit bilan o'zi yangilanadi, boshqa marketlar jadvaldan. `d`: shu do'konning jadvali yangilanadi. */
export default async function Connect({ searchParams }: Props) {
  const t = translator(await currentLang());
  const o = await me();
  const { m, d } = await searchParams;
  const found = o?.shops.find((s) => s.id === Number(d));
  const old = found && found.marketplace !== "uzum" ? found : undefined;
  const market = old?.marketplace ?? (isMarket(m) ? m : "uzum");
  const bot = process.env.BOT_USERNAME;
  const login = (
    <div className="verdict">
      <b>{t("connect.login")}</b><span>{t("connect.login.text")}</span>
      <div className="row" style={{ marginTop: 8 }}>
        {bot && <a className="btn small" href={`https://t.me/${bot}`} rel="noreferrer">{t("connect.bot")}</a>}
        <Link className="btn soft small" href="/namuna">{t("connect.login.demo")}</Link>
      </div>
    </div>
  );
  const account = o && <p className="muted">{t("account.now", { name: accountName(o.user) })}</p>;
  return (
    <div className="wrap stack" style={{ gap: 24 }}>
      <header className="stack tight">
        <h1>{old ? t("table.update", { name: old.name }) : t("connect.title")}</h1>
        <p className="lead">{t(old ? "table.update.lead" : market === "uzum" ? "connect.lead" : "table.lead")}</p>
      </header>
      {!old && (
        <nav className="stack tight" aria-label={t("connect.market")}>
          <p className="legend" aria-hidden="true">{t("connect.market")}</p>
          <div className="chips">{MARKETS.map((x) => <Link className="chip" key={x} href={`/dokon/ulash?m=${x}`} replace scroll={false} aria-current={x === market ? "page" : undefined}>{t(`market.${x}`)}</Link>)}</div>
        </nav>
      )}
      <div className="duo">
        {market === "uzum" ? (
          <section className="sheet stack" style={{ gap: 24 }}>
            <ol className="steps">
              {([1, 2, 3, 4] as const).map((n) => <li key={n}><b>{t(`connect.s${n}`)}</b><span className="muted">{t(`connect.s${n}.text`)}</span></li>)}
            </ol>
            {o ? <>{account}<ConnectForm /></> : login}
          </section>
        ) : (
          <section className="sheet stack" style={{ gap: 24 }}>
            {o ? <><TableForm key={old?.id ?? market} market={market} shop={old && { id: old.id, name: old.name, commission: old.commission, delivery: old.delivery }} />{account}</> : login}
          </section>
        )}
        {market === "uzum" ? (
          <section className="sheet stack">
            <h2>{t("connect.promise")}</h2>
            <ul className="stack">{([1, 2, 3, 4] as const).map((n) => <li key={n}>{t(`connect.p${n}`)}</li>)}</ul>
            <p className="verdict attention">{t("connect.terms")}</p>
          </section>
        ) : (
          <section className="sheet stack">
            <h2>{t("table.know")}</h2>
            <ul className="stack">{([1, 2, 3] as const).map((n) => <li key={n}>{t(`table.k${n}`)}</li>)}</ul>
          </section>
        )}
      </div>
    </div>
  );
}
