import { freshDemo } from "@/server/demo-live";
import Link from "next/link";
import { redirect } from "next/navigation";
import { renderSVG } from "uqr";
import { demoDay, demoShop } from "@/demo";
import { demoPage } from "@/demo/pages";
import { breakdown } from "@/core/calc";
import { dayName, translator } from "@/i18n";
import { board } from "@/server/board";
import { resolveInputs } from "@/server/inputs";
import { rivalLabel, sourceOf } from "@/server/rival-shop";
import { currentLang, me } from "@/server/web";
import { shopName } from "@/sources/registry";
import { Places, Tiles } from "@/ui/panel";
import { PriceMap } from "@/ui/price-map";
import { Versus } from "@/ui/versus";

type Props = { searchParams: Promise<{ h?: string | string[]; l?: string | string[] }> };
/** Namuna do'kondagi tovar raqamlari: zararda sotilayotgani, raqobatchisi juda arzoni va chizmadagi misol. */
const LOSING = 1, CHEAP = 3, KETTLE = 2;
/** Misoldagi tovarga bozorga qaramasdan qo'yilgan ikki narx. Oqibatini hisob aytadi. */
const HIGH = 530_000, LOW = 370_000;

/** Yonma-yon misol: o'xshashlari ko'p va rasmi bor tovar. Bunday tovar bo'lmasa, bo'lim chiqmaydi. */
function facing(shop: ReturnType<typeof demoShop>) {
  const all = shop.products.flatMap((p) => { const kin = shop.kin(p); return kin?.own?.image && kin.list.length >= 4 && kin.list[0]!.image && kin.list[0]!.orders ? [{ p, kin }] : []; });
  return all.sort((x, y) => Number(y.kin.found.first !== null) - Number(x.kin.found.first !== null) || y.kin.list.length - x.kin.list.length)[0] ?? null;
}

/** Bosh sahifa: narxni taxminan qo'yish nimaga olib keladi va bozorga qarab qanday qo'yiladi. Misoldagi hamma son namuna do'konning o'z hisobidan chiqadi. */
export default async function Home({ searchParams }: Props) {
  // Avval ulashilgan hisob havolalari shu manzilda edi.
  const { h, l } = await searchParams;
  if (typeof h === "string") redirect(`/kalkulyator?${new URLSearchParams({ h, ...(typeof l === "string" && { l }) })}`);
  const lang = await currentLang();
  const t = translator(lang);
  const user = (await me().catch(() => null))?.user;
  const bot = process.env.BOT_USERNAME;
  await freshDemo();
  const shop = demoShop(lang);
  const items = new Map(board(shop.user, shop.products, shop.history, shop.advices).items.map((i) => [i.id, i]));
  const item = (id: number) => ({ ...items.get(id)!, profit: items.get(id)!.result!.profit, rivals: shop.rivals.filter((r) => r.product_id === id), advice: shop.advices.get(id)!.advice });
  const losing = item(LOSING), kettle = item(KETTLE), low = item(CHEAP);
  const shops = [...kettle.rivals].sort((x, y) => x.price - y.price);
  const product = shop.products.find((p) => p.id === KETTLE)!;
  const inputs = resolveInputs(product, shop.user).inputs!;
  const prices = [...new Set(shops.map((r) => r.price))];
  const view = demoPage(lang);
  const day = dayName(lang, demoDay());
  const pair = facing(shop);
  const sources = [...Map.groupBy(shop.rivals, (r) => shopName(sourceOf(r.url)!))].map(([name, list]) => [name, list.length] as const).sort((x, y) => y[1] - x[1]);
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
          <div><h2 id="misol">{t("map.title")}</h2><p className="muted">{t("home.case", { name: kettle.title })}</p></div>
          {kettle.advice.kind === "move" && (
            <PriceMap t={t} data={{ floor: kettle.floor!, rivals: prices, high: { price: HIGH, cheaper: shops.filter((r) => r.price < HIGH).length }, low: { price: LOW, loss: -breakdown(inputs, LOW).profit }, advice: kettle.advice }} />
          )}
        </section>
      </div>

      {pair && (
        <section className="section" aria-labelledby="yonma-yon">
          <div className="stack tight"><h2 id="yonma-yon">{t("home.vs")}</h2><p className="lead">{t("home.vs.text")}</p></div>
          <Versus kin={pair.kin} title={pair.p.title} price={pair.p.price} productId={pair.p.id} demo />
          <div className="row between"><p className="muted">{t("home.vs.note")}</p><Link className="textbtn" href="/namuna/bozor" transitionTypes={["yon"]}>{t("home.vs.more")}</Link></div>
        </section>
      )}

      <section className="section" aria-labelledby="panel">
        <div className="stack tight"><h2 id="panel">{t("home.panel")}</h2><p className="lead">{t("home.panel.text")}</p></div>
        <div className="window">
          <div className="row between"><p><b>{t("shop.demo.name")}</b> <span className="muted">{t("side.demo")}</span></p><Link className="btn small" href="/namuna" transitionTypes={["yon"]}>{t("home.panel.open")}</Link></div>
          <Tiles t={t} o={view.overview} base="/namuna" />
          <div className="board">
            <div><Places t={t} places={view.overview.places.slice(0, 6)} base="/namuna" /></div>
            <section className="sheet stack widest" aria-labelledby="qayerdan">
              <h2 id="qayerdan">{t("home.from")}</h2>
              <p className="muted">{t("home.from.text", { day })}</p>
              <dl className="from">{sources.map(([name, n]) => <div key={name}><dt>{name}</dt><dd>{t("home.from.n", { n })}</dd></div>)}</dl>
              <Link className="textbtn" href="/manbalar">{t("market.more")}</Link>
            </section>
          </div>
        </div>
      </section>

      <section className="section">
        <h2>{t("home.promise")}</h2>
        <ul className="jobs">
          <li>
            <h3>{t("home.p1")}</h3><p>{t("home.p1.text")}</p>
            <dl className="proof pairs">
              <div><dt>{kettle.title}</dt><dd /></div>
              {shops.map((r) => <div key={r.id}><dt><a href={r.url!} rel="noreferrer nofollow">{rivalLabel(r)}</a></dt><dd><b>{t.som(r.price)}</b></dd></div>)}
            </dl>
          </li>
          <li>
            <h3>{t("home.p2")}</h3><p>{t("home.p2.text")}</p>
            {low.advice.kind === "below_floor" && (
              <dl className="proof pairs">
                <div><dt>{low.title}</dt><dd /></div>
                <div><dt>{t("item.low")}</dt><dd>{t.som(low.advice.rival)}</dd></div>
                <div><dt>{t("place.floor")}</dt><dd>{t.som(low.advice.price)}</dd></div>
                <div><dt><b>{t("advice.below_floor")}</b></dt><dd /></div>
              </dl>
            )}
          </li>
          <li>
            <h3>{t("home.p3")}</h3><p>{t("home.p3.text")}</p>
            <dl className="proof pairs">
              <div><dt>{losing.title}</dt><dd /></div>
              <div><dt>{t("home.p3.gap")}</dt><dd>{t.som(losing.price - losing.result!.parts.goods)}</dd></div>
              <div><dt>{t("home.case.truth")}</dt><dd><b className="loss">{t("home.case.loss", { n: t.som(-losing.profit) })}</b></dd></div>
            </dl>
          </li>
        </ul>
        <p className="muted">{t("shop.demo.text", { day })}</p>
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

      <section className="section">
        <h2>{t("home.faq")}</h2>
        <div className="faq">{([5, 4, 7, 6, 8, 1, 2] as const).map((n) => <details key={n}><summary>{t(`faq.${n}`)}</summary><div className="body"><p>{t(`faq.${n}.text`)}{n === 7 && <> <Link className="textbtn" href="/manbalar">{t("market.more")}</Link></>}</p></div></details>)}</div>
      </section>
    </div>
  );
}
