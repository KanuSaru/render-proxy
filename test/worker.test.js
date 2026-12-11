// Run with: npm test   (Node's built-in test runner, no network)
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import worker, { MOVED, UPSTREAMS } from "../worker.js";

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
