"use client";
import { useState } from "react";
import { GoodsIcon } from "./icons";

/** Tovarning marketdagi rasmi. Manzili yo'q yoki ochilmasa, o'rnida belgi qoladi: joy siljimaydi. */
export function Pic({ src, alt = "", size = "s" }: { src: string | null | undefined; /** Yonida nomi yozilgan bo'lsa, bo'sh qoladi. */ alt?: string; size?: "s" | "m" | "l" }) {
  const [bad, setBad] = useState<string | null>(null);
  const url = src && src !== bad ? (size === "l" ? src : src.replace("t_product_540_", "t_product_240_")) : null;
  return (
    <span className={`pic ${size}`}>
      {/* Rasm marketning o'z serveridan ochiladi. Qaysi sahifada turgani unga aytilmaydi. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url ? <img key={url} src={url} alt={alt} width={540} height={720} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setBad(src!)} /> : <GoodsIcon />}
    </span>
  );
}
