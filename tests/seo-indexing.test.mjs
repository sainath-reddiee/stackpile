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
console.log("seo-indexing:", n, "assertions passed");
