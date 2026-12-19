// Run with: npm test   (Node's built-in test runner, no network)
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import worker, { MOVED, PREVIEWS, UPSTREAMS, isShell } from "../worker.js";

let sent;
beforeEach(() => {
  sent = null;
  globalThis.fetch = async (req) => {
    sent = req;
    return new Response("ok", { status: 200 });
  };
});

test("forwards to the app's onrender.com address, keeping path and query", async () => {
  await worker.fetch(new Request("https://otp.erickdonado.com/docs?x=1"));
  assert.equal(sent.url, "https://otp-auth-api-ggcf.onrender.com/docs?x=1");
});

test("every subdomain in UPSTREAMS is routed", async () => {
  for (const [host, upstream] of Object.entries(UPSTREAMS)) {
    await worker.fetch(new Request(`https://${host}/`));
    assert.equal(new URL(sent.url).host, upstream);
  }
});

test("unknown hosts get 404 and nothing is forwarded", async () => {
  const res = await worker.fetch(new Request("https://nope.erickdonado.com/"));
  assert.equal(res.status, 404);
  assert.equal(sent, null);
});

test("X-Forwarded-For is the visitor's real IP, not what they sent", async () => {
  await worker.fetch(
    new Request("https://otp.erickdonado.com/", {
      headers: { "CF-Connecting-IP": "203.0.113.7", "X-Forwarded-For": "1.2.3.4" },
    }),
  );
  assert.equal(sent.headers.get("X-Forwarded-For"), "203.0.113.7");
  assert.equal(sent.headers.get("X-Forwarded-Proto"), "https");
  assert.equal(sent.headers.get("X-Forwarded-Host"), "otp.erickdonado.com");
});

test("a spoofed X-Forwarded-For is dropped when Cloudflare gives no IP", async () => {
  await worker.fetch(new Request("https://otp.erickdonado.com/", { headers: { "X-Forwarded-For": "1.2.3.4" } }));
  assert.equal(sent.headers.get("X-Forwarded-For"), null);
});

test("POST bodies, methods and auth headers pass through", async () => {
  await worker.fetch(
    new Request("https://otp.erickdonado.com/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer abc" },
      body: JSON.stringify({ email: "a@example.com" }),
      duplex: "half",
    }),
  );
  assert.equal(sent.method, "POST");
  assert.equal(sent.headers.get("Authorization"), "Bearer abc");
  assert.deepEqual(await sent.json(), { email: "a@example.com" });
});

test("redirects to the onrender.com address are rewritten to the subdomain", async () => {
  globalThis.fetch = async () =>
    new Response(null, { status: 307, headers: { Location: "https://recetas-ia-rwzn.onrender.com/login?next=/" } });
  const res = await worker.fetch(new Request("https://alacena.erickdonado.com/"));
  assert.equal(res.status, 307);
  assert.equal(res.headers.get("Location"), "https://alacena.erickdonado.com/login?next=/");
});

test("relative and outside redirects are left alone", async () => {
  globalThis.fetch = async () => new Response(null, { status: 302, headers: { Location: "https://github.com/" } });
  const res = await worker.fetch(new Request("https://otp.erickdonado.com/"));
  assert.equal(res.headers.get("Location"), "https://github.com/");
});

test("Cloudflare's own CF-* headers are not forwarded", async () => {
  await worker.fetch(
    new Request("https://otp.erickdonado.com/", {
      headers: { "CF-Connecting-IP": "203.0.113.7", "CF-Ray": "abc", "CF-IPCountry": "CO", "CDN-Loop": "cloudflare" },
    }),
  );
  for (const name of ["cf-connecting-ip", "cf-ray", "cf-ipcountry", "cdn-loop"]) {
    assert.equal(sent.headers.get(name), null, name);
  }
  assert.equal(sent.headers.get("X-Forwarded-For"), "203.0.113.7");
});

test("a moved subdomain redirects to its new name, keeping path and query", async () => {
  const res = await worker.fetch(new Request("https://etymon.erickdonado.com/w/%C3%A1rbol?lang=es"));
  assert.equal(res.status, 301);
  assert.equal(res.headers.get("Location"), "https://unearth.erickdonado.com/w/%C3%A1rbol?lang=es");
  assert.equal(sent, null);
  const post = await worker.fetch(new Request("https://etymon.erickdonado.com/api/analyze", { method: "POST", body: "{}" }));
  assert.equal(post.status, 308);
});

test("every moved subdomain points at a routed one", () => {
  for (const target of Object.values(MOVED)) assert.ok(UPSTREAMS[target], target);
});

// A KV namespace in memory, and a ctx that collects waitUntil work.
function fakeKV() {
  const data = new Map();
  let writes = 0;
  return {
    data,
    get writes() { return writes; },
    async getWithMetadata(key) {
      const item = data.get(key);
      return item ? { value: new Response(item.body).body, metadata: item.metadata } : { value: null, metadata: null };
    },
    async put(key, body, { metadata }) { writes++; data.set(key, { body, metadata }); },
  };
}
function fakeCtx() {
  const work = [];
  return { work, waitUntil: (p) => work.push(p), done: () => Promise.all(work) };
}
const sleeping = () =>
  new Response("Render - Application loading", { status: 503, headers: { "x-render-routing": "hibernate-pending-wake", "Retry-After": "5" } });
const page = (opts = {}) => new Request("https://unearth.erickdonado.com/", { headers: { Accept: "text/html" }, ...opts });

test("an awake start page is kept, once per version", async () => {
  const kv = fakeKV(), ctx = fakeCtx();
  globalThis.fetch = async () => new Response("<h1>v1</h1>", { headers: { "Content-Type": "text/html" } });
  const res = await worker.fetch(page(), { SHELLS: kv }, ctx);
  assert.equal(await res.text(), "<h1>v1</h1>"); // the visitor still gets the page
  await ctx.done();
  await worker.fetch(page(), { SHELLS: kv }, ctx);
  await ctx.done();
  assert.equal(kv.writes, 1);
  globalThis.fetch = async () => new Response("<h1>v2</h1>", { headers: { "Content-Type": "text/html" } });
  await worker.fetch(page(), { SHELLS: kv }, ctx);
  await ctx.done();
  assert.equal(kv.writes, 2);
});

test("while the app sleeps, the kept copy is served", async () => {
  const kv = fakeKV(), ctx = fakeCtx();
  globalThis.fetch = async () => new Response("<h1>app</h1>", { headers: { "Content-Type": "text/html" } });
  await worker.fetch(page(), { SHELLS: kv }, ctx);
  await ctx.done();
  globalThis.fetch = async () => sleeping();
  const res = await worker.fetch(page(), { SHELLS: kv }, ctx);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("Content-Type"), "text/html");
  assert.equal(await res.text(), "<h1>app</h1>");
});

test("with no copy, a sleeping app gets a preview of its start page and a notice in the visitor's language", async () => {
  globalThis.fetch = async () => sleeping();
  const res = await worker.fetch(page({ headers: { Accept: "text/html", "Accept-Language": "es-CO,es;q=0.9" } }), { SHELLS: fakeKV() }, fakeCtx());
  assert.equal(res.status, 503);
  assert.equal(res.headers.get("Retry-After"), "5");
  const html = await res.text();
  assert.match(html, /lang="es"/);
  assert.match(html, /Unearth/);
  assert.match(html, /Desentierra el sentido/); // unearth's own Spanish text
  assert.match(html, /Despertando el servidor/);
  assert.match(html, /<input disabled/);
  assert.match(html, /#f4f1de/);
  assert.doesNotMatch(html, /Render/);
  const en = await worker.fetch(new Request("https://otp.erickdonado.com/docs", { headers: { Accept: "text/html" } }));
  const otp = await en.text();
  assert.match(otp, /lang="en"/);
  assert.match(otp, /Sign in with a code/);
  assert.match(otp, /Waking up the server/);
});

test("/es/ addresses get the Spanish waiting page whatever the browser says", async () => {
  globalThis.fetch = async () => sleeping();
  const res = await worker.fetch(new Request("https://unearth.erickdonado.com/es/w/casa", { headers: { Accept: "text/html", "Accept-Language": "en" } }));
  assert.match(await res.text(), /lang="es"/);
});

test("a sleeping app's API answer is passed on untouched", async () => {
  globalThis.fetch = async () => sleeping();
  const res = await worker.fetch(new Request("https://unearth.erickdonado.com/api/analyze", { method: "POST", body: "{}" }));
  assert.equal(res.headers.get("x-render-routing"), "hibernate-pending-wake");
});

test("other pages, errors, cookies and no-store answers are not kept", async () => {
  const kv = fakeKV(), ctx = fakeCtx();
  const cases = [
    ["https://unearth.erickdonado.com/w/casa", new Response("word")],
    ["https://unearth.erickdonado.com/", new Response("oops", { status: 500 })],
    ["https://alacena.erickdonado.com/", new Response("x", { headers: { "Set-Cookie": "a=b" } })],
    ["https://otp.erickdonado.com/", new Response("x", { headers: { "Cache-Control": "no-store" } })],
  ];
  for (const [address, answer] of cases) {
    globalThis.fetch = async () => answer;
    await worker.fetch(new Request(address), { SHELLS: kv }, ctx);
  }
  await worker.fetch(new Request("https://otp.erickdonado.com/", { method: "POST", body: "{}" }), { SHELLS: kv }, ctx);
  await ctx.done();
  assert.equal(kv.writes, 0);
});

test("start pages and their files count as shells; API and word pages don't", () => {
  for (const p of ["/", "/es/", "/es", "/static/app.js", "/favicon.ico"]) assert.ok(isShell(p), p);
  for (const p of ["/api/analyze", "/w/casa", "/health", "/docs"]) assert.ok(!isShell(p), p);
});

test("every routed subdomain has a preview with a title and body", () => {
  for (const host of Object.keys(UPSTREAMS)) {
    const p = PREVIEWS[host]?.("en");
    assert.ok(p?.title && p.body && p.accent, host);
  }
});

test("a kept file is served when Render holds it while waking, and refreshed once it answers", async () => {
  const kv = fakeKV(), ctx = fakeCtx();
  const css = "https://alacena.erickdonado.com/static/styles.css?v=4";
  globalThis.fetch = async () => new Response("body{}", { headers: { "Content-Type": "text/css" } });
  await worker.fetch(new Request(css), { SHELLS: kv }, ctx);
  await ctx.done();
  let wake;
  globalThis.fetch = () => new Promise((resolve) => (wake = resolve)); // held, like Render does
  const res = await worker.fetch(new Request(css), { SHELLS: kv }, ctx);
  assert.equal(res.headers.get("Content-Type"), "text/css");
  assert.equal(res.headers.get("X-Served-From"), "render-proxy copy");
  assert.equal(await res.text(), "body{}");
  wake(new Response("body{color:red}", { headers: { "Content-Type": "text/css" } }));
  await ctx.done();
  await ctx.done(); // the refresh is queued by the first waitUntil
  assert.equal(new TextDecoder().decode(kv.data.get("alacena.erickdonado.com/static/styles.css?v=4").body), "body{color:red}");
});

test("a start page is kept by path alone; files keep their version", async () => {
  const kv = fakeKV(), ctx = fakeCtx();
  globalThis.fetch = async () => new Response("x");
  for (const q of ["", "?fbclid=1", "?fbclid=2"]) await worker.fetch(new Request(`https://unearth.erickdonado.com/${q}`), { SHELLS: kv }, ctx);
  await worker.fetch(new Request("https://unearth.erickdonado.com/static/app.js?v=9"), { SHELLS: kv }, ctx);
  await ctx.done();
  assert.deepEqual([...kv.data.keys()].sort(), ["unearth.erickdonado.com/", "unearth.erickdonado.com/static/app.js?v=9"]);
  assert.equal(kv.writes, 2);
  globalThis.fetch = async () => sleeping();
  const res = await worker.fetch(new Request("https://unearth.erickdonado.com/?fbclid=3", { headers: { Accept: "text/html" } }), { SHELLS: kv }, ctx);
  assert.equal(res.status, 200);
});

test("a failing KV falls back to the waiting page instead of an error", async () => {
  const broken = { getWithMetadata: async () => { throw new Error("KV down"); }, put: async () => { throw new Error("KV down"); } };
  globalThis.fetch = async () => sleeping();
  const res = await worker.fetch(page(), { SHELLS: broken }, fakeCtx());
  assert.equal(res.status, 503);
  assert.match(await res.text(), /Unearth/);
});

test("a kept copy is served when Render can't be reached", async () => {
  const kv = fakeKV(), ctx = fakeCtx();
  globalThis.fetch = async () => new Response("<h1>app</h1>", { headers: { "Content-Type": "text/html" } });
  await worker.fetch(page(), { SHELLS: kv }, ctx);
  await ctx.done();
  globalThis.fetch = async () => { throw new TypeError("network"); };
  const res = await worker.fetch(page(), { SHELLS: kv }, ctx);
  assert.equal(await res.text(), "<h1>app</h1>");
  await ctx.done();
});

test("a start page asked for with a cookie or a token is not kept", async () => {
  const kv = fakeKV(), ctx = fakeCtx();
  globalThis.fetch = async () => new Response("signed-in page");
  await worker.fetch(page({ headers: { Accept: "text/html", Cookie: "session=1" } }), { SHELLS: kv }, ctx);
  await worker.fetch(page({ headers: { Accept: "text/html", Authorization: "Bearer x" } }), { SHELLS: kv }, ctx);
  await ctx.done();
  assert.equal(kv.writes, 0);
});

test("the waiting page's title says it is waking up", async () => {
  globalThis.fetch = async () => sleeping();
  const res = await worker.fetch(new Request("https://alacena.erickdonado.com/", { headers: { Accept: "text/html", "Accept-Language": "es" } }));
  assert.match(await res.text(), /<title>Despertando… · Alacena/);
});
