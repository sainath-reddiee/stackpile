// SEO/indexing regressions: one H1 per route, entity schema, sitemap/feed shape.
import fs from "fs";
import assert from "assert";
const { __prerenderTest } = await import("../functions/_middleware.js");
const shell = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const count = (s, re) => (s.match(re) || []).length;
let n = 0; const ok = (c, msg) => { assert(c, msg); n++; };

// Shell still carries its 8 headings pre-demotion (SPA markup unchanged).
ok(count(shell, /<h1[\s>]/g) === 8, "shell h1 count");
// Demotion per route kind leaves exactly the route's own shell H1.
const cases = [
  ["/", { k: "home" }, /class="hero home-h"/],
  ["/tool/pdf-merge", { k: "tool" }, /id="toolName"/],
  ["/pdf", { k: "category" }, /id="catTitle"/],
  ["/blog", { k: "page" }, />Blog</],
  ["/discovery", { k: "page" }, />Discovery</],
  ["/directory", { k: "page" }, />Directory</],
  ["/blog/vs-ilovepdf", { k: "article" }, null],
  ["/page/about", { k: "page" }, null],
];
for (const [path, m, keepRe] of cases) {
  const out = __prerenderTest.demoteShellHeadings(shell, path, m);
  const h1s = out.match(/<h1[^>]*>[\s\S]*?<\/h1>/g) || [];
  if (keepRe) { ok(h1s.length === 1 && keepRe.test(h1s[0]), path + " keeps own h1: " + h1s); }
  else ok(h1s.length === 0, path + " shell h1s all demoted (prerender adds route h1)");
  ok(!out.includes("<h1 id=\"libViewTitle\""), path + " library demoted");
}
// CSS covers demoted h2 variants.
ok(fs.readFileSync(new URL("../assets/css/shell.css", import.meta.url), "utf8").includes(":is(h1,h2).hero"), "hero css h2 mirror");
ok(shell.includes('rel="alternate" type="application/rss+xml"'), "rss alternate link");
// Sitemap index + segments + feed are well-formed enough and complete.
const idx = fs.readFileSync(new URL("../sitemap.xml", import.meta.url), "utf8");
ok(idx.includes("<sitemapindex"), "sitemap index");
let total = 0;
for (const f of ["sitemap-pages.xml", "sitemap-tools.xml", "sitemap-blog.xml"]) {
  const x = fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");
  ok(x.includes("<urlset"), f + " urlset");
  total += count(x, /<url>/g);
  ok(!x.includes("/page/audit"), f + " excludes audit");
}
ok(total >= 2185, "sitemap total " + total);
const feed = fs.readFileSync(new URL("../feed.xml", import.meta.url), "utf8");
ok(count(feed, /<item>/g) === 100, "feed items");
// IndexNow key file present, content matches filename.
const keyFile = fs.readdirSync(new URL("..", import.meta.url)).find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
ok(keyFile && fs.readFileSync(new URL("../" + keyFile, import.meta.url), "utf8").trim() === keyFile.slice(0, -4), "indexnow key");
// Entity schema wired in middleware.
const mw = fs.readFileSync(new URL("../functions/_middleware.js", import.meta.url), "utf8");
ok(mw.includes('"@id": ORIGIN + "/#org"') && mw.includes("sameAs"), "org/person sameAs");
// Sitemap index lists every child (3 English + 16 locale + skills) and each
// index lastmod is at least the newest lastmod inside that child —
// a stale index lastmod lets Google skip recrawling changed children.
const idxEntries = [...idx.matchAll(/<loc>https:\/\/stackpile\.dev\/(sitemap-[a-z0-9-]+\.xml)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g)];
ok(idxEntries.length === 20, "sitemap index children " + idxEntries.length);
ok(idxEntries.some(([, f]) => f === "sitemap-skills.xml"),
  "sitemap index includes sitemap-skills.xml child");
for (const [, file, indexDate] of idxEntries) {
  const child = fs.readFileSync(new URL("../" + file, import.meta.url), "utf8");
  const maxChild = [...child.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map((m) => m[1]).sort().pop();
  ok(indexDate >= maxChild, file + " index lastmod " + indexDate + " >= child max " + maxChild);
  ok(!child.includes("/page/audit"), file + " excludes audit");
}
// Robots: crawl budget stays on pages, not API/admin; sitemap declared.
const robots = fs.readFileSync(new URL("../robots.txt", import.meta.url), "utf8");
ok(robots.includes("Disallow: /api/") && robots.includes("Disallow: /admin/"), "robots disallows api/admin");
ok(robots.includes("Sitemap: https://stackpile.dev/sitemap.xml"), "robots sitemap line");
ok(robots.includes("Sitemap: https://stackpile.dev/sitemap-skills.xml"),
  "robots declares sitemap-skills.xml directly");
ok(!/Disallow: \/(tool|blog|assets)/.test(robots), "robots keeps tools/blog/assets crawlable");
// Honest i18n lastmod: shared helper + generators must not stamp every
// locale URL "today" on every rebuild (trains Google to ignore lastmod).
ok(fs.existsSync(new URL("../scripts/lib-sitemap-lastmod.js", import.meta.url)),
  "i18n lastmod helper present");
ok(fs.existsSync(new URL("../scripts/sitemap-i18n-state.json", import.meta.url)),
  "i18n lastmod state seeded");
const genStatic = fs.readFileSync(new URL("../scripts/generate-i18n-static.js", import.meta.url), "utf8");
ok(genStatic.includes("lib-sitemap-lastmod") && genStatic.includes("lastmodFor"),
  "generate-i18n-static uses honest lastmod");
// Every script that rebuilds the sitemap index must preserve the
// skills child (generate-i18n-static/blog/refresh dropped it silently;
// generate-sitemap.js discovery regex is the shared convention).
for (const f of ["generate-sitemap.js", "generate-i18n-static.js", "generate-i18n-blog.js", "refresh-i18n-sitemap-lastmod.js"]) {
  const src = fs.readFileSync(new URL("../scripts/" + f, import.meta.url), "utf8");
  ok(src.includes("sitemap-(i18n-[a-z]+|skills)"),
    f + " index rebuild preserves sitemap-skills.xml");
}
const genBlog = fs.readFileSync(new URL("../scripts/generate-i18n-blog.js", import.meta.url), "utf8");
ok(genBlog.includes("lib-sitemap-lastmod") && genBlog.includes("lastmodFor"),
  "generate-i18n-blog uses honest lastmod");
// Untranslated locale blog: middleware 301s to English (no EN duplicate
// under /{lang}/, no fake hreflang for missing packs).
ok(mw.includes("langs.indexOf(lang) < 0") && mw.includes('action: "redirect"'),
  "untranslated locale blog 301s to English");
ok(mw.includes("i18nBlogArticleCache") && mw.includes("boundedSet"),
  "edge blog article cache bounded");
// Localized routes: baked English home grids stripped off-home and
// internal links point at localized routes (not back to English).
const locOut = __prerenderTest.localizeHtml(shell, "de", "/tool/pdf-merge", null, null, null);
ok(locOut.includes('href="/de/tool/'), "localized internal tool links");
ok(!locOut.includes('href="/tool/'), "no English tool links left on localized page");
ok(locOut.includes('href="/de/page/privacy"'), "localized page links");
ok(!locOut.includes('href="/de/assets/') && !locOut.includes('href="/de/llms.txt"'), "assets/files not localized");
const gridInner = (html, id) => {
  const m = html.match(new RegExp('id="' + id + '"[^>]*>([\\s\\S]*?)</div>'));
  return m ? m[1].trim() : null;
};
ok(gridInner(locOut, "quickGrid") === "" || gridInner(locOut, "quickGrid") === null, "baked quickGrid stripped on localized tool page");
// Rewritten responses never keep the shell ETag (stale 304 guard).
ok(mw.includes('headers.delete("etag")') && !mw.includes("if (injected) {\n      // Shell ETag"), "etag always dropped on rewrite");
console.log("seo-indexing:", n, "assertions passed");
