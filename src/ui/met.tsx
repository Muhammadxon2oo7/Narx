"use client";
import { useEffect } from "react";
/** Belgining to'liq kirish harakati faqat birinchi ochilishda. */
export function Met() {
  useEffect(() => {
    document.cookie = `tanish=1; path=/; max-age=31536000; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
  }, []);
  return null;
}
