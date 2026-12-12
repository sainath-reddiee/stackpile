/**
 * Build sitemap.xml from tool ids in assets/js/app-part-*.js and static routes.
 * Run: node scripts/generate-sitemap.js
 */
const fs = require("fs");
const path = require("path");
const { articleFiles } = require("./lib-registry");

const ORIGIN = process.env.SITE_ORIGIN || "https://stackpile.dev";
const ROOT = path.join(__dirname, "..");
const JS_DIR = path.join(ROOT, "assets", "js");

/* /search, /recent, /favorites and /settings are deliberately absent:
   per-device utility pages, flagged noindex (x:1) in route-meta.
   /page/audit is also absent: owner-only page, noindex, not for the public. */
const STATIC_PATHS = [
  "/",
  "/categories",
  "/blog",
  "/discovery",
  "/directory",
  "/page/privacy",
  "/page/security",
  "/page/about",
  "/page/bug",
  "/page/feature",
  "/page/terms",
  "/page/refunds",
  "/page/cookies",
  "/page/contact",
  "/page/coffee",
  "/page/sponsors",
];

const CAT_SLUGS = [
  "data-formats",
  "sql-databases",
  "data-engineering",
  "developer",
  "ai-tools",
  "agent-skills",
  "medical-coding",
  "health",
  "pdf",
  "images",
  "media",
  "files",
  "text",
  "security",
  "design",
  "business-finance",
  "money",
  "social-marketing",
  "utilities",
  "students",
  "productivity",
  "office",
];

/* Non-working placeholder tools: excluded here (tool + blog twin) and
   flagged noindex (x:1) in route-meta. Keep in sync with
   scripts/generate-route-meta.js. */
const DEFERRED_TOOLS = new Set([
  "dns-deferred", "responsive-deferred", "youtube-deferred",
  "pdf-exotic-deferred", "pdf-deskew-deferred",
]);

function scanIdsFromText(text, ids) {
  const re = /\{id:"([^"]+)"/g;
  let m;
  while ((m = re.exec(text))) ids.add(m[1]);
}

function collectToolIds() {
  const ids = new Set();
  for (const name of fs.readdirSync(JS_DIR)) {
    if (
      !/^app-part-\d+\.js$/.test(name) &&
      name !== "app-02.js" &&
      name !== "studios-pro.js" &&
      name !== "pdf-extras.js" &&
      !/^office-(sheet|doc|slides-ui|convert)\.js$/.test(name) &&
      !/^med-ri-[a-z]\.js$/.test(name)
    )
      continue;
    if (/^med-ri-[a-z]\.js$/.test(name)) {
      /* these files also hold non-tool records with an id field, so keep only tool ids */
      const found = new Set();
      scanIdsFromText(fs.readFileSync(path.join(JS_DIR, name), "utf8"), found);
      found.forEach((id) => /^med-/.test(id) && ids.add(id));
      continue;
    }
    scanIdsFromText(fs.readFileSync(path.join(JS_DIR, name), "utf8"), ids);
  }
  scanIdsFromText(fs.readFileSync(path.join(ROOT, "index.html"), "utf8"), ids);
  /* tools split into assets/tools/*.js are listed in the manifest */
  try {
    Object.keys(JSON.parse(fs.readFileSync(path.join(ROOT, "assets", "tools", "manifest.json"), "utf8"))).forEach((id) => ids.add(id));
  } catch (e) {}
  /* Agent Skills and platform presets are generated from the SKILLS / SK_PRESETS tables in app-02.js */
  const a02 = fs.readFileSync(path.join(JS_DIR, "app-02.js"), "utf8");
  const table = (name) => {
    const i = a02.indexOf("var " + name + "=[");
    if (i < 0) return [];
    const j = a02.indexOf("\n];", i);
    const out = [];
    const re = /^\["([a-z0-9-]+)"/gm;
    let m;
    const chunk = a02.slice(i, j);
    while ((m = re.exec(chunk))) out.push(m[1]);
    return out;
  };
  table("SKILLS").forEach((slug) => ids.add("skill-" + slug));
  table("SK_PRESETS").forEach((slug) => ids.add("preset-" + slug));
  ids.delete("skill-");
  ids.delete("preset-");
  ids.delete("oc-");
  /* One-pair converters are rows in a table: ["csv","xlsx","Title","desc"].
     Scan ONLY the PAIRS block: earlier arrays in the same file match the
     row shape and must not invent or poison oc-* ids. */
  const conv = fs.readFileSync(path.join(JS_DIR, "office-convert.js"), "utf8");
  const start = conv.indexOf("var PAIRS=OFFICE.convertPairs=[");
  if (start >= 0) {
    const end = conv.indexOf("\n];", start);
    const block = conv.slice(start, end < 0 ? undefined : end);
    const pr = /\["([a-z]+)","([a-z]+)","[^"]+","/g;
    let pm;
    while ((pm = pr.exec(block))) ids.add("oc-" + pm[1] + "-" + pm[2]);
  }
  DEFERRED_TOOLS.forEach((id) => ids.delete(id));
  return [...ids].sort();
}

function collectArticleSlugs() {
  const slugs = new Set();
  for (const file of articleFiles()) {
    const text = fs.readFileSync(file, "utf8");
    const re = /\{\s*"?slug"?:\s*"([^"]+)"/g;
    let m;
    while ((m = re.exec(text))) slugs.add(m[1]);
  }
  DEFERRED_TOOLS.forEach((id) => slugs.delete(id));
  return slugs;
}

function xmlEscape(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function loc(pathname) {
  return xmlEscape(ORIGIN + pathname);
}

function urlEntry(pathname, priority, changefreq) {
  const lastmod = new Date().toISOString().slice(0, 10);
  let x = "  <url>\n    <loc>" + loc(pathname) + "</loc>\n    <lastmod>" + lastmod + "</lastmod>\n";
  if (changefreq) x += "    <changefreq>" + changefreq + "</changefreq>\n";
  if (priority) x += "    <priority>" + priority + "</priority>\n";
  x += "  </url>\n";
  return x;
}

const toolIds = collectToolIds();
const manualSlugs = collectArticleSlugs();
const urls = [];

STATIC_PATHS.forEach((p) => urls.push(urlEntry(p, p === "/" ? "1.0" : "0.7", "weekly")));
CAT_SLUGS.forEach((s) => urls.push(urlEntry("/" + s, "0.8", "weekly")));
toolIds.forEach((id) => urls.push(urlEntry("/tool/" + id, "0.6", "monthly")));
manualSlugs.forEach((slug) => urls.push(urlEntry("/blog/" + slug, "0.7", "monthly")));
toolIds.forEach((id) => {
  if (!manualSlugs.has(id)) urls.push(urlEntry("/blog/" + id, "0.5", "monthly"));
});

const body =
  '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.join("") +
  "</urlset>\n";

const out = path.join(ROOT, "sitemap.xml");
fs.writeFileSync(out, body, "utf8");
console.log("Wrote", out, "—", urls.length, "URLs,", toolIds.length, "tools");