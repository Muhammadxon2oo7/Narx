import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FILTERS } from "@/core/portfolio";
import { momentName, translator } from "@/i18n";
import { api } from "@/server/api";
import { sizeFees } from "@/server/todo";
import { currentLang } from "@/server/web";
import { Board, ShopHead } from "@/ui/board";
import { Refresher } from "@/ui/refresher";
import { Todo } from "@/ui/todo";

export async function generateMetadata(): Promise<Metadata> {
  return { title: translator(await currentLang())("nav.shop") };
}
export default async function Shop({ searchParams }: { searchParams: Promise<{ f?: string | string[] }> }) {
  const data = await api.shopPage();
  if (!data || data.shops.length === 0) redirect("/namuna");
  const { shops, groups, counts, tasks, resting, left30 } = data;
  const t = translator(await currentLang());
  const { f } = await searchParams;
  const filter = FILTERS.find((x) => x === f) ?? null;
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
      {groups.length === 0 ? (
        <section className="sheet wait" aria-live="polite">
          <h1>{t(waiting ? "shop.first" : "shop.empty")}</h1>
          <p>{t(waiting ? "shop.first.text" : "shop.empty.text")}</p>
        </section>
      ) : (
        <>
          <ShopHead left={left30} covered={groups.filter((g) => g.items.some((i) => i.profit !== null && (i.sold30 ?? 0) > 0)).length}>
            <h1>{shops.length === 1 ? shops[0]!.name : t("nav.shop")}</h1>
            {synced && <p className="muted">{t("shop.updated", { when: momentName(t.lang, synced) })}</p>}
          </ShopHead>
          <Todo tasks={tasks} fees={sizeFees()} base="/dokon" />
          <Board key={filter} groups={groups} counts={counts} base="/dokon" initial={filter} />
          {resting > 0 && <p className="muted">{t("shop.rest", { n: resting })}</p>}
          <div className="row">
            <Link className="btn soft small" href="/dokon/tannarx">{t("shop.costs")}</Link>
            <Link className="btn soft small" href="/dokon/raqobatchilar">{t("rcsv.title")}</Link>
            {shops.filter((s) => s.marketplace !== "uzum").map((s) => <Link className="btn soft small" key={s.id} href={`/dokon/ulash?d=${s.id}`}>{t("table.update", { name: s.name })}</Link>)}
            <Link className="btn soft small" href="/dokon/ulash">{t("shop.add")}</Link>
          </div>
        </>
      )}
      {waiting && <Refresher />}
    </div>
  );
}
