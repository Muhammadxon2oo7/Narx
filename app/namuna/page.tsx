import type { Metadata } from "next";
import { FILTERS } from "@/core/portfolio";
import { demoShop } from "@/demo";
import { translator } from "@/i18n";
import { board, groupCounts, grouped } from "@/server/board";
import { sizeFees, todo } from "@/server/todo";
import { currentLang } from "@/server/web";
import { Board, ShopHead } from "@/ui/board";
import { DemoBanner } from "@/ui/demo-banner";
import { Todo } from "@/ui/todo";

export async function generateMetadata(): Promise<Metadata> {
  return { title: translator(await currentLang())("shop.demo.name") };
}
export default async function Demo({ searchParams }: { searchParams: Promise<{ f?: string | string[] }> }) {
  const lang = await currentLang();
  const t = translator(lang);
  const shop = demoShop(new Date(), lang);
  const view = board(shop.user, shop.products, shop.history, shop.advices);
  const groups = grouped(view);
  const { f } = await searchParams;
  const filter = FILTERS.find((x) => x === f) ?? null;
  return (
    <div className="wrap stack" style={{ gap: 24 }}>
      <DemoBanner t={t} />
      <ShopHead left={view.left30} covered={groups.filter((g) => g.items.some((i) => i.profit !== null && (i.sold30 ?? 0) > 0)).length}><h1>{t("shop.demo.name")}</h1></ShopHead>
      <Todo tasks={todo(view, shop.advices)} fees={sizeFees()} base="/namuna" />
      <Board key={filter} groups={groups} counts={groupCounts(groups)} base="/namuna" initial={filter} />
    </div>
  );
}
