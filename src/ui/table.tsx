"use client";
import { useState } from "react";
import { useT } from "./i18n";
import type { MessageKey } from "@/i18n/format";

export interface Column<K extends string> { key: K; label: MessageKey; /** Raqamli ustun o'ngga tekislanadi. */ n?: true; /** Birinchi bosishda qaysi tomonga. */ first?: "up" | "down" }
export interface Order<K extends string> { key: K; up: boolean }

/** null doim oxirida turadi: noma'lum narsa eng katta ham, eng kichik ham emas. */
export function sorted<T, K extends string>(list: T[], order: Order<K> | null, value: (x: T, key: K) => string | number | null): T[] {
  if (!order) return list;
  const sign = order.up ? 1 : -1;
  return list.map((x) => ({ x, v: value(x, order.key) })).sort((a, b) => {
    if (a.v === null || b.v === null) return a.v === b.v ? 0 : a.v === null ? 1 : -1;
    return sign * (typeof a.v === "string" ? a.v.localeCompare(String(b.v)) : a.v - Number(b.v));
  }).map(({ x }) => x);
}

export function useOrder<K extends string>(columns: Column<K>[]) {
  const [order, setOrder] = useState<Order<K> | null>(null);
  const first = (key: K) => columns.find((c) => c.key === key)?.first === "up";
  // Uchinchi bosishda boshlang'ich tartib qaytadi.
  const pick = (key: K) => setOrder((o) => (o?.key !== key ? { key, up: first(key) } : o.up === first(key) ? { key, up: !o.up } : null));
  return { order, pick, setOrder };
}

export function Head<K extends string>({ columns, order, pick }: { columns: Column<K>[]; order: Order<K> | null; pick: (key: K) => void }) {
  const t = useT();
  return (
    <thead role="rowgroup">
      <tr role="row">
        {columns.map((c) => (
          <th key={c.key} role="columnheader" scope="col" className={c.n ? "n" : ""} aria-sort={order?.key !== c.key ? undefined : order.up ? "ascending" : "descending"}>
            <button type="button" onClick={() => pick(c.key)}>{t(c.label)}<i aria-hidden="true" data-on={order?.key === c.key ? (order.up ? "up" : "down") : undefined} /></button>
          </th>
        ))}
      </tr>
    </thead>
  );
}

/** Telefonda ustun sarlavhasi yo'q, saralash shu ro'yxatdan. */
export function SortSelect<K extends string>({ columns, order, setOrder }: { columns: Column<K>[]; order: Order<K> | null; setOrder: (o: Order<K> | null) => void }) {
  const t = useT();
  return (
    <label className="sortby"><span className="vh">{t("sort.by")}</span>
      <select className="input" value={order?.key ?? ""} onChange={(e) => { const c = columns.find((x) => x.key === e.currentTarget.value); setOrder(c ? { key: c.key, up: c.first === "up" } : null); }}>
        <option value="">{t("sort.default")}</option>
        {columns.map((c) => <option key={c.key} value={c.key}>{t(c.label)}</option>)}
      </select>
    </label>
  );
}
