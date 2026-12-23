/**
 * Build assets/i18n-<code>.js (translated tool names) from JSON files.
 *
 * Usage: node scripts/build-tool-i18n.js <dir-with-out-<code>.json> [code ...]
 *
 * Each input file is a flat JSON object { "<tool-id>": "<translated name>" }
 * or { "<tool-id>": ["<translated name>", "<translated description>"] }
 * (hybrid dictionaries, 15 Dec 2026: names + descriptions switch instantly,
 * no model download; article body still uses the on-device model).
 * Every id must exist in the route table (functions/route-meta.js); unknown ids are
 * dropped with a warning, missing ids fall back to English at runtime.
 * Output format (read by toolI18nEntry/tName/tDesc in app-part-10.js):
 *   TOOL_I18N["te"]={"json-format":["JSON ఫార్మాటర్"],...};
 * A one-element entry translates the name only; the description keeps its
 * existing English fallback until a second element is supplied.
 *
 * After running, add the codes to TOOL_I18N_FILES in assets/js/app-part-10.js
 * (this script does that for you) and run node scripts/stamp-assets.js.
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const dir = process.argv[2];
if (!dir) { console.error("usage: node scripts/build-tool-i18n.js <dir> [code ...]"); process.exit(1); }

/* Registry truth is the generated route table (tools.md lagged it by
   5 tools at the hybrid-dictionary build, silently dropping them). */
const routes = JSON.parse(
  fs.readFileSync(path.join(ROOT, "functions", "route-meta.js"), "utf8")
    .replace(/^export default /, "").replace(/;\s*$/, "")).routes;
const ids = new Set(Object.keys(routes)
  .filter((p) => p.startsWith("/tool/")).map((p) => p.slice(6)));

const codes = process.argv.slice(3).length
  ? process.argv.slice(3)
  : fs.readdirSync(dir).map((f) => (f.match(/^out-([a-z]{2,3})\.json$/) || [])[1]).filter(Boolean);

const done = [];
for (const code of codes) {
  const src = JSON.parse(fs.readFileSync(path.join(dir, "out-" + code + ".json"), "utf8"));
  const out = {};
  let unknown = 0, empty = 0;
  for (const id of Object.keys(src)) {
    if (!ids.has(id)) { unknown++; continue; }
    const raw = src[id];
    const v = String(Array.isArray(raw) ? raw[0] : raw == null ? "" : raw).trim();
    if (!v) { empty++; continue; }
    const d = Array.isArray(raw) && raw[1] ? String(raw[1]).trim() : "";
    out[id] = d ? [v, d] : [v];
  }
  const missing = [...ids].filter((id) => !out[id]).length;
  const dest = path.join(ROOT, "assets", "i18n-" + code + ".js");
  /* Clobber guard (23 Dec 2026): c179c20 ran this whole-file write over
     all 16 localized packs and silently deleted their phrases (9,360),
     chrome and categories blocks plus appended tool-UI tranches. This
     script owns ONLY the tool-names segment: if the existing pack has
     other blocks, splice the new segment into it and preserve the rest
     verbatim; if the segment cannot be located, or the new segment
     would drop existing tool entries, fail loudly instead of writing.
     To intentionally shrink a pack, delete the file first. */
  let body = null;
  if (fs.existsSync(dest)) {
    const existing = fs.readFileSync(dest, "utf8");
    const vm = require("vm");
    const sandbox = { window: {}, TOOL_I18N: {}, I18N: { [code]: {} }, CAT_I18N: {}, __SP_PHRASES: {} };
    sandbox.window = sandbox;
    vm.createContext(sandbox);
    try { vm.runInContext(existing, sandbox); }
    catch (e) { console.error("build-tool-i18n: existing " + dest + " does not evaluate (" + e.message + "); refusing to overwrite"); process.exit(1); }
    const n = (o) => (o ? Object.keys(o).length : 0);
    const beforeTools = sandbox.TOOL_I18N[code] || {};
    const dropped = Object.keys(beforeTools).filter((id) => !out[id]);
    if (dropped.length) {
      console.error("build-tool-i18n: refusing to drop " + dropped.length + " existing " + code +
        " tool entries (" + dropped.slice(0, 8).join(",") + (dropped.length > 8 ? ",…" : "") + ") from " + dest +
        "; supply them in the input or delete the pack first if intentional");
      process.exit(1);
    }
    const otherBlocks = n(sandbox.__SP_PHRASES[code]) + n(sandbox.I18N[code]) + n(sandbox.CAT_I18N[code]);
    if (otherBlocks > 0 || /i18n-tool-ui|__SP_PHRASES|CAT_I18N/.test(existing)) {
      const lines = existing.split("\n");
      const idx = lines.findIndex((x) => x.includes("TOOL_I18N[L]=") || x.includes("TOOL_I18N[" + JSON.stringify(code) + "]="));
      if (idx < 0) {
        console.error("build-tool-i18n: existing " + dest + " carries phrases/chrome/categories blocks but no recognisable tool segment; refusing whole-pack overwrite");
        process.exit(1);
      }
      const line = lines[idx];
      const eq = line.indexOf("={");
      const suffix = line.endsWith("};})();") ? ";})();" : line.endsWith("};") ? ";" : null;
      if (eq < 0 || !suffix) {
        console.error("build-tool-i18n: unrecognised tool segment shape in " + dest + "; refusing whole-pack overwrite");
        process.exit(1);
      }
      lines[idx] = line.slice(0, eq + 1) + JSON.stringify(out) + suffix;
      body = lines.join("\n");
      console.log(code + ": preserved existing phrases/chrome/categories blocks in " + dest +
        " (phrases " + n(sandbox.__SP_PHRASES[code]) + ", chrome " + n(sandbox.I18N[code]) +
        ", cats " + n(sandbox.CAT_I18N[code]) + ")");
    }
  }
  if (body === null) {
    body = "/* Generated by scripts/build-tool-i18n.js: tool names in " + code + ". Do not edit by hand. */\n" +
      "(function(){if(typeof TOOL_I18N==='undefined')return;TOOL_I18N[" + JSON.stringify(code) + "]=" +
      JSON.stringify(out) + ";})();\n";
  }
  fs.writeFileSync(dest, body);
  console.log(code + ": " + Object.keys(out).length + " names, " + Object.values(out).filter((e) => e[1]).length + " descriptions, " + missing + " missing, " + unknown + " unknown, " + empty + " empty");
  done.push(code);
}

const p10 = path.join(ROOT, "assets", "js", "app-part-10.js");
let s = fs.readFileSync(p10, "utf8");
const m = s.match(/var TOOL_I18N_FILES=\[([^\]]*)\];/);
if (!m) { console.error("TOOL_I18N_FILES not found in app-part-10.js"); process.exit(1); }
const have = m[1].split(",").map((x) => x.replace(/["'\s]/g, "")).filter(Boolean);
const all = [...new Set(have.concat(done))].sort();
s = s.replace(m[0], "var TOOL_I18N_FILES=[" + all.map((c) => JSON.stringify(c)).join(",") + "];");
fs.writeFileSync(p10, s);
console.log("TOOL_I18N_FILES = " + all.join(","));
