"use client";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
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
    if (answer.ok) location.replace(/^\/dokon\/(\d{1,12}|ulash|bozor)$/.test(to) ? to : "/dokon");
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

const still = () => () => {};
/** Botdan kelgan havolada belgi bor. Belgisiz ochilsa, kirish shu yerning o'zidan boshlanadi. */
export function Enter() {
  const token = useSyncExternalStore(still, () => location.hash.length > 1, () => null);
  return token === null ? <section className="sheet wait" /> : token ? <LinkEnter /> : <AskEnter />;
}

interface Waiting { code: number; link: string; qr: { path: string; size: number } }
type Asking = { at: "busy" } | { at: "down" } | { at: "expired" } | { at: "full" } | { at: "other"; from: string; to: string } | ({ at: "wait" } & Waiting);
async function asking(body: { start?: boolean; agree?: boolean }): Promise<Asking | "in" | null> {
  try {
    const r = await fetch("/api/kirish/telegram", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (r.status === 202) return { at: "wait", ...((await r.json()) as Waiting) };
    if (r.status === 409) { const b = (await r.json()) as { full?: true; from: string; to: string }; return b.full ? { at: "full" } : { at: "other", from: b.from, to: b.to }; }
    return r.ok ? "in" : r.status === 401 ? { at: "expired" } : null;
  } catch {
    return null;
  }
}
const home = () => (new URLSearchParams(location.search).get("to") === "ulash" ? "/dokon/ulash?y=kalit" : "/dokon");

/** Telegram orqali kirish: odam botda shu yerdagi raqamni tanlaydi, sahifa esa o'zi ochiladi. */
export function AskEnter() {
  const t = useT();
  const [now, setNow] = useState<Asking>({ at: "busy" });
  const [busy, setBusy] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const take = (r: Asking | "in" | null, start = false) => {
    if (r === "in") location.replace(home());
    // Bir marta aloqa uzilsa, kutish davom etadi: odam Telegramda turgan bo'lishi mumkin.
    else if (r) setNow(r);
    else if (start) setNow({ at: "down" });
  };
  const begin = async () => {
    setBusy(true);
    take(await asking({ start: true }), true);
    setBusy(false);
  };
  useEffect(() => {
    let live = true;
    void asking({ start: true }).then((r) => { if (live) take(r, true); });
    return () => { live = false; };
  }, []);
  const waiting = now.at === "wait";
  useEffect(() => {
    if (!waiting) return;
    let live = true, asked = false;
    const look = async () => {
      if (asked || document.hidden) return;
      asked = true;
      const r = await asking({});
      asked = false;
      if (live) take(r);
    };
    const id = setInterval(look, 2_000);
    // Telegramdan qaytgan zahoti, navbatni kutmasdan.
    document.addEventListener("visibilitychange", look);
    return () => { live = false; clearInterval(id); document.removeEventListener("visibilitychange", look); };
  }, [waiting]);
  const ended = now.at === "expired" || now.at === "down" || now.at === "full";
  useEffect(() => { if (ended) title.current?.focus(); }, [ended]);

  if (now.at === "other") return <section className="sheet wait" aria-live="polite"><Choose from={now.from} to={now.to} busy={busy} go={() => { setBusy(true); void asking({ agree: true }).then((r) => { setBusy(false); take(r ?? { at: "down" }); }); }} /></section>;
  if (now.at === "wait" || now.at === "busy") return (
    <section className="sheet login" aria-busy={now.at === "busy"}>
      <div className="stack">
        <h1>{t("ask.title")}</h1>
        <p>{t("ask.text")}</p>
        <p className="asknum"><span>{t("ask.code")}</span><b>{now.at === "wait" ? now.code : "\u00A0"}</b></p>
        {now.at === "wait" ? <a className="btn" href={now.link} target="_blank" rel="noreferrer">{t("ask.go")}</a> : <span className="btn" aria-hidden="true">{t("ask.go")}</span>}
        <p className="muted" role="status">{now.at === "wait" ? t("ask.wait") : ""}</p>
      </div>
      <figure className="askqr">
        {now.at === "wait" ? <svg viewBox={`-2 -2 ${now.qr.size + 4} ${now.qr.size + 4}`} role="img" aria-label={t("ask.qr")} shapeRendering="crispEdges"><path d={now.qr.path} /></svg> : <svg viewBox="0 0 1 1" aria-hidden="true" />}
        <figcaption className="muted">{t("ask.qr")}</figcaption>
      </figure>
    </section>
  );
  return (
    <section className="sheet wait" aria-live="polite">
      <Art kind="broken" />
      <h1 tabIndex={-1} ref={title}>{t(`ask.${now.at}`)}</h1>
      <p>{t(`ask.${now.at}.text`)}</p>
      {now.at === "full" ? <Link className="btn" href="/sozlamalar">{t("nav.settings")}</Link> : <button type="button" className="btn" disabled={busy} aria-busy={busy} onClick={() => void begin()}>{t("ask.again")}</button>}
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
