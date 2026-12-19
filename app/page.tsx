import Link from "next/link";
import { redirect } from "next/navigation";
import { renderSVG } from "uqr";
import { demoShop } from "@/demo";
import { translator } from "@/i18n";
import { board } from "@/server/board";
import { currentLang, me } from "@/server/web";
import { StateIcon } from "@/ui/icons";
import { Parts } from "@/ui/parts";

type Props = { searchParams: Promise<{ h?: string | string[]; l?: string | string[] }> };
/** Namuna do'kondagi tovar raqamlari: zararda, kam foyda, foydada va raqobatchisi bor. */
const DRESS = 1, HAT = 3, THERMOS = 2, BEDDING = 7;
const PLAN = ["uzum", "table", "olx"] as const;

/** Bosh sahifa: bu nima, kim uchun, bitta misol. Misoldagi hamma son namuna do'konning o'z hisobidan chiqadi. */
export default async function Home({ searchParams }: Props) {
  // Avval ulashilgan hisob havolalari shu manzilda edi.
  const { h, l } = await searchParams;
  if (typeof h === "string") redirect(`/kalkulyator?${new URLSearchParams({ h, ...(typeof l === "string" && { l }) })}`);
  const lang = await currentLang();
  const t = translator(lang);
  const user = (await me().catch(() => null))?.user;
  const bot = process.env.BOT_USERNAME;
  const shop = demoShop(new Date(), lang);
  const items = new Map(board(shop.user, shop.products, shop.history, shop.advices).items.map((i) => [i.id, i]));
  const item = (id: number) => ({ ...items.get(id)!, profit: items.get(id)!.result!.profit, rivals: shop.rivals.filter((r) => r.product_id === id), advice: shop.advices.get(id)!.advice });
  const dress = item(DRESS), thermos = item(THERMOS), hat = item(HAT);
  const cost = dress.result!.parts.goods;
  const cheap = thermos.rivals.find((r) => r.price === thermos.rival);
  return (
    <div className="wrap home">
      <div className="intro">
        <header className="hero">
          <h1>{t("home.title")}</h1>
          <p className="lead">{t("home.lead")}</p>
          <div className="row">
            {user ? <Link className="btn" href="/dokon" transitionTypes={["yon"]}>{t("home.mine")}</Link> : <Link className="btn" href="/namuna" transitionTypes={["yon"]}>{t("connect.login.demo")}</Link>}
            <Link className="btn soft" href="/kalkulyator" transitionTypes={["yon"]}>{t("home.one")}</Link>
          </div>
          <p className="muted">{t("home.free")}</p>
        </header>
        <section className="sheet stack" aria-labelledby="misol">
          <div className="stack tight">
            <p className="muted">{t("home.case", { name: dress.title })}</p>
            <p>{t("home.case.seems", { cost: t.som(cost), price: t.som(dress.price), gap: t.som(dress.price - cost) })}</p>
            <h2 id="misol" className="truth">{t("home.case.truth")} <span className="loss">{t("home.case.loss", { n: t.som(-dress.profit) })}</span></h2>
          </div>
          <Parts b={dress.result!} title="" />
          <p className="answerline">{t("home.case.fix", { price: t.som(dress.floor!) })}</p>
        </section>
      </div>

      <section className="section">
        <h2>{t("home.promise")}</h2>
        <ol className="jobs">
          <li>
            <div><h3>{t("home.p1")}</h3><p>{t("home.p1.text")}</p></div>
            <ul className="proof">
              {[dress, hat, item(BEDDING)].map((i) => (
                <li key={i.id}>
                  <span className={`mark-of ${i.state}`}><StateIcon state={i.state} /></span>
                  <span>{i.title}<small>{t("home.sells", { price: t.som(i.price) })}</small></span>
                  <b className={i.state}>{t(i.profit < 0 ? "home.case.loss" : "home.left", { n: t.som(Math.abs(i.profit)) })}</b>
                </li>
              ))}
            </ul>
          </li>
          <li>
            <div><h3>{t("home.p2")}</h3><p>{t("home.p2.text")}</p></div>
            {cheap && (
              <dl className="proof pairs">
                <div><dt>{thermos.title}</dt><dd /></div>
                <div><dt>{t("home.yours")}</dt><dd>{t.som(thermos.price)}</dd></div>
                <div><dt>{cheap.seller}</dt><dd>{cheap.prev && <s>{t.som(cheap.prev)}</s>} <b>{t.som(cheap.price)}</b></dd></div>
              </dl>
            )}
          </li>
          <li>
            <div><h3>{t("home.p3")}</h3><p>{t("home.p3.text")}</p></div>
            <ul className="proof">
              {thermos.advice.kind === "move" && (
                <li><span className="mark-of ok"><StateIcon state="ok" /></span><span><b>{t("advice.move", { price: t.som(thermos.advice.price) })}</b><small>{thermos.title}. {t("home.keep", { n: t.som(thermos.advice.profit) })}</small></span></li>
              )}
              {hat.advice.kind === "below_floor" && (
                <li><span className="mark-of attention"><StateIcon state="attention" /></span><span><b>{t("advice.below_floor")}</b><small>{hat.title}. {t("advice.below_floor.text", { rival: t.som(hat.advice.rival), price: t.som(hat.advice.price) })}</small></span></li>
              )}
            </ul>
          </li>
        </ol>
        <p className="muted">{t("shop.demo.text")}</p>
      </section>

      <section className="section">
        <h2>{t("home.how")}</h2>
        <ol className="steps across">{([1, 2, 3] as const).map((n) => <li key={n}><b>{t(`home.s${n}`)}</b><span>{t(`home.s${n}.text`)}</span></li>)}</ol>
        {!user && <div className="row"><Link className="btn" href="/dokon/ulash" transitionTypes={["yon"]}>{t("shop.demo.connect")}</Link></div>}
      </section>

      {bot && (
        <section className="bot">
          <div className="stack">
            <h2>{t("home.bot")}</h2>
            <p className="lead">{t("home.bot.text")}</p>
            <a className="btn" href={`https://t.me/${bot}`} rel="noreferrer">{t("home.bot.open")}</a>
          </div>
          <div className="qr" role="img" aria-label={t("home.bot.qr")} dangerouslySetInnerHTML={{ __html: renderSVG(`https://t.me/${bot}`, { border: 0, blackColor: "#15171c", whiteColor: "#ffffff" }) }} />
        </section>
      )}

      <section className="section" id="reja">
        <div className="stack tight">
          <h2>{t("home.plan")}</h2>
          <p className="lead">{t("home.plan.text")}</p>
        </div>
        <table className="plan">
          <thead><tr><th scope="col">{t("home.plan.market")}</th><th scope="col">{t("home.plan.now")}</th><th scope="col">{t("home.plan.next")}</th></tr></thead>
          <tbody>{PLAN.map((k) => <tr key={k}><th scope="row">{t(`home.plan.${k}`)}</th><td>{t(`home.plan.${k}.now`)}</td><td>{t(`home.plan.${k}.next`)}</td></tr>)}</tbody>
        </table>
        <p className="muted">{t("home.plan.note")}</p>
      </section>

      <section className="section">
        <h2>{t("home.faq")}</h2>
        <div>{([5, 4, 7, 6, 8, 1, 2] as const).map((n) => <details key={n}><summary>{t(`faq.${n}`)}</summary><div className="body"><p>{t(`faq.${n}.text`)}{n === 7 && <> <Link className="textbtn" href="/manbalar">{t("market.more")}</Link></>}</p></div></details>)}</div>
      </section>
    </div>
  );
}
