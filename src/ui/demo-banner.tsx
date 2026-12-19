import Link from "next/link";
import { DEMO_DAY } from "@/demo";
import { dayName, type Translator } from "@/i18n";

/** Bitta qator: ogohlantirish ko'rinadi, lekin ish joyini egallamaydi. */
export const DemoBanner = ({ t }: { t: Translator }) => (
  <div className="demo">
    <p><b>{t("shop.demo")}.</b> <span>{t("shop.demo.text", { day: dayName(t.lang, DEMO_DAY) })}</span></p>
    <Link className="textbtn" href="/dokon/ulash">{t("shop.demo.connect")}</Link>
  </div>
);
