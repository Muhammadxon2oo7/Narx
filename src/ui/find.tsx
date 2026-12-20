"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Quote } from "@/server/ready";
import { useT } from "./i18n";
import { Art } from "./icons";
import { askQuote, QuoteView } from "./quote";

type State = { q: string; quote: Quote } | { q: string; error: "find.busy" | "find.fail" } | null;
const EXAMPLES = ["find.ex1", "find.ex2", "find.ex3", "find.ex4"] as const;

/** Bosh sahifadagi qidiruv: nomi yoziladi, yonida bozordagi narxi chiqadi. Skript ishlamasa, shakl o'sha sahifani javobi bilan qayta ochadi. */
export function Find({ initial, asked, head, foot }: { initial: { q: string; quote: Quote } | null; asked: string; head: ReactNode; foot: ReactNode }) {
  const t = useT();
  const [state, setState] = useState<State>(initial);
  const [text, setText] = useState(asked === t("find.ex1") ? "" : asked);
  const [busy, setBusy] = useState<string | null>(null);
  const last = useRef<AbortController | null>(null);
  const box = useRef<HTMLElement>(null);
  const ask = async (raw: string) => {
    const q = raw.trim().slice(0, 120);
    if (q.length < 2) return;
    last.current?.abort();
    const stop = (last.current = new AbortController());
    setBusy(q);
    const got = await askQuote(q, stop.signal).catch(() => null);
    if (stop.signal.aborted) return;
    setBusy(null);
    setState(got === null || got === "busy" ? { q, error: got === "busy" ? "find.busy" : "find.fail" } : { q, quote: got });
    history.replaceState(history.state, "", `/?q=${encodeURIComponent(q)}`);
    // Telefonda javob shaklning ostida: ko'rinmay qolmasin.
    const top = box.current?.getBoundingClientRect().top ?? 0;
    if (top > innerHeight * 0.75) box.current?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  // Sahifa javobsiz ochilgan bo'lsa (server kechikkan), birinchi javobni brauzerning o'zi so'raydi.
  useEffect(() => {
    if (initial || asked.length < 2) return;
    const stop = (last.current = new AbortController());
    askQuote(asked, stop.signal).then((got) => { if (!stop.signal.aborted && got && got !== "busy") setState({ q: asked, quote: got }); }, () => undefined);
    return () => stop.abort();
  }, [initial, asked]);
  const q = busy ?? state?.q ?? asked;
  return (
    <div className="intro">
      <header className="hero">
        {head}
        <form className="seekbox" role="search" action="/" onSubmit={(e) => { e.preventDefault(); void ask(text); }}>
          <label className="vh" htmlFor="qidiruv">{t("find.label")}</label>
          <input id="qidiruv" name="q" className="input" type="search" enterKeyHint="search" autoComplete="off" maxLength={120} placeholder={t("find.hint")} value={text} onChange={(e) => setText(e.currentTarget.value)} />
          <button className="btn" aria-busy={busy !== null}>{t("find.go")}</button>
        </form>
        <div className="chips" role="group" aria-label={t("find.try")}>
          {EXAMPLES.map((k) => <button type="button" className="chip" key={k} aria-pressed={q === t(k)} onClick={() => { setText(t(k)); void ask(t(k)); }}>{t(k)}</button>)}
        </div>
        {foot}
      </header>
      <section className="sheet answerbox" ref={box} aria-label={t("find.side")} aria-live="polite" aria-busy={busy !== null}>
        {!state ? <div className="wait"><Art kind="empty" /><h2>{t("find.wait")}</h2></div>
          : "error" in state ? <div className="stack tight"><h2>{state.q}</h2><p className="err" role="alert">{t(state.error)}</p></div>
          : state.quote.n === 0 ? <div className="stack tight"><h2>{t("find.none")}</h2><p>{t("find.none.text")}</p></div>
          : <QuoteView key={state.q} q={state.q} quote={state.quote} most={4} />}
        <Link className="btn" href={`/dokon/ulash?y=qol${state ? `&nom=${encodeURIComponent(state.q)}` : ""}`} transitionTypes={["yon"]}>{t(state && "quote" in state && state.quote.n > 0 ? "find.add" : "home.start")}</Link>
      </section>
    </div>
  );
}
