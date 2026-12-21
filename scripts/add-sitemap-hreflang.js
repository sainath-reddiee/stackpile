#!/usr/bin/env node
/* Add hreflang annotations (xhtml:link alternates) to every child sitemap.
 *
 * The <head> already carries a reciprocal hreflang cluster on each page;
 * this repeats it in the sitemaps, which is the signal Google reads
 * first for a large multilingual site. Alternates are built only from
 * URLs that actually exist in the locale sitemaps, so a translated page
 * lists exactly the siblings that exist (articles: translated locales
 * only), matching the head tags the middleware emits.
 *
 * Idempotent: existing xhtml:link lines are stripped first. Run it LAST,
 * after generate-sitemap.js, generate-i18n-static.js and
 * generate-i18n-blog.js (each of those rewrites its sitemap from scratch):
 *
 *   node scripts/add-sitemap-hreflang.js
 */
"use strict";
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const ORIGIN = "https://stackpile.dev";

const localesSrc = fs.readFileSync(path.join(ROOT, "functions/i18n-locales.js"), "utf8");
const LOCALES = JSON.parse(localesSrc.slice(localesSrc.indexOf("{"), localesSrc.lastIndexOf("}") + 1));
const langs = Object.keys(LOCALES).sort();

const URL_RE = /<url>([\s\S]*?)<\/url>/g;
const LOC_RE = /<loc>([^<]+)<\/loc>/;
const stripAlt = (x) => x.replace(/\s*<xhtml:link\b[^>]*\/>/g, "");

/* 1. which localized URLs exist, per language */
const exists = new Set();
for (const lang of langs) {
  const f = path.join(ROOT, "sitemap-i18n-" + lang + ".xml");
  if (!fs.existsSync(f)) continue;
  for (const m of fs.readFileSync(f, "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)) exists.add(m[1]);
}
const localized = (basePath, lang) => ORIGIN + "/" + lang + (basePath === "/" ? "/" : basePath);

function altLines(basePath, indent) {
  const alts = [];
  for (const lang of langs) {
    const u = localized(basePath, lang);
    if (exists.has(u)) alts.push([LOCALES[lang].hreflang, u]);
  }
  if (!alts.length) return null;
  const en = ORIGIN + basePath;
  const all = [["x-default", en], ["en", en]].concat(alts);
  return all.map(([h, u]) => indent + '<xhtml:link rel="alternate" hreflang="' + h + '" href="' + u + '"/>').join("\n");
}

function processFile(file, kind) {
  const full = path.join(ROOT, file);
  let xml = stripAlt(fs.readFileSync(full, "utf8"));
  xml = xml.replace(/<urlset\b[^>]*>/, (t) =>
    /xmlns:xhtml=/.test(t) ? t : t.replace(/>$/, ' xmlns:xhtml="http://www.w3.org/1999/xhtml">'));
  let n = 0;
  xml = xml.replace(URL_RE, (whole, inner) => {
    const loc = (inner.match(LOC_RE) || [])[1];
    if (!loc || !loc.startsWith(ORIGIN)) return whole;
    let p = loc.slice(ORIGIN.length) || "/";
    if (kind === "i18n") {
      const m = /^\/([a-z]{2})(\/.*)?$/.exec(p);
      if (!m || !LOCALES[m[1]]) return whole;
      p = m[2] || "/";
    }
    const lines = altLines(p, "");
    if (!lines) return whole;
    n++;
    // keep the single-line <url> form for i18n sitemaps
    const body = inner.replace(/\s+$/, "");
    return "<url>" + body + "\n" + lines.split("\n").map((l) => "    " + l).join("\n") + "\n  </url>";
  });
  fs.writeFileSync(full, xml);
  return n;
}

const report = [];
for (const f of ["sitemap-pages.xml", "sitemap-tools.xml", "sitemap-blog.xml"]) {
  if (fs.existsSync(path.join(ROOT, f))) report.push(f + ": " + processFile(f, "en") + " urls annotated");
}
for (const lang of langs) {
  const f = "sitemap-i18n-" + lang + ".xml";
  if (fs.existsSync(path.join(ROOT, f))) {
    const n = processFile(f, "i18n");
    const bytes = fs.statSync(path.join(ROOT, f)).size;
    report.push(f + ": " + n + " urls annotated, " + (bytes / 1048576).toFixed(1) + " MB");
    if (bytes > 45 * 1048576) console.error("WARNING: " + f + " approaches the 50 MB sitemap limit");
  }
}
console.log(report.join("\n"));
