"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Rule } from "@/core/advice";
import { MAX_FILE } from "@/core/market";
import type { Lang } from "@/db/repo";
import { isLang, type MessageKey } from "@/i18n";
import { api } from "@/server/api";
import type { GoodValues, ItemValues, Outcome as Result, Sent, SettingsPatch, TableLook as Look } from "@/server/back";
import { errorKind, log } from "@/server/log";
import { dropSession, keepSession, rememberLang } from "@/server/web";

export type Outcome = Result;
export type TableLook = Look;
const fail = (error: MessageKey): Outcome => ({ ok: false, error });

/** Server javob bermasa, odam yozganini yo'qotmaydi: xato o'sha joyda chiqadi. Kirmagan bo'lsa, kirish sahifasiga. */
async function run<T extends object>(job: Promise<T | null>, down: T, path: string | null = "/dokon"): Promise<T> {
  let result: T | null;
  try {
    result = await job;
  } catch (e) {
    log("job_failed", { job: "tugma", kind: errorKind(e) });
    return down;
  }
  if (!result) redirect("/dokon/ulash");
  if (path && (!("ok" in result) || result.ok)) revalidatePath(path, "layout");
  return result;
}
/** Kirmagan odam birinchi marta saqlaganda shu brauzer uchun joy ochiladi. Ochib bo'lmasa, sababi qaytadi. */
async function ready(): Promise<Outcome | null> {
  try {
    if (await api.me()) return null;
    const got = await api.begin();
    if (got.state !== "in") return fail("error.busy");
    await keepSession(got.session, got.lang);
    return null;
  } catch (e) {
    log("job_failed", { job: "mehmon", kind: errorKind(e) });
    return fail("error.save");
  }
}
async function sent(form: FormData): Promise<Sent | null> {
  const file = form.get("file");
  if (file instanceof File && file.size > MAX_FILE) return null;
  const fields = Object.fromEntries([...form].filter((x): x is [string, string] => typeof x[1] === "string" && !x[0].startsWith("$")));
  return { fields, file: file instanceof File && file.size > 0 ? Buffer.from(await file.arrayBuffer()).toString("base64") : null };
}

export async function setLang(lang: Lang) {
  if (!isLang(lang)) return;
  await rememberLang(lang);
  await api.setLang(lang).catch(() => null);
  revalidatePath("/", "layout");
}
export async function connectShop(_: Outcome | null, form: FormData): Promise<Outcome> {
  const result = await run(api.connectShop((await sent(form)) ?? { fields: {}, file: null }), fail("connect.unavailable"), "/");
  if (result.ok) redirect("/dokon");
  return result;
}
export const unplugShop = async (id: number) => run(api.unplugShop(id), fail("error.save"), "/");
export const saveSettings = async (values: SettingsPatch) => run(api.saveSettings(values), fail("error.save"), "/");
export const saveItem = async (id: number, values: ItemValues, all = false) => run(api.saveItem(id, values, all), fail("error.save"), "/");

export const addRival = async (productId: number, link: string, price: number) => run(api.addRival(productId, link, price), fail("error.save"));
export const watchOffer = async (productId: number, offerId: number) => run(api.watchOffer(productId, offerId), fail("error.save"));
export const updateRival = async (id: number, price: number) => run(api.updateRival(id, price), fail("error.save"));
export const removeRival = async (id: number) => run(api.removeRival(id), fail("error.save"));
export const trustRival = async (id: number) => run(api.trustRival(id), fail("error.save"));
export const saveRule = async (productId: number, rule: Rule) => run(api.saveRule(productId, rule), fail("error.save"));

export const newDevice = async (): Promise<string | null> => api.newDevice().catch(() => null);
export const dropDevice = async (id: number) => run(api.dropDevice(id), fail("error.save"), "/kengaytma");

export async function importCosts(_: Outcome | null, form: FormData): Promise<Outcome> {
  const body = await sent(form);
  return body ? run(api.importCosts(body), fail("error.save"), "/") : fail("shop.costs.bad");
}
export async function importRivals(_: Outcome | null, form: FormData): Promise<Outcome> {
  const body = await sent(form);
  return body ? run(api.importRivals(body), fail("error.save"), "/") : fail("rcsv.bad");
}
export async function lookTable(form: FormData): Promise<TableLook> {
  const body = await sent(form);
  return body ? run<TableLook>(api.lookTable(body), { error: "error.busy" }, null) : { error: "table.bad" };
}
export async function saveTable(form: FormData): Promise<Outcome> {
  const body = await sent(form);
  if (!body) return fail("table.bad");
  const stop = await ready();
  if (stop) return stop;
  const result = await run(api.saveTable(body), fail("error.save"), "/");
  if (result.ok) redirect("/dokon");
  return result;
}

export async function addGood(values: GoodValues): Promise<Outcome> {
  const stop = await ready();
  if (stop) return stop;
  const result = await run(api.addGood(values), fail("error.save"), "/");
  if (result.ok && result.id) redirect(`/dokon/${result.id}`);
  return result;
}
export const setPrice = async (id: number, price: number) => run(api.setPrice(id, price), fail("error.save"), "/");
export async function dropGood(id: number): Promise<Outcome> {
  const result = await run(api.dropGood(id), fail("error.save"), "/");
  if (result.ok) redirect("/dokon/tovarlar");
  return result;
}
export const keepLink = async (): Promise<string | null> => api.keepLink().catch(() => null);

export async function saveView(name: string, path: string): Promise<Outcome> {
  return run(api.saveView(name, path), fail("error.save"), "/tahlil");
}
export async function dropView(id: number): Promise<Outcome> {
  return run(api.dropView(id), fail("error.save"), "/tahlil");
}
export async function markSeen() {
  await api.markSeen().catch(() => null);
}
export async function pickPlan(id: string): Promise<Outcome> {
  return run(api.pickPlan(id), fail("error.save"), "/sozlamalar");
}
export async function leave() {
  await api.leave().catch(() => null);
  await dropSession();
  redirect("/");
}
/** Server o'chirganini tasdiqlamasa, "o'chirildi" deb ko'rsatmaymiz. */
export async function deleteAccount() {
  await api.deleteAccount();
  await dropSession();
  redirect("/");
}
