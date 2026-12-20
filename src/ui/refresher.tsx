"use client";
import { useRouter } from "next/navigation";
import { useEffect, useTransition } from "react";

/** Birinchi o'qish tugaguncha sahifani o'zi yangilaydi. Keyingisi oldingisi kelgandan keyin so'raladi: sekin tarmoqda so'rovlar bir-birini bekor qilmaydi. */
export function Refresher() {
  const router = useRouter();
  const [pending, start] = useTransition();
  useEffect(() => {
    if (pending) return;
    const timer = setTimeout(() => start(() => router.refresh()), 2_000);
    return () => clearTimeout(timer);
  }, [router, pending]);
  return null;
}
