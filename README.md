# render-proxy

[![tests](https://github.com/KanuSaru/render-proxy/actions/workflows/tests.yml/badge.svg)](https://github.com/KanuSaru/render-proxy/actions/workflows/tests.yml)

English · [Español](README.es.md)

A Cloudflare Worker that serves my Render apps from `erickdonado.com` subdomains.

Render's free workspace allows only two custom domains. This Worker answers on any number of subdomains and forwards each request to the app's `.onrender.com` address, so Render never needs a custom domain and there's no limit to hit.

| Subdomain | App |
|---|---|
| `otp.erickdonado.com` | [otp-auth-fastapi](https://github.com/KanuSaru/otp-auth-fastapi) |
| `alacena.erickdonado.com` | [alacena](https://github.com/KanuSaru/alacena) |
| `unearth.erickdonado.com` | [unearth](https://github.com/KanuSaru/unearth) |
| `etymon.erickdonado.com` | redirects to `unearth.erickdonado.com` (the app's first name) |

Static sites (GitHub Pages) don't need it: Pages has no custom-domain limit.

## What it does

- Forwards the method, path, query, headers and body to the app's `.onrender.com` address.
- Sets `X-Forwarded-For` to the visitor's real IP (from Cloudflare), replacing whatever the visitor sent. The apps rate-limit by IP, and with Uvicorn's `--proxy-headers --forwarded-allow-ips "*"` they read it from there. Without this, every visitor would share the Worker's IP.
- Drops Cloudflare's own `CF-*` headers: Render is behind Cloudflare too, and it refuses requests that arrive carrying them (403).
- Rewrites redirects that point to the `.onrender.com` address so visitors stay on the subdomain.
- A renamed app's old subdomain (`MOVED`) redirects to the new one, keeping path and query: 301, or 308 for requests other than GET and HEAD so they keep their method and body.
- Hides Render's "Application loading" page. Render's free plan puts an app to sleep after 15 minutes idle. While it wakes (about a minute), a visitor who opens the start page (`/`, `/es/`), one of its files (`/static/…`) or `/favicon.ico` gets the last copy the Worker kept of it, stored in the `SHELLS` KV namespace whenever the app served it awake to a visitor without cookies. The copy is also used when Render takes over 1.5 s to answer (it holds a sleeping app's files instead of saying it's asleep) or can't be reached; the page's API calls simply wait for the app. Any other page, or a start page with no copy yet, gets a still preview of the app's start page (its layout, fonts and colors, fields off) under a notice in the visitor's language; it reloads by itself when the app is up. It answers 503 with `Retry-After`, so crawlers don't index it.
- Any other host gets a 404.

## Add an app

1. Add its subdomain and `.onrender.com` address to `UPSTREAMS` in [`worker.js`](worker.js), and a still preview of its start page to `PREVIEWS`.
2. Add the subdomain to `routes` in [`wrangler.toml`](wrangler.toml). The subdomain must not already have its own DNS record in Cloudflare.
3. If the app limits requests by IP, start Uvicorn with `--proxy-headers --forwarded-allow-ips "*"`, or read `X-Forwarded-For`.
4. `npm test`, then `npm run deploy`. Cloudflare creates the DNS record and the HTTPS certificate.

## Commands

```bash
npm install
npm test               # 25 tests with Node's test runner, no network
npx wrangler login     # once
npm run deploy
```
