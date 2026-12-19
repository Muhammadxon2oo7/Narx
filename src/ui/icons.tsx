import type { ItemState } from "@/core/portfolio";

const S = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Belgi: chiziq (eng past narx) va uning ustidagi nuqta (sizning narxingiz). */
export const Mark = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3.5 17h17" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
    <circle cx="14.8" cy="8.6" r="3.5" fill="currentColor" />
  </svg>
);
/** Holat rangdan tashqari shakl bilan ham ajraladi: nuqta chiziqning ustida, ustiga tegib yoki ostida. */
export function StateIcon({ state }: { state: ItemState }) {
  const y = { ok: 4.4, attention: 7.2, loss: 13, unknown: 5 }[state];
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      {state === "unknown" ? (
        <path d="M2 10.5h2.2M6.9 10.5h2.2M11.8 10.5H14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      ) : (
        <>
          <path d="M1.8 10h12.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="9.6" cy={y} r="2.3" fill="currentColor" />
        </>
      )}
    </svg>
  );
}
export const CalcIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true" {...S}><rect x="5" y="3.5" width="14" height="17" rx="3" /><path d="M8.5 8h7M8.5 12.5h.01M12 12.5h.01M15.5 12.5h.01M8.5 16.5h.01M12 16.5h3.5" /></svg>;
export const ShopIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true" {...S}><path d="M4.5 10.5V18a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-7.500M3.500 8.500 5.500 4h13l2 4.500a2.800 2.800 0 0 1-5.600 0 2.900 2.900 0 0 1-5.800 0 2.800 2.800 0 0 1-5.600 0Z" /></svg>;
export const BellIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true" {...S}><path d="M6.500 10a5.500 5.500 0 0 1 11 0c0 5 2 6 2 6h-15s2-1 2-6ZM10 19.500a2.200 2.200 0 0 0 4 0" /></svg>;
export const GearIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true" {...S}><path d="M4 7.500h9M17 7.500h3M4 16.500h3M11 16.500h9" /><circle cx="15" cy="7.500" r="2.200" /><circle cx="9" cy="16.500" r="2.200" /></svg>;
/** Bo'sh holat chizmasi: kutayotgan chiziq. */
export const WaitArt = () => (
  <svg viewBox="0 0 168 84" aria-hidden="true">
    <path d="M14 58h140" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    <path d="M22 70l8-12M40 70l8-12M58 70l8-12M76 70l8-12M94 70l8-12M112 70l8-12M130 70l8-12" stroke="currentColor" strokeWidth="1.500" strokeLinecap="round" opacity=".35" />
    <circle cx="104" cy="28" r="11" fill="none" stroke="currentColor" strokeWidth="2.500" strokeDasharray="4 5" />
  </svg>
);
