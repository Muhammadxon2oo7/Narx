"use client";
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { translator, type Lang, type Messages, type Translator } from "@/i18n/format";

const Ctx = createContext<Translator | null>(null);
export function I18n({ lang, dict, children }: { lang: Lang; dict: Messages; children: ReactNode }) {
  const t = useMemo(() => translator(lang, dict), [lang, dict]);
  return <Ctx.Provider value={t}>{children}</Ctx.Provider>;
}
export function useT(): Translator {
  const t = useContext(Ctx);
  if (!t) throw new Error("I18n yo'q");
  return t;
}
