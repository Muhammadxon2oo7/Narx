import type { Metadata } from "next";
import { breakdown } from "@/core/calc";
import { FORM_DEFAULTS, formInputs } from "@/core/form";
import { decodeShare } from "@/core/share";
import { isLang, translator } from "@/i18n";
import { popularCategories } from "@/server/popular";
import { openShare, pick } from "@/server/quote";
import { currentLang, me } from "@/server/web";
import { feePack } from "@/tariffs";
import { Calculator } from "@/ui/calculator";

type Props = { searchParams: Promise<{ h?: string | string[]; l?: string | string[] }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { h: code, l } = await searchParams;
  // Telegram oldindan ko'rish uchun sahifani cookie'siz ochadi, shuning uchun jo'natuvchining tili havolada keladi.
  const lang = isLang(l) ? l : await currentLang();
  const shared = decodeShare(code);
  const open = shared && openShare(shared, lang);
  const t = translator(lang);
  if (!open) return { title: t("nav.calc"), description: t("calc.lead") };
  const title = `${open.picked.name}. ${t("card.price", { price: t.som(shared.price) })}`;
  return { title, robots: { index: false }, openGraph: { title, description: t("card.note"), images: [{ url: `/api/karta?l=${lang}&h=${String(code)}`, width: 1200, height: 630 }] } };
}

export default async function CalculatorPage({ searchParams }: Props) {
  const lang = await currentLang();
  const t = translator(lang);
  const user = (await me().catch(() => null))?.user;
  const shared = decodeShare((await searchParams).h);
  const open = shared && openShare(shared, lang);
  const fees = feePack();
  // Kutish joyida bo'sh ekran emas, bitta haqiqiy tarif bilan hisoblangan namuna turadi.
  const thermos = pick(11931, lang)!;
  const example = breakdown(formInputs({ ...FORM_DEFAULTS, cost: 58_000, commission: thermos.commission, selfDelivery: false }, fees), 109_000);
  const mine = user && { litres: null, tax: user.tax_regime, ads: user.ads, returns: user.returns, payout: user.payout, other: 0, delivery: null };
  return (
    <div className="wrap stack" style={{ gap: 28 }}>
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
  );
}
