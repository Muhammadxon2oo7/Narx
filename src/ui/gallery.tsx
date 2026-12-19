"use client";
import { useState, type ReactNode } from "react";
import type { Breakdown, CostInputs } from "@/core/calc";
import { useT } from "./i18n";
import { Art, BellIcon, CalcIcon, GearIcon, Loader, Mark, Share, ShopIcon, StateIcon, type ArtKind } from "./icons";
import { Choice, CopyButton, MoneyField, Parts, Som, StateTag } from "./parts";
import { PriceLine } from "./price-line";

interface Swatch { name: string; hex: string; oklch: string }
const STATES = ["ok", "attention", "loss", "unknown"] as const;
const ARTS: ArtKind[] = ["empty", "nothing", "lost", "broken", "done", "calm"];

/** Harakatni qayta ko'rish uchun ichidagini yangidan o'rnatadi. */
function Replay({ title, children }: { title: string; children: ReactNode }) {
  const t = useT();
  const [n, setN] = useState(0);
  return (
    <section className="sheet stack">
      <div className="row between"><h3>{title}</h3><button type="button" className="btn soft small" onClick={() => setN(n + 1)}>{t("brand.again")}</button></div>
      <div key={n}>{children}</div>
    </section>
  );
}
const Both = ({ children }: { children: ReactNode }) => (
  <div className="two">{(["light", "dark"] as const).map((m) => <div key={m} data-theme={m}>{children}</div>)}</div>
);

export function Gallery({ inputs, profit, loss, floor, best, light, dark }: { inputs: CostInputs; profit: Breakdown; loss: Breakdown; floor: number; best: number | null; light: Swatch[]; dark: Swatch[] }) {
  const t = useT();
  const [price, setPrice] = useState(profit.price);
  const [sum, setSum] = useState<number | null>(58_000);
  const [pick, setPick] = useState(2_000);
  const [n, setN] = useState(floor);
  return (
    <>
      <section className="section">
        <h2>{t("brand.mark")}</h2>
        <div className="gal">
          {(["belgi", "logo", "logo-kirill", "belgi-bir-rang", "ilova", "avatar"] as const).map((f) => (
            // eslint-disable-next-line @next/next/no-img-element
            <figure key={f} data-theme="light"><img src={`/brend/${f}.svg`} alt={t(`brand.f.${f}`)} style={f === "avatar" ? { borderRadius: "50%" } : undefined} /><figcaption>{t(`brand.f.${f}`)}</figcaption></figure>
          ))}
        </div>
      </section>

      <section className="section">
        <h2>{t("brand.motion")}</h2>
        <p className="lead">{t("brand.motion.text")}</p>
        <div className="duo">
          <Replay title={t("brand.m.open")}><div style={{ width: 96 }}><Mark live /></div></Replay>
          <Replay title={t("brand.m.wait")}><div className="row" style={{ gap: 28 }}><Loader label={t("loading")} size="64px" /><Loader label={t("loading")} size="28px" /><Loader label={t("loading")} size="16px" /></div></Replay>
          <Replay title={t("brand.m.parts")}><Parts b={profit} /></Replay>
          <Replay title={t("brand.m.loss")}><Parts b={loss} /></Replay>
          <section className="sheet stack"><div className="row between"><h3>{t("brand.m.number")}</h3><button type="button" className="btn soft small" onClick={() => setN(n === floor ? profit.price : floor)}>{t("brand.again")}</button></div><Som n={n} className="big" live /></section>
          <section className="sheet stack"><h3>{t("brand.m.share")}</h3><div className="row" style={{ gap: 24, flexWrap: "nowrap" }}><Share margin={1_200} state="attention" /><Share margin={3_500} state="ok" /><Share margin={-500} state="loss" /></div><p className="muted">{t("brand.m.share.text")}</p></section>
        </div>
        <section className="sheet stack"><PriceLine inputs={inputs} floor={floor} suggested={best} value={price} onChange={setPrice} /></section>
      </section>

      <section className="section">
        <h2>{t("brand.states")}</h2>
        <Both>
          <div className="row">{STATES.map((s) => <StateTag key={s} state={s} />)}</div>
          <div className="row" style={{ gap: 20 }}>{STATES.map((s) => <span key={s} style={{ width: 32, lineHeight: 0 }}><StateIcon state={s} /></span>)}{[CalcIcon, ShopIcon, BellIcon, GearIcon].map((I, i) => <span key={i} style={{ width: 28, lineHeight: 0 }}><I /></span>)}</div>
        </Both>
      </section>

      <section className="section">
        <h2>{t("brand.art")}</h2>
        <div className="gal">{ARTS.map((k) => <figure key={k}><Art kind={k} /><figcaption>{t(`brand.a.${k}`)}</figcaption></figure>)}</div>
      </section>

      <section className="section">
        <h2>{t("brand.color")}</h2>
        <p className="lead">{t("brand.color.text")}</p>
        <div className="two">
          {([["light", light], ["dark", dark]] as const).map(([m, list]) => (
            <div key={m} data-theme={m}>
              <div className="gal" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(110px, 1fr))" }}>{list.map((c) => <div key={c.name} className="stack tight"><span className="swatch" style={{ background: c.hex }} /><small>{c.name}<br />{c.hex}<br />{c.oklch}</small></div>)}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <h2>{t("brand.parts")}</h2>
        <Both>
          <MoneyField label={t("calc.cost")} hint={t("calc.cost.hint")} value={sum} onChange={setSum} />
          <Choice legend={t("settings.margin")} value={pick} onChange={setPick} options={[1_000, 2_000, 3_000].map((v) => ({ value: v, label: `${v / 100}%` }))} />
          <div className="row"><button type="button" className="btn small">{t("save")}</button><button type="button" className="btn soft small">{t("cancel")}</button><button type="button" className="btn small" disabled>{t("save")}</button><CopyButton value={price} /></div>
          <div className="verdict ok"><b><StateIcon state="ok" />{t("state.ok")}</b><span>{t("res.suggest.note", { profit: t.som(profit.profit) })}</span></div>
          <div className="verdict loss"><b><StateIcon state="loss" />{t("state.loss")}</b><span>{t("res.atleast.note")}</span></div>
          <span className="bone" style={{ width: "70%", height: 18 }} /><span className="bone" style={{ width: "45%", height: 18 }} />
        </Both>
      </section>
    </>
  );
}
