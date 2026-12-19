import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FILTERS } from "@/core/portfolio";
import { momentName, translator } from "@/i18n";
import { board, groupCounts, grouped } from "@/server/board";
import { sizeFees, todo } from "@/server/todo";
import { advices } from "@/server/watch";
import { currentLang, owner } from "@/server/web";
import { Board, ShopHead } from "@/ui/board";
import { Refresher } from "@/ui/refresher";
import { Todo } from "@/ui/todo";

export async function generateMetadata(): Promise<Metadata> {
  return { title: translator(await currentLang())("nav.shop") };
}
export default async function Shop({ searchParams }: { searchParams: Promise<{ f?: string | string[] }> }) {
  const o = await owner();
  const shops = o?.repo.shops() ?? [];
  if (!o || shops.length === 0) redirect("/namuna");
  const t = translator(await currentLang());
  const products = o.repo.products();
  const advice = advices(o.repo, o.user, products);
  const view = board(o.user, products, (id) => o.repo.history(id), advice);
  const groups = grouped(view);
  const { f } = await searchParams;
  const filter = FILTERS.find((x) => x === f) ?? null;
  const resting = o.repo.resting();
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
          <ShopHead left={view.left30} covered={groups.filter((g) => g.items.some((i) => i.profit !== null && (i.sold30 ?? 0) > 0)).length}>
            <h1>{shops.length === 1 ? shops[0]!.name : t("nav.shop")}</h1>
            {synced && <p className="muted">{t("shop.updated", { when: momentName(t.lang, synced) })}</p>}
          </ShopHead>
          <Todo tasks={todo(view, advice)} fees={sizeFees()} base="/dokon" />
          <Board key={filter} groups={groups} counts={groupCounts(groups)} base="/dokon" initial={filter} />
          {resting > 0 && <p className="muted">{t("shop.rest", { n: resting })}</p>}
          <div className="row">
            <Link className="btn soft small" href="/dokon/tannarx">{t("shop.costs")}</Link>
            {shops.filter((s) => s.marketplace !== "uzum").map((s) => <Link className="btn soft small" key={s.id} href={`/dokon/ulash?d=${s.id}`}>{t("table.update", { name: s.name })}</Link>)}
            <Link className="btn soft small" href="/dokon/ulash">{t("shop.add")}</Link>
          </div>
        </>
      )}
      {waiting && <Refresher />}
    </div>
  );
}
