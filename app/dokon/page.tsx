import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { momentName, translator } from "@/i18n";
import { board } from "@/server/board";
import { advices } from "@/server/watch";
import { currentLang, owner } from "@/server/web";
import { Board, ShopHead } from "@/ui/board";
import { CostFile } from "@/ui/forms";
import { Refresher } from "@/ui/refresher";

export async function generateMetadata(): Promise<Metadata> {
  return { title: translator(await currentLang())("nav.shop") };
}
export default async function Shop() {
  const o = await owner();
  const shops = o?.repo.shops() ?? [];
  if (!o || shops.length === 0) redirect("/namuna");
  const t = translator(await currentLang());
  const products = o.repo.products();
  const view = board(o.user, products, (id) => o.repo.history(id, 30), advices(o.repo, o.user, products));
  const synced = shops.map((s) => s.synced_at).filter((x) => x !== null).sort()[0];
  const waiting = shops.some((s) => s.status === "new");
  return (
    <div className="wrap stack" style={{ gap: 24 }}>
      {shops.map((s) =>
        s.status === "ok" || s.status === "new" ? null : (
          <div className="banner" key={s.id} role="status">
            <p><b>{s.name}</b><br />{t(`shop.status.${s.status}`)}</p>
            {s.status === "bad_key" && <Link className="btn small" href="/dokon/ulash">{t("connect.submit")}</Link>}
          </div>
        ),
      )}
      {view.items.length === 0 ? (
        <section className="sheet wait" aria-live="polite">
          <h1>{t(waiting ? "shop.first" : "shop.empty")}</h1>
          <p>{t(waiting ? "shop.first.text" : "shop.empty.text")}</p>
        </section>
      ) : (
        <>
          <ShopHead view={view}>
            <h1>{shops.length === 1 ? shops[0]!.name : t("nav.shop")}</h1>
            {synced && <p className="muted">{t("shop.updated", { when: momentName(t.lang, synced) })}</p>}
          </ShopHead>
          <Board view={view} base="/dokon" />
          <section className="sheet stack">
            <div className="row between"><h2>{t("shop.costs")}</h2><a className="btn soft small" href="/api/jadval" download>{t("shop.export")}</a></div>
            <CostFile />
          </section>
        </>
      )}
      {waiting && <Refresher />}
    </div>
  );
}
