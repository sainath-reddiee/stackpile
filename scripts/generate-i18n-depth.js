#!/usr/bin/env node
/* Localized page depth (tools, categories, pages).
 *
 * Problem this solves: /<lang>/tool/<id> carried a translated title,
 * description and H1 over an otherwise empty shell. The English page has
 * ~7k characters of prerendered depth (How to use, Worked example, FAQ,
 * controls, related tools); localized pages had none, so Google saw 16
 * near-identical shells per tool.
 *
 * How it works (segment packs):
 *   - The English prerender (assets/prerender/chunk-*.json) is the single
 *     source of truth. functions/_lib/depth-segments.js splits each slot's
 *     HTML into text segments keyed by a 53-bit hash of the normalized
 *     English text. The edge middleware and this script share that file.
 *   - Segments that repeat across >= COMMON_MIN routes (How to use steps,
 *     the standard FAQ answers) are translated ONCE per language and live
 *     in assets/i18n-depth/<lang>/common.json. Everything else is stored
 *     per route in assets/i18n-depth/<lang>/<same chunk file as English>.
 *   - At request time the edge takes the English slots, swaps in the
 *     translated segments and injects a slot only when EVERY segment in it
 *     is translated (never half-English). Missing translations degrade to
 *     today's behaviour (translated head + H1), nothing is removed or
 *     pruned, and coverage grows as packs are added.
 *
 * Commands:
 *   extract                 write work files for translators
 *   build [lang ...]        validate translations and write the packs
 *   status [lang ...]       per-language coverage report
 *   glossary <lang ...>     write glossary-<lang>.json (existing UI wording)
 *   retry <lang ...>        batches for segments with no valid translation yet
 *
 * Work directory (outside the repo, like the blog pipeline):
 *   $STACKPILE_DEPTH_SRC or ~/workspace/stackpile-depth-i18n-src
 *     source.json                 all English segments + routes
 *     batches/common-NNN.json     {hash: english}   (translate once/lang)
 *     batches/route-NNN.json      {hash: english}   (~40 KB each)
 *     out/<lang>/<batch>.json     {hash: translation}  (translator output)
 */
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");
const vm = require("vm");
const { createLastmod, I18N_STATE } = require("./lib-sitemap-lastmod");

const ROOT = path.join(__dirname, "..");
const WORK = process.env.STACKPILE_DEPTH_SRC ||
  path.join(process.env.HOME || process.env.USERPROFILE || os.homedir(), "workspace", "stackpile-depth-i18n-src");
const ORIGIN_URL = "https://stackpile.dev";
const COMMON_MIN = 6;          // routes a segment must appear in to be "common"
const BATCH_CHARS = 40000;     // English chars per translator batch
const SKIP_SLOTS = new Set(["toolName", "toolDesc", "focusName", "focusCat", "catTitle", "headCats", "toolIco"]);

/* ---- shared segment module (ESM source evaluated in a vm) ---- */
const segSrc = fs.readFileSync(path.join(ROOT, "functions/_lib/depth-segments.js"), "utf8")
  .replace(/^export \{[^}]*\};?\s*$/m, "");
const segCtx = {};
vm.createContext(segCtx);
vm.runInContext(segSrc + ";this.api={segHash,normSeg,isTranslatable,slotSegments,translateSlot}", segCtx);
const SEG = segCtx.api;

const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
function routeMeta() {
  const s = fs.readFileSync(path.join(ROOT, "functions/route-meta.js"), "utf8");
  return JSON.parse(s.slice(s.indexOf("{")).replace(/;\s*$/, ""));
}
function prerenderMeta() {
  const s = fs.readFileSync(path.join(ROOT, "functions/prerender-meta.js"), "utf8");
  return JSON.parse(s.slice(s.indexOf("{")).replace(/;\s*$/, ""));
}
/* Must match fnv1a() / chunkFileForPath() in functions/_middleware.js. */
function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i) & 0xff;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}
function chunkFileForPath(p, chunks) {
  if (p === "/blog") return "chunk-blog.json";
  if (p === "/" || p === "/categories") return "chunk-home.json";
  return "chunk-" + (fnv1a(p) % chunks) + ".json";
}

/* ---- English source: every translatable segment per route ---- */
function collectEnglish() {
  const meta = routeMeta().routes;
  const pm = prerenderMeta();
  const dir = path.join(ROOT, "assets/prerender");
  const routes = {};            // path -> Set(hash)
  const text = {};              // hash -> english
  const stat = { chunkFiles: 0, routes: 0 };
  for (const f of fs.readdirSync(dir).filter((n) => /^chunk-.*\.json$/.test(n))) {
    const chunk = readJson(path.join(dir, f));
    if (!pm.builds.includes(chunk.build)) continue;
    stat.chunkFiles++;
    for (const [p, entry] of Object.entries(chunk.routes || {})) {
      const m = meta[p];
      if (!m || m.x) continue;
      if (m.k !== "tool" && m.k !== "category" && m.k !== "page") continue;
      const set = new Set();
      for (const [id, html] of Object.entries(entry.s || {})) {
        if (SKIP_SLOTS.has(id) || typeof html !== "string") continue;
        for (const seg of SEG.slotSegments(html)) {
          const h = SEG.segHash(seg);
          if (text[h] !== undefined && text[h] !== seg) throw new Error("hash collision: " + seg + " vs " + text[h]);
          text[h] = seg;
          set.add(h);
        }
      }
      /* FAQ pairs feed the localized FAQPage JSON-LD: plain text. */
      for (const pair of entry.f || []) {
        for (const part of pair) {
          const seg = SEG.normSeg(part);
          if (!SEG.isTranslatable(seg)) continue;
          const h = SEG.segHash(seg);
          text[h] = seg;
          set.add(h);
        }
      }
      routes[p] = set;
      stat.routes++;
    }
  }
  const freq = {};
  for (const set of Object.values(routes)) for (const h of set) freq[h] = (freq[h] || 0) + 1;
  const common = Object.keys(freq).filter((h) => freq[h] >= COMMON_MIN);
  return { meta, pm, routes, text, freq, common: new Set(common), stat };
}

function cmdExtract() {
  const E = collectEnglish();
  fs.mkdirSync(path.join(WORK, "batches"), { recursive: true });
  const source = {
    v: 1, build: E.pm.build, commonMin: COMMON_MIN,
    segments: E.text,
    common: [...E.common],
    routes: Object.fromEntries(Object.entries(E.routes).map(([p, s]) => [p, [...s]])),
  };
  fs.writeFileSync(path.join(WORK, "source.json"), JSON.stringify(source));
  for (const f of fs.readdirSync(path.join(WORK, "batches"))) fs.unlinkSync(path.join(WORK, "batches", f));
  const writeBatches = (prefix, hashes) => {
    let cur = {}, chars = 0, n = 0;
    const flush = () => {
      if (!Object.keys(cur).length) return;
      fs.writeFileSync(path.join(WORK, "batches", prefix + "-" + String(n++).padStart(3, "0") + ".json"), JSON.stringify(cur));
      cur = {}; chars = 0;
    };
    for (const h of hashes) {
      cur[h] = E.text[h];
      chars += E.text[h].length;
      if (chars >= BATCH_CHARS) flush();
    }
    flush();
    return n;
  };
  const commonH = [...E.common].sort();
  const nCommon = writeBatches("common", commonH);
  /* route-specific segments, grouped so one tool's segments stay together */
  const seen = new Set(commonH);
  const routeH = [];
  for (const p of Object.keys(E.routes).sort()) {
    for (const h of E.routes[p]) if (!seen.has(h)) { seen.add(h); routeH.push(h); }
  }
  const nRoute = writeBatches("route", routeH);
  const sum = (hs) => hs.reduce((a, h) => a + E.text[h].length, 0);
  console.log("English routes:", E.stat.routes, "from", E.stat.chunkFiles, "chunk files");
  console.log("common segments:", commonH.length, "chars:", sum(commonH), "batches:", nCommon);
  console.log("route-specific segments:", routeH.length, "chars:", sum(routeH), "batches:", nRoute);
  console.log("per language ~", Math.round((sum(commonH) + sum(routeH)) / 4000) / 1000, "M tokens of source text");
  console.log("work dir:", WORK);
}

/* ---- validation of a translated segment ---- */
const SCRIPT_RE = {
  ar: /[\u0600-\u06ff]/, ja: /[\u3040-\u30ff\u4e00-\u9fff]/, ko: /[\uac00-\ud7af]/,
  ru: /[\u0400-\u04ff]/, uk: /[\u0400-\u04ff]/, zh: /[\u4e00-\u9fff]/,
};
function numbersOf(s) { return (s.match(/\d+(?:[.,]\d+)*/g) || []); }
function validate(lang, en, tr) {
  if (typeof tr !== "string" || !tr.trim()) return "empty";
  if (/[<>]/.test(tr) && !/[<>]/.test(en)) return "html";
  const ratio = tr.length / Math.max(1, en.length);
  if (en.length > 24 && (ratio < 0.2 || ratio > 5)) return "length";
  for (const n of numbersOf(en)) if (tr.indexOf(n) < 0) return "number:" + n;
  if (SCRIPT_RE[lang] && en.split(/\s+/).length >= 3 && !SCRIPT_RE[lang].test(tr)) return "script";
  if (en.split(/\s+/).length >= 6 && tr.trim() === en.trim()) return "untranslated";
  const qEn = (en.match(/[“”"]/g) || []).length;
  if (qEn >= 2 && !/[“”"«»「」『』„‟‹›']/.test(tr)) return "quotes";
  return null;
}

function loadTranslations(lang) {
  const dir = path.join(WORK, "out", lang);
  const map = {};
  if (!fs.existsSync(dir)) return map;
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith(".json")).sort()) {
    Object.assign(map, readJson(path.join(dir, f)));
  }
  return map;
}

function loadSource() {
  const src = readJson(path.join(WORK, "source.json"));
  return { src, common: new Set(src.common) };
}

function langList(args) {
  const out = path.join(WORK, "out");
  const all = fs.existsSync(out) ? fs.readdirSync(out).filter((l) => fs.statSync(path.join(out, l)).isDirectory()) : [];
  return args.length ? args : all;
}

function cmdBuild(args) {
  const { src, common } = loadSource();
  const pm = prerenderMeta();
  const index = {};
  try {
    const t = fs.readFileSync(path.join(ROOT, "functions/i18n-depth-index.js"), "utf8");
    Object.assign(index, JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1)));
  } catch (e) { /* first build */ }
  for (const lang of langList(args)) {
    const raw = loadTranslations(lang);
    const good = {}, bad = {};
    for (const [h, tr] of Object.entries(raw)) {
      const en = src.segments[h];
      if (en === undefined) continue; // stale hash: English changed since extract
      const why = validate(lang, en, tr);
      if (why) { const k = why.split(":")[0]; bad[k] = (bad[k] || 0) + 1; continue; }
      good[h] = tr;
    }
    const outDir = path.join(ROOT, "assets/i18n-depth", lang);
    fs.rmSync(outDir, { recursive: true, force: true });
    fs.mkdirSync(outDir, { recursive: true });
    const commonMap = {};
    for (const h of src.common) if (good[h] !== undefined) commonMap[h] = good[h];
    fs.writeFileSync(path.join(outDir, "common.json"), JSON.stringify({ v: 1, lang, t: commonMap }));
    const byChunk = {};
    for (const [p, hs] of Object.entries(src.routes)) {
      const own = {};
      for (const h of hs) if (!common.has(h) && good[h] !== undefined) own[h] = good[h];
      if (!Object.keys(own).length) continue;
      const f = chunkFileForPath(p, pm.chunks);
      (byChunk[f] = byChunk[f] || {})[p] = own;
    }
    const files = ["common.json"];
    for (const [f, routes] of Object.entries(byChunk)) {
      fs.writeFileSync(path.join(outDir, f), JSON.stringify({ v: 1, lang, routes }));
      files.push(f);
    }
    index[lang] = files.sort();
    /* Honest per-language lastmod: a localized URL's <lastmod> moves only
       when ITS translated depth changes (a URL is dated only once it is FULLY translated; token = how many of its
       segments are translated, and whether it is complete). Each language
       therefore has its own dates and Google recrawls exactly the pages
       that gained content in that language. */
    const smFile = path.join(ROOT, "sitemap-i18n-" + lang + ".xml");
    if (fs.existsSync(smFile)) {
      const lm = createLastmod(I18N_STATE);
      const dates = {};
      let covered = 0;
      for (const [p, hs] of Object.entries(src.routes)) {
        const have = hs.filter((h) => good[h] !== undefined).length;
        if (have === hs.length) covered++;
        const key = "depth:/" + lang + (p === "/" ? "/" : p);
        const d = lm.lastmodFor(key, [have + "/" + hs.length]);
        if (have === hs.length) dates[ORIGIN_URL + "/" + lang + (p === "/" ? "/" : p)] = d;
      }
      lm.save(true);
      let xml = fs.readFileSync(smFile, "utf8");
      xml = xml.replace(/<url>(\s*<loc>([^<]+)<\/loc>\s*<lastmod>)([^<]+)(<\/lastmod>)/g, (m, a, loc, old, c) =>
        dates[loc] && dates[loc] > old ? "<url>" + a + dates[loc] + c : m);
      fs.writeFileSync(smFile, xml);
      console.log(lang + ": " + covered + "/" + Object.keys(src.routes).length + " routes fully translated (sitemap lastmod updated)");
    }
    console.log(lang + ": translated " + Object.keys(good).length + "/" + Object.keys(src.segments).length +
      " segments, rejected " + JSON.stringify(bad) + ", files " + files.length);
  }
  const header = "/* Generated by scripts/generate-i18n-depth.js. Locales with translated\n" +
    "   page-depth packs (assets/i18n-depth/<lang>/): lang -> pack files present.\n" +
    "   The edge only fetches a file listed here. Do not edit by hand. */\n";
  fs.writeFileSync(path.join(ROOT, "functions/i18n-depth-index.js"), header + "export default " + JSON.stringify(index) + ";\n");
  /* Same index for the browser (page-translate.js ensureDepth). */
  fs.writeFileSync(path.join(ROOT, "assets/i18n-depth/index.json"),
    JSON.stringify({ v: 1, chunks: pm.chunks, langs: index }));
}

function cmdStatus(args) {
  const { src, common } = loadSource();
  const meta = routeMeta().routes;
  for (const lang of langList(args)) {
    const raw = loadTranslations(lang);
    const ok = (h) => raw[h] !== undefined && !validate(lang, src.segments[h], raw[h]);
    const have = Object.keys(src.segments).filter(ok).length;
    let full = 0, total = 0;
    for (const [p, hs] of Object.entries(src.routes)) {
      if (meta[p] && meta[p].k === "tool") { total++; if (hs.every(ok)) full++; }
    }
    console.log(lang + ": segments " + have + "/" + Object.keys(src.segments).length + ", tools fully translated " + full + "/" + total);
  }
}

/* glossary <lang...>: the site's EXISTING UI wording for the labels the
   help text mentions (Run, Load sample, Copy output ...), taken from the
   shipped assets/i18n-<lang>.js phrase pack. Translators must reuse these
   exact words so the help text matches the interface. */
const GLOSSARY_KEYS = ["Run", "Load sample", "Copy output", "Download output", "Input", "Output", "Example",
  "Copy", "Download", "Clear", "Reset", "How to use", "Input:", "Output:", "Example:", "Upload", "Search",
  "Settings", "Worked example", "Questions, answered", "Good habits", "Also useful for this kind of work",
  "Browse", "Choose file", "Share", "Save", "Cancel", "Format", "Convert", "Preview", "Result", "Options",
  "Sample", "Paste", "Open", "Close", "Next", "Back", "Delete", "Add", "Remove", "Export", "Import",
  "Generate", "Validate", "Errors", "Warnings", "Notes", "Tool", "Tools", "Category", "Free", "Privacy",
  "Pipelines", "Guide"];
function cmdGlossary(args) {
  fs.mkdirSync(WORK, { recursive: true });
  for (const lang of args) {
    const file = path.join(ROOT, "assets", "i18n-" + lang + ".js");
    if (!fs.existsSync(file)) { console.log(lang + ": no assets/i18n-" + lang + ".js, skipped"); continue; }
    const G = { TOOL_I18N: {}, I18N: { [lang]: {} }, CAT_I18N: {} };
    G.window = G; G.globalThis = G;
    vm.createContext(G);
    vm.runInContext(fs.readFileSync(file, "utf8"), G);
    const ph = (G.__SP_PHRASES || {})[lang] || {};
    const gl = {};
    for (const k of GLOSSARY_KEYS) if (ph[k]) gl[k] = ph[k];
    fs.writeFileSync(path.join(WORK, "glossary-" + lang + ".json"), JSON.stringify(gl, null, 1));
    console.log(lang + ": " + Object.keys(gl).length + " glossary terms");
  }
}

/* retry <lang...>: batches of every segment that has no VALID translation
   yet (never translated, dropped by a translator, or rejected by
   validate()). Writes batches/retry-<lang>-NNN.json; translate those into
   out/<lang>/retry-<lang>-NNN.json and run build again. */
function cmdRetry(args) {
  const { src } = loadSource();
  for (const lang of langList(args)) {
    const raw = loadTranslations(lang);
    const todo = Object.keys(src.segments).filter((h) => raw[h] === undefined || validate(lang, src.segments[h], raw[h]));
    let cur = {}, chars = 0, n = 0;
    const flush = () => {
      if (!Object.keys(cur).length) return;
      fs.writeFileSync(path.join(WORK, "batches", "retry-" + lang + "-" + String(n++).padStart(3, "0") + ".json"), JSON.stringify(cur));
      cur = {}; chars = 0;
    };
    for (const h of todo) { cur[h] = src.segments[h]; chars += src.segments[h].length; if (chars >= BATCH_CHARS) flush(); }
    flush();
    console.log(lang + ": " + todo.length + " segments still need a valid translation -> " + n + " retry batch(es)");
  }
}

const [cmd, ...rest] = process.argv.slice(2);
if (cmd === "extract") cmdExtract();
else if (cmd === "build") cmdBuild(rest);
else if (cmd === "status") cmdStatus(rest);
else if (cmd === "glossary") cmdGlossary(rest);
else if (cmd === "retry") cmdRetry(rest);
else { console.error("usage: generate-i18n-depth.js extract | build [lang...] | status [lang...] | glossary <lang...> | retry <lang...>"); process.exit(1); }
