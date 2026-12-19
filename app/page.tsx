import Link from "next/link";
import { redirect } from "next/navigation";
import { renderSVG } from "uqr";
import { demoShop } from "@/demo";
import { demoPage } from "@/demo/pages";
import { breakdown } from "@/core/calc";
import { translator } from "@/i18n";
import { board } from "@/server/board";
import { resolveInputs } from "@/server/inputs";
import { currentLang, me } from "@/server/web";
import { Moves, Places, Tiles } from "@/ui/panel";
import { PriceMap } from "@/ui/price-map";

type Props = { searchParams: Promise<{ h?: string | string[]; l?: string | string[] }> };
/** Namuna do'kondagi tovar raqamlari: zararda, raqobatchisi juda arzon va raqobatchilari bor. */
const DRESS = 1, HAT = 3, THERMOS = 2;
/** Termosga bozorga qaramasdan qo'yilgan ikki narx. Oqibatini hisob aytadi. */
const HIGH = 125_000, LOW = 85_000;
const PLAN = ["uzum", "table", "olx"] as const;

/** Bosh sahifa: narxni taxminan qo'yish nimaga olib keladi va bozorga qarab qanday qo'yiladi. Misoldagi hamma son namuna do'konning o'z hisobidan chiqadi. */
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
  const cheap = thermos.rivals.find((r) => r.price === thermos.rival);
  const product = shop.products.find((p) => p.id === THERMOS)!;
  const inputs = resolveInputs(product, shop.user).inputs!;
  const prices = thermos.rivals.map((r) => r.price).sort((x, y) => x - y);
  const view = demoPage(lang);
  return (
    <div className="wrap home">
      <div className="intro">
        <header className="hero">
          <h1>{t("home.title")}</h1>
          <p className="lead">{t("home.lead")}</p>
          <div className="row">
            {user ? <Link className="btn" href="/dokon" transitionTypes={["yon"]}>{t("home.mine")}</Link> : <Link className="btn" href="/dokon/ulash" transitionTypes={["yon"]}>{t("home.start")}</Link>}
            <Link className="btn soft" href="/namuna" transitionTypes={["yon"]}>{t("connect.login.demo")}</Link>
          </div>
          <p className="muted">{t("home.free")}</p>
        </header>
        <section className="sheet stack" aria-labelledby="misol">
          <div><h2 id="misol">{t("map.title")}</h2><p className="muted">{t("home.case", { name: thermos.title })}</p></div>
          {thermos.advice.kind === "move" && (
            <PriceMap t={t} data={{ floor: thermos.floor!, rivals: prices, high: { price: HIGH, cheaper: prices.filter((p) => p < HIGH).length }, low: { price: LOW, loss: -breakdown(inputs, LOW).profit }, advice: thermos.advice }} />
          )}
        </section>
      </div>

      <section className="section" aria-labelledby="panel">
        <div className="stack tight"><h2 id="panel">{t("home.panel")}</h2><p className="lead">{t("home.panel.text")}</p></div>
        <div className="window">
          <div className="row between"><p><b>{t("shop.demo.name")}</b> <span className="muted">{t("side.demo")}</span></p><Link className="btn small" href="/namuna" transitionTypes={["yon"]}>{t("home.panel.open")}</Link></div>
          <Tiles t={t} o={view.overview} base="/namuna" />
          <div className="board">
            <div><Places t={t} places={view.overview.places.slice(0, 6)} base="/namuna" /></div>
            <div className="widest"><Moves t={t} moves={view.overview.moves.slice(0, 4)} base="/namuna" /></div>
          </div>
        </div>
      </section>

      <section className="section">
        <h2>{t("home.promise")}</h2>
        <ul className="jobs">
          <li>
            <h3>{t("home.p1")}</h3><p>{t("home.p1.text")}</p>
            <dl className="proof pairs">
              <div><dt>{thermos.title}</dt><dd /></div>
              <div><dt>{t("home.yours")}</dt><dd>{t.som(thermos.price)}</dd></div>
              {cheap && <div><dt>{cheap.seller}</dt><dd>{cheap.prev && <s>{t.som(cheap.prev)}</s>} <b>{t.som(cheap.price)}</b></dd></div>}
            </dl>
          </li>
          <li>
            <h3>{t("home.p2")}</h3><p>{t("home.p2.text")}</p>
            {hat.advice.kind === "below_floor" && (
              <dl className="proof pairs">
                <div><dt>{hat.title}</dt><dd /></div>
                <div><dt>{t("item.low")}</dt><dd>{t.som(hat.advice.rival)}</dd></div>
                <div><dt>{t("place.floor")}</dt><dd>{t.som(hat.advice.price)}</dd></div>
                <div><dt><b>{t("advice.below_floor")}</b></dt><dd /></div>
              </dl>
            )}
          </li>
          <li>
            <h3>{t("home.p3")}</h3><p>{t("home.p3.text")}</p>
            <dl className="proof pairs">
              <div><dt>{dress.title}</dt><dd /></div>
              <div><dt>{t("home.p3.gap")}</dt><dd>{t.som(dress.price - dress.result!.parts.goods)}</dd></div>
              <div><dt>{t("home.case.truth")}</dt><dd><b className="loss">{t("home.case.loss", { n: t.som(-dress.profit) })}</b></dd></div>
            </dl>
          </li>
        </ul>
        <p className="muted">{t("shop.demo.text")}</p>
      </section>

      <div className="duo">
        <section className="section">
          <h2>{t("home.how")}</h2>
          <ol className="steps">{([1, 2, 3] as const).map((n) => <li key={n}><b>{t(`home.s${n}`)}</b><span className="muted">{t(`home.s${n}.text`)}</span></li>)}</ol>
          {!user && <div className="row"><Link className="btn" href="/dokon/ulash" transitionTypes={["yon"]}>{t("home.start")}</Link><Link className="btn soft" href="/kalkulyator" transitionTypes={["yon"]}>{t("home.one")}</Link></div>}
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
      </div>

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
        <div className="faq">{([5, 4, 7, 6, 8, 1, 2] as const).map((n) => <details key={n}><summary>{t(`faq.${n}`)}</summary><div className="body"><p>{t(`faq.${n}.text`)}{n === 7 && <> <Link className="textbtn" href="/manbalar">{t("market.more")}</Link></>}</p></div></details>)}</div>
      </section>
    </div>
  );
}
