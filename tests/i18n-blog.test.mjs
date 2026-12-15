/* Batch 3 localized blog guides: routing, body, hreflang, sitemaps. */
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

const slugs = Object.keys(BLOG_INDEX);
ok(slugs.length === 52, "52 translated slugs, got " + slugs.length);
for (const lang of ["de", "fr", "es", "pt", "ja"]) {
  const pack = JSON.parse(fs.readFileSync(path.join(ROOT, "assets/i18n-blog", lang + ".json"), "utf8"));
  ok(Object.keys(pack.articles).length === 52, lang + " pack 52 articles");
  ok(slugs.every((s) => BLOG_INDEX[s].includes(lang)), lang + " index covers all slugs");
  const sm = fs.readFileSync(path.join(ROOT, "sitemap-i18n-" + lang + ".xml"), "utf8");
  ok((sm.match(new RegExp("/" + lang + "/blog/pipeline-", "g")) || []).length === 52,
    lang + " sitemap 52 blog urls");
}

const d = __prerenderTest.decide;
const slug = "pipeline-merge-compress-redact-protect-pdf";
ok(d("GET", "/de/blog/" + slug, "text/html").locale === "de", "de translated article routes");
ok(d("GET", "/de/blog/sql-lineage", "text/html").action === "redirect", "untranslated article redirects");
ok(d("GET", "/ar/blog/" + slug, "text/html").action === "redirect", "ar (no blog pack) redirects");

let r = await get("/de/blog/" + slug);
ok(r.status === 200, "de article 200");
ok(r.html.includes('<html lang="de"'), "de article html lang");
ok(r.html.includes('rel="canonical" href="https://stackpile.dev/de/blog/' + slug + '"'), "de article canonical");
ok(r.html.includes('hreflang="fr" href="https://stackpile.dev/fr/blog/' + slug + '"'), "hreflang fr article");
ok(r.html.includes('hreflang="pt-BR" href="https://stackpile.dev/pt/blog/' + slug + '"'), "hreflang pt-BR article");
ok(!r.html.includes('hreflang="ar" href="https://stackpile.dev/ar/blog/'), "no fake ar hreflang");
ok(r.html.includes('"inLanguage":"de"'), "Article JSON-LD de");
const dePack = JSON.parse(fs.readFileSync(path.join(ROOT, "assets/i18n-blog/de.json"), "utf8"));
ok(r.html.includes(dePack.articles[slug][0]), "de article title/body present");
ok(!r.html.includes("Sending documents out usually needs four passes"), "English body not served");

r = await get("/blog/" + slug);
ok(r.html.includes('hreflang="de" href="https://stackpile.dev/de/blog/' + slug + '"'), "english article hreflang de");
ok(!r.html.includes('hreflang="ar" href="https://stackpile.dev/ar/blog/'), "english article no fake ar");

r = await get("/fr/blog/sql-lineage");
ok(r.status === 301 && r.loc === "/blog/sql-lineage", "fr untranslated 301 english");

console.log("i18n-blog:", pass, "pass,", fail, "fail");
process.exit(fail ? 1 : 0);
