"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Birinchi o'qish tugaguncha sahifani o'zi yangilaydi. */
export function Refresher() {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => router.refresh(), 2_500);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}
