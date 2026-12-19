import Link from "next/link";
import type { Translator } from "@/i18n";
import type { ShopInfo } from "@/server/back";
import { me } from "@/server/web";
import { KeepBar } from "./keep";
import { Refresher } from "./refresher";

/** Do'konda muammo bo'lsa, qaysi sahifada bo'lsa ham aytiladi. */
export const ShopStatus = async ({ t, shops }: { t: Translator; shops: ShopInfo[] }) => (
  <>
    {(await me())?.user.guest === 1 && <KeepBar bot={process.env.BOT_USERNAME ?? null} />}
    {shops.filter((s) => s.status !== "ok" && s.status !== "new").map((s) => (
      <div className="banner" key={s.id} role="status">
        <p><b>{s.name}</b><br />{t(`shop.status.${s.status as "bad_key"}`)}</p>
        {s.status === "bad_key" && <Link className="btn small" href="/dokon/ulash?y=kalit">{t("connect.submit")}</Link>}
      </div>
    ))}
    {shops.some((s) => s.status === "new") && <Refresher />}
  </>
);
export function EmptyShop({ t, shops }: { t: Translator; shops: ShopInfo[] }) {
  const waiting = shops.some((s) => s.status === "new");
  return <section className="sheet wait" aria-live="polite"><h1>{t(waiting ? "shop.first" : "shop.empty")}</h1><p>{t(waiting ? "shop.first.text" : "shop.empty.text")}</p></section>;
}
