/**
 * Telegram ilovasi bilan to'g'ridan-to'g'ri gaplashish. Begona skript yuklanmaydi:
 * rasmiy kutubxona ham ostida shu xabarlarni yuboradi.
 */
interface Host {
  TelegramWebviewProxy?: { postEvent: (name: string, data: string) => void };
  Telegram?: { WebView?: { receiveEvent?: (name: string, data: unknown) => void } };
}
const host = () => window as unknown as Host;
const WEB = "https://web.telegram.org";

/** Sahifa Telegram ichidami. Ramkani faqat web.telegram.org ocha oladi (CSP). */
export const inTelegram = () => typeof window !== "undefined" && (host().TelegramWebviewProxy !== undefined || window.parent !== window);

export function tell(name: string, data: Record<string, unknown> = {}) {
  const proxy = host().TelegramWebviewProxy;
  if (proxy) proxy.postEvent(name, JSON.stringify(data));
  else if (window.parent !== window) window.parent.postMessage(JSON.stringify({ eventType: name, eventData: data }), WEB);
}

/** Telegram'dan kelgan xabarlarni tinglaydi. Qaytgan funksiya tinglashni to'xtatadi. */
export function listen(on: (name: string, data: unknown) => void): () => void {
  const fromWeb = (e: MessageEvent) => {
    if (e.origin !== WEB || typeof e.data !== "string") return;
    try {
      const m = JSON.parse(e.data) as { eventType?: string; eventData?: unknown };
      if (m.eventType) on(m.eventType, m.eventData);
    } catch { /* bizga tegishli emas */ }
  };
  window.addEventListener("message", fromWeb);
  const h = host();
  h.Telegram = { ...h.Telegram, WebView: { ...h.Telegram?.WebView, receiveEvent: on } };
  return () => window.removeEventListener("message", fromWeb);
}

/** Fon rangi qorong'imi. O'qib bo'lmasa undefined: qurilma sozlamasi qoladi. */
export function isDark(theme: string | null): boolean | undefined {
  try {
    const color = (JSON.parse(theme ?? "") as { bg_color?: string }).bg_color;
    if (!color || !/^#[0-9a-f]{6}$/i.test(color)) return undefined;
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)) as [number, number, number];
    return r * 0.299 + g * 0.587 + b * 0.114 < 128;
  } catch {
    return undefined;
  }
}
