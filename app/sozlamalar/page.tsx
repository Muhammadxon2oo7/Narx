import type { Metadata } from "next";
import Link from "next/link";
import { momentName, translator } from "@/i18n";
import { accountName, currentLang, me } from "@/server/web";
import { feePack } from "@/tariffs";
import { Account, PrefsForm, Unplug } from "@/ui/forms";

export async function generateMetadata(): Promise<Metadata> {
  return { title: translator(await currentLang())("settings.title") };
}
export default async function SettingsPage() {
  const t = translator(await currentLang());
  const o = await me();
  const shops = o?.shops ?? [];
  return (
    <div className="wrap stack page">
      <h1>{t("settings.title")}</h1>
      {!o ? (
        <section className="sheet stack">
          <h2>{t("connect.login")}</h2><p>{t("connect.login.text")}</p>
          <div className="row"><Link className="btn" href="/kirish">{t("ask.go")}</Link><Link className="btn soft" href="/dokon/ulash">{t("shop.demo.connect")}</Link></div>
        </section>
      ) : (
        <div className="duo">
          <section className="sheet stack" style={{ gap: 20 }}><h2>{t("settings.prefs")}</h2><PrefsForm user={o.user} fees={feePack()} /></section>
          <div className="stack">
            <section className="sheet stack">
              <h2>{t("settings.shops")}</h2>
              {shops.map((s) => (
                <div className="stack tight" key={s.id}>
                  <b>{s.name}</b>
                  {s.name !== t(`market.${s.marketplace}`) && <span className="muted">{t(`market.${s.marketplace}`)}</span>}
                  {s.synced_at && <span className="muted">{t("shop.updated", { when: momentName(t.lang, s.synced_at) })}</span>}
                  <div className="row small">
                    {s.byHand && <Link className="textbtn" href={`/dokon/ulash?d=${s.id}`}>{t("shop.reload")}</Link>}
                    <Unplug id={s.id} name={s.name} />
                  </div>
                </div>
              ))}
              <div><Link className="btn soft small" href="/dokon/ulash">{t("shop.add")}</Link></div>
            </section>
            <section className="sheet stack tight">
              <h2>{t("plan.mine")}</h2>
              <p>{o.user.plan ? t("plan.saved", { name: t(`plan.${o.user.plan}`) }) : t("plan.open")}</p>
              <div><Link className="btn soft small" href="/tariflar">{t("plan.see")}</Link></div>
            </section>
            <section className="sheet stack tight"><b>{o.user.guest ? t("keep.title") : t("account.now", { name: accountName(o.user) })}</b>{o.user.guest === 1 && <p className="muted">{t("keep.text")}</p>}<Account guest={o.user.guest === 1} /></section>
          </div>
        </div>
      )}
    </div>
  );
}
