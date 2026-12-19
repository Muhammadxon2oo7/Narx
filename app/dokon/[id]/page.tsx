import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { productProps } from "@/server/product-props";
import { currentLang, owner } from "@/server/web";
import { ProductScreen } from "@/ui/product";

type Props = { params: Promise<{ id: string }> };
const find = async ({ params }: Props) => {
  const o = await owner();
  const id = Number((await params).id);
  return { o, p: o && Number.isSafeInteger(id) ? o.repo.product(id) : undefined };
};
export async function generateMetadata(props: Props): Promise<Metadata> {
  return { title: (await find(props)).p?.title };
}
export default async function Item(props: Props) {
  const { o, p } = await find(props);
  if (!o) redirect("/dokon/ulash");
  if (!p) notFound();
  return <ProductScreen key={p.id} {...productProps({ ...o.user, lang: await currentLang() }, p, o.repo.history(p.id), { rivals: o.repo.rivals(p.id), changes: o.repo.changes(20, p.id) }, o.repo.variants(p.id))} demo={false} />;
}
