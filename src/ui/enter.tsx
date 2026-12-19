"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useT } from "./i18n";
import { Art, Loader } from "./icons";
import { inTelegram, isDark, tell } from "./telegram";

interface Answer { ok: boolean; other?: { from: string; to: string } }
const post = async (url: string, body: unknown): Promise<Answer> => {
  try {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return r.status === 409 ? { ok: false, other: (await r.json()) as Answer["other"] } : { ok: r.ok };
  } catch {
    return { ok: false };
  }
};

/** Boshqa akkauntga jim o'tkazilmaydi: avval ikkala nom ko'rsatiladi. */
function Choose({ from, to, busy, go }: { from?: string; to: string; busy: boolean; go: () => void }) {
  const t = useT();
  return (
    <>
      <h1>{t("enter.who")}</h1>
      <p>{from ? t("enter.other", { from, to }) : t("enter.who.text", { to })}</p>
      <div className="row">
        {from && <Link className="btn" href="/dokon">{t("enter.stay")}</Link>}
        <button type="button" className={from ? "btn soft" : "btn"} disabled={busy} aria-busy={busy} onClick={go}>{t("enter.go", { to })}</button>
      </div>
    </>
  );
}

const nameIn = (initData: string) => {
  try {
    return String((JSON.parse(new URLSearchParams(initData).get("user") ?? "") as { first_name?: unknown }).first_name ?? "").slice(0, 64) || "Telegram";
  } catch {
    return "Telegram";
  }
};

export function TelegramEnter() {
  const t = useT();
  const [step, setStep] = useState<{ at: "busy" } | { at: "failed" } | { at: "choose"; from?: string; to: string }>({ at: "busy" });
  const [busy, setBusy] = useState(false);
  const enter = async (agree: boolean) => {
    const hash = new URLSearchParams(location.hash.slice(1));
    const initData = hash.get("tgWebAppData");
    if (!initData) return setStep({ at: "failed" });
    // Havola Telegram'dan tashqarida ochilgan: kimdir o'zinikini yuborgan bo'lishi mumkin, shuning uchun avval so'raymiz.
    if (!agree && !inTelegram()) return setStep({ at: "choose", to: nameIn(initData) });
    setBusy(true);
    const answer = await post("/api/tg", { initData, dark: isDark(hash.get("tgWebAppThemeParams")), agree });
    setBusy(false);
    const to = new URLSearchParams(location.search).get("to") ?? "";
    if (answer.ok) location.replace(/^\/dokon\/(\d{1,12}|ulash)$/.test(to) ? to : "/dokon");
    else setStep(answer.other ? { at: "choose", ...answer.other } : { at: "failed" });
  };
  useEffect(() => {
    tell("web_app_ready");
    tell("web_app_expand");
    // eslint-disable-next-line react-hooks/exhaustive-deps
    void enter(false);
  }, []);
  return (
    <section className="sheet wait" aria-live="polite">
      {step.at === "choose" ? <Choose from={step.from} to={step.to} busy={busy} go={() => void enter(true)} /> : (
        <>
          {step.at === "failed" ? <Art kind="broken" /> : <Loader label={t("tg.title")} size="56px" />}
          <h1>{t(step.at === "failed" ? "tg.fail" : "tg.title")}</h1>
          <p>{t(step.at === "failed" ? "tg.fail.text" : "tg.text")}</p>
          {step.at === "failed" && <Link className="btn soft" href="/">{t("notfound.home")}</Link>}
        </>
      )}
    </section>
  );
}

/** Havola o'zi ochilganda hech narsa qilmaydi: messenjer ko'rinish olish uchun ochsa, bir martalik belgi sarflanib ketmasin. */
export function LinkEnter() {
  const t = useT();
  const [state, setState] = useState<"ready" | "busy" | "expired">("ready");
  const [other, setOther] = useState<Answer["other"]>();
  const go = async (agree: boolean) => {
    setState("busy");
    const answer = await post("/api/kirish", { token: location.hash.slice(1), agree });
    if (answer.ok) return location.replace("/dokon");
    setOther(answer.other);
    setState(answer.other ? "ready" : "expired");
  };
  return (
    <section className="sheet wait" aria-live="polite">
      {other ? <Choose from={other.from} to={other.to} busy={state === "busy"} go={() => void go(true)} /> : (
        <>
          <Art kind={state === "expired" ? "broken" : "done"} />
          <h1>{t(state === "expired" ? "link.expired" : "link.enter")}</h1>
          <p>{t(state === "expired" ? "link.expired.text" : "link.enter.text")}</p>
          {state !== "expired" && <button type="button" className="btn" aria-busy={state === "busy"} disabled={state === "busy"} onClick={() => void go(false)}>{t("link.enter.button")}</button>}
        </>
      )}
    </section>
  );
}
