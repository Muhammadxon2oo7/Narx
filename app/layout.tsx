import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import type { ReactNode } from "react";
import { LANGS, messages, translator } from "@/i18n";
import { appUrl } from "@/server/url";
import { currentLang, owner, THEME } from "@/server/web";
import { I18n } from "@/ui/i18n";
import { Mark } from "@/ui/icons";
import { LangSwitch, Nav } from "@/ui/nav";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = translator(await currentLang());
  return {
    metadataBase: new URL(appUrl()),
    title: { default: `Narxla. ${t("app.tagline")}`, template: "%s. Narxla" },
    description: t("app.description"),
    openGraph: { title: "Narxla", description: t("app.description"), type: "website" },
  };
}
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f4f6" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0e11" },
  ],
};

export default async function Layout({ children }: { children: ReactNode }) {
  const lang = await currentLang();
  const t = translator(lang);
  const unseen = (await owner())?.repo.unseen() ?? 0;
  const theme = (await cookies()).get(THEME)?.value;
  return (
    <html lang={LANGS.find((l) => l.code === lang)!.html} data-theme={theme === "dark" || theme === "light" ? theme : undefined}>
      <body>
        <I18n lang={lang} dict={messages(lang)}>
          <a className="skip" href="#asosiy">{t("nav.skip")}</a>
          <header className="top">
            <div className="wrap">
              <Link className="brand" href="/"><Mark />Narxla</Link>
              <Nav kind="nav" unseen={unseen} />
              <span className="push" />
              <LangSwitch />
            </div>
          </header>
          <main id="asosiy" tabIndex={-1}>{children}</main>
          <footer className="foot">
            <div className="wrap">
              <span>{t("shop.readonly")}</span>
              <Link href="/hisob">{t("nav.how")}</Link>
            </div>
          </footer>
          <Nav kind="tabs" unseen={unseen} />
        </I18n>
      </body>
    </html>
  );
}
