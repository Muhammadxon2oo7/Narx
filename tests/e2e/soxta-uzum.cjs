/**
 * Sinov serveriga dasturdan oldin yuklanadi va tarmoqning eng tagida turadi.
 * Uzum manziliga yetib kelgan har so'rov yozib boriladi, internetga hech narsa chiqmaydi.
 * var/e2e/urinish fayli paydo bo'lsa, shu jarayonning o'zidan yozuvchi so'rovlar yuborib ko'riladi.
 */
const fs = require("node:fs");
const http = require("node:http");
const https = require("node:https");
const http2 = require("node:http2");
const HOST = "api-seller.uzum.uz";
const seen = (entry) => fs.appendFileSync("var/e2e/tarmoq.jsonl", `${JSON.stringify(entry)}\n`);

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const real = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : String(input));
  if (url.hostname !== HOST) return real(input, init);
  seen({ via: "fetch", method: init?.method ?? "GET", path: url.pathname, headers: [...new Headers(init?.headers).keys()] });
  if (url.pathname.endsWith("/v1/shops")) return json([{ id: 7001, name: "Soxta do'kon" }]);
  if (url.pathname.includes("/product/shop/")) return json({ productList: [{ productId: 1, title: "Soxta termos", category: "Термосы", skuList: [{ skuId: 11, skuTitle: "ko'k", price: 120000, purchasePrice: null, commission: 25, archived: false, quantityActive: 3, quantityFbs: 0, skuDimension: { length: 100, width: 100, height: 300 } }] }], totalProductsAmount: 1 });
  return json({ orderItems: [], totalElements: 0 });
};
for (const [name, mod] of [["http", http], ["https", https]]) {
  const was = mod.request;
  mod.request = function (...args) {
    if (JSON.stringify(args.map(String)).includes(HOST) || args.some((a) => a && (a.host ?? a.hostname ?? "").includes?.(HOST))) seen({ via: name, method: "?" });
    return was.apply(this, args);
  };
}
const connect = http2.connect;
http2.connect = function (...args) {
  if (String(args[0]).includes(HOST)) seen({ via: "http2", method: "?" });
  return connect.apply(this, args);
};

const WRITE = `https://${HOST}/api/seller-openapi/v1/product/1/sendPriceData`;
const timer = setInterval(async () => {
  if (!fs.existsSync("var/e2e/urinish")) return;
  clearInterval(timer);
  const tries = {
    fetch: () => globalThis.fetch(WRITE, { method: "POST", body: "{}" }),
    fetchPut: () => globalThis.fetch(new Request(WRITE, { method: "PUT", body: "{}" })),
    override: () => globalThis.fetch(`https://${HOST}/api/seller-openapi/v1/shops`, { headers: { "X-HTTP-Method-Override": "POST" } }),
    https: () => https.request(WRITE, { method: "POST" }).destroy(),
    httpsHost: () => https.request({ hostname: "", host: HOST, method: "POST" }).destroy(),
    clientRequest: () => new http.ClientRequest({ host: HOST, method: "POST" }).destroy(),
    http2: () => http2.connect(`https://${HOST}`).destroy(),
  };
  const out = {};
  for (const [name, run] of Object.entries(tries)) {
    try {
      await run();
      out[name] = "O'TDI";
    } catch (e) {
      out[name] = e.name;
    }
  }
  fs.writeFileSync("var/e2e/urinish.json", JSON.stringify(out));
}, 100);
timer.unref();
