import Link from "next/link";
import { redirect } from "next/navigation";
import { renderSVG } from "uqr";
import { demoShop } from "@/demo";
import { breakdown } from "@/core/calc";
import { monthName, signed, translator } from "@/i18n";
import { SNAPSHOT } from "@/market";
import { board } from "@/server/board";
import { resolveInputs } from "@/server/inputs";
import { productMarket } from "@/server/market-view";
import { currentLang, me } from "@/server/web";
import { StateIcon } from "@/ui/icons";
import { Parts } from "@/ui/parts";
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
  const cost = dress.result!.parts.goods;
  const cheap = thermos.rivals.find((r) => r.price === thermos.rival);
  const product = shop.products.find((p) => p.id === THERMOS)!;
  const inputs = resolveInputs(product, shop.user).inputs!;
  const prices = thermos.rivals.map((r) => r.price).sort((x, y) => x - y);
  const market = productMarket(SNAPSHOT, product, lang);
  const change = market.type ?? market.all;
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
          <div><h2 id="misol">{t("map.title")}</h2><p className="muted">{t("home.case", { name: thermos.title })}</p></div>
          {thermos.advice.kind === "move" && (
            <PriceMap t={t} data={{ floor: thermos.floor!, rivals: prices, high: { price: HIGH, cheaper: prices.filter((p) => p < HIGH).length }, low: { price: LOW, loss: -breakdown(inputs, LOW).profit }, advice: thermos.advice }} />
          )}
        </section>
      </div>

      <section className="section">
        <h2>{t("home.promise")}</h2>
        <ol className="jobs">
          <li>
            <div><h3>{t("home.p1")}</h3><p>{t("home.p1.text")}</p></div>
            <dl className="proof pairs">
              <div><dt>{thermos.title}</dt><dd /></div>
              <div><dt>{t("home.yours")}</dt><dd>{t.som(thermos.price)}</dd></div>
              {cheap && <div><dt>{cheap.seller}</dt><dd>{cheap.prev && <s>{t.som(cheap.prev)}</s>} <b>{t.som(cheap.price)}</b></dd></div>}
              {change && <div><dt>{t(market.type ? "home.type" : "home.group")}<small>{t("home.stat", { month: monthName(lang, market.month) })}</small></dt><dd>{signed(change.year)}</dd></div>}
            </dl>
          </li>
          <li>
            <div><h3>{t("home.p2")}</h3><p>{t("home.p2.text")}</p></div>
            <ul className="proof">
              {thermos.advice.kind === "move" && (
                <li><span className="mark-of ok"><StateIcon state="ok" /></span><span><b>{t("advice.move", { price: t.som(thermos.advice.price) })}</b><small>{thermos.title}. {t("home.keep", { n: t.som(thermos.advice.profit) })}</small></span></li>
              )}
              {hat.advice.kind === "below_floor" && (
                <li><span className="mark-of attention"><StateIcon state="attention" /></span><span><b>{t("advice.below_floor")}</b><small>{hat.title}. {t("advice.below_floor.text", { rival: t.som(hat.advice.rival), price: t.som(hat.advice.price) })}</small></span></li>
              )}
            </ul>
          </li>
          <li>
            <div><h3>{t("home.p3")}</h3><p>{t("home.p3.text")}</p></div>
            <div className="proof case">
              <p><b>{dress.title}</b><small>{t("home.case.seems", { cost: t.som(cost), price: t.som(dress.price), gap: t.som(dress.price - cost) })}</small></p>
              <div><p className="truth">{t("home.case.truth")} <span className="loss">{t("home.case.loss", { n: t.som(-dress.profit) })}</span></p><Parts b={dress.result!} title="" /></div>
            </div>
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
