import { modelled } from "@/collect/seek";
import { freshDemo } from "@/server/demo-live";
import Link from "next/link";
import { redirect } from "next/navigation";
import { renderSVG } from "uqr";
import { demoShop } from "@/demo";
import { demoPage } from "@/demo/pages";
import { breakdown } from "@/core/calc";
import { momentName, num, translator } from "@/i18n";
import { board } from "@/server/board";
import { resolveInputs } from "@/server/inputs";
import { firstLook } from "@/server/first-look";
import { currentLang, me } from "@/server/web";
import { Find } from "@/ui/find";
import { Places, Tiles } from "@/ui/panel";
import { Plans } from "@/ui/plans";
import { PriceMap } from "@/ui/price-map";
import { Versus } from "@/ui/versus";

type Props = { searchParams: Promise<{ h?: string | string[]; l?: string | string[]; q?: string | string[] }> };
/** Chizmadagi misol: namuna do'kondagi tovar raqami. */
const KETTLE = 2;
/** Misoldagi tovarga bozorga qaramasdan qo'yilgan ikki narx. Oqibatini hisob aytadi. */
const HIGH = 530_000, LOW = 370_000;

/** Yonma-yon misol: modeli aniq (hammasi aynan shu tovar), o'xshashlari ko'p va rasmi bor tovar. Bunday tovar bo'lmasa, bo'lim chiqmaydi. */
function facing(shop: ReturnType<typeof demoShop>) {
  const all = shop.products.flatMap((p) => { const kin = shop.kin(p); return kin?.own?.image && kin.list.length >= 4 && kin.list[0]!.image && kin.list[0]!.orders ? [{ p, kin }] : []; });
  return all.sort((x, y) => Number(modelled(y.p.title)) - Number(modelled(x.p.title)) || Number(y.kin.found.first !== null) - Number(x.kin.found.first !== null) || y.kin.list.length - x.kin.list.length)[0] ?? null;
}

/** Bosh sahifa: narxni taxminan qo'yish nimaga olib keladi va bozorga qarab qanday qo'yiladi. Misoldagi hamma son namuna do'konning o'z hisobidan chiqadi. */
export default async function Home({ searchParams }: Props) {
  // Avval ulashilgan hisob havolalari shu manzilda edi.
  const { h, l, q } = await searchParams;
  if (typeof h === "string") redirect(`/kalkulyator?${new URLSearchParams({ h, ...(typeof l === "string" && { l }) })}`);
  const lang = await currentLang();
  const t = translator(lang);
  const user = (await me().catch(() => null))?.user;
  const bot = process.env.BOT_USERNAME;
  const asked = typeof q === "string" && q.trim().length > 1 ? q.trim().slice(0, 120) : t("find.ex1");
  const [look] = await Promise.all([firstLook(asked), freshDemo()]);
  const shop = demoShop(lang);
  const items = new Map(board(shop.user, shop.products, shop.history, shop.advices).items.map((i) => [i.id, i]));
  const item = (id: number) => ({ ...items.get(id)!, profit: items.get(id)!.result!.profit, rivals: shop.rivals.filter((r) => r.product_id === id), advice: shop.advices.get(id)!.advice });
  const kettle = item(KETTLE);
  const shops = [...kettle.rivals].sort((x, y) => x.price - y.price);
  const product = shop.products.find((p) => p.id === KETTLE)!;
  const inputs = resolveInputs(product, shop.user).inputs!;
  const prices = [...new Set(shops.map((r) => r.price))];
  const view = demoPage(lang);
  const pair = facing(shop);
  return (
    <div className="wrap home">
      <Find initial={look.quote && { q: asked, quote: look.quote }} asked={asked}
        head={<><h1>{t("home.title")}</h1><p className="lead">{t("home.lead")}</p></>}
        foot={<>
          {look.base && <p className="muted">{t("find.base", { n: num(look.base.n), m: look.base.m, when: momentName(lang, look.base.when) })}</p>}
          <div className="row">
            {user ? <Link className="btn soft" href="/dokon" transitionTypes={["yon"]}>{t("home.mine")}</Link> : <Link className="btn soft" href="/namuna" transitionTypes={["yon"]}>{t("connect.login.demo")}</Link>}
            <span className="muted">{t("home.free")}</span>
          </div>
        </>} />

      <section className="section intro" aria-labelledby="misol">
        <div className="stack tight"><h2 id="misol">{t("map.title")}</h2><p className="lead">{t("home.map.text")}</p><p className="muted">{t("home.case", { name: kettle.title })}</p></div>
        {kettle.advice.kind === "move" && (
          <div className="sheet"><PriceMap t={t} data={{ floor: kettle.floor!, rivals: prices, high: { price: HIGH, cheaper: shops.filter((r) => r.price < HIGH).length }, low: { price: LOW, loss: -breakdown(inputs, LOW).profit }, advice: kettle.advice }} /></div>
        )}
      </section>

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
          <Places t={t} places={view.overview.places.slice(0, 5)} base="/namuna" />
        </div>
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

      <section className="section" aria-labelledby="narxi">
        <div className="stack tight"><h2 id="narxi">{t("plan.home")}</h2><p className="lead">{t("plan.lead")}</p></div>
        <Plans brief />
        <p><Link className="textbtn" href="/tariflar" transitionTypes={["yon"]}>{t("plan.compare")}</Link></p>
      </section>

      <section className="section">
        <h2>{t("home.faq")}</h2>
        <div className="faq">{([5, 4, 7, 6, 8, 1, 2] as const).map((n) => <details key={n}><summary>{t(`faq.${n}`)}</summary><div className="body"><p>{t(`faq.${n}.text`)}{n === 7 && <> <Link className="textbtn" href="/manbalar">{t("market.more")}</Link></>}</p></div></details>)}</div>
      </section>
    </div>
  );
}
