#!/usr/bin/env node
/**
 * Rewrite sitemap-i18n-*.xml lastmod from content hashes (not "today").
 * Static routes hash i18n-static pack entries; blog URLs hash
 * title|desc|body.length from the locale pack parts. Dates only move
 * when that hash changes (scripts/sitemap-i18n-state.json).
 *
 * Also refreshes sitemap.xml index child lastmods.
 * Run: node scripts/refresh-i18n-sitemap-lastmod.js
 */
const fs = require("fs");
const path = require("path");
const { createLastmod, I18N_STATE, ROOT } = require("./lib-sitemap-lastmod");

const ORIGIN = "https://stackpile.dev";
const lm = createLastmod(I18N_STATE);

function loadStatic(lang) {
  const p = path.join(ROOT, "assets/i18n-static", lang + ".json");
  if (!fs.existsSync(p)) return null;
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

function loadBlogArticles(lang) {
  const manPath = path.join(ROOT, "assets/i18n-blog", lang + ".json");
  if (!fs.existsSync(manPath)) return {};
  const man = JSON.parse(fs.readFileSync(manPath, "utf8"));
  const articles = {};
  if (man.articles) {
    for (const [slug, art] of Object.entries(man.articles)) articles[slug] = art;
    return articles;
  }
  if (!man.parts) return articles;
  for (const part of man.parts) {
    const text = fs.readFileSync(path.join(ROOT, "assets/i18n-blog", part), "utf8");
    const partJson = JSON.parse(text);
    if (partJson.articles) Object.assign(articles, partJson.articles);
  }
  return articles;
}

function writeLocaleSitemap(lang, staticPack, blogArts) {
  const urls = [];
  const routes = (staticPack && staticPack.routes) || {};
  for (const p of Object.keys(routes).sort()) {
    const e = routes[p] || [];
    const key = "/" + lang + (p === "/" ? "/" : p);
    const lastmod = lm.lastmodFor(key, [e[0] || "", e[1] || "", e[2] || ""]);
    urls.push({ loc: ORIGIN + key, lastmod });
  }
  for (const slug of Object.keys(blogArts).sort()) {
    const a = blogArts[slug] || [];
    const key = "/" + lang + "/blog/" + slug;
    const body = a[2] || "";
    const lastmod = lm.lastmodFor(key, [a[0] || "", a[1] || "", String(body.length)]);
    urls.push({ loc: ORIGIN + key, lastmod });
  }
  const xml = ['<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    .concat(urls.map((u) => "  <url><loc>" + u.loc + "</loc><lastmod>" + u.lastmod + "</lastmod></url>"))
    .concat(["</urlset>", ""]).join("\n");
  fs.writeFileSync(path.join(ROOT, "sitemap-i18n-" + lang + ".xml"), xml);
  return urls.length;
}

function refreshIndex() {
  /* Include sitemap-skills.xml (same discovery regex as
     generate-sitemap.js): rebuilding the index from English+i18n only
     silently dropped the skills child. Sorted => skills last. */
  const children = ["sitemap-pages.xml", "sitemap-tools.xml", "sitemap-blog.xml"]
    .concat(fs.readdirSync(ROOT).filter((f) => /^sitemap-(i18n-[a-z]+|skills)\.xml$/.test(f)).sort());
  const childLastmod = (c) => {
    let maxDate = "";
    try {
      for (const m of fs.readFileSync(path.join(ROOT, c), "utf8").matchAll(/<lastmod>([^<]+)<\/lastmod>/g))
        if (m[1] > maxDate) maxDate = m[1];
    } catch (e) {}
    return maxDate || lm.today;
  };
  const index = ['<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    .concat(children.map((c) => "  <sitemap>\n    <loc>" + ORIGIN + "/" + c +
      "</loc>\n    <lastmod>" + childLastmod(c) + "</lastmod>\n  </sitemap>"))
    .concat(["</sitemapindex>", ""]).join("\n");
  fs.writeFileSync(path.join(ROOT, "sitemap.xml"), index);
}

function main() {
  const langs = fs.readdirSync(path.join(ROOT, "assets/i18n-static"))
    .filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)).sort();
  const live = new Set();
  let total = 0;
  for (const lang of langs) {
    const pack = loadStatic(lang);
    if (!pack) continue;
    const blog = loadBlogArticles(lang);
    total += writeLocaleSitemap(lang, pack, blog);
    for (const p of Object.keys(pack.routes || {}))
      live.add("/" + lang + (p === "/" ? "/" : p));
    for (const slug of Object.keys(blog))
      live.add("/" + lang + "/blog/" + slug);
    console.log(lang + ": " + Object.keys(pack.routes || {}).length + " static + " +
      Object.keys(blog).length + " blog");
  }
  for (const k of Object.keys(lm.state)) if (!live.has(k)) delete lm.state[k];
  lm.save(true);
  refreshIndex();
  console.log("refreshed", langs.length, "locale sitemaps,", total, "URLs; state keys", Object.keys(lm.state).length);
}
main();
