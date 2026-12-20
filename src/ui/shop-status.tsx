import Link from "next/link";
import type { Translator } from "@/i18n";
import type { ShopInfo } from "@/server/back";
import { me } from "@/server/web";
import { KeepBar } from "./keep";
import { Refresher } from "./refresher";

const reading = (shops: ShopInfo[]) => { const all = shops.filter((s) => !s.byHand); return { n: all.filter((s) => s.status !== "new").length, all: all.length }; };
/** Do'konda muammo bo'lsa, qaysi sahifada bo'lsa ham aytiladi. */
export const ShopStatus = async ({ t, shops, empty = false }: { t: Translator; shops: ShopInfo[]; /** Tovarlar hali yo'q: qolgani `EmptyShop` da aytiladi. */ empty?: boolean }) => (
  <>
    {(await me())?.user.guest === 1 && <KeepBar bot={process.env.BOT_USERNAME ?? null} />}
    {shops.filter((s) => s.status !== "ok" && s.status !== "new").map((s) => (
      <div className="banner" key={s.id} role="status">
        <p><b>{s.name}</b><br />{t(`shop.status.${s.status as "bad_key"}`)}</p>
        {s.status === "bad_key" && <Link className="btn small" href="/dokon/ulash?y=kalit">{t("connect.submit")}</Link>}
      </div>
    ))}
    {shops.some((s) => s.status === "new") && (
      <>
        {!empty && <div className="banner" role="status"><p><b>{t("shop.part")}</b><br />{t("shop.part.text", reading(shops))}</p></div>}
        <Refresher />
      </>
    )}
  </>
);
export function EmptyShop({ t, shops }: { t: Translator; shops: ShopInfo[] }) {
  const waiting = shops.some((s) => s.status === "new");
  // Uzum javob bermagan bo'lsa, "tovar yo'q" deyilmaydi: sababi tepada yozilgan.
  const key = waiting ? "shop.first" : shops.every((s) => s.status === "ok") ? "shop.empty" : "shop.unread";
  return <section className="sheet wait" aria-live="polite"><h1>{t(key)}</h1><p>{t(`${key}.text`)}</p></section>;
}
