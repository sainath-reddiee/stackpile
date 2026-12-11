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
  const m = obj.match(new RegExp(key + ':"((?:[^"\\\\]|\\\\.)*)"'));
  return m ? m[1] : "";
}
function trunc(s, n) {
  s = (s || "").trim();
  return s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s;
}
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
  /* one-pair converters are rows in a table: ["csv","xlsx","Title","desc"] */
  try {
    const conv = fs.readFileSync(path.join(JS_DIR, "office-convert.js"), "utf8");
    const pr = /\[\"([a-z]+)\",\"([a-z]+)\",\"((?:[^"\\]|\\.)*)\",\"((?:[^"\\]|\\.)*)\"/g;
    let pm;
    while ((pm = pr.exec(conv))) {
      const id = "oc-" + pm[1] + "-" + pm[2];
      if (!tools.has(id))
        tools.set(id, {
          id, cat: "Office",
          name: cleanText(pm[3]) || (pm[1].toUpperCase() + " to " + pm[2].toUpperCase()),
          desc: cleanText(pm[4]) || ("Convert " + pm[1] + " files to " + pm[2] + " in the browser."),
        });
    }
  } catch (e) {}
  return [...tools.values()];
}

function collectArticles(tools) {
  const arts = new Map();
  const text = fs.readFileSync(path.join(JS_DIR, "app-part-13.js"), "utf8");
  /* manual literal entries: {slug:"...", title:"...", excerpt:"..."} */
  const re = /\{slug:"([^"]+)"/g;
  let m;
  while ((m = re.exec(text))) {
    const obj = extractObject(text, m.index);
    const title = cleanText(field(obj, "title"));
    const excerpt = cleanText(field(obj, "excerpt"));
    const cat = cleanText(field(obj, "cat")) || "Data Engineering";
    if (title) arts.set(m[1], { slug: m[1], title, excerpt, cat });
  }
  /* helper-generated entries: deArticle("tool","Title","Intro",...) /
     finArticle("tool","Title","Intro",...,"Category") */
  const callRe = /(?:deArticle|finArticle)\("([^"]+)","((?:[^"\\]|\\.)*)","((?:[^"\\]|\\.)*)"/g;
  while ((m = callRe.exec(text))) {
    const slug = m[1];
    if (!arts.has(slug)) arts.set(slug, { slug, title: cleanText(m[2]), excerpt: cleanText(m[3]), cat: "Data Engineering" });
  }
  /* auto per-tool guides: "<Tool name>: how to use it" (see autoToolArticle) */
  for (const t of tools) {
    if (!arts.has(t.id)) {
      arts.set(t.id, {
        slug: t.id, title: t.name + ": how to use it",
        excerpt: trunc(t.desc, 200), cat: t.cat || "Utilities", auto: true,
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
  const end = html.indexOf("</section>", sec);
  const block = html.slice(sec, end < 0 ? undefined : end);
  const out = [];
  const re = /<details><summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g;
  let m;
  while ((m = re.exec(block))) {
    const q = cleanText(m[1]);
    const a = cleanText(m[2]);
    if (q && a) out.push([q, trunc(a, 500)]);
  }
  return out;
}

const tools = collectTools();
const articles = collectArticles(tools);
const pages = collectPages();
const catPurpose = collectCatPurpose();
const faq = collectFaq();

const routes = {};
const put = (p, t, d, k, extra) => {
  routes[p] = Object.assign({ t: trunc(t, 160), d: trunc(d, 200), k }, extra || {});
};

/* home */
put("/", "Stackpile: private PDF, data, SQL and developer tools in your browser",
  "1,000+ professional tools for PDF, Office documents, images, data engineering, SQL and developers. Files are processed on your device and never uploaded. No account or installation.",
  "home", { n: "Stackpile" });

/* tools */
for (const t of tools) {
  const desc = t.desc || ("Use " + t.name + " free in your browser on Stackpile. No account, no upload.");
  put("/tool/" + t.id, t.name + " — Stackpile", desc, "tool", { n: t.name, c: t.cat || "Utilities" });
}

/* blog articles: manual + helper + auto */
for (const a of articles) {
  const date = a.slug.indexOf("vs-") === 0 ? "2026-12-11" : "2026-12-09";
  put("/blog/" + a.slug, a.title + " — Stackpile Blog", a.excerpt || a.title, "article",
    { n: a.title, c: a.cat, dt: date });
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
  "/blog": ["Tool guides — Stackpile Blog", "How-to guides for every Stackpile tool."],
  "/categories": ["All categories — Stackpile", "Browse every Stackpile category, from PDF and data engineering to money and health."],
  "/discovery": ["Discovery — Stackpile", "New and notable tools on Stackpile."],
  "/directory": ["Directory — Stackpile", "Every Stackpile tool in one list, with a link to its official site."],
  "/search": ["Search tools — Stackpile", "Search every Stackpile tool."],
  "/recent": ["Recent tools — Stackpile", "Tools you opened recently on this device."],
  "/favorites": ["Favorite tools — Stackpile", "Your favorite Stackpile tools on this device."],
  "/settings": ["Settings — Stackpile", "Stackpile settings for this browser."],
};
for (const [p, [t, d]] of Object.entries(STATIC)) put(p, t, d, "page", { n: t });

/* /page/* from PAGES */
const PAGE_DESC_FALLBACK = {
  sponsors: "Sponsor placements on Stackpile — labelled slots, no influence on tool rankings.",
  audit: "The full-hub audit of Stackpile tools — what was tested, what passed, what is still unverified.",
};
for (const [key, p] of Object.entries(pages)) {
  put("/page/" + key, p.title + " | Stackpile",
    p.desc || PAGE_DESC_FALLBACK[key] || ("Stackpile — " + p.title + "."), "page", { n: p.title });
}

const out = { routes, _faq: faq };
const outPath = path.join(ROOT, "functions", "route-meta.js");
fs.mkdirSync(path.join(ROOT, "functions"), { recursive: true });
fs.writeFileSync(outPath, "export default " + JSON.stringify(out) + ";\n", "utf8");
console.log("Wrote", outPath, "—", Object.keys(routes).length, "routes,", tools.length, "tools,", articles.length, "articles,", faq.length, "FAQ entries");
