import type { Metadata } from "next";
import { translator } from "@/i18n";
import { currentLang } from "@/server/web";
import { feePack } from "@/tariffs";
import { Sources } from "@/ui/sources";

export async function generateMetadata(): Promise<Metadata> {
  return { title: translator(await currentLang())("how.title") };
}
export default async function How() {
  const t = translator(await currentLang());
  return (
    <div className="wrap">
      <article className="prose">
        <header className="stack tight"><h1>{t("how.title")}</h1><p className="lead">{t("how.lead")}</p></header>
        {([2, 8, 7, 1, 3, 4, 5, 6] as const).map((n) => (
          <section key={n}><h2>{t(`how.${n}`)}</h2>{n === 1 && <p className="formula">{t("how.formula")}</p>}<p>{t(`how.${n}.text`)}</p></section>
        ))}
        <Sources fees={feePack()} />
      </article>
    </div>
  );
}
