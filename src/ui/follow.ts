"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Yangi tovar birinchi daqiqalarda qidiriladi: natija sahifani yangilamasdan chiqadi. Ko'rinmay turgan sahifa so'ramaydi, besh daqiqadan keyin to'xtaydi. */
export function useFollow(waiting: boolean) {
  const router = useRouter();
  useEffect(() => {
    if (!waiting) return;
    let left = 20;
    const id = setInterval(() => { if (left-- <= 0) clearInterval(id); else if (!document.hidden) router.refresh(); }, 15_000);
    return () => clearInterval(id);
  }, [waiting, router]);
}
