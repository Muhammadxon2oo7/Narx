import type { Metadata } from "next";
import Link from "next/link";
import { isMarket, OFFERED } from "@/core/market";
import { DEFAULT_MARGIN } from "@/core/scenarios";
import { translator } from "@/i18n";
import { popularCategories } from "@/server/popular";
import { accountName, currentLang, me } from "@/server/web";
import { feePack } from "@/tariffs";
import { ConnectForm } from "@/ui/forms";
import { HandForm } from "@/ui/hand-form";
import { CopyText } from "@/ui/parts";
import { TableForm } from "@/ui/table-form";

type Props = { searchParams: Promise<{ y?: string | string[]; m?: string | string[]; d?: string | string[]; nom?: string | string[] }> };
const WAYS = ["qol", "jadval", "kalit"] as const;

export async function generateMetadata(): Promise<Metadata> {
  return { title: translator(await currentLang())("add.title") };
}
/** Uch yo'l: bitta tovarni yozish, jadval, Uzum kaliti. Dastlabki ikkitasiga kirish ham shart emas. `d`: shu do'konning jadvali yangilanadi. */
export default async function Add({ searchParams }: Props) {
  const lang = await currentLang();
  const t = translator(lang);
  const o = await me();
  const { y, m, d, nom } = await searchParams;
  const old = o?.shops.find((s) => s.id === Number(d) && s.byHand);
  const way = old ? "jadval" : (WAYS.find((w) => w === y) ?? (isMarket(m) ? "jadval" : "qol"));
  const market = old?.marketplace ?? (isMarket(m) ? m : "uzum");
  const bot = process.env.BOT_USERNAME;
  const member = o && !o.user.guest;
  return (
    <div className="wrap stack page">
      <header className="pagehead">
        <h1>{old ? t("table.update", { name: old.name }) : t("add.title")}</h1>
        {old && <p className="muted">{t("table.update.lead")}</p>}
      </header>
      {!old && (
        <nav className="seg views" aria-label={t("add.ways")}>
          {WAYS.map((w) => <Link key={w} href={`/dokon/ulash?y=${w}`} replace scroll={false} aria-current={w === way ? "page" : undefined}>{t(`add.${w}`)}</Link>)}
        </nav>
      )}
      {way === "qol" && <HandForm name={typeof nom === "string" ? nom.slice(0, 200) : ""} popular={popularCategories(lang).slice(0, 6)} fees={feePack()} margin={o?.user.margin ?? DEFAULT_MARGIN} start={isMarket(m) ? m : "uzum"} prefs={o && { tax: o.user.tax_regime, ads: o.user.ads, returns: o.user.returns, payout: o.user.payout }} />}
      {way === "jadval" && (
        <div className="decide">
          <section className="sheet stack" style={{ gap: 24 }}>
            {!old && (
              <nav className="stack tight" aria-label={t("connect.market")}>
                <p className="legend" aria-hidden="true">{t("connect.market")}</p>
                <div className="chips">{OFFERED.map((x) => <Link className="chip" key={x} href={`/dokon/ulash?y=jadval&m=${x}`} replace scroll={false} aria-current={x === market ? "page" : undefined}>{t(`market.${x}`)}</Link>)}</div>
              </nav>
            )}
            <TableForm key={old?.id ?? market} market={market} shop={old && { id: old.id, name: old.name, commission: old.commission, delivery: old.delivery }} />
          </section>
          <section className="sheet stack">
            <h2>{t("table.look.title")}</h2>
            <p>{t("table.look.text")}</p>
            <div className="sample" role="region" tabIndex={0} aria-label={t("table.look.title")}>
              <table>
                <thead><tr>{(["title", "price", "cost", "sold"] as const).map((c) => <th scope="col" key={c}>{t(`table.c.${c}`)}</th>)}</tr></thead>
                <tbody>{([["table.ex1", "109 000", "58 000", "22"], ["table.ex2", "39 000", "17 500", "51"]] as const).map(([k, ...v]) => <tr key={k}><th scope="row">{t(k)}</th>{v.map((x) => <td key={x}>{x}</td>)}</tr>)}</tbody>
              </table>
            </div>
            <div><a className="btn soft small" href="/narxla-jadval.csv" download>{t("table.sample")}</a></div>
            <ul className="stack tight muted">{([1, 2, 3] as const).map((n) => <li key={n}>{t(`table.k${n}`)}</li>)}</ul>
          </section>
        </div>
      )}
      {way === "kalit" && (
        <div className="decide">
          <section className="sheet stack" style={{ gap: 24 }}>
            <ol className="steps">
              {!member && <li><b>{t("connect.login")}</b><span className="muted">{t("connect.login.why")}</span>{bot && <span><Link className="btn small" style={{ marginTop: 8 }} href="/kirish?to=ulash">{t("ask.go")}</Link></span>}</li>}
              {([1, 2, 3, 4] as const).map((n) => <li key={n}><b>{t(`connect.s${n}`)}</b><span className="muted">{t(`connect.s${n}.text`)}</span></li>)}
            </ol>
            {member && <><p className="muted">{t("account.now", { name: accountName(o.user) })}</p><ConnectForm /></>}
          </section>
          <div className="stack">
            <section className="sheet stack">
              <h2>{t("connect.ask")}</h2>
              <p>{t("connect.terms")}</p>
              <blockquote className="formula">{t("connect.ask.text")}</blockquote>
              <div><CopyText text={t("connect.ask.text")} label={t("connect.ask.copy")} /></div>
              <p className="muted">{t("connect.ask.else")} <Link className="textbtn" href="/dokon/ulash?y=jadval&m=uzum" replace scroll={false}>{t("add.jadval")}</Link></p>
            </section>
            <section className="sheet stack">
              <h2>{t("connect.promise")}</h2>
              <ul className="stack tight">{([1, 2, 3, 4] as const).map((n) => <li key={n}>{t(`connect.p${n}`)}</li>)}</ul>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
