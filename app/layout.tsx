import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import Link from "next/link";
import { ViewTransition, type ReactNode } from "react";
import { DARK, hex, LIGHT } from "@/brand/tokens";
import { LANGS, messages, translator } from "@/i18n";
import { appUrl } from "@/server/url";
import { currentLang, me, THEME } from "@/server/web";
import { I18n } from "@/ui/i18n";
import { Met } from "@/ui/met";
import { Mark } from "@/ui/icons";
import { LangSwitch, Search, Side, SignIn, Start, Tabs, TopNav } from "@/ui/nav";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = translator(await currentLang());
  return {
    metadataBase: new URL(appUrl()),
    title: { default: `Narxla. ${t("app.tagline")}`, template: "%s. Narxla" },
    description: t("app.description"),
    openGraph: { title: "Narxla", description: t("app.description"), type: "website", siteName: "Narxla", images: [{ url: `/api/karta?l=${t.lang}`, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image" },
  };
}
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: hex(LIGHT.paper) },
    { media: "(prefers-color-scheme: dark)", color: hex(DARK.paper) },
  ],
};

/**
 * Sekin internetda tugma kodi yuklanmasdan bosilishi mumkin, o'shanda bosish yo'qoladi.
 * Tugma tirilguncha (React unga xossalarini yozguncha) 10 soniya kutib, bosishni bir marta takrorlaydi.
 * Forma tugmalariga tegmaydi: ularni React o'zi ushlab turadi.
 */
const EARLY_TAP = `(function(){var tap=null;function live(b){for(var k in b)if(k.indexOf("__reactProps$")===0)return true;return false}
addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("button");if(!b||live(b)||(b.form&&b.type==="submit"))return;var first=!tap;tap=b;if(!first)return;
var n=0;setTimeout(function wait(){if(!n&&live(tap)){tap=null;return}if(++n>200||!tap.isConnected){tap=null;return}if(live(tap)){var t=tap;tap=null;t.click();return}setTimeout(wait,50)},0)},true)})()`;

/**
 * Kuchsiz qurilmada shaffof xiralik va sahifa almashish harakati kadrni to'xtatib qo'yadi: ular o'chiriladi, ma'lumot o'zgarmaydi.
 * Xotirasi va yadrosi kami darrov, qolgani birinchi aylantirishda o'lchanib aniqlanadi.
 */
const LITE = `(function(){var h=document.documentElement,n=navigator,c=n.connection||{};function on(){h.setAttribute("data-yengil","");try{sessionStorage.setItem("yengil","1")}catch(e){}}
try{if(sessionStorage.getItem("yengil"))return on()}catch(e){}
if(c.saveData||(n.deviceMemory&&(n.deviceMemory<=3||(n.deviceMemory<=4&&n.hardwareConcurrency<=4))))return on();
addEventListener("scroll",function(){var t=[],last=0,end=0;requestAnimationFrame(function f(now){if(!end)end=now+900;else t.push(now-last);last=now;if(now<end)return requestAnimationFrame(f);t.sort(function(a,b){return a-b});if(document.visibilityState==="visible"&&t.length>3&&t[t.length>>1]>30)on()})},{once:true,passive:true})})();`;

export default async function Layout({ children }: { children: ReactNode }) {
  const lang = await currentLang();
  const t = translator(lang);
  // Server javob bermasa ham sahifaning o'zi ochiladi.
  const known = await me().catch(() => undefined);
  const unseen = known?.unseen ?? 0;
  // Server javob bermasa, odam kirgan-kirmagani noma'lum: menyusi almashib ketmasin. Do'koni yo'q odamga namuna ko'rinadi.
  const guest = known === null || known?.shops.length === 0;
  const member = known === undefined || (known !== null && !known.user.guest);
  const shop = known?.shops.length === 1 ? known.shops[0]!.name : t("nav.shop");
  const jar = await cookies();
  const theme = jar.get(THEME)?.value;
  return (
    <html lang={LANGS.find((l) => l.code === lang)!.html} data-theme={theme === "dark" || theme === "light" ? theme : undefined} suppressHydrationWarning>
      <body>
        <script nonce={(await headers()).get("x-nonce") ?? undefined} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: LITE + EARLY_TAP }} />
        <I18n lang={lang} dict={messages(lang)}>
          <a className="skip" href="#asosiy">{t("nav.skip")}</a>
          <header className="top">
            <div className="wrap">
              <Link className="brand" href="/"><Mark live={!jar.has("tanish")} />Narxla</Link>
              <TopNav guest={guest} />
              <span className="push" />
              <Search guest={guest} />
              <Start guest={guest} />
              {!member && <SignIn />}
              <LangSwitch />
            </div>
          </header>
          <div className="frame">
            <Side unseen={unseen} guest={guest} shop={shop} />
            <main id="asosiy" tabIndex={-1}><ViewTransition default={{ yon: "yon", ichkari: "ichkari", orqaga: "orqaga", default: "none" }}>{children}</ViewTransition></main>
          </div>
          <footer className="foot">
            <div className="wrap">
              <span>{t("shop.readonly")}</span>
              <span className="row"><Link href="/tariflar">{t("plan.title")}</Link><Link href="/manbalar">{t("market.more")}</Link><Link href="/hisob">{t("nav.how")}</Link><Link className="only-phone" href="/kalkulyator">{t("nav.calc")}</Link><Link className="only-phone" href="/sozlamalar">{t("nav.settings")}</Link></span>
            </div>
          </footer>
          <Tabs unseen={unseen} guest={guest} />
          <Met />
        </I18n>
      </body>
    </html>
  );
}
