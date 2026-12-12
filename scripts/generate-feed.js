/**
 * Build feed.xml (RSS 2.0) from blog articles in functions/route-meta.js.
 * Run after generate-route-meta.js: node scripts/generate-feed.js
 * Latest 100 articles by datePublished (route-meta dt), newest first.
 */
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const ORIGIN = process.env.SITE_ORIGIN || "https://stackpile.dev";
const raw = fs.readFileSync(path.join(ROOT, "functions", "route-meta.js"), "utf8");
const routes = JSON.parse(raw.replace(/^export default /, "").replace(/;\s*$/, "")).routes || {};
const esc = (s) => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const articles = Object.entries(routes)
  .filter(([, m]) => m.k === "article" && !m.x)
  .sort((a, b) => String(b[1].dm || b[1].dt || "").localeCompare(String(a[1].dm || a[1].dt || "")))
  .slice(0, 100);
const items = articles.map(([p, m]) => {
  const date = m.dt ? new Date(m.dt + "T00:00:00Z").toUTCString() : null;
  return "  <item>\n    <title>" + esc(m.n || m.t) + "</title>\n" +
    "    <link>" + ORIGIN + p + "</link>\n" +
    "    <guid isPermaLink=\"true\">" + ORIGIN + p + "</guid>\n" +
    (date ? "    <pubDate>" + date + "</pubDate>\n" : "") +
    "    <description>" + esc(m.d) + "</description>\n  </item>\n";
}).join("");
const body = '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<rss version="2.0"><channel>\n' +
  "  <title>Stackpile blog</title>\n" +
  "  <link>" + ORIGIN + "/blog</link>\n" +
  "  <description>Guides for Stackpile's free, private, browser-local tools for PDF, data, SQL and developers.</description>\n" +
  "  <language>en</language>\n" + items + "</channel></rss>\n";
fs.writeFileSync(path.join(ROOT, "feed.xml"), body, "utf8");
console.log("Wrote feed.xml —", articles.length, "items");
