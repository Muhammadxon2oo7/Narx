"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { dropView, saveView } from "../../app/actions";
import type { SavedView } from "@/db/repo";
import type { MessageKey } from "@/i18n/format";
import { useT } from "./i18n";

export function Views({ views }: { views: SavedView[] }) {
  const t = useT();
  const [pending, start] = useTransition();
  return (
    <section className="saved" aria-label={t("an.views")} aria-busy={pending}>
      <h2>{t("an.views")}</h2>
      <ul>{views.map((v) => <li key={v.id}><Link href={v.path} transitionTypes={["ichkari"]}>{v.name}</Link><button type="button" onClick={() => start(async () => { await dropView(v.id); })}>{t("an.view.drop")}<span className="vh"> {v.name}</span></button></li>)}</ul>
    </section>
  );
}

/** Hozirgi saralash, qidiruv va tanlangan qatorlar bitta nom bilan saqlanadi. */
export function SaveView({ path }: { path: string }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [done, setDone] = useState<MessageKey | null>(null);
  const [pending, start] = useTransition();
  if (!open) return <button type="button" className="btn soft small" onClick={() => { setOpen(true); setDone(null); }}>{t("an.view.save")}{done && <span className="vh" role="status">{t(done)}</span>}</button>;
  return (
    <form className="saveview" onSubmit={(e) => { e.preventDefault(); if (name.trim()) start(async () => { const r = await saveView(name, path); setDone(r.ok ? "an.view.saved" : (r.error ?? "error.save")); if (r.ok) setName(""); }); }}>
      <input className="input" aria-label={t("an.view.name")} placeholder={t("an.view.name")} maxLength={60} value={name} autoFocus onChange={(e) => { setName(e.currentTarget.value); setDone(null); }} onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }} />
      <button type="submit" className="btn small" disabled={pending || !name.trim()}>{t("an.view.ok")}</button>
      <span role="status" className="muted">{done && t(done)}</span>
    </form>
  );
}
