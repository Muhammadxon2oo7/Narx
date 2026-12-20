"use client";
import { useState, useTransition, type ReactNode } from "react";
import { watchOffer, type Outcome } from "../../app/actions";
import { compare, type SignId } from "@/core/factors";
import { factorLine } from "@/i18n/factor";
import { atLeast, momentName, num, times10, type Translator } from "@/i18n/format";
import type { KinOffer, KinView } from "@/server/kin";
import { FactorTable } from "./factors";
import { Fold } from "./fold";
import { useFollow } from "./follow";
import { useT } from "./i18n";
import { shopName } from "@/sources/registry";
import { Pic } from "./pic";

/** Boshqa do'konlar buyurtma, rasm va tur sonini yozmaydi: yozilmagani "yo'q" deb ko'rsatilmaydi. */
const onUzum = (o: KinOffer) => (o.source ?? "uzum") === "uzum";
/** Har do'kondan nechta topilgani va narxi qayerdan qayergacha. Topilmaganlari ham aytiladi: qidirilgani ko'rinib tursin. */
const byShop = (list: KinOffer[]) => [...new Set(list.map((o) => o.source ?? "uzum"))].map((id) => [id, list.filter((o) => (o.source ?? "uzum") === id)] as const).map(([id, l]) => ({ id, n: l.length, low: Math.min(...l.map((o) => o.price)), high: Math.max(...l.map((o) => o.price)) })).sort((a, b) => b.n - a.n);
const shopOf = (o: KinOffer) => o.shop.replace(/, Uzum$/, "");
const show = (t: Translator, id: SignId, n: number | null) =>
  n === null ? t("vs.none") : id === "orders" ? atLeast(n) : id === "rating" ? times10(n) : num(n);

/** Tovar va raqobatchi yonma-yon: rasmi, narxi va xaridor ko'radigan hamma son. Pastdagi ro'yxatdan boshqasi tanlanadi. */
export function Versus({ kin, title, price, productId, demo }: { kin: KinView; title: string; /** Ochiq turgan turining narxi: sahifada boshqa son chiqmasin. */ price: number; productId: number; demo: boolean }) {
  const t = useT();
  const { own, found: f, list } = kin;
  const [pick, setPick] = useState(list[0]!.id);
  const rival = list.find((o) => o.id === pick) ?? list[0]!;
  const rows = compare(own ? { ...own, price } : { price, orders: null, week: null, reviews: null, rating: null, photos: null, kinds: null as unknown as number, out: 0 }, rival).filter((r) => onUzum(rival) || (r.them !== null && r.id !== "kinds"));
  const p = kin.progress, shops = byShop(list), empty = (kin.empty ?? []).map(shopName);
  useFollow(!demo && p != null && p.looked < p.shops);
  const first = f.factors.find((x) => x.id === f.first);
  const words = (who: "you" | "them") => rows.filter((r) => r.who === who && r.id !== "orders" && r.id !== "week").map((r) => t(`vs.w.${r.id as "price"}`)).join(", ");
  const [them, you] = [words("them"), words("you")];
  return (
    <section className="sheet stack versus" aria-labelledby="omillar">
      <div className="stack tight">
        <h2 id="omillar">{t("vs.title")}</h2>
        <p className="muted">{t("vs.lead", { n: num(list.length), m: num(shops.length) })} {f.place !== null && f.known >= 2 && t("fx.lead.place", { n: num(f.place), m: num(f.known + 1) })} {!demo && p && p.looked > 0 && p.looked < p.shops && t("vs.more", { n: num(p.looked), m: num(p.shops) })}</p>
      </div>
      <div className="duel">
        <Side tag={t("vs.you")} name={title} pic={own?.image ?? null} />
        <table className="marks">
          <caption className="vh">{t("vs.title")}</caption>
          <thead><tr><th scope="col">{t("vs.you")}</th><td /><th scope="col">{shopOf(rival)}</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className={r.who === "you" ? "win" : r.who === "them" ? "lose" : ""}>{r.you === null && !own ? "" : show(t, r.id, r.you)}{r.who === "you" && <span className="vh">, {t("vs.better")}</span>}</td>
                <th scope="row">{t(`vs.r.${r.id}`)}</th>
                <td className={r.who === "them" ? "win" : r.who === "you" ? "lose" : ""}>{show(t, r.id, r.them)}{r.who === "them" && <span className="vh">, {t("vs.better")}</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <Side tag={rival.shop} name={rival.title} pic={rival.image} url={rival.url}><Watch key={rival.id} productId={productId} o={rival} demo={demo} /></Side>
      </div>
      {(them || you) && <p className="sayso" role="status">{them && <span>{t("vs.them", { list: them })}</span>} {you && <span>{t("vs.mine", { list: you })}</span>}</p>}
      <div className="stack tight">
        <h3 id="marketlar">{t("vs.from")}</h3>
        <ul className="from" aria-labelledby="marketlar">
          {shops.map((s) => <li key={s.id}><b>{shopName(s.id)}</b><span>{t("pcs", { n: num(s.n) })}</span><span>{s.low === s.high ? num(s.low) : t("map.span", { low: num(s.low), high: num(s.high) })}</span></li>)}
        </ul>
        {empty.length > 0 && <p className="muted">{t("vs.empty", { list: empty.join(", ") })}</p>}
      </div>
      {list.length > 1 && (
        <div className="stack tight">
          <h3 id="boshqalari">{t("vs.others")}</h3>
          <ul className="peers" aria-labelledby="boshqalari">
            {list.map((o) => (
              <li key={o.id}>
                <button type="button" aria-pressed={o.id === rival.id} onClick={() => setPick(o.id)}>
                  <Pic src={o.image} size="m" />
                  <b>{num(o.price)}</b>
                  <small>{shopName(o.source ?? "uzum")}</small>{onUzum(o) && <small>{o.orders ? t("offer.orders", { n: atLeast(o.orders) }) : t("vs.noorders")}</small>}
                  <span className="vh">{shopOf(o)}, {o.title}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {f.leaders > 0 && (
        <>
          {(own || first) && <p className="finding">{first ? <><b>{t(`fx.first.${first.id}`)}</b> {factorLine(t, first)}.{first.id !== "stock" && ` ${t(first.proven ? "fx.proven" : "fx.unproven")}`}</> : t(f.leads ? "fx.leads" : "fx.fine")}</p>}
          <div className="folds"><Fold title={t("vs.all")} value={f.place === null ? "" : t("fx.place", { n: num(f.place), m: num(f.known + 1) })}><div className="stack"><FactorTable kin={kin} /></div></Fold></div>
        </>
      )}
      <p className="muted">{t("vs.note")} {t("offer.when", { when: momentName(t.lang, list.map((o) => o.seen_at).sort().at(-1)!) }).replace(/^./, (c) => c.toUpperCase())}.</p>
    </section>
  );
}

function Side({ tag, name, pic, url, children }: { tag: string; name: string; pic: string | null; url?: string | null; children?: ReactNode }) {
  const t = useT();
  return (
    <div className="side-of">
      <Pic src={pic} size="l" alt={name} />
      <p><b>{tag}</b><span>{name}</span></p>
      {url && <div className="row"><a className="textbtn" href={url} target="_blank" rel="noreferrer noopener">{t("vs.open")}</a>{children}</div>}
    </div>
  );
}

/** Kuzatishga olish: shu raqobatchining narxi har kuni yoziladi va o'zgarsa, xabar keladi. */
function Watch({ productId, o, demo }: { productId: number; o: KinOffer; demo: boolean }) {
  const t = useT();
  const [pending, start] = useTransition();
  const [out, setOut] = useState<Outcome | null>(null);
  if (demo) return null;
  if (o.watched || out?.ok) return <span className="muted" role="status">{t("offer.watched")}</span>;
  return (
    <>
      <button type="button" className="textbtn" disabled={pending} aria-busy={pending} onClick={() => start(async () => setOut(await watchOffer(productId, o.id).catch((): Outcome => ({ ok: false, error: "error.save" }))))}>{t("vs.watch")}</button>
      {out?.error && <span className="err" role="alert">{t(out.error)}</span>}
    </>
  );
}
