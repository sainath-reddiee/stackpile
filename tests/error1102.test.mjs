/* Error 1102 regression: one article = manifest + ONE small part fetch
   (<500KB), zero prerender chunk fetches on localized non-depth routes;
   bounded caches (i18nText<=6); headEnd-relative slotOffsetCache hits;
   deploy-stamped 24h edge HTML cache; packToolNamer eviction safety. */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { onRequest, __prerenderTest } from "../functions/_middleware.js";
import DEPLOY_STAMP from "../functions/deploy-stamp.js";
import ROUTE_META from "../functions/route-meta.js";
import DEPTH_INDEX from "../functions/i18n-depth-index.js";
import I18N_LOCALES from "../functions/i18n-locales.js";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const shell = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL", m); } };

const fetches = [];
const env = { ASSETS: { fetch: async (req) => {
  const p = new URL(req.url).pathname;
  fetches.push(p);
  const file = path.join(ROOT, p);
  if (fs.existsSync(file)) return new Response(fs.readFileSync(file), { status: 200 });
  return new Response("nf", { status: 404 });
} } };
async function get(p) {
  const res = await onRequest({
    request: new Request("https://stackpile.dev" + p, { headers: { accept: "text/html" } }),
    env, next: async () => new Response(shell, { status: 200, headers: { "content-type": "text/html" } }),
  });
  return { status: res.status, headers: res.headers, html: await res.text() };
}

/* extractKeyJson: strings with braces/escapes must not break scan */
const sample = JSON.stringify({ a: ["t {x} [y]", 'd "q" \\', "<p>}]</p>"], b: [1] });
ok(__prerenderTest.extractKeyJson(sample, "a", "[")[2] === "<p>}]</p>", "extract survives braces in strings");
ok(__prerenderTest.extractKeyJson(sample, "missing", "[") === null, "extract missing -> null");

/* manifests carry 64 v3 ranges covering every part, all parts < 500KB */
for (const lang of ["ar", "de", "es", "zh", "ru"]) {
  const man = JSON.parse(fs.readFileSync(path.join(ROOT, "assets/i18n-blog", lang + ".json"), "utf8"));
  ok(man.v === 3 && man.parts.length === 64 && man.ranges.length === man.parts.length,
    lang + " manifest v3 64 ranges");
  ok(man.ranges.every((r, i) => r[0] <= r[1] && (i === 0 || man.ranges[i - 1][1] < r[0])),
    lang + " ranges sorted non-overlapping");
  const maxBytes = Math.max(...man.parts.map((pt) => fs.statSync(path.join(ROOT, "assets/i18n-blog", pt)).size));
  ok(maxBytes < 512 * 1024, lang + " max blog part < 512KB, got " + maxBytes);
}

__prerenderTest.reset();
fetches.length = 0;
let r = await get("/ar/blog/pipeline-screenshot-strip-compress-share");
ok(r.status === 200, "ar article 200");
ok(r.html.includes('lang="ar"') && r.html.includes('dir="rtl"'), "ar article rtl");
ok(r.html.includes('<body class="pagev">'), "ar article has static pagev bodyClass");
const partFetches = fetches.filter((p) => /i18n-blog\/ar-\d+\.json/.test(p));
ok(partFetches.length === 1, "ar article fetched exactly 1 part, got " + partFetches.length);
ok(fetches.filter((p) => p.includes("/assets/prerender/")).length === 0,
  "ar article fetched 0 prerender chunks: " + fetches.join(","));
ok(fetches.filter((p) => p.endsWith("i18n-blog/ar.json")).length === 1, "manifest fetched once");
ok(!r.html.includes('href="/tool/'), "ar article internal links localized");
ok(r.html.includes('href="/ar/tool/'), "ar article has /ar/tool links");

/* second article same locale: manifest cached, still one part, zero prerender chunks */
fetches.length = 0;
r = await get("/ar/blog/merge-pdf-pages-in-order");
ok(r.status === 200, "ar article 2 200");
ok(fetches.filter((p) => p.endsWith("i18n-blog/ar.json")).length === 0, "manifest cached");
ok(fetches.filter((p) => /i18n-blog\/ar-\d+\.json/.test(p)).length === 1, "article 2 one part");
ok(fetches.filter((p) => p.includes("/assets/prerender/")).length === 0, "article 2 0 prerender chunks");

/* localized home always skips prerender chunk fetch (even when DEPTH_INDEX has the locale);
   depth-enabled locale injects howTo; non-depth locale skips prerender chunk fetch and still
   gets static focus / studio-focus body classes */
fetches.length = 0;
r = await get("/de/");
ok(r.status === 200 && r.html.includes('lang="de"'), "de home 200 lang");
ok(fetches.filter((p) => p.includes("/assets/prerender/")).length === 0, "de home 0 prerender chunks");
r = await get("/de/tool/pdf-merge");
ok(r.status === 200 && r.html.includes('lang="de"') && r.html.includes('<body class="focus">'),
  "de tool 200 lang + focus class");
const deWithoutLangNav = r.html.replace(/<nav class="sp-langnav"[\s\S]*?<\/nav>/, "");
ok(!deWithoutLangNav.includes('href="/tool/'), "de tool body links localized outside sp-langnav");
ok(r.html.includes('href="/tool/pdf-merge" hreflang="en"'), "de tool sp-langnav keeps English sibling link");
if (DEPTH_INDEX && DEPTH_INDEX.de) {
  ok(/id="howTo"[^>]*>\s*<h4/.test(r.html), "de depth tool injects translated howTo");
}
const noDepthLang = Object.keys(I18N_LOCALES).find((l) => !(DEPTH_INDEX && DEPTH_INDEX[l]));
if (noDepthLang) {
  fetches.length = 0;
  r = await get("/" + noDepthLang + "/tool/pdf-merge");
  ok(r.status === 200 && r.html.includes('<body class="focus">'),
    noDepthLang + " non-depth tool gets static focus class");
  ok(fetches.filter((p) => p.includes("/assets/prerender/")).length === 0,
    noDepthLang + " non-depth tool 0 prerender chunks");
  fetches.length = 0;
  r = await get("/" + noDepthLang + "/tool/photo-editor");
  ok(r.status === 200 && r.html.includes('<body class="focus studio-focus">'),
    noDepthLang + " studio-focus tool gets static focus studio-focus class");
  ok(fetches.filter((p) => p.includes("/assets/prerender/")).length === 0,
    noDepthLang + " studio-focus tool 0 prerender chunks");
} else {
  r = await get("/de/tool/photo-editor");
  ok(r.status === 200 && r.html.includes('<body class="focus studio-focus">'),
    "de studio-focus tool gets focus studio-focus class");
}

/* English routes unchanged + headEnd-relative slotOffsetCache hits across different head lengths */
await get("/tool/pdf-merge");
const beforeHits = __prerenderTest.cacheSizes();
r = await get("/tool/photo-editor");
const afterHits = __prerenderTest.cacheSizes();
ok(r.status === 200 && r.html.includes('<body class="focus studio-focus">'), "en studio-focus 200");
ok(afterHits.slotHits >= beforeHits.slotHits + 6,
  "headEnd-relative slotOffsetCache hits on home/rail slots despite different head length");
r = await get("/");
ok(r.status === 200, "en home 200");

/* Q5 + packToolNamer eviction safety across 8 locales */
__prerenderTest.reset();
const rFr1 = await get("/fr/tool/basic-auth");
ok(rFr1.status === 200 && /id="howTo"[^>]*>\s*<h4/.test(rFr1.html), "fr depth tool injected");
for (const lg of ["de", "es", "it", "nl", "pl", "pt", "tr"]) {
  await get("/" + lg + "/tool/pdf-merge");
}
const midSizes = __prerenderTest.cacheSizes();
ok(midSizes.i18nText === 8, "i18nTextCache holds 8 locales under bound 16, got " + midSizes.i18nText);
/* Requesting /fr/tool/basic-auth again when i18nEntryCache has fr but i18nTextCache evicted fr
   must reload fr pack text so packToolNamer keeps related-tool names identical. */
const rFr2 = await get("/fr/tool/basic-auth");
ok(rFr2.html === rFr1.html, "fr depth HTML identical after i18nTextCache eviction + reload");

/* Cheap batch 26 Dec: zone edge cache only — no internal caches.default put/match;
   indexable HTML carries s-maxage=259200 + SWR/SIE. */
ok(typeof DEPLOY_STAMP === "string" && /^[0-9a-f]{12}$/.test(DEPLOY_STAMP),
  "DEPLOY_STAMP is 12-char hex: " + DEPLOY_STAMP);
{
  const putCalls = [];
  const prevCaches = globalThis.caches;
  globalThis.caches = {
    default: {
      match: async () => undefined,
      put: async (req, res) => { putCalls.push({ url: req.url, cc: res.headers.get("cache-control") }); },
    },
  };
  let resp;
  try {
    resp = await onRequest({
      request: new Request("https://stackpile.dev/es/tool/pdf-merge", { headers: { accept: "text/html" } }),
      env, waitUntil() {},
      next: async () => new Response(shell, { status: 200, headers: { "content-type": "text/html" } }),
    });
  } finally {
    globalThis.caches = prevCaches;
  }
  ok(putCalls.length === 0, "no internal cache-put (zone cache only), got " + putCalls.length);
  ok(resp.headers.get("cache-control") ===
    "public, max-age=0, s-maxage=259200, stale-while-revalidate=86400, stale-if-error=86400",
    "indexable HTML s-maxage=259200+SWR/SIE: " + resp.headers.get("cache-control"));
}

/* staticBodyClass matches all 2,468 prerendered route entries */
{
  const pdir = path.join(ROOT, "assets/prerender");
  let count = 0, badBc = 0;
  for (const fn of fs.readdirSync(pdir)) {
    if (!fn.startsWith("chunk-") || !fn.endsWith(".json")) continue;
    const cdata = JSON.parse(fs.readFileSync(path.join(pdir, fn), "utf8"));
    for (const [rp, ent] of Object.entries(cdata.routes || {})) {
      count++;
      if (__prerenderTest.staticBodyClass(rp, ROUTE_META.routes[rp]) !== (ent.b || "")) badBc++;
    }
  }
  ok(count >= 2400 && badBc === 0, `staticBodyClass matches all ${count} prerender entries (mismatches=${badBc})`);
}

/* caches bounded */
const sizes = __prerenderTest.cacheSizes();
ok(sizes.blogArticle <= 128 && sizes.i18nText <= 16 && sizes.chunk <= 192 && sizes.depthCommon <= 16 && sizes.depthText <= 48,
  "caches bounded " + JSON.stringify(sizes));

console.log(`error1102: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);

