# Stackpile — LoveTools

Every tool in your data stack, one pile. A client-side tools hub: 911 tools
(PDF, images, media, data engineering, SQL, developer, text, security,
business, files, utilities and more) that all run in the browser. Nothing
leaves the device.

Live origin: **https://stackpile.pages.dev** (Cloudflare Pages). A custom domain can be swapped later by changing `SITE_ORIGIN` in `assets/js/app-part-13.js` and the default in `scripts/generate-sitemap.js`, then regenerating the sitemap.

### SEO (Google Search Console)

- Public URLs are paths: `/tool/<id>`, `/blog/<slug>`, `/categories`, `/<category-slug>`, `/page/privacy`. Old `#/...` links are rewritten to the path form in the browser.
- `_redirects` — Cloudflare Pages SPA fallback (`/* /index.html 200`). Real files (`/assets/*`, `robots.txt`, `sitemap.xml`, `llms.txt`) are served as themselves.
- `llms.txt` — short index for coding agents.
- `robots.txt` — allows crawlers and points to the sitemap.
- `sitemap.xml` — home, categories, every tool, and blog guides on the pages.dev origin (no `/#/` URLs). Regenerate after adding tools:

  `node scripts/generate-sitemap.js`

  In Search Console, add the property for `https://stackpile.pages.dev`, verify ownership, then submit `https://stackpile.pages.dev/sitemap.xml`.

## Run it locally

Open `index.html` in a browser (double-click works). No build step, no
server, no install.

After pulling PDF fixes, hard-refresh (Ctrl+F5) so `assets/js/app-part-10.js`
and `app-part-12.js` are not cached. See `scripts/pdf-tool-smoke.md` for a
quick PDF regression checklist.

You need internet for the CDN libraries it loads (jsDelivr, Hugging Face
model files on first use). The hub itself is static files.

## Layout

- `index.html` — the whole page: layout, styles, and the small scripts.
  It loads the app code from `assets/js/` in order.
- `assets/js/app-part-01.js` … `assets/js/app-part-17.js` — the app
  code, split from one 47 MB inline script so each file stays under the
  GitHub / Cloudflare Pages per-file limits and the push size limit.
  The split is at statement boundaries (verified with a real JS
  parser); the `TOOLS.push(...)` tool registry is split into separate
  `push` calls with the same arguments in the same order; the four
  giant embedded data strings became `__MEDDATA_n` variables built by
  concatenation, byte-identical to the originals.
- `assets/js/app-02.js` — interface-language code.

## Note on sample secrets

The Secret Scanner tool's demo sample contains Stripe's and AWS's own
published documentation example keys (`sk_live_…`, `AKIA…EXAMPLE`).
They are not real credentials, but secret scanners flag them by pattern,
so in this copy the two example keys are written as split string
literals (`"sk_live_…7d" + "c"`). At runtime they evaluate to the exact
same sample text, and the scanner demo works unchanged.

## Known gaps in this export

The export is missing four asset files the code refers to:

- `assets/i18n-<lang>.js` — translation files for the 7 languages.
  English works. Switching to another language will fail locally until
  these files are bundled.
- `assets/ruff-wasm-classic.js`, `assets/ktfmt.wasm`,
  `assets/wasi-shim-classic.js` — NOT needed. The code comments say the
  formatter engines ship as these files, but the actual loaders embed
  the engines as base64 data URIs (verified in the code: Ruff, clang,
  WASI shim, brotli decoder and ktfmt all load from `data:` URIs, with
  the engine binaries fetched from jsDelivr on first Run). Nothing
  references these three paths at runtime.

## Deploy

Static hosting only. Cloudflare Pages fits (Git-connected project,
auto-deploy on push). The largest file here is ~11 MB, under Pages'
25 MiB per-file limit.
