import type { Metadata } from "next";
import Link from "next/link";
import { renderSVG } from "uqr";
import { breakdown } from "@/core/calc";
import { FORM_DEFAULTS, formInputs } from "@/core/form";
import { decodeShare } from "@/core/share";
import { isLang, num, translator } from "@/i18n";
import { popularCategories } from "@/server/popular";
import { openShare, pick } from "@/server/quote";
import { currentLang, owner } from "@/server/web";
import { categories, feePack } from "@/tariffs";
import { Calculator } from "@/ui/calculator";

type Props = { searchParams: Promise<{ h?: string | string[]; l?: string | string[] }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { h: code, l } = await searchParams;
  // Telegram oldindan ko'rish uchun sahifani cookie'siz ochadi, shuning uchun jo'natuvchining tili havolada keladi.
  const lang = isLang(l) ? l : await currentLang();
  const shared = decodeShare(code);
  const open = shared && openShare(shared, lang);
  if (!open) return {};
  const t = translator(lang);
  const title = `${open.picked.name}. ${t("card.price", { price: t.som(shared.price) })}`;
  return { title, robots: { index: false }, openGraph: { title, description: t("card.note"), images: [{ url: `/api/karta?l=${lang}&h=${String(code)}`, width: 1200, height: 630 }] } };
}

export default async function Home({ searchParams }: Props) {
  const lang = await currentLang();
  const t = translator(lang);
  const user = (await owner())?.user;
  const shared = decodeShare((await searchParams).h);
  const open = shared && openShare(shared, lang);
  const fees = feePack();
  const bot = process.env.BOT_USERNAME;
  // Kutish joyida bo'sh ekran emas, bitta haqiqiy tarif bilan hisoblangan namuna turadi.
  const thermos = pick(11931, lang)!;
  const example = breakdown(formInputs({ ...FORM_DEFAULTS, cost: 58_000, commission: thermos.commission, selfDelivery: false }, fees), 109_000);
  const mine = user && { litres: null, tax: user.tax_regime, ads: user.ads, returns: user.returns, payout: user.payout, other: 0, delivery: null };
  return (
    <div className="wrap home">
      <div className="stack" style={{ gap: 28 }}>
        <header className="hero">
          <h1>{t("calc.title")}</h1>
          <p className="lead">{t("calc.lead")}</p>
        </header>
        <Calculator
          popular={popularCategories(lang)}
          fees={fees}
          defaults={open ? shared.form : mine}
          margin={open ? shared.margin : user?.margin}
          opened={open ? { cat: open.picked, cost: shared.form.cost, price: shared.price } : undefined}
          example={example}
        />
      </div>
      {!user && (
        <>
          <section className="section">
            <h2>{t("home.promise")}</h2>
            <dl className="promise">
              {([1, 2, 3] as const).map((n) => <div key={n}><dt>{t(`home.p${n}`)}</dt><dd>{t(`home.p${n}.text`)}</dd></div>)}
            </dl>
            <div className="row"><Link className="btn" href="/namuna" transitionTypes={["yon"]}>{t("connect.login.demo")}</Link><Link className="btn soft" href="/dokon/ulash" transitionTypes={["yon"]}>{t("shop.demo.connect")}</Link></div>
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
          <section className="section">
            <h2>{t("home.compare")}</h2>
            <table className="compare">
              <thead><tr><td /><th scope="col">{t("home.byhand")}</th><th scope="col">Narxla</th></tr></thead>
              <tbody>
                {(["rate", "costs", "change", "sure"] as const).map((k) => (
                  <tr key={k}><th scope="row">{t(`home.${k}`)}</th><td>{t(`home.${k}.hand`)}</td><td>{k === "rate" ? t("home.rate.us", { n: num(categories().length) }) : t(`home.${k}.us`)}</td></tr>
                ))}
              </tbody>
            </table>
          </section>
          <section className="section">
            <h2>{t("home.faq")}</h2>
            <div>{([1, 2, 3, 4, 5] as const).map((n) => <details key={n}><summary>{t(`faq.${n}`)}</summary><div className="body"><p>{t(`faq.${n}.text`)}</p></div></details>)}</div>
          </section>
        </>
      )}
    </div>
  );
}
