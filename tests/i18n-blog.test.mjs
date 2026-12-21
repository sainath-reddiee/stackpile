/* Localized blog guides (Batch 3 + tranche 2): routing, body, hreflang, sitemaps.
   Coverage: de/fr/es/pt/ja = 152 articles (52 pipeline + 100 PDF/image/data
   guides); id/vi/ar/it/nl/pl/tr/ru/uk/zh/ko = 52 pipeline guides. */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { onRequest, __prerenderTest } from "../functions/_middleware.js";
import BLOG_INDEX from "../functions/i18n-blog-index.js";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const shell = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL", m); } };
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

function loadPack(lang){const man=JSON.parse(fs.readFileSync(path.join(ROOT,"assets/i18n-blog",lang+".json"),"utf8"));if(!man.parts)return man;const pack={articles:{}};for(const part of man.parts)Object.assign(pack.articles,JSON.parse(fs.readFileSync(path.join(ROOT,"assets/i18n-blog",part),"utf8")).articles);return pack;}
const LANGS5 = ["de", "fr", "es", "pt", "ja"];
const LANGS11 = ["id", "vi", "ar", "it", "nl", "pl", "tr", "ru", "uk", "zh", "ko"];
const slugs = Object.keys(BLOG_INDEX);
ok(slugs.length === 1282, "1282 translated slugs, got " + slugs.length);
const pipeSlugs = slugs.filter((s) => s.startsWith("pipeline-"));
ok(pipeSlugs.length === 52, "52 pipeline slugs, got " + pipeSlugs.length);
ok(pipeSlugs.every((s) => BLOG_INDEX[s].length === 16), "pipeline slugs in all 16 locales");
ok(slugs.filter((s) => !s.startsWith("pipeline-"))
  .every((s) => BLOG_INDEX[s].length >= 5), "guide slugs in at least 5 locales");
for (const lang of LANGS5.concat(LANGS11)) {
  const want = 1282;
  const pack = loadPack(lang);
  ok(Object.keys(pack.articles).length === want, lang + " pack " + want + " articles");
  ok(slugs.filter((s) => BLOG_INDEX[s].includes(lang)).length === want,
    lang + " index covers " + want + " slugs");
  ok(Object.keys(pack.articles).every((s) => BLOG_INDEX[s].includes(lang)),
    lang + " pack/index agree");
  const sm = fs.readFileSync(path.join(ROOT, "sitemap-i18n-" + lang + ".xml"), "utf8");
  ok((sm.match(new RegExp("<loc>https://stackpile\\.dev/" + lang + "/blog/", "g")) || []).length === want,
    lang + " sitemap " + want + " blog urls");
}

const d = __prerenderTest.decide;
const slug = "pipeline-merge-compress-redact-protect-pdf";
const guide = "merge-pdf-pages-in-order";
ok(d("GET", "/de/blog/" + slug, "text/html").locale === "de", "de pipeline article routes");
ok(d("GET", "/ar/blog/" + slug, "text/html").locale === "ar", "ar pipeline article routes");
ok(d("GET", "/de/blog/" + guide, "text/html").locale === "de", "de guide routes");
ok(d("GET", "/ar/blog/" + guide, "text/html").locale === "ar", "ar guide routes");
ok(d("GET", "/de/blog/no-such-article-xyz", "text/html").action === "notfound", "unknown article 404");

let r = await get("/de/blog/" + slug);
ok(r.status === 200, "de article 200");
ok(r.html.includes('<html lang="de"'), "de article html lang");
ok(r.html.includes('rel="canonical" href="https://stackpile.dev/de/blog/' + slug + '"'), "de article canonical");
ok(r.html.includes('hreflang="fr" href="https://stackpile.dev/fr/blog/' + slug + '"'), "hreflang fr article");
ok(r.html.includes('hreflang="pt-BR" href="https://stackpile.dev/pt/blog/' + slug + '"'), "hreflang pt-BR article");
ok(r.html.includes('hreflang="ar" href="https://stackpile.dev/ar/blog/' + slug + '"'),
  "hreflang ar pipeline article (tranche 2)");
ok(r.html.includes('hreflang="zh-CN" href="https://stackpile.dev/zh/blog/' + slug + '"'),
  "hreflang zh-CN pipeline article");
ok(r.html.includes('"inLanguage":"de"'), "Article JSON-LD de");
const dePack = loadPack("de");
ok(r.html.includes(dePack.articles[slug][0]), "de article title/body present");
ok(!r.html.includes("Sending documents out usually needs four passes"), "English body not served");

/* Guide article: hreflang restricted to the 5 translated locales. */
r = await get("/de/blog/" + guide);
ok(r.status === 200, "de guide 200");
ok(r.html.includes(dePack.articles[guide][0]), "de guide title present");
ok(r.html.includes('hreflang="ja" href="https://stackpile.dev/ja/blog/' + guide + '"'),
  "hreflang ja guide");
ok(r.html.includes('hreflang="ar" href="https://stackpile.dev/ar/blog/' + guide + '"'), "hreflang ar guide");
ok(!r.html.includes("To merge PDFs in a chosen order"), "English guide body not served");
ok(r.html.includes('href="/de/tool/pdf-merge"'), "guide tool link localized");
/* pdf-altmerge is translated into all 16 locales since the complete
   language programme, so the guide link localizes like tool links. */
ok(r.html.includes('href="/de/blog/pdf-altmerge"'),
  "guide link to translated article localized");

/* Arabic pipeline article: RTL + localized body. */
r = await get("/ar/blog/" + slug);
ok(r.status === 200, "ar pipeline article 200");
ok(r.html.includes('<html lang="ar" dir="rtl"'), "ar article rtl");
const arPack = loadPack("ar");
ok(r.html.includes(arPack.articles[slug][0]), "ar article title present");
ok(r.html.includes('href="/ar/tool/pdf-merge"'), "ar tool link localized");

r = await get("/blog/" + slug);
ok(r.html.includes('hreflang="de" href="https://stackpile.dev/de/blog/' + slug + '"'), "english article hreflang de");
ok(r.html.includes('hreflang="ar" href="https://stackpile.dev/ar/blog/' + slug + '"'),
  "english pipeline article hreflang ar");
r = await get("/blog/" + guide);
ok(r.html.includes('hreflang="de" href="https://stackpile.dev/de/blog/' + guide + '"'),
  "english guide hreflang de");
ok(r.html.includes('hreflang="ar" href="https://stackpile.dev/ar/blog/' + guide + '"'), "english guide hreflang ar");

r = await get("/fr/blog/no-such-article-xyz");
ok(r.status === 404, "fr unknown article 404");
r = await get("/ar/blog/no-such-article-xyz");
ok(r.status === 404, "ar unknown article 404");

console.log("i18n-blog:", pass, "pass,", fail, "fail");
process.exit(fail ? 1 : 0);
