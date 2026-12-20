import type { Metadata } from "next";
import { num, translator } from "@/i18n";
import { planFor } from "@/core/plans";
import { api } from "@/server/api";
import { currentLang } from "@/server/web";
import { Plans, PlanTable } from "@/ui/plans";

export async function generateMetadata(): Promise<Metadata> {
  const t = translator(await currentLang());
  return { title: t("plan.title"), description: t("plan.lead") };
}
export default async function Tariffs() {
  const t = translator(await currentLang());
  // Server javob bermasa ham narxlar ko'rinadi: faqat shaxsiy maslahati chiqmaydi.
  const mine = await api.planPage().catch(() => null);
  const suits = mine && mine.use.goods > 0 ? planFor(mine.use) : null;
  return (
    <div className="wrap stack page tariffs">
      <header className="stack tight">
        <h1>{t("plan.title")}</h1>
        <p className="lead">{t("plan.lead")}</p>
        {suits && <p>{t("plan.use", { n: num(mine!.use.goods), m: mine!.use.shops, name: t(`plan.${suits}`) })}</p>}
      </header>
      <Plans member={mine !== null} chosen={mine?.chosen ?? null} suits={suits} />
      <section className="section"><h2>{t("plan.compare")}</h2><PlanTable /></section>
      <section className="section"><h2>{t("home.faq")}</h2>
        <div className="faq">{([1, 2, 3, 4] as const).map((n) => <details key={n}><summary>{t(`plan.q${n}`)}</summary><div className="body"><p>{t(`plan.q${n}.text`)}</p></div></details>)}</div>
      </section>
    </div>
  );
}
