/* Localized static pages: /<lang><path> routing, meta, hreflang, RTL. */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { onRequest, __prerenderTest } from "../functions/_middleware.js";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const shell = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
let pass = 0, fail = 0;
const ok = (cond, msg) => { if (cond) pass++; else { fail++; console.log("FAIL", msg); } };

const env = { ASSETS: { fetch: async (req) => {
  const p = new URL(req.url).pathname;
  const file = path.join(ROOT, p);
  if (fs.existsSync(file)) return new Response(fs.readFileSync(file), { status: 200 });
  return new Response("nf", { status: 404 });
} } };
async function get(p) {
  const res = await onRequest({
    request: new Request("https://stackpile.dev" + p, { headers: { accept: "text/html" } }),
    env, next: async () => new Response(shell, { status: 200, headers: { "content-type": "text/html" } }),
  });
  return { status: res.status, loc: res.headers.get("location"), html: await res.text() };
}

/* decide() unit checks */
const d = __prerenderTest.decide;
ok(d("GET", "/de/tool/pdf-merge", "text/html").locale === "de", "de tool locale");
ok(d("GET", "/ar/", "text/html").path === "/", "ar home");
ok(d("GET", "/de/blog/stackpile-offline-install-guide", "text/html").action === "redirect", "article redirects to English");
ok(d("GET", "/de/nope-nope", "text/html").action === "notfound", "unknown localized 404");
ok(d("GET", "/hi/tool/pdf-merge", "text/html").action === "notfound", "hi excluded from static programme");
ok(d("GET", "/tool/pdf-merge", "text/html").action === "route", "english route intact");

/* German tool page */
let r = await get("/de/tool/pdf-merge");
ok(r.status === 200, "de tool 200");
ok(r.html.includes('<html lang="de"'), "de html lang");
ok(r.html.includes('rel="canonical" href="https://stackpile.dev/de/tool/pdf-merge"'), "de canonical");
ok(r.html.includes('hreflang="x-default" href="https://stackpile.dev/tool/pdf-merge"'), "x-default");
ok(r.html.includes('hreflang="pt-BR" href="https://stackpile.dev/pt/tool/pdf-merge"'), "pt-BR hreflang");
ok(r.html.includes('hreflang="ar" href="https://stackpile.dev/ar/tool/pdf-merge"'), "ar hreflang");
ok(r.html.includes("__SP_LOCALE=\"de\""), "locale boot script");
ok(!/<title>[^<]*Merge PDF Online Free/.test(r.html), "title localized, not English formula");

/* Arabic home RTL */
r = await get("/ar/");
ok(r.html.includes('<html lang="ar" dir="rtl"'), "ar rtl");
ok(r.html.includes('rel="canonical" href="https://stackpile.dev/ar/"'), "ar canonical");

/* English page carries hreflang cluster */
r = await get("/tool/pdf-merge");
ok(r.html.includes('hreflang="de" href="https://stackpile.dev/de/tool/pdf-merge"'), "english page hreflang de");
ok(r.html.includes('rel="canonical" href="https://stackpile.dev/tool/pdf-merge"'), "english canonical unchanged");

/* Article localized URL redirects to English */
r = await get("/fr/blog/stackpile-offline-install-guide");
ok(r.status === 301 && r.loc === "/blog/stackpile-offline-install-guide", "fr article 301 to english");

/* Sitemaps + data coverage */
for (const lang of ["es", "fr", "de", "pt", "id", "vi", "ar"]) {
  const data = JSON.parse(fs.readFileSync(path.join(ROOT, "assets/i18n-static", lang + ".json"), "utf8"));
  const n = Object.keys(data.routes).length;
  ok(n >= 1180, lang + " static routes " + n);
  const sm = fs.readFileSync(path.join(ROOT, "sitemap-i18n-" + lang + ".xml"), "utf8");
  ok((sm.match(/<loc>/g) || []).length >= n, lang + " sitemap count >= static data (blog urls add)");
}
const index = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");
ok(index.includes("sitemap-i18n-de.xml") && index.includes("sitemap-tools.xml"), "sitemap index children");

/* Batch 4: server FAQ swap / strip */
r = await get("/de/");
ok(r.html.includes('id="homeFaq"'), "de home keeps FAQ section");
ok(!r.html.includes("Are my files uploaded anywhere?"), "de home FAQ not English");
ok(r.html.includes("Sechzehn internationale Sprachen"), "de home new language FAQ");
ok(!r.html.includes("Coverage is fullest"), "de home stale FAQ gone");
r = await get("/de/tool/pdf-merge");
ok(!r.html.includes('id="homeFaq"'), "de tool strips baked FAQ");
r = await get("/ar/");
ok(r.html.includes('id="homeFaq"') && !r.html.includes("Are my files uploaded anywhere?"), "ar home FAQ localized");
ok(!r.html.includes("localSt") || r.html.includes("localStorage"), "ar FAQ no substring corruption");
r = await get("/");
ok(r.html.includes("Are my files uploaded anywhere?"), "english home FAQ intact");
ok(r.html.includes("Sixteen international languages"), "english home new language FAQ");
ok(!r.html.includes("Coverage is fullest"), "english stale FAQ gone");
for (const lang of ["es","fr","de","pt","id","vi","ar","ja","it","nl","pl","tr","ru","uk","zh","ko"]) {
  const data = JSON.parse(fs.readFileSync(path.join(ROOT, "assets/i18n-static", lang + ".json"), "utf8"));
  ok((data.faq || []).length >= 180, lang + " faq pairs " + (data.faq || []).length);
}

console.log("i18n-static:", pass, "pass,", fail, "fail");
process.exit(fail ? 1 : 0);
