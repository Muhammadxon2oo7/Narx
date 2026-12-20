import { api } from "./api";
import type { Quote } from "./ready";

interface Look { quote: Quote | null; /** Bazada hozir nechta narx, nechta do'kondan va oxirgisi qachon o'qilgan. */ base: { n: number; m: number; when: string } | null }
const KEEP = 10 * 60_000, AGAIN = 30_000, MOST = 200;
const held = new Map<string, { until: number; value: Promise<unknown> }>();
/** Bir xil savolga hamma kirgan odam uchun bitta so'rov. Javob kelmasa, yarim daqiqadan keyin qayta so'raladi. */
function hold<T>(key: string, ask: () => Promise<T | null>): Promise<T | null> {
  const old = held.get(key), now = Date.now();
  if (old && old.until > now) return old.value as Promise<T | null>;
  if (held.size >= MOST) held.clear();
  const value = ask().catch(() => null).then((x) => { if (x === null) held.set(key, { until: Date.now() + AGAIN, value }); return x; });
  held.set(key, { until: now + KEEP, value });
  return value;
}
const soon = <T>(p: Promise<T | null>) => Promise.race([p, new Promise<null>((r) => setTimeout(r, 4_000, null))]);

/** Bosh sahifa ochilganda qidiruvning birinchi javobi tayyor turadi. Server kechiksa, sahifa javobsiz ochiladi. */
export async function firstLook(title: string): Promise<Look> {
  const [quote, base] = await Promise.all([
    soon(hold(`q:${title.toLowerCase()}`, () => api.quote(title))),
    soon(hold("baza", async () => {
      const on = (await api.sources()).shops.filter((s) => s.offers > 0 && s.read_at !== null);
      return on.length === 0 ? null : { n: on.reduce((n, s) => n + s.offers, 0), m: on.length, when: on.map((s) => s.read_at!).sort().at(-1)! };
    })),
  ]);
  return { quote, base };
}
