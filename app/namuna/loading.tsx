import { translator } from "@/i18n";
import { currentLang } from "@/server/web";
import { ListSkeleton } from "@/ui/skeleton";

export default async function Loading() {
  return <ListSkeleton label={translator(await currentLang())("loading")} />;
}
