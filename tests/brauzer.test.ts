import { globSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";

// Server Node 22 da ishlaydi, brauzer esa odamniki: ikki yillik telefonda yo'q funksiya sahifani qulatadi.
const NEW = /\b(?:Map|Object)\.groupBy\(|\.(?:toSorted|toReversed|toSpliced|findLast|findLastIndex)\(|Promise\.(?:withResolvers|try)\(|AbortSignal\.(?:any|timeout)\(|structuredClone\(|\(\?<[!=]|\.(?:union|intersection|difference|isSubsetOf)\(/;
it("brauzerga boradigan faylda eski qurilmada yo'q funksiya ishlatilmaydi", () => {
  const files = globSync(["src/**/*.tsx", "src/**/*.ts", "app/**/*.tsx"]).filter((f) => /^\s*["']use client["']/.test(readFileSync(f, "utf8")));
  expect(files.length).toBeGreaterThan(20);
  expect(files.filter((f) => NEW.test(readFileSync(f, "utf8")))).toEqual([]);
});
