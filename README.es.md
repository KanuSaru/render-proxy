# render-proxy

[![tests](https://github.com/KanuSaru/render-proxy/actions/workflows/tests.yml/badge.svg)](https://github.com/KanuSaru/render-proxy/actions/workflows/tests.yml)

[English](README.md) · Español

Un Cloudflare Worker que sirve mis apps de Render desde subdominios de `erickdonado.com`.

El plan gratuito de Render solo permite dos dominios propios. Este Worker responde en cualquier cantidad de subdominios y reenvía cada petición a la dirección `.onrender.com` de la app, así Render nunca necesita un dominio propio y no hay límite que alcanzar.

| Subdominio | App |
|---|---|
| `otp.erickdonado.com` | [otp-auth-fastapi](https://github.com/KanuSaru/otp-auth-fastapi) |
| `alacena.erickdonado.com` | [alacena](https://github.com/KanuSaru/alacena) |
| `unearth.erickdonado.com` | [unearth](https://github.com/KanuSaru/unearth) |
| `etymon.erickdonado.com` | redirige a `unearth.erickdonado.com` (el primer nombre de la app) |

Los sitios estáticos (GitHub Pages) no lo necesitan: Pages no tiene límite de dominios propios.

## Qué hace

- Reenvía el método, la ruta, la consulta, las cabeceras y el cuerpo a la dirección `.onrender.com` de la app.
- Pone en `X-Forwarded-For` la IP real del visitante (la que ve Cloudflare) y descarta la que el visitante haya enviado. Las apps limitan peticiones por IP, y con `--proxy-headers --forwarded-allow-ips "*"` de Uvicorn la leen de ahí. Sin esto, todos los visitantes compartirían la IP del Worker.
- Quita las cabeceras `CF-*` de Cloudflare: Render también está detrás de Cloudflare y rechaza las peticiones que llegan con ellas (403).
- Reescribe las redirecciones que apuntan a la dirección `.onrender.com`, para que el visitante se quede en el subdominio.
- El subdominio antiguo de una app renombrada (`MOVED`) redirige al nuevo, con la misma ruta y consulta: 301, o 308 para las peticiones que no son GET ni HEAD, que así conservan su método y cuerpo.
- Oculta la página "Application loading" de Render. El plan gratuito de Render duerme una app tras 15 minutos sin uso. Mientras despierta (cerca de un minuto), quien abre la página de inicio (`/`, `/es/`), uno de sus archivos (`/static/…`) o `/favicon.ico` recibe la última copia que guardó el Worker, en el espacio KV `SHELLS`, cada vez que la app la sirvió despierta a alguien sin cookies. La copia también se usa cuando Render tarda más de 1,5 s en responder (retiene los archivos de una app dormida en vez de avisar que duerme) o no se puede contactar; las llamadas de la página a la API simplemente esperan a la app. Cualquier otra página, o una de inicio que aún no tiene copia, recibe una vista previa fija de la página de inicio de la app (su diseño, fuentes y colores, con los campos desactivados) bajo un aviso en el idioma de quien visita; se recarga sola cuando la app responde. Responde 503 con `Retry-After`, para que los buscadores no la indexen.
- Cualquier otro dominio recibe un 404.

## Agregar una app

1. Agrega su subdominio y su dirección `.onrender.com` a `UPSTREAMS` en [`worker.js`](worker.js), y una vista previa fija de su página de inicio a `PREVIEWS`.
2. Agrega el subdominio a `routes` en [`wrangler.toml`](wrangler.toml). El subdominio no debe tener ya su propio registro DNS en Cloudflare.
3. Si la app limita peticiones por IP, arranca Uvicorn con `--proxy-headers --forwarded-allow-ips "*"`, o lee `X-Forwarded-For`.
4. `npm test` y luego `npm run deploy`. Cloudflare crea el registro DNS y el certificado HTTPS.

## Comandos

```bash
npm install
npm test               # 25 pruebas con el test runner de Node, sin red
npx wrangler login     # una vez
npm run deploy
```
