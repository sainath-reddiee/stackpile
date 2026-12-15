#!/usr/bin/env node
/* Tool-internal UI string extraction + coverage validator + pack builder.
 *
 * Why: tool names/descriptions/chrome already ship as instant
 * dictionaries (assets/i18n-<code>.js + bundled PHRASES in
 * page-translate.js, 774 phrase keys), but the strings INSIDE a tool
 * (extras labels/options/buttons/placeholders, special-tool mount
 * HTML, error/status messages) were never extracted, so they stayed
 * English unless the on-device model translated them.
 *
 * Sources (tool-internal only):
 *   A. assets/tools/**.js captured via a stubbed __lazyFill (the exact
 *      objects the app registers): extras + fileOpts HTML (text nodes
 *      and placeholder/title/aria-label/alt/button-value attrs) and
 *      engineDl. name/desc/cat/sample are NOT extracted: name/desc/cat
 *      already ship in the packs, sample is demo input (user content).
 *   B. assets/js tool-surface files (special tools, studios, medical,
 *      office, PDF/convert extras, AI BYOK UI): HTML string literals,
 *      throw new Error("..."), msg/toast("...") and textContent="..."
 *      literals. Shell/sponsor/support/preset/docs/blog files are
 *      chrome or already-covered content and are excluded by list.
 *
 * Exclusions are counted, never silently dropped: already in the 774
 * phrase dictionary, tool name/desc/category, brand/code tokens that
 * must stay verbatim, no-letter/number/URL/email strings, sample-like
 * code/JSON defaults, and dynamic fragments (concatenation pieces that
 * can never be a whole DOM text node; those need TPL templates in
 * page-translate.js, not dictionary keys).
 *
 * Usage:
 *   node scripts/extract-tool-ui-strings.js           # write source list + report
 *   node scripts/extract-tool-ui-strings.js --check   # validator: source list is
 *                                                     # current, translations cover
 *                                                     # the selected subset, packs
 *                                                     # contain them, numbers kept
 *   node scripts/extract-tool-ui-strings.js --build   # merge translations into
 *                                                     # assets/i18n-<code>.js packs
 *                                                     # (idempotent marked block)
 *
 * Translated subset: scripts/i18n-tool-ui-translations.json
 *   { "<english>": {de,fr,es,pt,ja,hi,te}, ... }
 * Selection is deterministic (see selectForTranslation): highest
 * tool-frequency first, short generic UI before long tool-specific
 * prose. The untranslated remainder is the reported gap; it still
 * falls through to the on-device model at runtime.
 */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const SOURCE_JSON = path.join(__dirname, "i18n-tool-ui-source.json");
const TRANSLATIONS_JSON = path.join(__dirname, "i18n-tool-ui-translations.json");
const LOCALES = ["de", "fr", "es", "pt", "ja", "hi", "te"];
const BLOCK_START = "/* i18n-tool-ui:start (scripts/extract-tool-ui-strings.js --build) */";
const BLOCK_END = "/* i18n-tool-ui:end */";

/* Brand / product / code tokens that stay verbatim in every locale.
   Translating these would be wrong (they are names, formats, units). */
const VERBATIM = new Set([
  "CSV","JSON","SQL","PDF","PNG","JPG","JPEG","WebP","SVG","GIF","BMP","TIFF","ICO",
  "MP3","MP4","WAV","OGG","Snowflake","PostgreSQL","MySQL","SQLite","BigQuery",
  "SQL Server","Oracle","MariaDB","MongoDB","Redis","dbt","Airflow","Kafka","Spark",
  "PySpark","AWS","Azure","GCP","Excel","Word","PowerPoint","Google","Microsoft",
  "Claude","Cursor","Copilot","Gemini","Kiro","Windsurf","OpenCode","Codex",
  "ChatGPT","OpenAI","Anthropic","A4","A5","A3","Tabloid","Ledger","UTF-8","ASCII",
  "Base64","Hex","RGB","HSL","CMYK","DPI","PPI","MB","KB","GB","TB","GST","PAN",
  "IFSC","UPI","EMI","SIP","CAGR","ROI","BMI","BMR","TDEE","ICD","CPT","HCPCS",
  "Stackpile","GitHub","Docker","Kubernetes","Terraform","Ansible","Jenkins",
  "Python","Java","JavaScript","TypeScript","Dart","Objective-C","CSS","HTML","URL",
  "OCR","FCFS","LLVM","SHA-256","WebKit","Mozilla","Chromium","Helvetica","Courier",
  "Times","Helvetica bold","Times bold","Redshift","Spark SQL","Standard SQL",
  "CREATE TABLE","GET","POST","PUT","PATCH","DELETE","INSERT rows","clang-format engine (~2.6 MB)",
]);

const JS_TOOL_FILES = [
  "app-02.js", "app-part-10.js", "app-part-11.js", "app-part-12.js",
  "app-part-13.js", "app-part-17.js", "app-part-18.js", "app-part-19.js",
  "app-part-20.js", "studios-pro.js", "med-ri-a.js", "med-ri-b.js",
  "med-ri-c.js", "med-ri-d.js", "office-convert.js", "office-core.js",
  "office-doc.js", "office-sheet.js", "office-slides-ui.js",
  "office-slides.js", "office-ui.js", "pdf-extras.js", "convert-extras.js",
  "ai-byok-ui.js", "b5-audio-ai.js", "b5-bridges.js", "scan-engine.js",
  "p2p-core.js", "recent-files.js", "tool-docs.js",
];

function decodeEntities(s) {
  return String(s)
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'").replace(/&hellip;/g, "…")
    .replace(/&mdash;/g, "—").replace(/&ndash;/g, "–")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}

/* Text nodes + UI attrs from an HTML string, as the DOM would hold them. */
function htmlStrings(html, out) {
  const h = String(html);
  for (const m of h.matchAll(/\b(?:placeholder|title|aria-label|alt)\s*=\s*"([^"]*)"|\b(?:placeholder|title|aria-label|alt)\s*=\s*'([^']*)'/g))
    out.push(decodeEntities(m[1] !== undefined ? m[1] : m[2]));
  for (const m of h.matchAll(/<input\b[^>]*>/gi)) {
    if (/type\s*=\s*"(?:button|submit|reset)"/i.test(m[0])) {
      const v = m[0].match(/\bvalue\s*=\s*"([^"]*)"/i);
      if (v) out.push(decodeEntities(v[1]));
    }
  }
  const text = h
    .replace(/<script[\s\S]*?<\/script>/gi, "\n")
    .replace(/<style[\s\S]*?<\/style>/gi, "\n")
    .replace(/<textarea\b[^>]*>[\s\S]*?<\/textarea>/gi, "\n") /* default value = sample */
    .replace(/<[^>]+>/g, "\n");
  for (const line of text.split("\n")) out.push(decodeEntities(line));
}

function captureTools() {
  const files = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith(".js")) files.push(p);
    }
  })(path.join(ROOT, "assets", "tools"));
  const cap = {};
  for (const f of files) {
    const sb = {
      console,
      __lazyFill: (id, obj) => { cap[id] = obj; },
      window: { addEventListener() {} },
      document: { addEventListener() {}, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] },
      navigator: {},
      localStorage: { getItem: () => null, setItem() {} },
    };
    sb.globalThis = sb;
    vm.runInNewContext(fs.readFileSync(f, "utf8"), sb, { filename: f, timeout: 2000 });
  }
  return { files, cap };
}

/* JS string literals with their following character (to spot
   concatenation fragments). Regex literals/comments can confuse this;
   the classification step drops the resulting non-UI noise and the
   counts make that visible. */
function jsLiterals(src) {
  const out = [];
  const re = /"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g;
  let m;
  while ((m = re.exec(src))) {
    let raw = m[1] !== undefined ? m[1] : m[2] !== undefined ? m[2] : m[3];
    let val;
    try { val = JSON.parse('"' + raw.replace(/"/g, '\\"').replace(/\\'/g, "'").replace(/\\`/g, "`") + '"'); }
    catch (e) { val = raw; }
    const after = src.slice(re.lastIndex, re.lastIndex + 12);
    const before = src.slice(Math.max(0, m.index - 40), m.index);
    out.push({ val, concatAfter: /^\s*\+/.test(after), before });
  }
  return out;
}

function extract() {
  const PT = require(path.join(ROOT, "assets", "js", "page-translate.js"));
  const existing = new Set(Object.keys(PT.PHRASES.hi));
  const { files, cap } = captureTools();
  const toolNames = new Set();
  for (const o of Object.values(cap)) {
    if (o.name) toolNames.add(String(o.name).trim());
    if (o.desc) toolNames.add(String(o.desc).trim());
    if (o.cat) toolNames.add(String(o.cat).trim());
  }

  const freq = new Map();       /* string -> occurrences */
  const toolFreq = new Map();   /* string -> distinct tools/files */
  const sources = new Map();    /* string -> Set of source kinds */
  function add(str, kind, owner) {
    const s = String(str).trim();
    if (!s) return;
    freq.set(s, (freq.get(s) || 0) + 1);
    if (!sources.has(s)) sources.set(s, new Set());
    sources.get(s).add(kind);
    if (owner) {
      if (!toolFreq.has(s)) toolFreq.set(s, new Set());
      toolFreq.get(s).add(owner);
    }
  }

  let extrasTools = 0;
  for (const o of Object.values(cap)) {
    let strs = [];
    if (typeof o.extras === "string") { htmlStrings(o.extras, strs); extrasTools++; }
    if (typeof o.fileOpts === "string") htmlStrings(o.fileOpts, strs);
    for (const s of strs) add(s, "extras", o.id);
    if (typeof o.engineDl === "string") add(o.engineDl, "engineDl", o.id);
  }

  let jsHtmlLiterals = 0, jsMsgLiterals = 0;
  for (const name of JS_TOOL_FILES) {
    const p = path.join(ROOT, "assets", "js", name);
    if (!fs.existsSync(p)) continue;
    const src = fs.readFileSync(p, "utf8");
    for (const lit of jsLiterals(src)) {
      const v = lit.val;
      if (/<[a-z][^>]*>/i.test(v)) {
        jsHtmlLiterals++;
        const strs = [];
        htmlStrings(v, strs);
        for (const s of strs) add(s, "js-html", name);
      } else if (/(?:throw new Error|msg|toast\w*|showMsg|setMsg|textContent\s*=|innerText\s*=)\s*\(?\s*$/.test(lit.before)) {
        jsMsgLiterals++;
        /* "Prefix " + x is a fragment, never a whole text node. */
        add(v, lit.concatAfter ? "js-msg-fragment" : "js-msg", name);
      }
    }
  }

  const excluded = {
    alreadyInPhrases: 0, toolNameDescCat: 0, verbatimBrandCode: 0,
    noLettersOrNumberOnly: 0, urlEmailPath: 0, sampleLikeCode: 0,
    dynamicFragment: 0, nativeScriptName: 0,
  };
  const kept = [];
  for (const s of freq.keys()) {
    const kinds = sources.get(s);
    if (existing.has(s)) { excluded.alreadyInPhrases++; continue; }
    if (toolNames.has(s)) { excluded.toolNameDescCat++; continue; }
    if (VERBATIM.has(s)) { excluded.verbatimBrandCode++; continue; }
    if (!/[A-Za-z]{2,}/.test(s)) { excluded.noLettersOrNumberOnly++; continue; }
    if (/^(https?:\/\/|www\.|[\w.+-]+@[\w-]+\.|[a-z]:\\|\/[\w/-]+$)/i.test(s) && !/\s/.test(s)) {
      excluded.urlEmailPath++; continue;
    }
    if (/^[{[]/.test(s) || /[<>{}]/.test(s) || /="|';|\(\);/.test(s) ||
        /^[a-z]+$/.test(s) || /;$/.test(s) || /\($/.test(s) ||
        /^Showing the first$/.test(s) || /* lowercase code/doc word, not a UI label */
        (s.match(/\n/g) || []).length >= 2) { excluded.sampleLikeCode++; continue; }
    if (/\([^)]*[\u0900-\u097F\u0B80-\u0BFF\u0C00-\u0C7F\u0C80-\u0CFF\u0D00-\u0D7F\u0980-\u09FF\u0A00-\u0A7F\u0A80-\u0AFF\u0600-\u06FF\u0400-\u04FF\u3040-\u30FF\uAC00-\uD7AF\u4E00-\u9FFF][^)]*\)/.test(s)) {
      excluded.nativeScriptName++; continue; /* native name already shown */
    }
    /* Concatenation fragments: only from js-msg-fragment, or a piece
       that starts/ends mid-sentence (lowercase start after HTML split
       is usually a real continuation of a sentence with a link). */
    if (kinds.size === 1 && kinds.has("js-msg-fragment")) { excluded.dynamicFragment++; continue; }
    if (/\b(the|a|an|of|to|in|for|with|and|or)$/i.test(s) && s.split(" ").length <= 4 ||
        /^\.\s/.test(s)) { excluded.dynamicFragment++; continue; }
    kept.push({
      s,
      freq: freq.get(s),
      owners: toolFreq.has(s) ? toolFreq.get(s).size : 0,
      kinds: [...kinds].sort(),
    });
  }
  kept.sort((a, b) => b.owners - a.owners || b.freq - a.freq ||
    a.s.length - b.s.length || a.s.localeCompare(b.s));

  return {
    meta: {
      toolFiles: files.length,
      toolsCaptured: Object.keys(cap).length,
      toolsWithExtras: extrasTools,
      jsToolFiles: JS_TOOL_FILES.length,
      jsHtmlLiterals, jsMsgLiterals,
      rawUnique: freq.size,
      excluded,
      extracted: kept.length,
      instances: kept.reduce((a, x) => a + x.freq, 0),
    },
    strings: kept,
  };
}

/* Deterministic feasible subset: repeated generic UI first.
   owners>=2 (appears in 2+ tools/files) and length<=90, plus
   single-owner short labels (<=32 chars, no sentence punctuation)
   up to the cap. Long tool-specific prose stays in the gap. */
const SELECT_CAP = 460;
function selectForTranslation(strings) {
  const repeated = strings.filter((x) => x.owners >= 2 && x.s.length <= 90);
  const singles = strings.filter((x) => x.owners < 2 && x.s.length <= 32 &&
    !/[.!?]$/.test(x.s) && !/^\d/.test(x.s));
  const picked = [];
  const seen = new Set();
  for (const x of repeated.concat(singles)) {
    if (picked.length >= SELECT_CAP) break;
    if (seen.has(x.s)) continue;
    seen.add(x.s); picked.push(x.s);
  }
  return picked;
}

function loadTranslations() {
  if (!fs.existsSync(TRANSLATIONS_JSON)) return {};
  return JSON.parse(fs.readFileSync(TRANSLATIONS_JSON, "utf8"));
}

function numbersOf(s) {
  return (String(s).match(/\d+(?:[.,]\d+)?%?/g) || []).sort().join(",");
}

function validate(data, translations) {
  const problems = [];
  const selected = selectForTranslation(data.strings);
  const extractedSet = new Set(data.strings.map((x) => x.s));
  for (const en of Object.keys(translations))
    if (!extractedSet.has(en)) problems.push("translation key not extracted: " + JSON.stringify(en));
  for (const en of selected) {
    const tr = translations[en];
    if (!tr) { problems.push("selected but untranslated: " + JSON.stringify(en)); continue; }
    for (const code of LOCALES) {
      const v = tr[code];
      if (!v || typeof v !== "string" || !v.trim())
        problems.push(`missing ${code} for ${JSON.stringify(en)}`);
      else if (v === en && ["hi", "te", "ja"].includes(code) && !VERBATIM.has(en) &&
               !["Markdown", "10 pt", "JavaScript (JSDoc)", "1 Mbps", "500 kbps", "T-SQL (SQL Server)"].includes(en)) /* brand/unit, verbatim everywhere */
        problems.push(`identity ${code} for ${JSON.stringify(en)}`);
      /* de/fr/es/pt cognates (Mode, Type, Format...) legitimately match */
      else if (numbersOf(v) !== numbersOf(en))
        problems.push(`numbers changed ${code} for ${JSON.stringify(en)}: ${JSON.stringify(v)}`);
    }
  }
  /* Packs must contain exactly the built block for each locale. */
  for (const code of LOCALES) {
    const pack = fs.readFileSync(path.join(ROOT, "assets", "i18n-" + code + ".js"), "utf8");
    const start = pack.indexOf(BLOCK_START), end = pack.indexOf(BLOCK_END);
    if (start < 0 || end < 0) { problems.push(`pack ${code}: tool-ui block missing (run --build)`); continue; }
    const block = pack.slice(start, end);
    for (const en of selected)
      if (!block.includes(JSON.stringify(en)))
        problems.push(`pack ${code}: missing key ${JSON.stringify(en)}`);
    if (/translateStatus|status pill/i.test(block))
      problems.push(`pack ${code}: status pill string present`);
  }
  return { problems, selected };
}

function build(translations) {
  for (const code of LOCALES) {
    const dict = {};
    for (const en of Object.keys(translations).sort())
      if (translations[en][code]) dict[en] = translations[en][code];
    const block = BLOCK_START + "\n" +
      "(function(){var L=" + JSON.stringify(code) + ";" +
      "var G=typeof window!==\"undefined\"?window:globalThis;" +
      "G.__SP_PHRASES=G.__SP_PHRASES||{};" +
      "G.__SP_PHRASES[L]=Object.assign(G.__SP_PHRASES[L]||{}," +
      JSON.stringify(dict) + ");})();\n" + BLOCK_END + "\n";
    const p = path.join(ROOT, "assets", "i18n-" + code + ".js");
    let pack = fs.readFileSync(p, "utf8");
    const start = pack.indexOf(BLOCK_START), end = pack.indexOf(BLOCK_END);
    if (start >= 0 && end >= 0)
      pack = pack.slice(0, start) + block + pack.slice(end + BLOCK_END.length).replace(/^\n/, "");
    else
      pack = pack.replace(/\n?$/, "\n") + block;
    fs.writeFileSync(p, pack);
    console.log(code, "tool-ui phrases", Object.keys(dict).length, "pack bytes", pack.length);
  }
}

function report(data, translations) {
  const selected = selectForTranslation(data.strings);
  const coveredInstances = data.strings
    .filter((x) => translations[x.s]).reduce((a, x) => a + x.freq, 0);
  console.log(JSON.stringify(data.meta, null, 1));
  console.log("selectedForTranslation", selected.length,
    "translatedKeys", Object.keys(translations).length,
    "gapUnique", data.strings.length - Object.keys(translations).length,
    "instanceCoverage", coveredInstances + "/" + data.meta.instances);
}

if (require.main === module) {
  const mode = process.argv[2] || "";
  const data = extract();
  const translations = loadTranslations();
  if (mode === "--build") {
    build(translations);
    report(data, translations);
  } else if (mode === "--check") {
    const saved = fs.existsSync(SOURCE_JSON)
      ? JSON.parse(fs.readFileSync(SOURCE_JSON, "utf8")) : null;
    const { problems, selected } = validate(data, translations);
    if (!saved) problems.push("source list missing: run without --check first");
    else if (JSON.stringify(saved.strings) !== JSON.stringify(data.strings))
      problems.push("source list stale: re-run extractor and review the diff");
    report(data, translations);
    console.log("selected", selected.length);
    if (problems.length) {
      console.error("FAIL " + problems.length + " problem(s):");
      for (const p of problems.slice(0, 40)) console.error(" -", p);
      process.exit(1);
    }
    console.log("OK coverage validator passed");
  } else {
    fs.writeFileSync(SOURCE_JSON, JSON.stringify(data, null, 1) + "\n");
    report(data, translations);
    console.log("wrote", path.relative(ROOT, SOURCE_JSON));
    console.log("top selected:", selectForTranslation(data.strings).slice(0, 20));
  }
}

module.exports = { extract, selectForTranslation, validate, LOCALES, VERBATIM };
