import type { Metadata } from "next";
import { translator } from "@/i18n";
import { currentLang } from "@/server/web";
import { Enter } from "@/ui/enter";

export async function generateMetadata(): Promise<Metadata> {
  return { title: translator(await currentLang())("ask.title") };
}
export default function Page() {
  return <div className="wrap"><Enter /></div>;
}
