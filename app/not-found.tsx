import Link from "next/link";
import { translator } from "@/i18n";
import { Art } from "@/ui/icons";
import { currentLang } from "@/server/web";

export default async function NotFound() {
  const t = translator(await currentLang());
  return (
    <div className="wrap"><section className="sheet wait"><Art kind="lost" /><h1>{t("notfound.title")}</h1><p>{t("notfound.text")}</p><Link className="btn soft" href="/">{t("notfound.home")}</Link></section></div>
  );
}
