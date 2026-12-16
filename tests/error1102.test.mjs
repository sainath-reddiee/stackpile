/* Error 1102 regression: one article = manifest + ONE part fetch,
   extracted entry only; bounded caches; localized home/tool/article
   and English prerender still render. */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { onRequest, __prerenderTest } from "../functions/_middleware.js";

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
  return { status: res.status, html: await res.text() };
}

/* extractKeyJson: strings with braces/escapes must not break scan */
const sample = JSON.stringify({ a: ["t {x} [y]", 'd "q" \\', "<p>}]</p>"], b: [1] });
ok(__prerenderTest.extractKeyJson(sample, "a", "[")[2] === "<p>}]</p>", "extract survives braces in strings");
ok(__prerenderTest.extractKeyJson(sample, "missing", "[") === null, "extract missing -> null");

/* manifests carry ranges covering every part */
for (const lang of ["ar", "de", "zh", "ru"]) {
  const man = JSON.parse(fs.readFileSync(path.join(ROOT, "assets/i18n-blog", lang + ".json"), "utf8"));
  ok(man.v === 3 && man.ranges.length === man.parts.length, lang + " manifest v3 ranges");
  ok(man.ranges.every((r, i) => r[0] <= r[1] && (i === 0 || man.ranges[i - 1][1] < r[0])),
    lang + " ranges sorted non-overlapping");
}

__prerenderTest.reset();
fetches.length = 0;
let r = await get("/ar/blog/pipeline-screenshot-strip-compress-share");
ok(r.status === 200, "ar article 200");
ok(r.html.includes('lang="ar"') && r.html.includes('dir="rtl"'), "ar article rtl");
const partFetches = fetches.filter((p) => /i18n-blog\/ar-\d+\.json/.test(p));
ok(partFetches.length === 1, "ar article fetched exactly 1 part, got " + partFetches.length);
ok(fetches.filter((p) => p.endsWith("i18n-blog/ar.json")).length === 1, "manifest fetched once");
ok(!r.html.includes('href="/tool/'), "ar article internal links localized");
ok(r.html.includes('href="/ar/tool/'), "ar article has /ar/tool links");

/* second article same locale: manifest cached, still one part */
fetches.length = 0;
r = await get("/ar/blog/merge-pdf-pages-in-order");
ok(r.status === 200, "ar article 2 200");
ok(fetches.filter((p) => p.endsWith("i18n-blog/ar.json")).length === 0, "manifest cached");
ok(fetches.filter((p) => /i18n-blog\/ar-\d+\.json/.test(p)).length === 1, "article 2 one part");

/* localized home: FAQ swapped, grids present; tool: entry extracted */
r = await get("/de/");
ok(r.status === 200 && r.html.includes('lang="de"'), "de home 200 lang");
r = await get("/de/tool/pdf-merge");
ok(r.status === 200 && r.html.includes('lang="de"'), "de tool 200 lang");
ok(!r.html.includes('href="/tool/'), "de tool links localized");

/* English routes unchanged */
r = await get("/tool/pdf-merge");
ok(r.status === 200 && r.html.includes("Merge PDF"), "en tool 200");
r = await get("/");
ok(r.status === 200, "en home 200");

/* caches bounded */
const sizes = __prerenderTest.cacheSizes();
ok(sizes.blogArticle <= 32 && sizes.i18nText <= 2 && sizes.chunk <= 48,
  "caches bounded " + JSON.stringify(sizes));

console.log(`error1102: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
