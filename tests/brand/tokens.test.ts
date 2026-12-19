import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contrast, DARK, hex, LIGHT, MOTION, type ColorName } from "@/brand/tokens";

const css = readFileSync("app/globals.css", "utf8");
describe.each([["yorug'", LIGHT], ["qorong'i", DARK]] as const)("ranglar: %s", (_, set) => {
  it("CSS'dagi qiymat jadval bilan bir xil", () => {
    for (const k of Object.keys(set) as ColorName[]) expect(css, k).toContain(`--${k}: ${hex(set[k])};`);
  });
  it("matn har uch fonda 4,5 dan, qoladigan bo'lak varaqda 3 dan yuqori kontrastda", () => {
    for (const ink of ["ink", "ink-2", "ink-3", "ok", "warn", "bad"] as const)
      for (const bg of ["paper", "sheet", "sunk"] as const) expect(contrast(set[ink], set[bg]), `${ink}/${bg}`).toBeGreaterThanOrEqual(4.5);
    for (const tone of ["ok", "warn", "bad"] as const) expect(contrast(set[tone], set[`${tone}-tint`]), tone).toBeGreaterThanOrEqual(4.5);
    expect(contrast(set.rest, set.sheet)).toBeGreaterThanOrEqual(3);
  });
});
it("harakat qiymatlari faqat jadvaldan", () => {
  for (const k of ["press", "quick", "settle", "story"] as const) expect(css).toContain(`--${k}: ${MOTION[k]};`);
  expect(css).toContain(`--ease: ${MOTION.out}; --move: ${MOTION.move};`);
  const rules = css.match(/(?:transition|animation): [^;]+;/g)!.filter((r) => !/none|1ms/.test(r));
  for (const r of rules) expect(r, r).toMatch(/var\(--(press|quick|settle|story)\)|1\.1s|90ms/);
  // Joylashuvni siljitadigan xossa jonlantirilmaydi.
  expect(rules.filter((r) => r.startsWith("transition")).filter((r) => /\b(width|height|top|left|margin|padding|all)\b/.test(r))).toEqual([]);
});
