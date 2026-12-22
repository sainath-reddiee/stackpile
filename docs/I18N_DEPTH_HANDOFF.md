# Localized page depth: handoff plan

Self-contained brief. Any engineer or AI model can pick this up cold and finish the job. Read sections 1 to 4 first, then follow section 6 per language.

## 1. Problem

Stackpile (https://stackpile.dev, Cloudflare Pages, repo `sainath-reddiee/stackpile`) serves 16 localized copies of the site at `/<lang>/...` (ar de es fr id it ja ko nl pl pt ru tr uk vi zh). Google Search Console showed about 48% of the 39,488 localized URLs with no localized body:

- **Localized tool pages (18,192 URLs):** only a translated title, description and H1 over an otherwise empty English shell. The English tool page has about 7k characters of prerendered depth (How to use, worked example, FAQ, control labels, related tools). Localized pages had none, so Google saw 16 near-identical shells per tool and left them "Crawled, not indexed".
- **Categories and static pages:** same limit.
- Localized articles and home are fine (already translated by an earlier pipeline).

The decision: do NOT prune or noindex these URLs. Make each language a real page by translating the missing text and serving it from the edge.

## 2. State at handoff

### 2a. Current status (updated 2026-12-22) - start here

Committed to local `main` (via branch `feat/i18n-depth-fr`). NOT pushed: pushing `main` deploys production, so push or open a PR only after review.

| Language | Status |
|---|---|
| fr, de, es, pt | **Complete.** 113/113 batches PASS, `status` = 52573/52573 segments and 1137/1137 tools, `build` = 1185/1185 routes, rejected `{}`. Packs committed in `assets/i18n-depth/<lang>/`. Edge test passed for tools, categories and pages. |
| ja | **In progress.** `route-000`, `route-001`, `route-002` PASS. `common-000` 832/1037 and `common-001` 699/932 translated; the missing keys are exactly `tmp/ja/src_common-000_832.json` and `tmp/ja/src_common-001_699.json` (already sliced, do NOT re-run `prep` for these two). `route-003` to `route-110` not started. No ja packs built yet. |
| id, vi, ar, it, nl, pl, tr, ru, uk, zh, ko | Not started (glossaries exist in the work directory). Suggested order: id, vi, ar, it, nl, pl, tr, ru, uk, zh, ko. |

Critical before running anything:

- Translator output (`out/<lang>/*.json`) exists only in the work directory on the original machine (`C:\Users\satyasainath.p\workspace\stackpile-depth-i18n-src`, about 27 MB, not in git). Back it up. Without `out/fr`, `out/de`, `out/es`, `out/pt` those languages cannot be rebuilt.
- `build <lang>` deletes and rewrites `assets/i18n-depth/<lang>/` from `out/<lang>/`. Never run `build` with no arguments, and never name a language whose `out/<lang>` is missing or partial, or its committed packs are wiped.
- `build ja` alone keeps the other languages in both index files, but `generate-i18n-static.js` rewrites every per-language sitemap. So the section 9 regeneration must name ALL finished languages: `build fr de es pt ja ...`.
- `glossary-ja.json` in the work directory was hand-edited (`"Worked example": "実行例"`, matching the live UI). Do not regenerate it with `glossary ja`.
- The working tree also holds unrelated, uncommitted blog UX work (`assets/css/shell.css`, `assets/css/tool-docs.css`, `assets/js/app-part-13.js(.map)`, most of `index.html`, `tests/blog-ux-redesign.test.mjs`). `stamp-assets.js` hashes whatever is on disk, so `sw.js`, `assets/precache-manifest.json` and the `?v=` stamps in `index.html` change with that work. Commit only i18n files (section 7b, step 6) unless that work lands first.

### 2b. Original pipeline handoff

Branch `i18n-localized-depth-seo` (based on `main` at `2647c2c`), since merged to `main` as PR #3.

Done and tested locally:

- Edge middleware (`functions/_middleware.js`): per-locale `inLanguage` and `og:locale`, localized schema names, crawlable footer language `<nav>`, full translated description in the page body, and injection of translated depth.
- Meta description no longer cut mid-sentence at 320 characters (`scripts/generate-i18n-static.js`); the full text ships as `entry[3]` in `assets/i18n-static/<lang>.json`.
- All 19 sitemaps carry hreflang `xhtml:link` alternates (`scripts/add-sitemap-hreflang.js`).
- Depth pipeline: `functions/_lib/depth-segments.js`, `scripts/generate-i18n-depth.js`, browser reader in `assets/js/page-translate.js`.
- Per-language sitemap `lastmod`: a URL is dated only once it is fully translated in that language.
- Local edge test: `scripts/test-i18n-depth-edge.mjs`.

Translation coverage at that original handoff (superseded by 2a):

| Language | Done |
|---|---|
| fr | shared text (2 common batches) plus 3 tools (`fsm-encoding-compare`, `basic-auth`, `ai-audioclass`). 3 of 1,137 tools complete |
| 15 others | nothing |

Not in scope of this job (separate issues, untouched): the 243 "Redirect" entries in Search Console, language-pick gaps inside the SPA, noindex utility routes (`/search`, `/settings`, `/recent`, `/favorites`, `*-deferred`), home and the `/blog` index.

## 3. How it works

Source of truth is the English prerender (`assets/prerender/chunk-*.json`). Each route has slots (`howTo`, `toolExtras`, `toolTags`, category grids...) holding HTML.

1. `functions/_lib/depth-segments.js` splits a slot into text segments (text between tags, plus `placeholder`, `aria-label`, `title`, `alt` attributes). `<code>`, `<pre>`, `<kbd>`, `<samp>`, scripts and styles are never translated. Anchors to `/tool/<id>` get their name from the localized tool-name pack, not from translation. Identifier-like single tokens (JSON, `dbt_run`, `v2.1`) are skipped. Each segment is keyed by a 53-bit hash (`segHash`) of its whitespace-normalised, entity-decoded text.
2. Segments that appear in 6 or more routes ("common", about 2,000, 77k chars) are translated once per language. The rest ("route-specific", about 50,600, 4.4M chars) are translated per route.
3. Packs: `assets/i18n-depth/<lang>/common.json` and one file per English prerender chunk (`chunk-N.json`, same chunk index as the English file). Format: `{"v":1,"lang":"fr","t":{hash:translation}}` for common, `{"v":1,"lang":"fr","routes":{"/tool/x":{hash:translation}}}` for chunks.
4. The edge swaps translations into the English slots and injects a slot ONLY if every segment in it is translated. So a localized page is never half English, untranslated pages keep today's output (localized head and H1), and coverage grows as packs are added.
5. `functions/i18n-depth-index.js` and `assets/i18n-depth/index.json` list which pack files exist per language. The edge never requests an unlisted file (a missing asset would be answered by the SPA fallback with the 1.6 MB shell).
6. The browser (`page-translate.js`, `ensureDepth`) loads the same packs for the current route so in-app language switching also uses them.

The edge and the build script share `depth-segments.js`, so they cannot disagree on segmentation. If you change that file, re-run `extract` and expect every existing translation to become stale (hashes change).

## 4. Environment

- Windows, Git Bash or PowerShell, Node 20+ (tested on Node 24). No npm install is needed for these scripts.
- In Git Bash, paths starting with `/` are rewritten by MSYS. When passing route paths to a script, prefix the command with `MSYS_NO_PATHCONV=1`.
- Work directory (outside the repo, survives branch changes): `%USERPROFILE%\workspace\stackpile-depth-i18n-src`. Override with `STACKPILE_DEPTH_SRC`. Layout:
  - `source.json`: all English segments and routes (made by `extract`)
  - `batches/common-NNN.json`, `batches/route-NNN.json`: `{hash: english}`, about 40 KB each
  - `glossary-<lang>.json`: existing UI wording per language
  - `out/<lang>/<batch>.json`: translator output `{hash: translation}`
  - `tmp/<lang>/`: in-flight slice files made by `scripts/i18n-depth-batch-helper.js` (`src_<batch>_<offset>.json` to translate, `tr_*.json` translated parts awaiting merge). Delete the folder once a language is complete.
- Finished outputs are in `out/fr`, `out/de`, `out/es`, `out/pt` there (113 files each; `out/fr` also has a non-canonical `pilot-000.json`, ignore it). If a folder is missing, `extract` recreates source and batches (same hashes as long as the English prerender is unchanged) but that language's output would need redoing.

## 5. Scale and cost

- Per language: 113 batches (2 common, 111 route-specific), about 1.1M tokens of source text, roughly the same again as output.
- 16 languages: about 1,800 batches, tens of millions of tokens. Plan for many hours of parallel runs.
- Tool-specific text is about 3.8k characters per tool at the median. Categories and static pages (48 routes) are only about 0.5M of the 4.5M characters, so they are cheap.
- Do the work language by language, finishing one before starting the next, so each language reaches full coverage (a tool page only appears once all its segments exist).

## 6. Runbook (repeat per language)

Run everything from the repo root, on a branch. Do not push `main` without review, because it deploys production.

```powershell
# one time, or after English prerender content changes
node scripts/generate-i18n-depth.js extract
```

Per language `<lang>` (example `de`):

```powershell
# 1. glossary of existing UI wording (reused by translators)
node scripts/generate-i18n-depth.js glossary de

# 2. translate every batch in batches\ (section 7), writing out\de\<same batch name>.json
#    common first: common-000, common-001, then route-000 ... route-110

# 3. progress at any time
node scripts/generate-i18n-depth.js status de

# 4. validate and write the packs (rejects are counted by reason, never shipped)
node scripts/generate-i18n-depth.js build de

# 5. anything missing, dropped or rejected: make retry batches, translate them
#    into out\de\retry-de-NNN.json, then build again
node scripts/generate-i18n-depth.js retry de
node scripts/generate-i18n-depth.js build de
```

Partial runs are safe: `build` ships whatever is valid, and the edge only injects fully translated slots. Finish with the full regeneration order in section 9.

Suggested priority inside a language: common batches, then the 48 non-tool routes (categories, pages), then tools. Batch names are in sorted route order, so any order is valid.

## 7. Translator instructions (give this to the model translating a batch)

Prompt template, replace the angle-bracket parts:

> Translate a JSON file of English UI/help text into `<LANGUAGE NAME>` for a website (Stackpile, free in-browser file and data tools).
> INPUT: read the JSON object at `<WORK>/batches/<batch>.json` (keys are opaque hashes, values are English strings).
> GLOSSARY: `<WORK>/glossary-<lang>.json` holds the site's existing UI labels in this language. Whenever a string mentions a button or label that is in the glossary (Run, Load sample, Copy output, Download output, Input, Output, Example...), use exactly that wording.
> OUTPUT: write a JSON object to `<WORK>/out/<lang>/<batch>.json` with EXACTLY the same keys and the translation as each value. Re-read it and confirm it parses and has the same key count as the input.
> Rules: natural fluent text in the standard register for the language (formal for fr/de/es/it/pt, polite for ja/ko); keep every number as ASCII digits exactly as in the English; do not translate brand, product, file-format or code tokens (Stackpile, JSON, CSV, SQL, PDF, Base64, HTTP, dbt, Airflow, Snowflake, Ctrl+Enter, file extensions, URLs, identifiers with underscores or dots, input/output literals); keep a quoting style where the English quotes a UI label; plain text only, no HTML, no markdown, no commentary; never merge, split, drop or reorder entries; edit no other file.

Notes learned in the pilot:

- Translator models occasionally drop a key or two. Always check the key count, or just run `build` then `retry`; the validator and `retry` catch it.
- Run 8 to 15 batches in parallel. One 55 KB batch takes roughly 4 to 8 minutes for a mid-size model. A cheaper model (Sonnet class) is adequate with the glossary.
- Use one consistent model per language where possible so wording stays uniform.

## 7b. Agent workflow used for fr, de, es, pt (repeat for each remaining language)

This is the exact loop that completed four languages. `scripts/i18n-depth-batch-helper.js` resolves the work directory the same way as `generate-i18n-depth.js` (`STACKPILE_DEPTH_SRC`, else `%USERPROFILE%\workspace\stackpile-depth-i18n-src`). You can run it from the repo or copy it into the work directory as `batch-helper.js`. PowerShell: chain with `;`, never `&&`.

Batch list per language (113): `common-000`, `common-001`, `route-000` ... `route-110`.

1. **One agent per batch, waves of 5.** Model `gemini-4-carbon`, effort `low` (Sonnet class also works). Finish the commons first, then routes in order.
2. **The agent runs:**
   - `node scripts/i18n-depth-batch-helper.js prep <lang> <batch>`: writes `tmp/<lang>/src_<batch>_<offset>.json` slices of about 250 keys.
   - For each slice: write the translations to `tmp/<lang>/tr_<batch>_<offset>.json` with the same keys, then `merge <lang> <batch> <tr file>` (merges into `out/<lang>/<batch>.json` and deletes the part).
   - `verify <lang> <batch>`. For each missing or invalid key, write a fix file `tmp/<lang>/tr_<short>_fix.json` (for example `tr_r012_fix.json` or `tr_c000_fix.json`), merge it, and verify again until it prints `PASS <batch>: n/n valid`.
   - Delete its own `src_<batch>_*` slices when it passes.
3. **Prompt template** (fill in `<LANG>`, `<Language>`, `<batch>`, `<WORK>`, `<REPO>`):

   > Translate Stackpile depth batch `<batch>` into `<Language>` (`<LANG>`). Work dir `<WORK>`. Use `node <REPO>/scripts/i18n-depth-batch-helper.js`. Run `prep <LANG> <batch>`, then for each slice file listed, read it and write `<WORK>/tmp/<LANG>/tr_<batch>_<offset>.json` with EXACTLY the same keys and the translation as each value, then run `merge <LANG> <batch> <that file>`. Finally run `verify <LANG> <batch>`. Fix every missing or invalid key reported via a fix file plus merge, and repeat until PASS. Glossary: `<WORK>/glossary-<LANG>.json`; use its wording for UI labels. Rules: fluent, natural `<Language>` (formal register); plain text only, no HTML, never add `<` or `>`; keep every number exactly as ASCII digits as written in English, including the literal escape sequences `\u00d7` and `\u2026` if they appear in the source text; do not translate brand, product, file-format or code tokens (Stackpile, JSON, CSV, SQL, PDF, dbt, Snowflake, Ctrl+Enter, file extensions, URLs, identifiers); a string of 6+ words must not be left identical to English; if the English has a quoted label, keep quotes. Edit no other files. Report the final verify line.

   Extra lines for **ja** (use the same pattern for ko and zh with their own script and politeness): polite です/ます for sentences; half-width ASCII digits only (never full-width or kanji numerals); never use ＜＞; quotes as 「…」 or "…"; any string of 3+ words MUST contain kana or kanji. For code-like strings, translate a comment, label or placeholder, or append a short word such as 変換, so the script check passes. For ar, ru and uk: the output must contain Arabic or Cyrillic script whenever the English has 3+ words. Keep ASCII digits.
4. **Recovering from an agent "internal error" or timeout** (happens; the subagents depend on the Snowflake SSO session):
   - `verify` the batch. If it already passes, move on.
   - Otherwise merge any leftover `tmp/<lang>/tr_<batch>_*.json`, delete the `src_` slices whose keys are already in `out/`, and relaunch an agent with only the remaining slice file names, saying "DO NOT run prep".
   - Small leftovers (a few untranslated titles) are quicker to fix by hand: write a fix file, then merge and verify.
5. **Language done:** `verify <lang> common-000 common-001 route-000 ... route-110` (all 113 PASS), then `node scripts/generate-i18n-depth.js status <lang>` (expect 52573/52573 segments and 1137/1137 tools), then delete `tmp/<lang>`.
6. **Build and test:** run section 9 with every finished language (for example `build fr de es pt ja`), then `node scripts/test-i18n-depth-edge.mjs /<lang>/tool/basic-auth /<lang>/tool/whiteboard /<lang>/tool/json-csv /<lang>/tool/snowflake-cost /<lang>/tool/pdf-rotate /<lang>/money /<lang>/data-engineering /<lang>/page/privacy /<lang>/page/pipelines` (expect exit 0). Commit `assets/i18n-depth/`, `functions/i18n-depth-index.js`, `sitemap-i18n-*.xml` and `scripts/sitemap-i18n-state.json`. Also commit `index.html`, `sw.js` and `assets/precache-manifest.json` if they changed only because of stamping and no unrelated work is in progress.

Resume Japanese now: launch two agents for the leftover slices `src_common-000_832.json` and `src_common-001_699.json` ("DO NOT run prep"), then `route-003` onward in waves of 5.

## 8. Languages

| Code | Language | hreflang | Target-script check | Notes |
|---|---|---|---|---|
| ar | Arabic | ar | yes | RTL handled by the shell (`dir="rtl"`). Keep ASCII digits |
| de | German | de | no | formal Sie |
| es | Spanish | es | no | neutral Latin American/Iberian, formal usted |
| fr | French | fr | no | formal vous (pilot done) |
| id | Indonesian | id | no | |
| it | Italian | it | no | |
| ja | Japanese | ja | yes | polite です/ます |
| ko | Korean | ko | yes | polite 합니다체 |
| nl | Dutch | nl | no | |
| pl | Polish | pl | no | |
| pt | Brazilian Portuguese | pt-BR | no | folder is `pt`, hreflang is `pt-BR` |
| ru | Russian | ru | yes | |
| tr | Turkish | tr | no | |
| uk | Ukrainian | uk | yes | |
| vi | Vietnamese | vi | no | |
| zh | Simplified Chinese | zh-CN | yes | folder is `zh`, hreflang is `zh-CN` |

## 9. Validation and full regeneration order

`build` rejects (and reports by reason) any translation that is empty, introduces HTML, has a length ratio outside 0.2 to 5, loses a number, lacks the target script (ar ja ko ru uk zh) when the English has 3 or more words, is unchanged for 6 or more words, or drops the quotes around a quoted UI label. Rejected segments simply count as missing.

After building one or more languages, regenerate derived files in this exact order:

```powershell
$env:HOME = $env:USERPROFILE          # generate-i18n-static.js reads HOME
node scripts/generate-i18n-static.js  # static packs + per-language sitemaps (rewrites them from scratch)
node scripts/generate-i18n-depth.js build <lang> [<lang> ...]   # packs + index + per-language lastmod
node scripts/add-sitemap-hreflang.js  # LAST among sitemap steps: hreflang annotations
node scripts/stamp-assets.js          # cache-busting ?v= hashes, sw.js precache
```

Then the local edge test, which must exit 0:

```powershell
node scripts/test-i18n-depth-edge.mjs /tool/basic-auth /fr/tool/basic-auth /fr/tool/whiteboard /de/money
```

For a freshly translated tool, check `howTo injected: true` and read the page text for leftover English. Per-language coverage target: `status <lang>` should reach "tools fully translated 1137/1137"; also count categories and pages with the `status` output of routes (non-tool routes are included in the build summary line "routes fully translated").

Acceptance checklist per language:

- [ ] `status <lang>` shows all tools translated, and the build summary shows 1185/1185 routes fully translated (1,137 tools, 27 categories, 21 pages)
- [ ] `build <lang>` reject counts are zero after `retry` rounds (or small and understood)
- [ ] local edge test passes for a sample of 5 tools, 2 categories, 2 pages
- [ ] `assets/i18n-depth/<lang>/` contains `common.json` and the chunk files; the language is listed in `functions/i18n-depth-index.js` and `assets/i18n-depth/index.json`
- [ ] `sitemap-i18n-<lang>.xml` is under 45 MB (about 4.5 MB today) and URLs show their own `lastmod`

## 10. Deploy

1. Open a PR from the branch. Pushing to `main` triggers a Cloudflare Pages production deploy, so merge only after review.
2. Pack files and the index are one deployment, so the order inside a push does not matter for correctness, but the edge only uses a pack file if the index lists it. If a push must be split (file size caps), push `assets/i18n-depth/<lang>/*` first and `functions/i18n-depth-index.js` plus `assets/i18n-depth/index.json` last.
3. File-count guard: Cloudflare Pages allows 20,000 files per deployment. A full language adds about 100 files; 16 languages add about 1,700. The repo had 1,687 tracked files at handoff. Single file limit is 25 MiB (pack files are well below).
4. After deploy, verify live:

```powershell
curl.exe -s https://stackpile.dev/fr/tool/basic-auth | Select-String 'og:locale|inLanguage|sp-langnav|Comment l'
```

5. In Search Console: submit/resubmit `sitemap.xml`, then use URL Inspection on a few translated tools per language and request indexing. Expect gradual movement; indexing is not instant.

Rollback and kill switches:

- Disable all depth injection: set `functions/i18n-depth-index.js` to `export default {};` and redeploy. Localized pages revert to localized head and H1 only. The browser reader also needs the language listed in `assets/i18n-depth/index.json`, so empty its `langs` to disable it there.
- Disable one language: remove that language's key from both index files.
- Edge-wide: the existing prerender kill switch in `functions/_middleware.js` (`PRERENDER_PATHS` and `PRERENDER_KINDS` empty) also stops depth injection, because localized depth is built from the English prerender entry.

## 11. Gotchas

- Do not hand-edit generated files (`assets/i18n-static/*`, `assets/i18n-depth/*`, `sitemap*.xml`, `functions/i18n-locales.js`, `functions/i18n-depth-index.js`).
- Re-running `generate-i18n-static.js` resets sitemap `lastmod` from its own state; always re-run `generate-i18n-depth.js build` and then `add-sitemap-hreflang.js` afterwards (section 9).
- If English prerender content changes (new tool, edited How-to), run `node scripts/generate-route-meta.js && node scripts/generate-sitemap.js && node scripts/generate-prerender.js`, then `extract` again. New or changed English text gets new hashes; old translations for it become stale and are ignored (the slot is simply not injected until retranslated). Use `retry <lang>` to get exactly the new work.
- Tool names in related links come from the existing localized tool-name pack, not from this job.
- Translated descriptions in the existing packs are machine translated and sometimes awkward (for example the French whiteboard description). That is an existing pack-quality issue, separate from this job.
- The pilot rejected 4 of 1,998 French segments (3 for number mismatch, 1 unchanged); `retry` surfaces them.

## 12. Files

| File | Role |
|---|---|
| `functions/_middleware.js` | edge: head signals, language nav, depth injection |
| `functions/_lib/depth-segments.js` | shared segmentation and hashing (ES5, last line is the only export) |
| `functions/i18n-depth-index.js` | which pack files exist per language (generated) |
| `scripts/generate-i18n-depth.js` | `extract`, `build`, `status`, `glossary`, `retry` |
| `scripts/add-sitemap-hreflang.js` | hreflang annotations in all child sitemaps |
| `scripts/generate-i18n-static.js` | localized title, description, name, full description per route |
| `scripts/test-i18n-depth-edge.mjs` | local edge test (no network) |
| `assets/i18n-depth/` | packs and `index.json` (generated) |
| `assets/js/page-translate.js` | browser-side pack loading (`ensureDepth`, `depthLookup`) |
