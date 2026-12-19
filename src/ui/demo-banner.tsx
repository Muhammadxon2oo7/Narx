import type { Translator } from "@/i18n";

/** Kompyuterda yon menyuda yozilgan. Telefonda yon menyu yo'q, shuning uchun bitta qisqa qator. */
export const DemoBanner = ({ t }: { t: Translator }) => <p className="demo only-phone">{t("side.demo")}</p>;
