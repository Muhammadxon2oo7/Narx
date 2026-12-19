/** Kichik chiziq: yo'nalishni ko'rsatadi. Soni yonida yozilgan, shuning uchun ekran o'quvchidan yashirilgan. `wide`: noldan emas, o'z oralig'idan boshlanadi. */
export function Spark({ values, tone = "", wide = false }: { values: number[]; tone?: "" | "yours"; wide?: boolean }) {
  if (values.length < 2) return null;
  const low = wide ? Math.min(...values) : 0, top = Math.max(...values, low + (wide ? 0.5 : 1));
  const at = (v: number, i: number) => `${((i / (values.length - 1)) * 100).toFixed(1)} ${(26 - ((Math.max(low, v) - low) / (top - low)) * 22).toFixed(1)}`;
  const line = values.map(at).join("L");
  return (
    <svg className={`spark ${tone} ${wide ? "wide" : ""}`} viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true">
      <path className="under" d={`M0 28L${line}L100 28Z`} />
      <path className="over" d={`M${line}`} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
