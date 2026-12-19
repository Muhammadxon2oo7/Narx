"use client";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { MODULE_IDS } from "@/analysis/types";
import type { MessageKey } from "@/i18n/format";
import { searchLatin } from "@/i18n/script";
import type { Lookup } from "@/server/lookup";
import { useT } from "./i18n";

interface Entry { kind: "page" | "good" | "view" | "ask"; label: string; note: string | null; href: string; key: string }
const SHOWN = 8;
/** "Чойнак" ham, "choynak" ham bitta yozuvga keladi. */
const plain = (s: string) => searchLatin(s).replace(/[^a-z\d]+/g, " ").trim();

/** Bo'lim, tovar yoki tahlil savoliga nomi bilan o'tish. Klaviatura bilan ishlanadi, shuning uchun harakati yo'q. */
export default function Palette({ pages, demo, onClose }: { pages: { key: MessageKey; href: string }[]; demo: boolean; onClose: () => void }) {
  const t = useT();
  const router = useRouter();
  const box = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [q, setQ] = useState("");
  const [at, setAt] = useState(0);
  const [list, setList] = useState<Lookup | "wait" | "fail">("wait");

  useEffect(() => {
    const d = box.current!;
    if (!d.open) d.showModal();
    const stop = new AbortController();
    fetch(`/api/qidir${demo ? "?n=1" : ""}`, { signal: stop.signal })
      .then((r) => (r.ok ? (r.json() as Promise<Lookup>) : Promise.reject(new Error(String(r.status)))))
      .then(setList, () => { if (!stop.signal.aborted) setList("fail"); });
    return () => stop.abort();
  }, [demo]);

  const all = useMemo(() => {
    const entry = (kind: Entry["kind"], label: string, note: string | null, href: string): Entry => ({ kind, label, note, href, key: ` ${plain(`${label} ${note ?? ""} ${kind === "ask" ? href : ""}`)}` });
    const got = typeof list === "string" ? null : list;
    return [
      ...pages.map((p) => entry("page", t(p.key), null, p.href)),
      ...(got?.goods ?? []).map(([n, title, variant]) => entry("good", title, variant, `${got!.base}/${n}`)),
      ...(got?.views ?? []).map((v) => entry("view", v.name, null, v.path)),
      ...MODULE_IDS.map((m) => entry("ask", t(`an.q.${m}`), null, `/tahlil/${m}`)),
    ];
  }, [list, pages, t]);

  const words = plain(q).split(" ").filter(Boolean);
  // Har so'z topilishi kerak. So'z boshidan mos kelgani oldin turadi.
  const hits = words.length === 0 ? [] : all.filter((e) => words.every((w) => e.key.includes(w)));
  const rank = (e: Entry) => words.filter((w) => e.key.includes(` ${w}`)).length;
  const kinds = (["page", "good", "view", "ask"] as const)
    .map((kind) => ({ kind, rows: (words.length === 0 ? (kind === "good" ? [] : all) : hits).filter((e) => e.kind === kind).sort((a, b) => (words.length === 0 ? 0 : rank(b) - rank(a))).slice(0, words.length === 0 && kind === "ask" ? MODULE_IDS.length : SHOWN) }))
    .filter((g) => g.rows.length > 0);
  const rows = kinds.flatMap((g) => g.rows);
  const now = Math.min(at, Math.max(0, rows.length - 1));
  const go = (e: Entry | undefined) => {
    if (!e) return;
    box.current?.close();
    router.push(e.href);
  };
  const move = (to: number) => {
    const next = (to + rows.length) % rows.length;
    setAt(next);
    document.getElementById(`${id}-${next}`)?.scrollIntoView({ block: "nearest" });
  };
  const wait = list === "wait" && words.length > 0;

  return (
    <dialog ref={box} className="palette" aria-label={t("pal.title")} onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      <div>
        <div className="ask">
          <input
            autoFocus type="text" role="combobox" aria-expanded="true" aria-controls={id} aria-autocomplete="list" aria-activedescendant={rows.length > 0 ? `${id}-${now}` : undefined}
            aria-label={t("pal.title")} placeholder={t("pal.hint")} autoComplete="off" autoCapitalize="none" spellCheck={false} enterKeyHint="go" maxLength={80}
            value={q} onChange={(e) => { setQ(e.target.value); setAt(0); }}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) return;
              if (e.key === "Enter") { e.preventDefault(); go(rows[now]); }
              else if (rows.length > 0 && (e.key === "ArrowDown" || e.key === "ArrowUp")) { e.preventDefault(); move(now + (e.key === "ArrowDown" ? 1 : -1)); }
            }}
          />
          <button type="button" className="textbtn" onClick={() => box.current?.close()}>{t("pal.close")}</button>
        </div>
        <div className="found" id={id} role="listbox" aria-label={t("pal.title")}>
          {kinds.map((g) => (
            <div key={g.kind} role="group" aria-labelledby={`${id}-${g.kind}`}>
              <p id={`${id}-${g.kind}`} role="presentation">{t(`pal.${g.kind}`)}</p>
              {g.rows.map((e) => {
                const i = rows.indexOf(e);
                return <div key={e.kind + e.href} id={`${id}-${i}`} role="option" aria-selected={i === now} onPointerMove={() => { if (i !== now) setAt(i); }} onClick={() => go(e)}><span>{e.label}</span>{e.note && <small>{e.note}</small>}</div>;
              })}
            </div>
          ))}
        </div>
        <p className="muted note" role="status">{list === "fail" ? t("pal.fail") : rows.length === 0 ? (wait ? t("pal.wait") : t("pal.none")) : ""}</p>
      </div>
    </dialog>
  );
}
