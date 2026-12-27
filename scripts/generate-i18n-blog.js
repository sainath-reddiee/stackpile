#!/usr/bin/env node
/* Localized blog/guide articles (Batch 3 + tranche 2).
 * Sources (outside repo, same pattern as tranche 1):
 *   ~/workspace/stackpile-blog-i18n-src/en.json          tranche 1 English (52 pipeline)
 *   ~/workspace/stackpile-blog-i18n-src/out/<lang>.json  tranche 1 de/fr/es/pt/ja
 *   ~/workspace/stackpile-blog-i18n-src/tranche2/en100.json        tranche 2 English (100 PDF/image/data)
 *   ~/workspace/stackpile-blog-i18n-src/tranche2/en-pipeline.json  tranche 2 English (52 pipeline)
 *   ~/workspace/stackpile-blog-i18n-src/tranche2/out2/<lang>100.json    de/fr/es/pt/ja x 100
 *   ~/workspace/stackpile-blog-i18n-src/tranche2/out2/<lang>-pipe.json  other 11 locales x 52 pipeline
 * Emits:
 *   assets/i18n-blog/<lang>.json     {v,lang,articles:{slug:[title,desc,body]}}
 *   functions/i18n-blog-index.js     {slug:[lang,...]} for middleware routing
 *   sitemap-i18n-<lang>.xml          static routes + translated blog URLs
 * Coverage: de/fr/es/pt/ja = 152 articles (52 pipeline + 100 guides);
 * id/vi/ar/it/nl/pl/tr/ru/uk/zh/ko = 52 pipeline guides.
 * Untranslated articles are absent everywhere: middleware 301s
 * /<lang>/blog/<slug> to English, no fake hreflang, no sitemap entry.
 * Validation is fail-hard: exact slug set per locale, HTML tag sequence
 * identical per article, hrefs exactly the localization rule (static
 * routes and translated blog slugs get /<lang> prefix, everything else
 * unchanged), no empty fields, title/body actually translated.
 * Accuracy: reviewed machine/agent translation, not human-certified.
 */
const fs = require("fs");
const path = require("path");
const { createLastmod, I18N_STATE } = require("./lib-sitemap-lastmod");
const ROOT = path.join(__dirname, "..");
const SRC = path.join(process.env.HOME, "workspace/stackpile-blog-i18n-src");
const T2 = path.join(SRC, "tranche2");
const ORIGIN = "https://stackpile.dev";
const i18nLm = createLastmod(I18N_STATE);
const LANGS5 = ["de", "fr", "es", "pt", "ja"];
const LANGS11 = ["id", "vi", "ar", "it", "nl", "pl", "tr", "ru", "uk", "zh", "ko"];
const LANGS = LANGS5.concat(LANGS11);

const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const enPipe = readJson(path.join(SRC, "en.json"));
const en100 = readJson(path.join(T2, "en100.json"));
const pipeSlugs = Object.keys(enPipe).sort();
const guideSlugs = Object.keys(en100).sort();
if (pipeSlugs.length !== 52) throw new Error("pipeline tranche " + pipeSlugs.length + " != 52");
if (guideSlugs.length !== 100) throw new Error("guide tranche " + guideSlugs.length + " != 100");

const tagNames = (s) => (s.match(/<[a-z][^>]*>/gi) || [])
  .map((t) => t.match(/^<([a-z0-9]+)/i)[1].toLowerCase());
const hrefs = (s) => [...s.matchAll(/href="([^"]*)"/g)].map((m) => m[1]);

function localizeHref(h, lang, staticRoutes, blogSlugs) {
  if (!h.startsWith("/") || h.startsWith("//")) return h;
  const cut = h.search(/[?#]/);
  const p = cut < 0 ? h : h.slice(0, cut);
  const suffix = cut < 0 ? "" : h.slice(cut);
  if (p.startsWith("/blog/"))
    return blogSlugs.has(p.slice(6)) ? "/" + lang + p + suffix : h;
  if (staticRoutes.has(p)) return "/" + lang + (p === "/" ? "/" : p) + suffix;
  return h;
}

fs.mkdirSync(path.join(ROOT, "assets/i18n-blog"), { recursive: true });
const index = {};
const report = [];
for (const lang of LANGS) {
  const stat = readJson(path.join(ROOT, "assets/i18n-static", lang + ".json"));
  const staticRoutes = new Set(Object.keys(stat.routes));
  const blogSlugs = new Set(LANGS5.includes(lang) ? pipeSlugs.concat(guideSlugs) : pipeSlugs);
  const merged = {};
  const addSource = (file, en, label) => {
    const tr = readJson(file);
    const got = Object.keys(tr).sort();
    const want = Object.keys(en).sort();
    if (JSON.stringify(got) !== JSON.stringify(want))
      throw new Error(lang + " " + label + ": slug set mismatch " + got.length + " vs " + want.length);
    for (const slug of want) {
      if (merged[slug]) throw new Error(lang + "/" + slug + ": duplicate source");
      merged[slug] = { a: tr[slug], e: en[slug] };
    }
  };
  if (LANGS5.includes(lang)) {
    addSource(path.join(SRC, "out", lang + ".json"), enPipe, "tranche1");
    addSource(path.join(T2, "out2", lang + "100.json"), en100, "tranche2-guides");
  } else {
    addSource(path.join(T2, "out2", lang + "-pipe.json"),
      readJson(path.join(T2, "en-pipeline.json")), "tranche2-pipeline");
  }
  const slugs = Object.keys(merged).sort();
  if (slugs.length !== blogSlugs.size)
    throw new Error(lang + ": merged " + slugs.length + " != expected " + blogSlugs.size);
  const articles = {};
  for (const slug of slugs) {
    const { a, e } = merged[slug];
    if (!a.title || !a.desc || !a.body) throw new Error(lang + "/" + slug + ": empty field");
    if (a.title === e.title || a.body === e.body)
      throw new Error(lang + "/" + slug + ": untranslated title/body");
    const ta = tagNames(a.body), te = tagNames(e.body);
    if (JSON.stringify(ta) !== JSON.stringify(te))
      throw new Error(lang + "/" + slug + ": tag sequence mismatch " + ta.length + " vs " + te.length);
    /* Relocalize internal hrefs to current coverage: tranche 1 bodies
       predate the guide translations, so blog links that were English
       now point at the localized article where it exists. */
    const body = a.body.replace(/href="([^"]*)"/g, (m, h) => {
      const bare = h.replace(new RegExp("^/" + lang + "(?=/|$)"), "") || "/";
      return 'href="' + localizeHref(bare, lang, staticRoutes, blogSlugs) + '"';
    });
    const ha = hrefs(body);
    const he = hrefs(e.body).map((h) => localizeHref(h, lang, staticRoutes, blogSlugs));
    if (JSON.stringify(ha) !== JSON.stringify(he))
      throw new Error(lang + "/" + slug + ": href mismatch " +
        JSON.stringify(ha.filter((h, i) => h !== he[i])) + " vs " +
        JSON.stringify(he.filter((h, i) => h !== ha[i])));
    articles[slug] = [a.title, a.desc, body];
    (index[slug] = index[slug] || []).push(lang);
  }
  fs.writeFileSync(path.join(ROOT, "assets/i18n-blog", lang + ".json"),
    JSON.stringify({ v: 1, lang, articles }));
  const staticUrls = Object.keys(stat.routes).sort().map((p) => {
    const e = (stat.routes[p] || []);
    const key = "/" + lang + (p === "/" ? "/" : p);
    const lastmod = i18nLm.lastmodFor(key, [e[0] || "", e[1] || "", e[2] || ""]);
    return { loc: ORIGIN + key, lastmod };
  });
  const blogUrls = slugs.map((s) => {
    const a = articles[s];
    const key = "/" + lang + "/blog/" + s;
    const lastmod = i18nLm.lastmodFor(key, [a[0] || "", a[1] || "", String((a[2] || "").length)]);
    return { loc: ORIGIN + key, lastmod };
  });
  const urls = staticUrls.concat(blogUrls);
  const xml = ['<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    .concat(urls.map((u) => "  <url><loc>" + u.loc + "</loc><lastmod>" + u.lastmod + "</lastmod></url>"))
    .concat(["</urlset>", ""]).join("\n");
  fs.writeFileSync(path.join(ROOT, "sitemap-i18n-" + lang + ".xml"), xml);
  report.push(lang + ": articles=" + slugs.length + " sitemapUrls=" + urls.length);
}
fs.writeFileSync(path.join(ROOT, "functions/i18n-blog-index.js"),
  "/* Generated by scripts/generate-i18n-blog.js. Translated blog articles:\n" +
  "   slug -> locales that have it. Middleware routes /<lang>/blog/<slug>\n" +
  "   only for these; everything else 301s to the English article. */\n" +
  "export default " + JSON.stringify(index) + ";\n");
/* Refresh sitemap.xml index lastmod from child files. This generator
   rewrites every sitemap-i18n-*.xml but previously never touched the
   index, so the index kept a stale lastmod and Google could skip
   recrawling children that had gained ~1,282 blog URLs each. */
i18nLm.save(true);
try {
  const children = ["sitemap-pages.xml", "sitemap-tools.xml", "sitemap-blog.xml"]
    .concat(fs.readdirSync(ROOT).filter((f) => /^sitemap-(i18n-[a-z]+|skills)\.xml$/.test(f)).sort()); // incl. skills child — index rebuild must not drop it
  const childLastmod = (c) => {
    let maxDate = "";
    try {
      for (const m of fs.readFileSync(path.join(ROOT, c), "utf8").matchAll(/<lastmod>([^<]+)<\/lastmod>/g))
        if (m[1] > maxDate) maxDate = m[1];
    } catch (e) {}
    return maxDate || i18nLm.today;
  };
  const indexXml = ['<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    .concat(children.map((c) => "  <sitemap>\n    <loc>" + ORIGIN + "/" + c +
      "</loc>\n    <lastmod>" + childLastmod(c) + "</lastmod>\n  </sitemap>"))
    .concat(["</sitemapindex>", ""]).join("\n");
  fs.writeFileSync(path.join(ROOT, "sitemap.xml"), indexXml);
} catch (e) { console.error("sitemap index refresh failed:", e.message); }
console.log(report.join("\n"));
console.log("index slugs:", Object.keys(index).length,
  "article-locale pairs:", Object.values(index).reduce((n, l) => n + l.length, 0));
