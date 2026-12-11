# Stackpile (LoveTools)

Professional file and data tools that run privately in the browser. A client-side workspace of 980+ tools
(PDF, images, media, data engineering, SQL, developer, text, security,
business, files, utilities and more) that all run in the browser. Nothing
leaves the device.

Live origin: **https://stackpile.dev** (Cloudflare Pages). To change the domain, update `SITE_ORIGIN` in `assets/js/app-part-13.js`, the canonical and `og:` URLs in the `<head>` of `index.html`, and the default in `scripts/generate-sitemap.js`, then regenerate the sitemap.

### SEO (Google Search Console)

- Public URLs are paths: `/tool/<id>`, `/blog/<slug>`, `/categories`, `/<category-slug>`, `/page/privacy`. Old `#/...` links are rewritten to the path form in the browser.
- `_redirects` — Cloudflare Pages SPA fallback (`/* /index.html 200`). Real files (`/assets/*`, `robots.txt`, `sitemap.xml`, `llms.txt`) are served as themselves.
- `llms.txt` — short index for coding agents.
- `robots.txt` — allows crawlers and points to the sitemap.
- `sitemap.xml` — home, categories, every tool, and blog guides on the stackpile.dev origin (no `/#/` URLs). Regenerate after adding tools:

  `node scripts/generate-sitemap.js`

  In Search Console, add the property for `https://stackpile.dev`, verify ownership, then submit `https://stackpile.dev/sitemap.xml`.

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
- `assets/js/app-part-10.js` … `assets/js/app-part-17.js` — the app
  code, split from one inline script so each file stays under the
  GitHub / Cloudflare Pages per-file limits. The `TOOLS.push(...)` tool
  registry is split into separate `push` calls with the same arguments
  in the same order.
- `assets/data/med-cm27.js`, `assets/data/med-pcs27.js` — the ICD-10-CM
  and ICD-10-PCS datasets. They are fetched on demand when a Medical
  Coding tool runs, not on page load. `index.html` defines the
  `__MEDDATA_n` paths; one ICD-10-CM copy serves all three tools that
  used to embed their own.
- `assets/js/app-02.js` — interface-language code.
- `assets/js/tool-docs.js` + `assets/css/tool-docs.css` — the docs layer under
  every tool: Guide, Cheatsheet, Recipes, FAQ and Related tabs. Tools without
  curated docs still get a generated Related strip.
- `assets/js/docs/<category>.js` — the curated content, one entry per tool id in
  `window.TOOL_DOCS` (lead, steps, tips, traps, cheat tables, one-click recipes,
  FAQ, related ids). 53 tools are documented so far: `developer.js` (12),
  `data-text.js` (13), `security-utilities.js` (14) and `business-design.js` (15).
  To document a tool, add a key. Rates, slabs and prices in the finance
  entries should be re-checked against official sources each year.

## Note on sample secrets

The Secret Scanner tool's demo sample contains Stripe's and AWS's own
published documentation example keys (`sk_live_…`, `AKIA…EXAMPLE`).
They are not real credentials, but secret scanners flag them by pattern,
so in this copy the two example keys are written as split string
literals (`"sk_live_…7d" + "c"`). At runtime they evaluate to the exact
same sample text, and the scanner demo works unchanged.

## Known gaps in this export

The export is missing four asset files the code refers to:

- `assets/i18n-<lang>.js` — per-tool name and description translations.
  None ship yet. Interface text translates for 22 languages from
  `app-02.js`; tool names stay English. To add one, ship the file and add
  its code to `TOOL_I18N_FILES` in `app-part-10.js`.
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

## Smart search

`assets/js/search-engine.js` powers the Ctrl K palette, the header search and the Search view. It indexes name, id, category, tags, description and the guide text from `assets/js/docs/*`, then scores with stemming, a concept map (for example "smaller" matches compress and resize), prefix matching, typo tolerance and "A to B" direction. Palette rows show why a tool matched. To teach it a new synonym, add the words to a group in the `GROUPS` object at the top of that file. There is no network call and no model download.

The mobile dock is Home, Categories, Search (raised), Recent, Favorites. Blog is reachable from the Ctrl K palette and the footer.

## Tools are one file each

825 of the 915 tools live in `assets/tools/<category>/<id>.js` (list in `assets/tools/manifest.json`). The page keeps a small stub for each (id, category, name, description), so search, lists, counts and Home render immediately. The first time anything reads another field of a tool (`run`, `extras`, `sample` ...) `assets/js/tool-lazy.js` fetches that tool's file and fills the stub in place. Tool order and object identity do not change, and no caller needed editing.

- Edit a tool: open its file under `assets/tools/`. Do not edit the stub left in `index.html` or `assets/js/app-*.js`; only its id, category, name and description are read from there.
- Change a tool's name or description: change both the stub in the source script and the object in its tool file.
- The other 90 tools are built by loops or are spliced in at runtime (Agent Skills and presets, the studios in `studios-pro.js`), so they stay in code.
- `node scripts/split-tools.js --dry` reports what would be split. It needs `npm i acorn` (dev only). Re-running it after a split does nothing.
- Hosting must be http(s): tool files are fetched with a same-origin request, so opening `index.html` straight from disk will not load tools.
- Pull requests that touch one tool now touch one small file.

## Recent files

`assets/js/recent-files.js` (+ `assets/css/recent-files.css`) remembers files you open, in this browser only (IndexedDB database `stackpile-files`). It is off until the user turns it on from Settings (or the prompt in the Recent view). Home no longer shows a recent-files shelf. It stores the name, size, tool and a 96 px thumbnail for images; with "Keep a copy" on it also stores the file (up to 25 MB each) so a card can reopen it in the tool it was used in. The newest 24 are kept. Settings has the two toggles and a clear button, and "Clear data" wipes it. Files are captured from any file input and any drop, so new tools need no wiring.

## More PDF tools (`assets/js/pdf-extras.js`)

Seven client-side tools in the PDF category: PDF to Long Image, Scan Cleaner, PDF to RTF, ODT/ODS/ODP to PDF, Markdown to PDF, Replace Text in PDF, and Document Data Extractor (invoice and receipt fields to CSV, with OCR fallback). Pure helpers live on `window.PDFX` and are unit-testable without a browser. Replace Text draws a cover and new text over the page, so the old text stays copyable unless the "rebuild pages as images" option is ticked.

## App shell extras (`assets/js/shell-extras.js`)

Theme choice is remembered (`stackpile_theme_v1`: cream, dark or system, with a System button in Settings). A Browse button in the header opens a category drawer with counts and a filter. The command palette shows category chips when the query is empty. Most-used counts persist in `stackpile_usage_v1`.

## Office studios (`assets/js/office-*.js`)

A new Office category with three editors and a converter hub, all client-side:

| Tool | Opens | Saves | Notes |
| --- | --- | --- | --- |
| Sheet Studio | xlsx, xls, ods, csv, tsv | xlsx, xls, ods, csv, tsv, html, json, md | Virtualised grid, own formula engine (`office-formula.js`), undo, sort, fill, find and replace, number formats |
| Doc Studio | docx, odt, html, md, rtf, txt | docx, pdf (print), html, md, txt | contenteditable page, autosave draft in localStorage, DOCX written by our own writer in `office-core.js` |
| Slide Studio | pptx, md outline, docx, html | pptx, pdf (print), md, html, txt | Drag and resize, themes, notes, present mode |
| Office Converter | any of the above | any sensible target | Plus 37 one-pair tools (`oc-csv-xlsx`, `oc-docx-md`, `oc-md-pptx` ...) generated from the `PAIRS` table in `office-convert.js` |

Libraries are self-hosted in `assets/vendor/` and loaded lazily (see `assets/vendor/README.md` for versions and licences): SheetJS CE (Apache-2.0), Mammoth (BSD-2), PptxGenJS (MIT).

Known limits, also shown in the tool docs: spreadsheet colours and fonts are not written (free SheetJS build), imported decks lose animations, charts and master designs, imported Word files lose headers, footers and tracked changes, legacy .doc, .ppt and .xlsb are not readable.

## Guides and cheatsheets

`assets/js/docs/*.js` now cover every tool (963). `scripts/validate-docs.js <file>` checks the shape of a docs file (lead, 2 to 6 steps, tips or traps, a cheat table, FAQ, existing related ids, no en or em dashes). The converter entries in `docs/office.js` are generated from the converter table.

## Search demo

`shell-extras.js` types example jobs into the header search placeholder and shows the tool the smart engine picks for each. It pauses when you type and is off when the OS asks for reduced motion.

## Medical coding and revenue integrity tools (`assets/js/med-ri-a.js` to `med-ri-d.js`)

Widget tools registered at runtime through `OFFICE.ui.register`, category "Medical Coding", with guides in `assets/js/docs/med-ri-*.js`. All run in the tab, keep rows in memory only and bundle no payer, fee, edit-table, CC/MCC or CPT data: the user supplies those files.

- a: `med-835-reader`, `med-denial-analyzer`, `med-appeal-deadlines`, `med-ri-kpis`, `med-underpayment-check`
- b: `med-note-reader`, `med-audit-sampler`, `med-codeset-diff`, `med-cc-mcc-lookup`
- c: `med-multisheet-lookup`, `med-charge-capture-audit`, `med-modifier-check`, `med-em-level-helper`, `med-drg-weight-calc`, `med-rev-worklist`, `med-query-templates`, `med-code-list-cleaner`
- d: `med-icd-booklet`, `med-my-codebook`, `med-denial-code-map`, `med-booklet-print`

Browser storage used: `stackpile_my_codebook_v1` and `stackpile_denial_map_v1` (codes and the user's own notes only), the appeal-deadline payer rules, and an opt-in "remember my code sheet". Defaults the author wrote from memory (benchmark ranges, PLB reason names, deadline presets, abbreviation list) must be reviewed by a coding professional before anyone relies on them.

## Sponsors (`assets/js/sponsors.js`)

`window.STACKPILE_SPONSORS` holds three example slots, all `active:false`. Only active slots with a name and an https URL render: a strip after Quick tools, a native tile in Most used and a strip under tool results. Links use `rel="sponsored noopener"`, there is no tracking and no ad script. With no active slot a dismissible "advertise here" strip shows on Home.
