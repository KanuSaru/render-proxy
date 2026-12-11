/**
 * Serves apps hosted on Render from erickdonado.com subdomains.
 *
 * Render's free workspace allows only two custom domains. This Worker answers
 * on any number of subdomains and forwards each request to the app's
 * .onrender.com address, so Render never needs a custom domain.
 *
 * To add an app: put its subdomain in UPSTREAMS and in wrangler.toml's routes.
 * To rename one: move it in UPSTREAMS and send the old subdomain to the new one
 * in MOVED (keep both in wrangler.toml's routes).
 */

export const UPSTREAMS = {
  "otp.erickdonado.com": "otp-auth-api-ggcf.onrender.com",
  "alacena.erickdonado.com": "recetas-ia-rwzn.onrender.com",
  "unearth.erickdonado.com": "etymon-dpsu.onrender.com",
};

// Old subdomains, permanently redirected to the new ones with path and query.
export const MOVED = {
  "etymon.erickdonado.com": "unearth.erickdonado.com",
};

export default {
  async fetch(request) {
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

    const response = await fetch(
      new Request(target, {
        method: request.method,
        headers,
        body: request.body,
        duplex: "half", // needed by Node (the tests) to stream a body; Workers ignore it
        redirect: "manual", // let the browser follow redirects, on the public address
      }),
    );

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
    return response;
  },
};
