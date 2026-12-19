"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { RULES, type Rule } from "@/core/advice";
import { MAX_SOM } from "@/core/money";
import { db } from "@/db";
import type { Lang } from "@/db/repo";
import { isLang, translator, type MessageKey } from "@/i18n";
import { readCosts } from "@/server/csv";
import { seal } from "@/server/crypto";
import { createDevice, removeDevice } from "@/server/devices";
import { allow } from "@/server/limit";
import { readLink, recordRival } from "@/server/watch";
import { logOut, owner, rememberLang, type Owner } from "@/server/web";
import { keyContext, raiseAlerts, syncShop } from "@/sync/shop";
import { category } from "@/tariffs";
import { createUzumReader, UzumError } from "@/uzum/client";

export interface Outcome {
  ok: boolean;
  error?: MessageKey;
  count?: number;
  skipped?: number[];
}
const fail = (error: MessageKey): Outcome => ({ ok: false, error });

/** Odam qo'lda bunchalik tez saqlay olmaydi. */
const calm = (o: Owner) => allow(`do:${o.user.id}`, 120);

async function me(): Promise<Owner> {
  const o = await owner();
  if (!o) redirect("/dokon/ulash");
  return o;
}
/** Egasi raqamni o'zgartirgach holatlar qayta hisoblanadi, lekin xabar yuborilmaydi. */
function settle(o: Owner) {
  for (const shop of o.repo.shops()) raiseAlerts(db(), shop, new Date().toISOString(), true);
  revalidatePath("/", "layout");
}

export async function setLang(lang: Lang) {
  if (!isLang(lang)) return;
  await rememberLang(lang);
  (await owner())?.repo.updateSettings({ lang });
  revalidatePath("/", "layout");
}

export async function connectShop(_: Outcome | null, form: FormData): Promise<Outcome> {
  const o = await me();
  const key = String(form.get("key") ?? "").trim();
  if (!key) return fail("connect.empty");
  if (form.get("agree") !== "on") return fail("connect.agree.need");
  if (key.length > 4_096 || /[^\x21-\x7E]/.test(key)) return fail("connect.bad_key");
  if (!allow(`connect:${o.user.id}`, 5)) return fail("connect.rate_limited");
  let shops;
  try {
    shops = await createUzumReader(key, { maxAttempts: 2 }).shops();
  } catch (e) {
    return fail(`connect.${e instanceof UzumError ? e.kind : "unavailable"}`);
  }
  if (shops.length === 0) return fail("connect.noshops");
  const ids = shops.map((s) => o.repo.saveShop(s.id, s.name.slice(0, 200), seal(key, keyContext(o.user.id, s.id))));
  after(async () => {
    for (const id of ids) {
      const shop = o.repo.shop(id);
      if (shop) await syncShop(db(), shop);
    }
  });
  revalidatePath("/", "layout");
  redirect("/dokon");
}

export async function unplugShop(id: number): Promise<Outcome> {
  const o = await me();
  const gone = Number.isSafeInteger(id) && o.repo.removeShop(id);
  revalidatePath("/", "layout");
  return gone ? { ok: true } : fail("error.save");
}

const Settings = z.object({
  tax_regime: z.enum(["yatt", "self", "company", "unknown"]),
  payout: z.enum(["biweekly", "weekly", "daily", "urgent"]),
  ads: z.int().min(0).max(5_000),
  returns: z.int().min(0).max(5_000),
  margin: z.int().min(100).max(6_000),
  notify: z.union([z.literal(0), z.literal(1)]),
  digest: z.union([z.literal(0), z.literal(1)]),
  quiet_from: z.int().min(0).max(23),
  quiet_to: z.int().min(0).max(23),
}).partial().strict();

export async function saveSettings(values: z.infer<typeof Settings>): Promise<Outcome> {
  const o = await me();
  if (!calm(o)) return fail("error.busy");
  const parsed = Settings.safeParse(values);
  if (!parsed.success) return fail("error.save");
  o.repo.updateSettings(parsed.data);
  settle(o);
  return { ok: true };
}

const day = z.iso.date();
const ItemPatch = z.object({
  cost: z.int().min(1).max(MAX_SOM),
  litres: z.int().min(1).max(10_000).nullable(),
  category_id: z.int().nullable(),
  old_price: z.int().min(1).max(MAX_SOM).nullable(),
  discount_start: day.nullable(),
}).partial().strict();

export async function saveItem(id: number, values: z.infer<typeof ItemPatch>): Promise<Outcome> {
  const o = await me();
  if (!calm(o)) return fail("error.busy");
  const parsed = ItemPatch.safeParse(values);
  if (!Number.isSafeInteger(id) || !parsed.success) return fail("error.save");
  const { cost, ...rest } = parsed.data;
  if (rest.category_id != null && !category(rest.category_id)) return fail("error.save");
  if (!o.repo.describeProduct(id, rest) || (cost !== undefined && !o.repo.setCost(id, cost, "hand"))) return fail("error.save");
  settle(o);
  return { ok: true };
}

const money = z.int().min(1).max(MAX_SOM);

export async function addRival(productId: number, link: string, price: number): Promise<Outcome> {
  const o = await me();
  if (!calm(o)) return fail("error.busy");
  const product = Number.isSafeInteger(productId) ? o.repo.product(productId) : undefined;
  const text = typeof link === "string" ? link.trim().slice(0, 600) : "";
  if (!product || !money.safeParse(price).success) return fail("error.save");
  const found = text ? readLink(text) : null;
  if (text && !found) return fail("rival.badlink");
  if (found?.product === product.external_product) return fail("rival.own");
  const id = o.repo.addRival(productId, {
    external_product: found?.product ?? null, external_sku: found?.sku ?? null, url: found?.url ?? null,
    title: found?.name || translator(o.user.lang)("rival.name"), seller: null, price, in_stock: true, source: "hand",
  });
  if (id === null) return fail("rival.full");
  revalidatePath("/dokon", "layout");
  return { ok: true };
}
export async function updateRival(id: number, price: number): Promise<Outcome> {
  const o = await me();
  if (!calm(o)) return fail("error.busy");
  if (!Number.isSafeInteger(id) || !money.safeParse(price).success || !recordRival(db(), o.user.id, id, { price, in_stock: true, source: "hand" })) return fail("error.save");
  revalidatePath("/dokon", "layout");
  return { ok: true };
}
async function change(id: number, job: (o: Owner) => boolean): Promise<Outcome> {
  const o = await me();
  if (!calm(o)) return fail("error.busy");
  if (!Number.isSafeInteger(id) || !job(o)) return fail("error.save");
  revalidatePath("/dokon", "layout");
  return { ok: true };
}
export const removeRival = async (id: number) => change(id, (o) => o.repo.removeRival(id));
export const trustRival = async (id: number) => change(id, (o) => o.repo.trustRival(id));
export const saveRule = async (productId: number, rule: Rule) => change(productId, (o) => RULES.includes(rule) && o.repo.setRule(productId, rule));

export async function newDevice(): Promise<string | null> {
  const o = await me();
  if (!allow(`device:${o.user.id}`, 5)) return null;
  return createDevice(db(), o.user.id);
}
export async function dropDevice(id: number): Promise<Outcome> {
  const o = await me();
  const gone = Number.isSafeInteger(id) && removeDevice(db(), o.user.id, id);
  revalidatePath("/kengaytma");
  return gone ? { ok: true } : fail("error.save");
}

export async function importCosts(_: Outcome | null, form: FormData): Promise<Outcome> {
  const o = await me();
  if (!calm(o)) return fail("error.busy");
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0 || file.size > 900_000) return fail("shop.costs.bad");
  const rows = readCosts(await file.text());
  if (!rows) return fail("shop.costs.bad");
  const known = new Map(o.repo.products().map((p) => [p.id, p.cost]));
  let count = 0;
  const skipped = [...rows.skipped];
  db().transaction(() => {
    for (const { id, cost } of rows.costs) {
      if (!known.has(id)) skipped.push(id);
      else if (known.get(id) !== cost && o.repo.setCost(id, cost, "file")) count++;
    }
  })();
  settle(o);
  return { ok: true, count, skipped: skipped.slice(0, 10) };
}

export async function markSeen() {
  (await owner())?.repo.markSeen();
}
export async function leave() {
  await logOut();
  redirect("/");
}
export async function deleteAccount() {
  const o = await me();
  o.repo.removeEverything();
  await logOut();
  redirect("/");
}
