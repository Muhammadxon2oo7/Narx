import { CORNER, PIECE } from "@/brand/shape";
import type { ItemState } from "@/core/portfolio";

/** Belgi. `live`: birinchi ochilishda bo'lak joyiga o'tiradi. */
export const Mark = ({ live = false }: { live?: boolean }) => (
  <svg viewBox="0 0 32 32" aria-hidden="true" className={live ? "mark-svg live" : "mark-svg"}>
    <path d={CORNER} fill="currentColor" />
    <rect x={PIECE.x} y={PIECE.y} width={PIECE.size} height={PIECE.size} rx={PIECE.r} fill="var(--rest)" />
  </svg>
);

/** Holat rangdan tashqari shakl bilan ham ajraladi: bo'lak to'la, kichraygan, yo'qolgan yoki hali noma'lum. */
export function StateIcon({ state }: { state: ItemState }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 1.5h10A1.5 1.5 0 0 1 14.5 3v1.7H5.7a1 1 0 0 0-1 1v8.8H3A1.5 1.5 0 0 1 1.5 13V3A1.5 1.5 0 0 1 3 1.5z" fill="currentColor" />
      {state === "ok" && <rect x="6.5" y="6.5" width="8" height="8" rx="1.7" fill="currentColor" />}
      {state === "attention" && <rect x="10.3" y="10.3" width="4.2" height="4.2" rx="1.1" fill="currentColor" />}
      {state === "loss" && <path d="m7.6 7.6 6 6M13.6 7.6l-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />}
      {state === "unknown" && <path d="M7.5 10.5h.01M10.5 10.5h.01M13.5 10.5h.01" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />}
    </svg>
  );
}

const S = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
/* Bo'limlar belgisi ham shu oiladan: burchak va uning ichidagi bo'lak. */
export const CalcIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true" {...S}><path d="M4 20V6a2 2 0 0 1 2-2h14" /><path d="M10 12h5M10 17h9" /><rect x="18" y="10.5" width="3" height="3" rx="1" fill="currentColor" stroke="none" /></svg>;
export const ShopIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true" {...S}><path d="M4 20V6a2 2 0 0 1 2-2h14" /><rect x="9" y="9" width="4.5" height="4.5" rx="1" /><rect x="16.5" y="9" width="4.5" height="4.5" rx="1" /><rect x="9" y="16.5" width="4.5" height="4.5" rx="1" /><rect x="15.5" y="15.5" width="6.5" height="6.5" rx="1.6" fill="currentColor" stroke="none" /></svg>;
export const GoodsIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true" {...S}><path d="M4 20V6a2 2 0 0 1 2-2h14" /><path d="M14 11h7M14 18h7" /><rect x="8.500" y="9" width="3.500" height="3.500" rx="1" fill="currentColor" stroke="none" /><rect x="8.500" y="16" width="3.500" height="3.500" rx="1" fill="currentColor" stroke="none" /></svg>;
export const MarketIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true" {...S}><path d="M4 20V6a2 2 0 0 1 2-2h14" /><path d="M9 11h12M9 18h12" /><circle cx="17.500" cy="11" r="2.200" fill="currentColor" stroke="none" /><circle cx="12" cy="18" r="2.200" fill="currentColor" stroke="none" /></svg>;
export const CopyIcon = () => <svg className="copy-svg" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.500" strokeLinejoin="round"><rect x="5.500" y="5.500" width="8" height="8" rx="2" /><path d="M10.500 5.500V4.500a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h1" /></svg>;
export const AddIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true" {...S}><path d="M4 20V6a2 2 0 0 1 2-2h14" /><path d="M15 10.5v9M10.500 15h9" /></svg>;
export const StatsIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true" {...S}><path d="M4 20V6a2 2 0 0 1 2-2h14" /><path d="M9.500 21v-5M14.500 21v-8M19.500 21V9.500" /></svg>;
export const BellIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true" {...S}><path d="M4 20V6a2 2 0 0 1 2-2h14" /><path d="M9.5 18.5c1.3-1 1.5-2.5 1.5-4.5a4 4 0 0 1 8 0c0 2 .2 3.5 1.5 4.5z" /><path d="M14 21.5h2" /></svg>;
export const GearIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true" {...S}><path d="M4 20V6a2 2 0 0 1 2-2h14" /><path d="M9 11h4M19 11h2M9 18h2M17 18h4" /><rect x="14" y="9" width="4" height="4" rx="1.2" fill="currentColor" stroke="none" /><rect x="12" y="16" width="4" height="4" rx="1.2" fill="currentColor" stroke="none" /></svg>;

export type ArtKind = "empty" | "nothing" | "lost" | "broken" | "done" | "calm";
/** Bo'sh, xato va tayyor holatlar uchun bitta oila. Har biri bo'lakning ahvolini aytadi. */
export function Art({ kind }: { kind: ArtKind }) {
  const frame = "M30 16h74a10 10 0 0 1 10 10v10a3 3 0 0 1-3 3H48a5 5 0 0 0-5 5v63a3 3 0 0 1-3 3H30a10 10 0 0 1-10-10V26a10 10 0 0 1 10-10z";
  const dash = { fill: "none", stroke: "var(--line-2)", strokeWidth: 2.5, strokeDasharray: "5 6", strokeLinecap: "round" } as const;
  return (
    <svg className={`art ${kind}`} viewBox="0 0 168 128" aria-hidden="true">
      {kind === "calm" ? (
        <>
          {[0, 1, 2].map((i) => <g key={i} transform={`translate(${2 + i * 60} 42)`}><path d="M4 0h36a4 4 0 0 1 4 4v6H12a2 2 0 0 0-2 2v32H4a4 4 0 0 1-4-4V4a4 4 0 0 1 4-4z" fill="currentColor" /><rect className="piece" style={{ animationDelay: `${i * 80}ms` }} x="15" y="15" width="29" height="29" rx="5" fill="var(--rest)" /></g>)}
        </>
      ) : (
        <g transform={kind === "broken" ? "translate(12 0)" : "translate(12 2)"}>
          {kind === "broken" ? (
            <>
              <path d="M30 16h28l-6 23h-4a5 5 0 0 0-5 5v63a3 3 0 0 1-3 3H30a10 10 0 0 1-10-10V26a10 10 0 0 1 10-10z" fill="currentColor" />
              <path transform="rotate(9 90 28) translate(6 -3)" d="M68 16h36a10 10 0 0 1 10 10v10a3 3 0 0 1-3 3H62z" fill="currentColor" />
            </>
          ) : <path d={frame} fill="currentColor" />}
          {kind !== "done" && <rect x="55" y="51" width="59" height="59" rx="11" {...dash} />}
          {kind === "done" && <rect className="piece" x="55" y="51" width="59" height="59" rx="11" fill="var(--rest)" />}
          {kind === "broken" && <rect className="piece" transform="rotate(-8 84 84)" x="68" y="70" width="32" height="32" rx="7" fill="var(--rest)" />}
          {kind === "lost" && <rect className="piece" x="124" y="90" width="26" height="26" rx="6" fill="var(--rest)" />}
          {kind === "nothing" && <><circle cx="84" cy="78" r="13" fill="none" stroke="currentColor" strokeWidth="5" /><path d="m94 88 9 9" stroke="currentColor" strokeWidth="5" strokeLinecap="round" /></>}
        </g>
      )}
    </svg>
  );
}

/** Kutish: bo'lak burchakka kelib o'tiradi. O'lchami yozuvga moslashadi. */
export const Loader = ({ label, size = "1.5em" }: { label: string; size?: string }) => (
  <span className="loader" role="status" style={{ fontSize: "inherit", ["--s" as string]: size }}>
    <Mark /><span className="vh">{label}</span>
  </span>
);

/**
 * Belgi ma'lumot sifatida: kvadrat butun narx, yashil bo'lakning yuzi sizga qoladigan ulush.
 * Yuz ulushga teng bo'lishi uchun tomoni ildiz ostidan olinadi.
 */
export function Share({ margin, state }: { margin: number; state: ItemState }) {
  const side = margin > 0 ? Math.sqrt(Math.min(1, margin / 10_000)) : 0;
  return <span className="share" data-state={state} aria-hidden="true"><i style={{ transform: `scale(${side.toFixed(4)})` }} /></span>;
}
export const SearchIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true" {...S}><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.500 4.500" /></svg>;
