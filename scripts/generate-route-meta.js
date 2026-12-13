/**
 * Build functions/route-meta.js — per-route SEO meta for the edge middleware
 * (functions/_middleware.js), which rewrites title / description / canonical /
 * Open Graph / Twitter / JSON-LD in the served HTML so crawlers and link
 * previews see the right values without running JavaScript.
 *
 * Sources: the tool registry (same parsing as generate-llms-full.js),
 * manual + generated blog articles in app-part-13.js, PAGES, CATPURPOSE,
 * and the homepage FAQ in index.html.
 * Run: node scripts/generate-route-meta.js
 * Regenerate after adding tools or articles, the same way as sitemap.xml.
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { docsOrder, articleFiles } = require("./lib-registry");

const ORIGIN = process.env.SITE_ORIGIN || "https://stackpile.dev";
const ROOT = path.join(__dirname, "..");
const JS_DIR = path.join(ROOT, "assets", "js");

function unesc(s) {
  return (s || "")
    .replace(/\\u([0-9a-fA-F]{4})/g, function (_, h) { return String.fromCharCode(parseInt(h, 16)); })
    .replace(/\\"/g, '"')
    .replace(/\\\\/g, "\\")
    .replace(/\\n/g, " ")
    .replace(/\\t/g, " ");
}
function cleanText(s) {
  return unesc(s)
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, " ").trim();
}
/* Extract the {...} object starting at pos (brace-matching, string-aware
   for both ' and " quotes, so desc strings with braces do not break it). */
function extractObject(text, pos) {
  let depth = 0, quote = null, esc = false;
  for (let i = pos; i < text.length; i++) {
    const c = text[i];
    if (quote) {
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'") { quote = c; continue; }
    if (c === "{") depth++;
    else if (c === "}") { depth--; if (depth === 0) return text.slice(pos, i + 1); }
  }
  return "";
}
function field(obj, key) {
  const m = obj.match(new RegExp('"?'+key+'"?:\\s*"((?:[^"\\\\]|\\\\.)*)"'));
  return m ? m[1] : "";
}
/* Cut to at most n chars at a word boundary, with a single "…" only when
   text was actually cut. Descriptions use n=155 (see put()). */
function trunc(s, n) {
  s = (s || "").replace(/\s+/g, " ").trim();
  if (s.length <= n) return s;
  let cut = s.slice(0, n - 1);
  const sp = cut.lastIndexOf(" ");
  if (sp > 0) cut = cut.slice(0, sp);
  cut = cut.replace(/[\s.,;:!?…]+$/, "");
  return cut + "…";
}

/* Non-working placeholder tools and utility pages: keep their routes (the
   middleware serves them) but flag x:1 so it can emit noindex. They are
   also excluded from sitemap.xml by generate-sitemap.js. */
const DEFERRED_TOOLS = new Set([
  "dns-deferred", "responsive-deferred", "youtube-deferred",
  "pdf-exotic-deferred", "pdf-deskew-deferred",
]);
/* /page/audit: owner-only page, kept out of search and the sitemap. */
const NOINDEX_PATHS = new Set(["/search", "/recent", "/favorites", "/settings", "/page/audit"]);
function catSlug(c) {
  return String(c).toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

const CAT_ORDER = [
  "Data & Formats", "SQL & Databases", "Data Engineering", "Developer",
  "AI Tools", "Agent Skills", "Medical Coding", "Health", "PDF", "Images", "Media",
  "Files", "Text", "Security", "Design", "Business & Finance", "Money",
  "Social & Marketing", "Utilities", "Students", "Productivity", "Office",
];

function collectTools() {
  const tools = new Map();
  const files = [];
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
    files.push({
      file: path.join(JS_DIR, name),
      defCat: /^office-/.test(name) ? "Office" : /^med-ri-/.test(name) ? "Medical Coding" : "",
      onlyPrefix: /^med-ri-/.test(name) ? "med-" : "",
    });
  }
  files.push({ file: path.join(ROOT, "index.html"), defCat: "" });
  for (const { file, defCat, onlyPrefix } of files) {
    const text = fs.readFileSync(file, "utf8");
    const re = /\{id:"([^"]+)"/g;
    let m;
    while ((m = re.exec(text))) {
      const id = m[1];
      if (tools.has(id)) continue;
      if (/-$/.test(id)) continue;
      if (onlyPrefix && id.indexOf(onlyPrefix) !== 0) continue;
      const obj = extractObject(text, m.index);
      const cat = cleanText(field(obj, "cat")) || defCat;
      const name = cleanText(field(obj, "name")) || id;
      const desc = cleanText(field(obj, "desc"));
      tools.set(id, { id, cat, name, desc });
    }
  }
  /* Agent Skills and platform presets are generated from tables in app-02.js */
  try {
    const a02 = fs.readFileSync(path.join(JS_DIR, "app-02.js"), "utf8");
    const mapOf = (name) => {
      const i = a02.indexOf("var " + name + "=");
      if (i < 0) return {};
      const obj = extractObject(a02, a02.indexOf("{", i));
      const out = {};
      const re = /([A-Za-z0-9_]+|"[^"]+"):"((?:[^"\\]|\\.)*)"/g;
      let m;
      while ((m = re.exec(obj))) out[m[1].replace(/"/g, "")] = m[2];
      return out;
    };
    const ACRO = mapOf("SK_ACRO"), BRAND = mapOf("SK_BRAND");
    const skName = (slug) =>
      slug
        .split("-")
        .map((w, i) => {
          if (ACRO[w]) return ACRO[w];
          if (BRAND[w]) return BRAND[w];
          if (i > 0 && ["and", "or", "of", "for", "to", "on", "in"].indexOf(w) >= 0) return w;
          return w.charAt(0).toUpperCase() + w.slice(1);
        })
        .join(" ")
        .replace("CI CD", "CI/CD");
    const rows = (name) => {
      const i = a02.indexOf("var " + name + "=[");
      if (i < 0) return [];
      const chunk = a02.slice(i, a02.indexOf("\n];", i));
      return [...chunk.matchAll(/^\["([a-z0-9-]+)","((?:[^"\\]|\\.)*)"(?:,"((?:[^"\\]|\\.)*)")?/gm)];
    };
    rows("SKILLS").forEach((r) => {
      const id = "skill-" + r[1];
      if (!tools.has(id)) tools.set(id, { id, cat: "Agent Skills", name: skName(r[1]), desc: cleanText(r[3] || "") });
    });
    rows("SK_PRESETS").forEach((r) => {
      const id = "preset-" + r[1];
      if (!tools.has(id)) tools.set(id, { id, cat: "Agent Skills", name: skName(r[1]) + " (Preset)", desc: cleanText(r[2] || "") });
    });
  } catch (e) {}
  /* tools split into assets/tools/*.js are listed in the manifest; their
     name/desc/cat live in the lazy file itself — read them from there. */
  try {
    const man = JSON.parse(fs.readFileSync(path.join(ROOT, "assets", "tools", "manifest.json"), "utf8"));
    for (const id of Object.keys(man)) {
      if (tools.has(id)) continue;
      let name = (man[id] && man[id].name) || id, cat = (man[id] && man[id].cat) || "", desc = "";
      try {
        const lazy = fs.readFileSync(path.join(ROOT, "assets", "tools", man[id].file), "utf8");
        const m = lazy.match(/\{id:"/);
        if (m) {
          const obj = extractObject(lazy, m.index);
          cat = cleanText(field(obj, "cat")) || cat;
          name = cleanText(field(obj, "name")) || name;
          desc = cleanText(field(obj, "desc"));
        }
      } catch (e) {}
      tools.set(id, { id, cat, name, desc });
    }
  } catch (e) {}
  /* One-pair converters are rows in a table: ["csv","xlsx","Title","desc"].
     Scan ONLY the PAIRS block: earlier arrays in the same file (e.g. the
     format list ["xlsx","xls","ods","csv",...]) match the row shape and,
     with first-write-wins, poisoned oc-xlsx-xls (name "ods", desc "csv")
     and oc-xlsx-docx. Runtime desc is p[3] + " Free, runs in your
     browser, no upload." — mirror that here. */
  try {
    const conv = fs.readFileSync(path.join(JS_DIR, "office-convert.js"), "utf8");
    const start = conv.indexOf("var PAIRS=OFFICE.convertPairs=[");
    if (start >= 0) {
      const end = conv.indexOf("\n];", start);
      const block = conv.slice(start, end < 0 ? undefined : end);
      const pr = /\[\"([a-z]+)\",\"([a-z]+)\",\"((?:[^"\\]|\\.)*)\",\"((?:[^"\\]|\\.)*)\"/g;
      let pm;
      while ((pm = pr.exec(block))) {
        const id = "oc-" + pm[1] + "-" + pm[2];
        if (!tools.has(id)) {
          const base = cleanText(pm[4]) || ("Convert " + pm[1] + " files to " + pm[2] + " in the browser.");
          tools.set(id, {
            id, cat: "Office",
            name: cleanText(pm[3]) || (pm[1].toUpperCase() + " to " + pm[2].toUpperCase()),
            desc: base + " Free, runs in your browser, no upload.",
          });
        }
      }
    }
  } catch (e) {}
  return [...tools.values()];
}

/* TOOL_DOCS leads (assets/js/docs/*.js) give each auto guide a description
   of its own instead of a copy of the tool description. Loaded the same
   way as scripts/validate-docs.js: a vm sandbox with window.TOOL_DOCS. */
function collectToolDocs() {
  const win = { TOOL_DOCS: {} };
  const ctx = vm.createContext({ window: win, TOOL_DOCS: win.TOOL_DOCS, console });
  const dir = path.join(JS_DIR, "docs");
  try {
    /* Index load order, not alphabetical: later assignment wins in the
       browser, so the generator must see the same winner (B9 fix for
       the 10 business duplicates whose thin copy won alphabetically). */
    for (const name of docsOrder()) {
      try {
        vm.runInContext(fs.readFileSync(path.join(dir, name), "utf8"), ctx, { filename: name });
      } catch (e) {
        console.warn("warning: could not load docs file", name, "-", e.message);
      }
    }
  } catch (e) {
    console.warn("warning: could not read docs dir -", e.message);
  }
  return win.TOOL_DOCS;
}

const articleStats = { lead: 0, fallback: 0, reframed: 0, manualOrHelper: 0 };

function collectArticles(tools, toolDocs) {
  const arts = new Map();
  const text = fs.readFileSync(path.join(JS_DIR, "app-part-13.js"), "utf8");
  /* manual literal entries: {slug:"...", title:"...", excerpt:"..."}
     in app-part-13.js, plus the JSON-shaped intent entries in
     articles-intent.js ("slug":"..."). Title/excerpt/cat precede body
     in both shapes, so field() reads the entry, not body text. */
  let m;
  for (const file of articleFiles()) {
    const src = fs.readFileSync(file, "utf8");
    const re = /\{\s*"?slug"?:\s*"([^"]+)"/g;
    while ((m = re.exec(src))) {
      const obj = extractObject(src, m.index);
      const title = cleanText(field(obj, "title"));
      const excerpt = cleanText(field(obj, "excerpt"));
      const cat = cleanText(field(obj, "cat")) || "Data Engineering";
      const date = field(obj, "date");
      const updated = field(obj, "updated");
      if (title && !arts.has(m[1]))
        arts.set(m[1], { slug: m[1], title, excerpt, cat, date, updated });
    }
  }
  /* helper-generated entries: deArticle("tool","Title","Intro",...) /
     finArticle("tool","Title","Intro",...,"Category") */
  const callRe = /(?:deArticle|finArticle)\("([^"]+)","((?:[^"\\]|\\.)*)","((?:[^"\\]|\\.)*)"/g;
  while ((m = callRe.exec(text))) {
    const slug = m[1];
    if (!arts.has(slug)) arts.set(slug, { slug, title: cleanText(m[2]), excerpt: cleanText(m[3]), cat: "Data Engineering" });
  }
  articleStats.manualOrHelper = arts.size;
  /* Auto per-tool guides: "<Tool name>: how to use it" (see autoToolArticle).
     Description = the tool's TOOL_DOCS lead, NOT a copy of the tool desc
     (that made 940 byte-identical tool/blog meta descriptions). Tools with
     no docs entry yet get a guide-framed fallback, also distinct from the
     tool desc. If the lead still truncates to exactly the tool desc,
     reframe it with a "How to use <Name>:" prefix. Final truncation to
     155 chars happens in put(). */
  for (const t of tools) {
    if (!arts.has(t.id)) {
      const toolDesc = t.desc || ("Use " + t.name + " free in your browser on Stackpile. No account, no upload.");
      const lead = toolDocs[t.id] && cleanText(toolDocs[t.id].lead);
      let excerpt;
      if (lead) {
        excerpt = lead;
        articleStats.lead++;
      } else {
        excerpt = "How to use " + t.name + ": steps, tips, common mistakes and answers — free in your browser, nothing uploaded.";
        articleStats.fallback++;
      }
      if (trunc(excerpt, 155) === trunc(toolDesc, 155)) {
        excerpt = "How to use " + t.name + ": " + excerpt;
        articleStats.reframed++;
      }
      arts.set(t.id, {
        slug: t.id, title: t.name + ": how to use it",
        excerpt, cat: t.cat || "Utilities", auto: true,
      });
    }
  }
  return [...arts.values()];
}

function collectPages() {
  const pages = {};
  const text = fs.readFileSync(path.join(JS_DIR, "app-part-13.js"), "utf8");
  const start = text.indexOf("var PAGES={");
  if (start < 0) return pages;
  const end = text.indexOf("\nfunction renderPage", start);
  const block = text.slice(start, end < 0 ? undefined : end);
  const re = /([A-Za-z0-9_]+):\{title:"((?:[^"\\]|\\.)*)"/g;
  let m;
  while ((m = re.exec(block))) {
    const obj = extractObject(block, m.index + m[1].length + 1);
    pages[m[1]] = { title: cleanText(m[2]), desc: cleanText(field(obj, "desc")) };
  }
  return pages;
}

function collectCatPurpose() {
  const out = {};
  const text = fs.readFileSync(path.join(JS_DIR, "app-part-13.js"), "utf8");
  const start = text.indexOf("var CATPURPOSE={");
  if (start < 0) return out;
  const obj = extractObject(text, text.indexOf("{", start));
  const re = /"([^"]+)":"((?:[^"\\]|\\.)*)"/g;
  let m;
  while ((m = re.exec(obj))) out[m[1]] = cleanText(m[2]);
  return out;
}

function collectFaq() {
  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const sec = html.indexOf('id="homeFaq"');
  if (sec < 0) return [];
  /* Slice to the last </details> of the FAQ section, not the first
     </section>: cluster headings (or any nested section) must not cut
     collection short. The footer follows the FAQ, so bound the search. */
  const foot = html.indexOf("<footer", sec);
  const region = html.slice(sec, foot < 0 ? undefined : foot);
  const last = region.lastIndexOf("</details>");
  const block = last < 0 ? region : region.slice(0, last + "</details>".length);
  const out = [];
  /* Attributes on <details>/<summary> (name, id, open, class) are allowed.
     Answers are NOT truncated: schema text must equal the visible text
     exactly (links stripped to their text by cleanText). Guarded by
     tests/faq-parity.test.mjs. */
  const re = /<details\b[^>]*>\s*<summary\b[^>]*>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g;
  let m;
  while ((m = re.exec(block))) {
    const q = cleanText(m[1]);
    const a = cleanText(m[2]);
    if (q && a) out.push([q, a]);
  }
  return out;
}

const tools = collectTools();
const toolDocs = collectToolDocs();
const articles = collectArticles(tools, toolDocs);
const pages = collectPages();
const catPurpose = collectCatPurpose();
const faq = collectFaq();

const routes = {};
/* Titles keep the full tool name (160 is only a safety cap); descriptions
   are capped at 155 chars, cut at a word boundary. x:1 = noindex. */
const put = (p, t, d, k, extra) => {
  routes[p] = Object.assign({ t: trunc(t, 160), d: trunc(d, 155), k }, extra || {});
};

/* home */
put("/", "Stackpile: 1,000+ Free On-Device Tools & 1-Click Pipelines",
  "One free workspace for work and life — PDF, Office, images, AI, data & SQL, business, career, money, study, health and design. 1,000+ tools and 25 one-click pipelines run on your device: no uploads, no account. Installable; works offline after first visit.",
  "home", { n: "Stackpile" });

/* tools */
for (const t of tools) {
  const desc = t.desc || ("Use " + t.name + " free in your browser on Stackpile. No account, no upload.");
  const extra = { n: t.name, c: t.cat || "Utilities" };
  if (DEFERRED_TOOLS.has(t.id)) extra.x = 1;
  /* Title formula (B9 steps 1-3): tool title drops the suffix when it
     would exceed 60 chars. Client updateSiteMeta mirrors this exactly. */
  const tt = t.name + " — Stackpile";
  put("/tool/" + t.id, tt.length > 60 ? t.name : tt, desc, "tool", extra);
}

/* blog articles: manual + helper + auto */
for (const a of articles) {
  /* Authored date wins ("12 Dec 2026" or ISO); vs-* and the rest keep
     their real first-publication dates. dm only when an authored
     updated date is later — never auto-stamped. */
  const MONTHS = { Jan: "01", Feb: "02", Mar: "03", Apr: "04", May: "05", Jun: "06", Jul: "07", Aug: "08", Sep: "09", Oct: "10", Nov: "11", Dec: "12" };
  const iso = (s) => {
    if (!s) return "";
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    const mm = s.match(/^(\d{1,2}) ([A-Z][a-z]{2}) (\d{4})$/);
    return mm ? mm[3] + "-" + MONTHS[mm[2]] + "-" + mm[1].padStart(2, "0") : "";
  };
  const date = iso(a.date) || (a.slug.indexOf("vs-") === 0 ? "2026-12-11" : "2026-12-09");
  const extra = { n: a.title, c: a.cat, dt: date };
  const dm = iso(a.updated);
  if (dm && dm > date) extra.dm = dm;
  if (DEFERRED_TOOLS.has(a.slug)) extra.x = 1;
  /* Title formula (B9): auto guide ": how to use it — Stackpile Blog"
     becomes ": guide — Stackpile"; manual/helper titles keep their
     wording with the shorter " — Stackpile" suffix. H1 unchanged. */
  const title = a.auto
    ? a.title.replace(/: how to use it$/, ": guide") + " — Stackpile"
    : a.title + " — Stackpile";
  put("/blog/" + a.slug, title, a.excerpt || a.title, "article", extra);
}

/* categories */
const cats = [...new Set(tools.map((t) => t.cat || "Utilities"))];
for (const cat of cats) {
  const slug = catSlug(cat);
  put("/" + slug, cat + " tools — Stackpile",
    catPurpose[cat] || ("Browse " + cat + " tools on Stackpile."), "category", { n: cat });
}

/* static pages */
const STATIC = {
  "/blog": ["Tool guides — Stackpile", "How-to guides for every Stackpile tool."],
  "/categories": ["All categories — Stackpile", "Browse every Stackpile category, from PDF and data engineering to money and health."],
  "/discovery": ["Discovery — Stackpile", "New and notable tools on Stackpile."],
  "/directory": ["Directory — Stackpile", "Every Stackpile tool in one list, with a link to its official site."],
  "/search": ["Search tools — Stackpile", "Search every Stackpile tool."],
  "/recent": ["Recent tools — Stackpile", "Tools you opened recently on this device."],
  "/favorites": ["Favorite tools — Stackpile", "Your favorite Stackpile tools on this device."],
  "/settings": ["Settings — Stackpile", "Stackpile settings for this browser."],
};
for (const [p, [t, d]] of Object.entries(STATIC)) {
  const extra = { n: t };
  if (NOINDEX_PATHS.has(p)) extra.x = 1;
  put(p, t, d, "page", extra);
}

/* /page/* from PAGES */
/* Safety net only: used when a PAGES entry has no desc of its own. */
const PAGE_DESC_FALLBACK = {
  sponsors: "Sponsor placements on Stackpile — labelled slots, no influence on tool rankings.",
  audit: "The full-hub audit of Stackpile tools — what was tested, what passed, what is still unverified.",
  bug: "Report a bug in a Stackpile tool — what broke, what you expected, and how to reach the maker.",
  feature: "Request a new Stackpile tool or feature — tell the maker what job you need done in your browser.",
};
for (const [key, p] of Object.entries(pages)) {
  const extra = { n: p.title };
  if (NOINDEX_PATHS.has("/page/" + key)) extra.x = 1;
  put("/page/" + key, p.title + " | Stackpile",
    p.desc || PAGE_DESC_FALLBACK[key] || ("Stackpile — " + p.title + "."), "page", extra);
}

const out = { routes, _faq: faq };
const outPath = path.join(ROOT, "functions", "route-meta.js");
fs.mkdirSync(path.join(ROOT, "functions"), { recursive: true });
fs.writeFileSync(outPath, "export default " + JSON.stringify(out) + ";\n", "utf8");
console.log("Wrote", outPath, "—", Object.keys(routes).length, "routes,", tools.length, "tools,", articles.length, "articles,", faq.length, "FAQ entries");
console.log("Article descriptions:", articleStats.manualOrHelper, "manual/helper excerpts,",
  articleStats.lead, "auto from TOOL_DOCS lead,", articleStats.fallback, "auto fallback (no docs entry),",
  articleStats.reframed, "reframed (lead truncated to the tool desc);",
  Object.keys(toolDocs).length, "TOOL_DOCS entries loaded,",
  Object.values(routes).filter((r) => r.x).length, "noindex (x:1) routes");
