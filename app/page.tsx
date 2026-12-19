import Link from "next/link";
import { translator } from "@/i18n";
import { popularCategories } from "@/server/popular";
import { currentLang, owner } from "@/server/web";
import { feePack } from "@/tariffs";
import { Calculator } from "@/ui/calculator";

export default async function Home() {
  const lang = await currentLang();
  const t = translator(lang);
  const user = (await owner())?.user;
  return (
    <div className="wrap stack" style={{ gap: 26 }}>
      <div className="stack tight">
        <h1>{t("calc.title")}</h1>
        <p className="lead">{t("calc.lead")}</p>
      </div>
      <Calculator
        popular={popularCategories(lang)}
        fees={feePack()}
        defaults={user && { litres: null, tax: user.tax_regime, ads: user.ads, returns: user.returns, payout: user.payout, other: 0, delivery: null }}
        margin={user?.margin}
      />
      {!user && (
        <div className="row">
          <Link className="btn soft" href="/namuna">{t("connect.login.demo")}</Link>
        </div>
      )}
    </div>
  );
}
