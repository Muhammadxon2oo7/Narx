"use client";
import { useEffect } from "react";
import { markSeen } from "../../app/actions";

/** Xabarlar ekranda ko'ringach o'qilgan bo'ladi. */
export function Seen() {
  useEffect(() => void markSeen(), []);
  return null;
}
