import Link from "next/link";
import type { Translator } from "@/i18n";

export const DemoBanner = ({ t }: { t: Translator }) => (
  <div className="banner">
    <p><b>{t("shop.demo")}.</b> <span className="muted">{t("shop.demo.text")}</span></p>
    <Link className="btn soft small" href="/dokon/ulash">{t("shop.demo.connect")}</Link>
  </div>
);
