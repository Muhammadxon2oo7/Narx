import Link from "next/link";
import type { Translator } from "@/i18n";

export const DemoBanner = ({ t }: { t: Translator }) => (
  <div className="banner">
    <p><b>{t("shop.demo")}</b><br /><span className="muted">{t("shop.demo.text")}</span></p>
    <Link className="btn small" href="/dokon/ulash">{t("shop.demo.connect")}</Link>
  </div>
);
