import type { Metadata } from "next";
import { DARK, hex, LIGHT, type ColorName } from "@/brand/tokens";
import { breakdown, floorPrice } from "@/core/calc";
import { FORM_DEFAULTS, formInputs } from "@/core/form";
import { suggest } from "@/core/scenarios";
import { translator } from "@/i18n";
import { pick } from "@/server/quote";
import { currentLang } from "@/server/web";
import { feePack } from "@/tariffs";
import { Gallery } from "@/ui/gallery";

export async function generateMetadata(): Promise<Metadata> {
  return { title: translator(await currentLang())("nav.brand"), robots: { index: false } };
}

const SHOWN = ["ink", "ink-2", "paper", "sheet", "rest", "ok", "warn", "bad"] as const satisfies ColorName[];
export default async function Brand() {
  const t = translator(await currentLang());
  const inputs = formInputs({ ...FORM_DEFAULTS, cost: 58_000, commission: pick(11931, t.lang)!.commission, selfDelivery: false }, feePack());
  const floor = floorPrice(inputs);
  const swatch = (set: Record<ColorName, readonly [number, number, number]>) => SHOWN.map((k) => ({ name: t(`brand.c.${k}`), hex: hex(set[k]), oklch: set[k].join(" ") }));
  return (
    <div className="wrap stack" style={{ gap: 40 }}>
      <header className="hero"><h1>{t("brand.title")}</h1><p className="lead">{t("brand.lead")}</p></header>
      <Gallery inputs={inputs} profit={breakdown(inputs, 109_000)} loss={breakdown(inputs, 79_000)} floor={floor.ok ? floor.price : 0} best={suggest(inputs, 2_000)?.price ?? null} light={swatch(LIGHT)} dark={swatch(DARK)} />
    </div>
  );
}
