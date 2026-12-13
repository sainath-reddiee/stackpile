/**
 * Build llms-full.txt (full tool catalog for agents) and tools.md
 * (Markdown catalog) from the tool registry in assets/js/*.js,
 * index.html and the blog articles in app-part-13.js.
 * Run: node scripts/generate-llms-full.js
 * Regenerate after adding tools, the same way as sitemap.xml.
 */
const fs = require("fs");
const path = require("path");
const { articleFiles } = require("./lib-registry");

const ORIGIN = process.env.SITE_ORIGIN || "https://stackpile.dev";
const ROOT = path.join(__dirname, "..");
const JS_DIR = path.join(ROOT, "assets", "js");

const CAT_ORDER = [
  "Data & Formats", "SQL & Databases", "Data Engineering", "Developer",
  "AI Tools", "Agent Skills", "Medical Coding", "Health", "PDF", "Images", "Media",
  "Files", "Text", "Security", "Design", "Business & Finance", "Money",
  "Social & Marketing", "Utilities", "Students", "Productivity", "Office",
  "Civil & Construction", "Computer Science", "Electrical Engineering", "VLSI Design", "IT & Workplace",
];

function unesc(s) {
  return (s || "").replace(/\\u([0-9a-fA-F]{4})/g, (m, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\"/g, '"').replace(/\\\\/g, "\\").replace(/\\n/g, " ").replace(/\\t/g, " ");
}
function cleanText(s) {
  return unesc(s).replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/\s+/g, " ").trim();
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
    const re = /\{\s*"?id"?:\s*"([^"]+)"/g;
    let m;
    while ((m = re.exec(text))) {
      const id = m[1];
      if (tools.has(id)) continue;
      /* dynamic ids such as {id:"skill-"+slug} are built elsewhere */
      if (/-$/.test(id)) continue;
      /* med-ri-*.js also holds non-tool records that carry an id field */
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
  /* tools split into assets/tools/*.js are listed in the manifest */
  try {
    const man = JSON.parse(fs.readFileSync(path.join(ROOT, "assets", "tools", "manifest.json"), "utf8"));
    Object.keys(man).forEach((id) => {
      if (!tools.has(id)) tools.set(id, { id, cat: man[id].cat || "", name: man[id].name || id, desc: "" });
    });
  } catch (e) {}
  /* one-pair converters are rows in a table: ["csv","xlsx","Title","desc"] */
  try {
    const conv = fs.readFileSync(path.join(JS_DIR, "office-convert.js"), "utf8");
    const pr = /\[\"([a-z]+)\",\"([a-z]+)\",\"[^\"]+\",\"/g;
    let pm;
    while ((pm = pr.exec(conv))) {
      const id = "oc-" + pm[1] + "-" + pm[2];
      if (!tools.has(id))
        tools.set(id, { id, cat: "Office", name: pm[1].toUpperCase() + " to " + pm[2].toUpperCase(), desc: "Convert " + pm[1] + " files to " + pm[2] + " in the browser." });
    }
  } catch (e) {}
  return [...tools.values()];
}
function collectArticles() {
  const arts = [];
  try {
    for (const file of articleFiles()) {
      const text = fs.readFileSync(file, "utf8");
      const re = /\{\s*"?slug"?:\s*"([^"]+)"/g;
      let m;
      while ((m = re.exec(text))) {
        const obj = extractObject(text, m.index);
        const title = cleanText(field(obj, "title"));
        const excerpt = cleanText(field(obj, "excerpt"));
        if (title && !arts.some((a) => a.slug === m[1]))
          arts.push({ slug: m[1], title, excerpt });
      }
    }
  } catch (e) {}
  return arts;
}
function trunc(s, n) {
  return s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s;
}

/* *-deferred entries are honestly-deferred placeholders (noindex, not
   working tools); listing them in the agent catalog invites recommending
   a tool that does not exist. Same exclusion as the sitemap. */
const tools = collectTools().filter((t) => !/-deferred$/.test(t.id));
const articles = collectArticles();
const cats = [...new Set(tools.map((t) => t.cat || "Other"))].sort((a, b) => {
  const ia = CAT_ORDER.indexOf(a), ib = CAT_ORDER.indexOf(b);
  if (ia >= 0 && ib >= 0) return ia - ib;
  if (ia >= 0) return -1;
  if (ib >= 0) return 1;
  return a.localeCompare(b);
});

/* llms-full.txt */
let full = "# Stackpile — full tool catalog\n\n";
full += "> Stackpile is a static hub of browser-local tools for PDF, images, data engineering, SQL, developer work, and finance. There is no account and no upload. Every tool runs in the browser. Public paths are `/tool/<id>`, `/blog/<slug>`, `/categories`, and `/<category-slug>`. An old `#/...` URL is rewritten once to that path.\n\n";
full += "Short index: " + ORIGIN + "/llms.txt — Markdown catalog: " + ORIGIN + "/tools.md — Full sitemap: " + ORIGIN + "/sitemap.xml\n\n";
for (const cat of cats) {
  const list = tools.filter((t) => (t.cat || "Other") === cat).sort((a, b) => a.name.localeCompare(b.name));
  full += "## " + cat + " (" + list.length + ")\n\n";
  for (const t of list) {
    full += "- " + t.name + " (" + ORIGIN + "/tool/" + t.id + ")" + (t.desc ? ": " + trunc(t.desc, 220) : "") + "\n";
  }
  full += "\n";
}
if (articles.length) {
  full += "## Blog\n\n";
  for (const a of articles)
    full += "- " + a.title + " (" + ORIGIN + "/blog/" + a.slug + ")" + (a.excerpt ? ": " + trunc(a.excerpt, 200) : "") + "\n";
  full += "- Short guides for every tool live at " + ORIGIN + "/blog/<tool-id>; the guide index is " + ORIGIN + "/blog\n\n";
}
fs.writeFileSync(path.join(ROOT, "llms-full.txt"), full, "utf8");

/* tools.md */
let md = "# Stackpile — tool catalog\n\n";
md += "Every tool runs in the browser. No account, no upload. Home: " + ORIGIN + " — Short agent index: [llms.txt](" + ORIGIN + "/llms.txt) — Full text catalog: [llms-full.txt](" + ORIGIN + "/llms-full.txt) — Sitemap: [sitemap.xml](" + ORIGIN + "/sitemap.xml)\n\n";
for (const cat of cats) {
  const list = tools.filter((t) => (t.cat || "Other") === cat).sort((a, b) => a.name.localeCompare(b.name));
  md += "## " + cat + "\n\n";
  for (const t of list) {
    md += "- [" + t.name + "](" + ORIGIN + "/tool/" + t.id + ")" + (t.desc ? " — " + trunc(t.desc, 200) : "") + "\n";
  }
  md += "\n";
}
if (articles.length) {
  md += "## Blog\n\n";
  for (const a of articles)
    md += "- [" + a.title + "](" + ORIGIN + "/blog/" + a.slug + ")" + (a.excerpt ? " — " + trunc(a.excerpt, 180) : "") + "\n";
  md += "- Short guides for every tool live at " + ORIGIN + "/blog/<tool-id>; the guide index is [the blog](" + ORIGIN + "/blog)\n\n";
}
fs.writeFileSync(path.join(ROOT, "tools.md"), md, "utf8");
console.log("Wrote llms-full.txt and tools.md —", tools.length, "tools,", articles.length, "guides,", cats.length, "categories");
