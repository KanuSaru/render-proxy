/**
 * Serves apps hosted on Render from erickdonado.com subdomains.
 *
 * Render's free workspace allows only two custom domains. This Worker answers
 * on any number of subdomains and forwards each request to the app's
 * .onrender.com address, so Render never needs a custom domain.
 *
 * To add an app: put its subdomain in UPSTREAMS and in wrangler.toml's routes.
 * To rename one: move it in UPSTREAMS and send the old subdomain to the new one
 * in MOVED (keep both in wrangler.toml's routes), and give it a PREVIEWS entry.
 *
 * Render's free plan puts an app to sleep after 15 minutes idle, and a browser
 * that opens it then gets Render's own "Application loading" page. Instead,
 * the Worker shows the last copy it kept of the page (SHELLS, a KV namespace)
 * while the app wakes, or, with no copy, a still preview of the app's start page.
 */

export const UPSTREAMS = {
  "otp.erickdonado.com": "otp-auth-api-ggcf.onrender.com",
  "alacena.erickdonado.com": "recetas-ia-rwzn.onrender.com",
  "unearth.erickdonado.com": "etymon-dpsu.onrender.com",
};

// While an app wakes, a still preview of its start page (same layout, fonts and colors, from each
// app's own HTML and CSS), with its fields off. Update it when an app's start page changes a lot.
// lang: the visitor's language, for unearth's own text (alacena and otp are English-only).
export const PREVIEWS = {
  "otp.erickdonado.com": () => ({
    lang: "en",
    title: "Sign in with a code",
    accent: "#1F6F5C",
    css: `
@font-face { font-family: "Schibsted Grotesk"; font-weight: 400 800; font-display: swap; src: url("/static/fonts/schibsted-grotesk-latin.woff2") format("woff2"); }
@font-face { font-family: "JetBrains Mono"; font-weight: 400 600; font-display: swap; src: url("/static/fonts/jetbrains-mono-latin.woff2") format("woff2"); }
body { background: #EEF3F1; color: #13261F; font: 400 16px/1.55 "Schibsted Grotesk", system-ui, sans-serif; }
.page { max-width: 1080px; margin: 0 auto; padding: 40px 16px 56px; display: grid; gap: 24px; grid-template-columns: minmax(0, 1fr) minmax(0, 360px); align-items: start; }
.brand { grid-column: 1 / -1; display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 14px; }
.brand h1 { margin: 0; font-size: clamp(28px, 4vw, 40px); line-height: 1.1; font-weight: 800; letter-spacing: -0.02em; }
.brand p { margin: 0; color: #5B6F67; }
.card { background: #fff; border: 1px solid #D3DFDA; border-radius: 18px; padding: clamp(20px, 4vw, 36px); }
.steps { display: grid; grid-template-columns: repeat(3, 1fr); margin: 0 0 28px; padding: 0; list-style: none; font-size: 15px; color: #5B6F67; }
.steps li { display: flex; align-items: center; gap: 8px; }
.steps b { display: grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; border: 1.5px solid #D3DFDA; font-size: 13px; }
.steps li:first-child { color: #13261F; }
.steps li:first-child b { background: #1F6F5C; border-color: #1F6F5C; color: #fff; }
.tabs { display: inline-flex; background: #EEF3F1; border-radius: 12px; padding: 4px; margin-bottom: 24px; }
.tabs span { padding: 8px 16px; border-radius: 9px; font-weight: 600; color: #5B6F67; }
.tabs span:first-child { background: #fff; color: #13261F; box-shadow: 0 1px 0 #D3DFDA; }
form { display: grid; gap: 16px; max-width: 420px; }
label { display: grid; gap: 6px; font-weight: 600; font-size: 15px; }
input { font: inherit; padding: 11px 14px; border: 1.5px solid #D3DFDA; border-radius: 10px; background: #fff; width: 100%; }
button { font: inherit; padding: 12px 20px; border-radius: 10px; border: 1.5px solid #1F6F5C; background: #1F6F5C; color: #fff; font-weight: 700; justify-self: start; }
.log { background: #13261F; color: #EEF3F1; border-radius: 18px; padding: 20px; }
.log h3 { margin: 0 0 6px; font-size: 17px; }
.log p { margin: 0 0 16px; font-size: 13.5px; color: #a9bab3; }
.log code { display: block; border-left: 3px solid #3c5249; padding: 4px 10px; font: 13.5px "JetBrains Mono", ui-monospace, monospace; color: #a9bab3; }
.foot { grid-column: 1; margin: -8px 0 0; font-size: 15px; color: #5B6F67; }
.foot u { color: #1F6F5C; }
@media (max-width: 760px) { .page { grid-template-columns: 1fr; } }`,
    body: `
<div class="page">
  <header class="brand"><h1>Sign in with a code</h1><p>Your password plus a 6-digit code sent to your email.</p></header>
  <main class="card">
    <ol class="steps"><li><b>1</b>Your details</li><li><b>2</b>Code</li><li><b>3</b>Session</li></ol>
    <div class="tabs"><span>Sign in</span><span>Create account</span></div>
    <form><label>Email <input type="email" disabled></label><label>Password <input type="password" disabled></label><button disabled>Send me the code</button></form>
  </main>
  <aside class="log"><h3>API requests</h3><p>Every action on the page and the server's response. Open an entry to see the JSON (passwords hidden).</p><code>No requests yet.</code></aside>
  <p class="foot">Rather try the endpoints by hand? <u>Open the interactive docs</u>.</p>
</div>`,
  }),

  "alacena.erickdonado.com": () => ({
    lang: "en",
    title: "Alacena · AI recipes from your pantry",
    accent: "#2f6b4f",
    head: `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,500;12..96,600;12..96,700;12..96,800&display=swap">`,
    css: `
body { display: flex; flex-direction: column; background: #fff; color: #1c2a22; font: 16px/1.5 "Bricolage Grotesque", system-ui, sans-serif; }
.topbar { display: flex; align-items: center; gap: 10px; padding: 14px 32px; border-bottom: 1px solid #d6e0d3; font-weight: 800; font-size: 1.4rem; color: #2f6b4f; letter-spacing: -0.03em; }
.topbar img { border-radius: 8px; }
.auth { flex: 1; width: 100%; max-width: 1100px; margin: 0 auto; padding: 72px 32px; display: grid; grid-template-columns: 1.2fr .8fr; gap: 64px; align-items: center; }
h1 { font-size: clamp(2.4rem, 6vw, 4.2rem); font-weight: 800; line-height: 1.1; letter-spacing: -0.02em; margin: 0 0 18px; }
.lead { font-size: 1.15rem; color: #5b6b61; max-width: 34ch; margin: 0 0 28px; }
.example { background: #eef3ec; border-radius: 16px; padding: 22px; max-width: 460px; }
.chips { display: flex; flex-wrap: wrap; gap: 8px; }
.chip { display: inline-flex; gap: 6px; padding: 6px 12px; background: #fff; border: 1px solid #d6e0d3; border-radius: 999px; font-weight: 500; }
.chip b { color: #2f6b4f; }
.result { margin: 14px 0 0; font-weight: 700; font-size: 1.1rem; }
.result::before { content: "↳ "; color: #2f6b4f; }
.box { border: 1px solid #d6e0d3; border-radius: 16px; padding: 28px; }
.tabs { display: flex; gap: 22px; margin-bottom: 22px; border-bottom: 1px solid #d6e0d3; }
.tabs span { font-weight: 700; padding: 0 0 10px; color: #5b6b61; border-bottom: 3px solid transparent; margin-bottom: -1px; }
.tabs span:first-child { color: #1c2a22; border-bottom-color: #f4b942; }
form { display: flex; flex-direction: column; gap: 14px; }
label { display: grid; gap: 6px; font-weight: 600; font-size: .95rem; }
input { font: inherit; padding: 0 12px; height: 44px; border: 1px solid #d6e0d3; border-radius: 8px; background: #fff; width: 100%; }
button { font: inherit; font-weight: 700; border: 1px solid #2f6b4f; background: #2f6b4f; color: #fff; border-radius: 8px; padding: 10px 18px; }
footer { padding: 14px 32px; border-top: 1px solid #d6e0d3; font-size: .85rem; color: #5b6b61; }
@media (max-width: 860px) { .auth { grid-template-columns: 1fr; gap: 32px; padding: 40px 20px; } }`,
    body: `
<header class="topbar"><img src="/static/apple-touch-icon.png" width="30" height="30" alt="">Alacena</header>
<main class="auth">
  <section>
    <h1>What's in your pantry?</h1>
    <p class="lead">Note the ingredients you have at home and Alacena suggests a recipe that uses them, step by step.</p>
    <div class="example"><div class="chips"><span class="chip">rice <b>500 g</b></span><span class="chip">egg <b>4</b></span><span class="chip">onion <b>1</b></span><span class="chip">ripe plantain <b>2</b></span></div>
    <p class="result">Rice with eggs and fried plantain, in 30 minutes</p></div>
  </section>
  <section class="box">
    <div class="tabs"><span>Sign in</span><span>Create account</span></div>
    <form><label>Username or email <input disabled></label><label>Password <input type="password" disabled></label><button disabled>Sign in</button></form>
  </section>
</main>
<footer>Final project for Web Technologies, Universidad Simón Bolívar, 2026-2</footer>`,
  }),

  "unearth.erickdonado.com": (lang) => {
    const es = lang === "es";
    const t = es
      ? { title: "Unearth: etimología de palabras en español e inglés", tagline: "Desentierra el sentido de las palabras a partir de su origen.", placeholder: "Escribe una palabra u oración…", label: "Palabra u oración", analyze: "Analizar", auto: "Detectar", spanish: "Español", english: "Inglés", tryLabel: "Prueba:", prefix: "Prefijo", root: "Raíz", oe: "inglés antiguo", prefixGloss: "deshacer, sacar de", rootGloss: "tierra, suelo", literal: "literalmente «sacar de la tierra»", def: "Desenterrar; sacar a la luz lo que estaba oculto. Eso hace esta página con las palabras: desentierra sus raíces." }
      : { title: "Unearth: the etymology of English and Spanish words", tagline: "Unearth what words mean from where they come from.", placeholder: "Type a word or a sentence…", label: "Word or sentence", analyze: "Analyze", auto: "Detect", spanish: "Spanish", english: "English", tryLabel: "Try:", prefix: "Prefix", root: "Root", oe: "Old English", prefixGloss: "undo, take out of", rootGloss: "earth, ground", literal: "literally “take out of the earth”", def: "To dig up; to bring to light what was hidden. That is what this page does with words: it digs up their roots." };
    return {
      lang,
      title: t.title,
      accent: "#3d405b",
      css: `
@font-face { font-family: "Piazzolla"; font-weight: 100 900; font-display: swap; src: url("/static/fonts/piazzolla-normal-latin.woff2") format("woff2"); }
@font-face { font-family: "Piazzolla"; font-style: italic; font-weight: 100 900; font-display: swap; src: url("/static/fonts/piazzolla-italic-latin.woff2") format("woff2"); }
@font-face { font-family: "Azeret Mono"; font-weight: 100 900; font-display: swap; src: url("/static/fonts/azeretmono-normal-latin.woff2") format("woff2"); }
body { background: #f4f1de; color: #1f2133; font: 17px/1.55 "Piazzolla", "Iowan Old Style", Palatino, Georgia, serif; }
.mono { font-family: "Azeret Mono", ui-monospace, Menlo, Consolas, monospace; }
.topbar { display: flex; justify-content: space-between; align-items: center; padding: 14px clamp(16px, 4vw, 40px); }
.brand { font-weight: 600; font-size: 1.2rem; }
.pill { display: inline-flex; border-radius: 999px; padding: 3px; background: #e9e6d4; }
.pill span { border-radius: 999px; padding: 4px 12px; font-size: .74rem; letter-spacing: .04em; color: #5f5f66; }
.pill .on { background: #1f2133; color: #f4f1de; }
main { max-width: 920px; margin: 0 auto; padding: 0 clamp(16px, 4vw, 32px); text-align: center; }
.tagline { margin: 12px 0 28px; color: #5f5f66; font-style: italic; font-size: 1.1rem; }
.search { display: flex; max-width: 640px; margin: 0 auto; background: #e9e6d4; border-radius: 999px; padding: 6px; border: 2px solid #3d405b; }
.search input { flex: 1; min-width: 0; border: 0; background: none; padding: 10px 18px; font: 1.15rem "Piazzolla", Georgia, serif; color: #1f2133; }
.search button { border: 0; border-radius: 999px; padding: 10px 22px; background: #3d405b; color: #f4f1de; font-weight: 600; font-size: .82rem; letter-spacing: .06em; text-transform: uppercase; }
.options { margin-top: 16px; }
.examples { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 6px; margin: 18px 0 0; color: #5f5f66; font-size: .9rem; }
.examples span { padding: 3px 12px; border-radius: 999px; color: #1f2133; font-size: .95rem; }
.intro { margin: clamp(18px, 4vh, 40px) auto 0; max-width: 760px; padding: 34px 12px 30px; border-radius: 14px;
  background-image: radial-gradient(#d9d5bf 1px, transparent 1px); background-size: 16px 16px; }
.word { font-size: clamp(3rem, 12vw, 5.6rem); line-height: 1; margin: 0 0 8px; }
.word span:first-child { color: #3d405b; } .word span:last-child { color: #af4022; }
.bars { display: flex; justify-content: center; gap: 10px; margin: 0 0 30px; }
.bars i { height: 11px; border-radius: 6px; }
.parts { display: flex; justify-content: center; gap: 22px; }
.gloss { display: flex; flex-direction: column; align-items: center; padding: 10px 16px 12px; border-radius: 12px; line-height: 1.3; min-width: 128px; }
.gloss small { font: 600 .66rem "Azeret Mono", ui-monospace, monospace; letter-spacing: .12em; text-transform: uppercase; }
.gloss b { font-size: 1.3rem; font-weight: 500; margin: 6px 0 2px; }
.gloss em { font: normal .66rem "Azeret Mono", ui-monospace, monospace; letter-spacing: .1em; text-transform: uppercase; color: #5f5f66; margin-bottom: 6px; }
.combo { max-width: 540px; margin: 34px auto 0; padding: 8px 18px 10px; border-radius: 12px; background: #e9e6d4; line-height: 1.3; }
.combo b { font-size: 1.4rem; font-weight: 500; color: #5f5f66; }
.literal { color: #af4022; font-style: italic; margin: 4px 0 8px; }
.def { color: #5f5f66; margin: 0; }`,
      body: `
<header class="topbar"><span class="brand">Unearth</span><span class="pill mono"><span${es ? ' class="on"' : ""}>ES</span><span${es ? "" : ' class="on"'}>EN</span></span></header>
<main>
  <p class="tagline">${t.tagline}</p>
  <form class="search"><input disabled placeholder="${t.placeholder}" aria-label="${t.label}"><button class="mono" disabled>${t.analyze}</button></form>
  <div class="options"><span class="pill mono"><span class="on">${t.auto}</span><span>${t.spanish}</span><span>${t.english}</span></span></div>
  <p class="examples">${t.tryLabel}<span style="background:#e3e1d6">anticonstitucional</span><span style="background:#e6ebdc">biodegradable</span><span style="background:#f3e3d3">philosophy</span><span style="background:#f5eccf">El presidente prometió inmortalidad</span></p>
  <section class="intro">
    <p class="word"><span>un</span><span>earth</span></p>
    <div class="bars"><i style="width:95px;background:#3d405b"></i><i style="width:193px;background:#e07a5f"></i></div>
    <div class="parts">
      <div class="gloss" style="background:#e1dfd2"><small style="color:#3d405b">${t.prefix}</small><b style="color:#3d405b">un-</b><em>${t.oe}</em>${t.prefixGloss}</div>
      <div class="gloss" style="background:#f2e3d2"><small style="color:#af4022">${t.root}</small><b style="color:#af4022">eorþe</b><em>${t.oe}</em>${t.rootGloss}</div>
    </div>
    <div class="combo"><b>unearth</b><p class="literal">${t.literal}</p><p class="def">${t.def}</p></div>
  </section>
</main>`,
    };
  },
};

// Paths whose last good copy is kept: the start pages and the files they load.
// Not every page: a crawler walking unearth's /w/ pages would use up KV's daily writes.
export const isShell = (path) => ["/", "/es", "/es/", "/favicon.ico"].includes(path) || path.startsWith("/static/");

// Render answers a browser that opens a sleeping app with this header (and starts waking it).
// An awake app answers its files well within HOLD_MS; a sleeping one takes 15-60 s.
const HOLD_MS = 1500;
const asleep = (response) => (response.headers.get("x-render-routing") || "").startsWith("hibernate");

async function keep(kv, key, response) {
  const body = await response.arrayBuffer();
  const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", body))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const old = await kv.getWithMetadata(key, { type: "stream" });
  await old.value?.cancel();
  // Write only what changed: KV's free plan allows 1,000 writes a day.
  if (old.metadata?.hash === hash) return;
  await kv.put(key, body, { metadata: { hash, type: response.headers.get("Content-Type") || "" } });
}

function wakingPage(host, url, request) {
  // The address decides first (/es/… is Spanish), then the browser's first language.
  // shortcut: ignores a language the visitor chose inside the app (kept in its own storage); read it if an app adds one.
  const lang = url.pathname === "/es" || url.pathname.startsWith("/es/") ||
    (request.headers.get("Accept-Language") || "").trim().toLowerCase().startsWith("es") ? "es" : "en";
  const p = (PREVIEWS[host] || (() => ({ lang, title: host, accent: "#111111", css: "", body: "" })))(lang);
  const notice = lang === "es"
    ? "<b>Despertando el servidor…</b> Se duerme cuando nadie lo usa; suele tardar menos de un minuto y la página se activa sola."
    : "<b>Waking up the server…</b> It sleeps when nobody is using it; this usually takes under a minute, and the page comes alive by itself.";
  const html = `<!DOCTYPE html>
<html lang="${p.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${lang === "es" ? "Despertando…" : "Waking up…"} · ${p.title}</title>
<noscript><meta http-equiv="refresh" content="15"></noscript>
${p.head || ""}
<style>
* { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; }
.waking { position: sticky; top: 0; z-index: 9; display: flex; gap: .6rem; align-items: center; justify-content: center; padding: .55rem 1rem;
  background: ${p.accent}; color: #fff; font: .92rem/1.4 system-ui, sans-serif; text-align: left; }
.waking .dot { flex: none; width: .55rem; height: .55rem; border-radius: 50%; background: #fff; animation: pulse 1.2s ease-in-out infinite; }
@keyframes pulse { 50% { opacity: .25; } }
@media (prefers-reduced-motion: reduce) { .waking .dot { animation: none; } }
[disabled] { cursor: progress; }
${p.css}
</style>
</head>
<body>
<div class="waking" role="status" aria-live="polite" lang="${lang}"><span class="dot" aria-hidden="true"></span><span>${notice}</span></div>
${p.body}
<script>
  // /health waits until the app is up, then the reload gets the real page.
  (async function wait() {
    try { if ((await fetch("/health", { cache: "no-store" })).ok) return location.reload(); } catch (_) {}
    setTimeout(wait, 3000);
  })();
</script>
</body>
</html>`;
  // 503 with Retry-After: crawlers come back later instead of indexing this page.
  return new Response(html, {
    status: 503,
    headers: { "Content-Type": "text/html; charset=utf-8", "Retry-After": "5", "Cache-Control": "no-store" },
  });
}

// Old subdomains, permanently redirected to the new ones with path and query.
export const MOVED = {
  "etymon.erickdonado.com": "unearth.erickdonado.com",
};

export default {
  async fetch(request, env = {}, ctx) {
    const url = new URL(request.url);
    const moved = MOVED[url.hostname];
    if (moved) {
      url.hostname = moved;
      // 308 for anything but GET/HEAD keeps the method and body (an old API client's POST).
      return Response.redirect(url.toString(), ["GET", "HEAD"].includes(request.method) ? 301 : 308);
    }
    const upstream = UPSTREAMS[url.hostname];
    if (!upstream) return new Response("Unknown host", { status: 404 });

    const target = new URL(url.pathname + url.search, `https://${upstream}`);
    const headers = new Headers(request.headers);

    // The apps rate-limit by IP and read it from X-Forwarded-For. Replace
    // whatever the visitor sent with the address Cloudflare saw, so it can't
    // be spoofed through this Worker. Render appends its own hop after it.
    const ip = request.headers.get("CF-Connecting-IP");

    // Render sits behind Cloudflare too, and it refuses requests that arrive
    // carrying Cloudflare's own CF-* headers. Keep them on this side.
    for (const name of [...headers.keys()]) {
      if (name.startsWith("cf-") || name === "x-real-ip" || name === "cdn-loop") headers.delete(name);
    }

    if (ip) headers.set("X-Forwarded-For", ip);
    else headers.delete("X-Forwarded-For");
    headers.set("X-Forwarded-Proto", "https");
    headers.set("X-Forwarded-Host", url.hostname);

    const kv = env.SHELLS;
    const shell = request.method === "GET" && isShell(url.pathname);
    // A start page is kept by path alone (a shared link's ?fbclid=… is the same page); a file keeps its ?v=… version.
    const key = url.host + url.pathname + (url.pathname.startsWith("/static/") ? url.search : "");
    const keepIfGood = (answer) => {
      const cacheControl = answer.headers.get("Cache-Control") || "";
      // Never keep a page that could belong to a signed-in visitor: it would be shown to everyone.
      const personal = request.headers.has("Cookie") || request.headers.has("Authorization") || answer.headers.has("Set-Cookie") || /no-store|private/.test(cacheControl);
      if (shell && kv && ctx && answer.status === 200 && !personal) {
        ctx.waitUntil(keep(kv, key, answer.clone()).catch(() => {})); // a failed copy only means no copy next time
      }
    };

    const sent = fetch(
      new Request(target, {
        method: request.method,
        headers,
        body: request.body,
        duplex: "half", // needed by Node (the tests) to stream a body; Workers ignore it
        redirect: "manual", // let the browser follow redirects, on the public address
      }),
    );
    const settled = sent.catch(() => null); // Render unreachable: treated like asleep when there is a copy
    const kept = shell && kv ? await kv.getWithMetadata(key, { type: "stream" }).catch(() => ({})) : {};
    let response;
    if (kept.value) {
      // Render answers a sleeping app's page with "hibernate", but holds its CSS and JS until it wakes:
      // don't wait more than HOLD_MS for either.
      response = await Promise.race([settled, new Promise((resolve) => setTimeout(resolve, HOLD_MS, null))]);
      if (!response || asleep(response)) {
        await response?.body?.cancel();
        // The held request keeps waking the app, then refreshes the copy.
        ctx?.waitUntil(settled.then((answer) => { if (answer) { keepIfGood(answer); return answer.body?.cancel(); } }).catch(() => {}));
        return new Response(kept.value, {
          headers: { "Content-Type": kept.metadata?.type || "application/octet-stream", "Cache-Control": "no-store", "X-Served-From": "render-proxy copy" },
        });
      }
      await kept.value.cancel();
    } else {
      response = await sent;
    }

    // A redirect to the .onrender.com address would leave the subdomain: point it back.
    const location = response.headers.get("Location");
    if (location) {
      const moved = new URL(location, target);
      if (moved.host === upstream) {
        moved.protocol = "https:";
        moved.host = url.host;
        const out = new Response(response.body, response);
        out.headers.set("Location", moved.toString());
        return out;
      }
    }

    if (asleep(response)) {
      if (request.method === "GET" && (request.headers.get("Accept") || "").includes("text/html")) return wakingPage(url.hostname, url, request);
      return response;
    }
    keepIfGood(response);
    return response;
  },
};
