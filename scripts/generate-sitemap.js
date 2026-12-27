/**
 * Build sitemap.xml from tool ids in assets/js/app-part-*.js and static routes.
 * Run: node scripts/generate-sitemap.js
 */
const fs = require("fs");
const path = require("path");
const { articleFiles } = require("./lib-registry");
const { createLastmod, EN_STATE } = require("./lib-sitemap-lastmod");

const ORIGIN = process.env.SITE_ORIGIN || "https://stackpile.dev";
const ROOT = path.join(__dirname, "..");
const JS_DIR = path.join(ROOT, "assets", "js");

/* /search, /recent, /favorites and /settings are deliberately absent:
   per-device utility pages, flagged noindex (x:1) in route-meta. */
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
  "/page/install",
  "/page/pipelines",
  "/page/suites",
  "/page/suite-data-engineering",
  "/page/suite-gst-business",
  "/page/suite-it-incident",
  "/page/suite-medical-coding",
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
  "computer-science",
  "electrical-engineering","civil-construction","vlsi-design","it-workplace",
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
      name !== "boot-registry.js" &&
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

/* Stable lastmod: Google ignores lastmod when every URL always shows
   "today". scripts/sitemap-state.json remembers a content hash (route-meta
   title/description/kind) + date per path; the date only moves when that
   route's meta actually changes. New routes get today's date. */
let routeMeta = {};
try {
  const raw = fs.readFileSync(path.join(ROOT, "functions", "route-meta.js"), "utf8");
  routeMeta = JSON.parse(raw.replace(/^export default /, "").replace(/;\s*$/, "")).routes || {};
} catch (e) {}
const lm = createLastmod(EN_STATE);
const today = lm.today;
function lastmodFor(pathname) {
  const m = routeMeta[pathname] || {};
  return lm.lastmodFor(pathname, [m.t || "", m.d || "", m.k || "", m.dm || ""]);
}

function urlEntry(pathname, priority, changefreq) {
  let x = "  <url>\n    <loc>" + loc(pathname) + "</loc>\n    <lastmod>" + lastmodFor(pathname) + "</lastmod>\n";
  if (changefreq) x += "    <changefreq>" + changefreq + "</changefreq>\n";
  if (priority) x += "    <priority>" + priority + "</priority>\n";
  x += "  </url>\n";
  return x;
}

const toolIds = collectToolIds();
const manualSlugs = collectArticleSlugs();
/* Segmented sitemaps (pages / tools / blog) under a sitemap index, so
   Search Console coverage can be read per surface. sitemap.xml stays the
   submitted URL; it is now the index. */
const groups = { pages: [], tools: [], blog: [] };
STATIC_PATHS.forEach((p) => groups.pages.push(urlEntry(p, p === "/" ? "1.0" : "0.7", "weekly")));
CAT_SLUGS.forEach((s) => groups.pages.push(urlEntry("/" + s, "0.8", "weekly")));
toolIds.forEach((id) => groups.tools.push(urlEntry("/tool/" + id, "0.6", "monthly")));
manualSlugs.forEach((slug) => groups.blog.push(urlEntry("/blog/" + slug, "0.7", "monthly")));
toolIds.forEach((id) => {
  if (!manualSlugs.has(id)) groups.blog.push(urlEntry("/blog/" + id, "0.5", "monthly"));
});

let total = 0;
const indexEntries = [];
const childFiles = [];
for (const [name, entries] of Object.entries(groups)) {
  const body =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    entries.join("") +
    "</urlset>\n";
  const file = "sitemap-" + name + ".xml";
  childFiles.push(file);
  fs.writeFileSync(path.join(ROOT, file), body, "utf8");
  total += entries.length;
  const maxDate = entries.reduce((a, e) => {
    const d = (e.match(/<lastmod>([^<]+)<\/lastmod>/) || [])[1] || "";
    return d > a ? d : a;
  }, "");
  indexEntries.push(
    "  <sitemap>\n    <loc>" + loc("/" + file) + "</loc>\n    <lastmod>" + maxDate + "</lastmod>\n  </sitemap>\n"
  );
  console.log("Wrote", file, "—", entries.length, "URLs");
}
/* Preserve per-locale sitemaps in the index. This generator used to
   rewrite sitemap.xml with only the three English children, silently
   dropping all 16 sitemap-i18n-*.xml entries (and their lastmod) until
   generate-i18n-static.js happened to run again — Google then had no
   index path to ~39k localized URLs. Child lastmod = newest lastmod
   inside the child file, never a blanket "today". */
for (const file of fs.readdirSync(ROOT).filter((f) => /^sitemap-(i18n-[a-z]+|skills)\.xml$/.test(f)).sort()) {
  childFiles.push(file);
  let maxDate = "";
  try {
    for (const m of fs.readFileSync(path.join(ROOT, file), "utf8").matchAll(/<lastmod>([^<]+)<\/lastmod>/g))
      if (m[1] > maxDate) maxDate = m[1];
  } catch (e) {}
  indexEntries.push(
    "  <sitemap>\n    <loc>" + loc("/" + file) + "</loc>\n    <lastmod>" + (maxDate || today) + "</lastmod>\n  </sitemap>\n"
  );
}
const indexBody =
  '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  indexEntries.join("") +
  "</sitemapindex>\n";
fs.writeFileSync(path.join(ROOT, "sitemap.xml"), indexBody, "utf8");
/* Keep robots.txt Sitemap lines in sync with the index: index first,
   then every child in index order. GSC showed the index stuck at 0
   discovered while children read fine individually, so each child is
   also declared directly. Only Sitemap: lines are rewritten; all other
   robots.txt content (User-agent groups, Allow/Disallow) is preserved
   byte-for-byte. Skipped if robots.txt is absent (never invented). */
try {
  const robotsPath = path.join(ROOT, "robots.txt");
  const base = fs.readFileSync(robotsPath, "utf8").replace(/^Sitemap:.*\r?\n?/gm, "");
  const lines = ["sitemap.xml", ...childFiles].map((f) => "Sitemap: " + ORIGIN + "/" + f);
  fs.writeFileSync(robotsPath, (base.endsWith("\n") ? base : base + "\n") + lines.join("\n") + "\n", "utf8");
  console.log("Wrote robots.txt Sitemap lines —", lines.length);
} catch (e) {
  if (e.code !== "ENOENT") throw e;
}
/* Prune state for paths no longer in any sitemap. */
const live = new Set();
for (const entries of Object.values(groups))
  for (const e of entries) {
    const m = e.match(/<loc>[^<]*?stackpile\.dev([^<]*)<\/loc>/);
    if (m) live.add(m[1] || "/");
  }
for (const k of Object.keys(lm.state)) if (!live.has(k)) delete lm.state[k];
lm.save(true);
console.log("Wrote sitemap.xml (index) —", total, "URLs,", toolIds.length, "tools");
