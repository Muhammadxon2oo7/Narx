"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useT } from "./i18n";

const post = (url: string, body: unknown) =>
  fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.ok, () => false);

interface Bridge { postEvent: (name: string, data: string) => void }
/** Telegram'ga "tayyorman" deymiz. Begona skript yuklanmaydi, bitta xabar yetarli. */
function tellTelegram(name: string) {
  const bridge = (window as { TelegramWebviewProxy?: Bridge }).TelegramWebviewProxy;
  if (bridge) bridge.postEvent(name, "{}");
  else if (window.parent !== window) window.parent.postMessage(JSON.stringify({ eventType: name, eventData: {} }), "https://web.telegram.org");
}
function isDark(theme: string | null): boolean | undefined {
  try {
    const color = (JSON.parse(theme ?? "") as { bg_color?: string }).bg_color;
    if (!color || !/^#[0-9a-f]{6}$/i.test(color)) return undefined;
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)) as [number, number, number];
    return r * 0.299 + g * 0.587 + b * 0.114 < 128;
  } catch {
    return undefined;
  }
}

export function TelegramEnter() {
  const t = useT();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    tellTelegram("web_app_ready");
    tellTelegram("web_app_expand");
    const hash = new URLSearchParams(location.hash.slice(1));
    const initData = hash.get("tgWebAppData");
    const enter = initData ? post("/api/tg", { initData, dark: isDark(hash.get("tgWebAppThemeParams")) }) : Promise.resolve(false);
    const to = new URLSearchParams(location.search).get("to") ?? "";
    void enter.then((ok) => (ok ? location.replace(/^\/dokon\/\d{1,12}$/.test(to) ? to : "/dokon") : setFailed(true)));
  }, []);
  return (
    <section className="sheet wait" aria-live="polite">
      <h1>{t(failed ? "tg.fail" : "tg.title")}</h1>
      <p>{t(failed ? "tg.fail.text" : "tg.text")}</p>
      {failed && <Link className="btn soft" href="/">{t("notfound.home")}</Link>}
    </section>
  );
}

/** Havola o'zi ochilganda hech narsa qilmaydi: messenjer ko'rinish olish uchun ochsa, bir martalik belgi sarflanib ketmasin. */
export function LinkEnter() {
  const t = useT();
  const [state, setState] = useState<"ready" | "busy" | "expired">("ready");
  return (
    <section className="sheet wait" aria-live="polite">
      <h1>{t(state === "expired" ? "link.expired" : "link.enter")}</h1>
      <p>{t(state === "expired" ? "link.expired.text" : "link.enter.text")}</p>
      {state !== "expired" && (
        <button type="button" className="btn" aria-busy={state === "busy"} disabled={state === "busy"} onClick={async () => {
          setState("busy");
          const ok = await post("/api/kirish", { token: location.hash.slice(1) });
          if (ok) location.replace("/dokon");
          else setState("expired");
        }}>{t("link.enter.button")}</button>
      )}
    </section>
  );
}
