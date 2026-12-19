import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { api } from "@/server/api";
import { ProductScreen } from "@/ui/product";

type Props = { params: Promise<{ id: string }> };
/** Sarlavha ham, sahifa ham bitta so'rovdan oladi. */
const find = cache((id: number) => api.itemPage(id));
export async function generateMetadata(props: Props): Promise<Metadata> {
  return { title: (await find(Number((await props.params).id)))?.item?.view.title };
}
export default async function Item(props: Props) {
  const found = await find(Number((await props.params).id));
  if (!found) redirect("/dokon/ulash");
  if (!found.item) notFound();
  return <div className="wrap page stack"><ProductScreen key={found.item.view.id} {...found.item} offers={found.offers} kin={found.kin} demo={false} /></div>;
}
