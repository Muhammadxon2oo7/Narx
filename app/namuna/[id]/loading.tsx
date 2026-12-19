import { translator } from "@/i18n";
import { currentLang } from "@/server/web";
import { ProductSkeleton } from "@/ui/skeleton";

export default async function Loading() {
  return <ProductSkeleton label={translator(await currentLang())("loading")} />;
}
