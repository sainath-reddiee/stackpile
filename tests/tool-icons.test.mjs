/* Direction A icons (owner pick 23 Dec 2026): uniqueness, coverage,
   payload, contrast, placement surfaces, count consistency. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import zlib from "node:zlib";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const assignments = JSON.parse(read("scripts/tool-icon-assignments.json"));

/* Registry reconstructed the same way the audit did: manifest +
   bundle stubs + agent skills/presets + studio inserts. */
function registry() {
  const tools = [];
  const man = JSON.parse(read("assets/tools/manifest.json"));
  for (const [id, v] of Object.entries(man)) tools.push({ id, cat: v.cat, name: v.name });
  const ctx = { console, TOOLS: [], location: { origin: "https://stackpile.dev" } };
  ctx.window = ctx;
  ctx.toolById = (id) => ctx.TOOLS.find((t) => t.id === id);
  vm.createContext(ctx);
  vm.runInContext(read("assets/js/bundle-stubs.js"), ctx);
  for (const t of ctx.TOOLS) tools.push({ id: t.id, cat: t.cat, name: t.name });
  const app = read("assets/js/app-02.js");
  const arr = (name) => {
    const i = app.indexOf("var " + name + "=[");
    const j = app.indexOf("\n];", i);
    return eval(app.slice(i + ("var " + name + "=").length, j + 2));
  };
  for (const s of arr("SKILLS")) tools.push({ id: "skill-" + s[0], cat: "Agent Skills" });
  for (const p of arr("SK_PRESETS")) tools.push({ id: "preset-" + p[0], cat: "Agent Skills" });
  tools.push(
    { id: "audio-studio", cat: "Media" },
    { id: "video-studio", cat: "Media" },
    { id: "archive-browser", cat: "Files" }
  );
  return tools;
}

function loadIcons() {
  const ctx = { console };
  ctx.window = ctx;
  ctx.document = {
    body: { appendChild() {} },
    createElement: () => ({ setAttribute() {}, innerHTML: "" }),
    getElementById: () => null,
    addEventListener() {},
  };
  vm.createContext(ctx);
  vm.runInContext(read("assets/js/tool-icons.js"), ctx);
  return ctx;
}

test("registry is 1,186 tools / 27 categories and every tool has an assignment", () => {
  const tools = registry();
  assert.equal(tools.length, 1186);
  assert.equal(new Set(tools.map((t) => t.id)).size, 1186);
  assert.equal(new Set(tools.map((t) => t.cat)).size, 27);
  assert.equal(tools.filter((t) => t.cat === "Medical Coding").length, 36);
  assert.equal(tools.filter((t) => t.cat === "Developer").length, 160);
  for (const t of tools) {
    assert.ok(assignments[t.id], t.id + " has no icon assignment");
    assert.equal(assignments[t.id][2], t.cat, t.id + " category drift");
  }
  assert.equal(Object.keys(assignments).length, 1186);
});

test("uniqueness: hash of every tuple unique within category, 1,186/1,186", () => {
  const seen = new Map();
  for (const [id, [glyph, mod, cat]] of Object.entries(assignments)) {
    const h = crypto.createHash("sha256").update(cat + "|" + glyph + "|" + mod).digest("hex");
    assert.ok(!seen.has(h), "duplicate silhouette in " + cat + ": " + glyph + "/" + mod + " (" + seen.get(h) + ", " + id + ")");
    seen.set(h, id);
  }
  assert.equal(seen.size, 1186);
});

test("runtime resolves every tool to its assigned tuple; category icons 27/27", () => {
  const ctx = loadIcons();
  for (const [id, [glyph, mod]] of Object.entries(assignments)) {
    assert.deepEqual([...ctx.spIconTuple(id)], [glyph, mod === "none" ? "" : mod], id);
  }
  const cats = Object.keys(ctx.spIconCats);
  assert.equal(cats.length, 27);
  for (const cat of cats) {
    const html = ctx.spCatIcon(cat, "cat-ico");
    assert.match(html, /si c-[a-z-]+/, cat);
    assert.match(html, /<use href="#i-[a-z-]+"/, cat);
    assert.match(html, /aria-hidden="true"/, cat);
  }
  /* Developer blank-tile regression: real glyph, not </> text. */
  const dev = ctx.spToolIcon({ id: "json-format", cat: "Developer" }, "ticon");
  assert.match(dev, /<use href="#i-/);
  assert.ok(!dev.includes("</>"));
  const med = ctx.spToolIcon({ id: "med-835-reader", cat: "Medical Coding" }, "cat-ico");
  assert.match(med, /c-medical-coding/);
});

test("payload budget: icon JS + CSS <= 16KB gzip (15.4KB after quoted-attr fix, 23 Dec)", () => {
  const js = read("assets/js/tool-icons.js");
  const css = read("assets/css/tool-icons.css");
  const total = zlib.gzipSync(js).length + zlib.gzipSync(css).length;
  assert.ok(total <= 16000, "icon system gzip " + total + " > 16000");
});

test("contrast: cream glyph >= 3:1 on both gradient stops, all categories", () => {
  const { CATEGORIES } = require("../scripts/tool-icons-glyphs.js");
  const lum = (h) => {
    const c = [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16) / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const cream = lum("#fff8ec");
  for (const [cat, v] of Object.entries(CATEGORIES)) {
    for (const stop of [v[1], v[2]]) {
      const ratio = (cream + 0.05) / (lum(stop) + 0.05);
      assert.ok(ratio >= 3, cat + " " + stop + " contrast " + ratio.toFixed(2));
    }
  }
});

test("placement: every surface uses the icon helpers, no letter tiles remain", () => {
  const surfaces = {
    "assets/js/app-part-10.js": ["spToolIcon(t,'cat-ico')", "spToolIcon(t,'ticon')", "tool-head-ico"],
    "assets/js/app-part-13.js": ["spCatIcon(cat,'cat-ico')", "spToolIcon(t,'cat-ico')", "spToolIcon(t,'ticon')", "spCatIcon(c[0],'cat-ico')"],
    "assets/js/shell-extras.js": ["spCatIcon(r[0],'bd-ico')"],
    "assets/js/tool-docs.js": ["spToolIcon(x,\"cat-ico\")"],
    "assets/js/preset-pipelines.js": ["spCatIcon("],
    "assets/js/de-studio.js": ["spToolIcon(sc.toolId", "spToolIcon(ex.toolId"],
    "assets/js/de-pipelines.js": ["spToolIcon(r.toolId"],
    "assets/js/app-02.js": ["spToolIcon(r,\"cat-ico\")"],
  };
  for (const [file, needles] of Object.entries(surfaces)) {
    const src = read(file);
    for (const n of needles) assert.ok(src.includes(n), file + " missing " + n);
  }
  for (const file of ["assets/js/app-part-10.js", "assets/js/app-part-13.js", "assets/js/shell-extras.js"]) {
    assert.ok(!read(file).includes("catGlyph(t.cat)") && !read(file).includes("catGlyph(cat)"),
      file + " still renders letter-glyph tiles");
  }
  const index = read("index.html");
  assert.ok(index.includes("/assets/js/tool-icons.js?v="), "icon JS stamped in index");
  assert.ok(index.includes("/assets/css/tool-icons.css?v="), "icon CSS stamped in index");
  assert.ok(index.includes('id="toolIco"'), "tool header icon slot");
  assert.ok(!/class="cat-ico" style=/.test(index), "baked letter tiles remain in index");
  assert.ok(index.includes('data-deck-toggle="IT &amp; Workplace"'), "baked deck has IT category");
  assert.ok(!read("assets/css/recent-files.css").includes(".cat-ico:empty"), "CSS </> rescue removed");
});

test("categories sheet icon tile has a fixed 36px box (no stretch)", () => {
  const css = read("assets/css/recent-files.css");
  const rule = css.match(/\.bd-ico\{([^}]*)\}/);
  assert.ok(rule, ".bd-ico rule present in recent-files.css");
  assert.match(rule[1], /(^|;)width:36px(;|$)/, ".bd-ico must set fixed width:36px (min-width alone stretches)");
  assert.match(rule[1], /(^|;)flex:0 0 36px(;|$)/, ".bd-ico must set flex:0 0 36px so the tile cannot grow");
  // Long locale words (de) must not widen a grid column past the sheet.
  assert.match(css, /\.bd-list\{[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/, ".bd-list columns must be minmax(0,1fr) so cards cannot clip off-sheet");
});

test("footer counts: refill after studio registration; stale copy fixed", () => {
  const shell = read("assets/js/shell-extras.js");
  assert.ok(shell.includes('document.addEventListener("DOMContentLoaded"'), "footer refills on DOMContentLoaded");
  assert.ok(!read("assets/js/app-part-13.js").includes("1,142"), "sponsors count updated");
  assert.ok(!read("manifest.webmanifest").includes("52 one-click"), "manifest pipeline count updated");
});

test("deep-link regression guards still present (med + office bundles)", () => {
  const sp = read("assets/js/studios-pro.js");
  assert.ok(sp.includes('document.addEventListener("DOMContentLoaded",boot)'));
  const r = read("assets/js/app-part-17.js");
  assert.ok(r.includes('document.readyState!=="complete"'));
});

test("glyph markup survives innerHTML parsing (no unquoted attrs, explicit fill, viewBox tiles)", () => {
  const js = read("assets/js/tool-icons.js");
  assert.ok(!/=[0-9.]+\/>/.test(js), "unquoted numeric attribute before /> breaks innerHTML parsing (blank icons 23 Dec)");
  assert.ok(!js.includes('fill="x"'), "placeholder fill cannot be styled through <use> shadow tree");
  const ctx = loadIcons();
  const tile = ctx.spToolIcon("med-validator", "cat-ico", "Medical Coding");
  assert.match(tile, /<svg viewBox="0 0 24 24"><use href="#i-check-circle" width="24" height="24"\/>/);
  const { GLYPHS } = require("../scripts/tool-icons-glyphs.js");
  for (const [name, markup] of Object.entries(GLYPHS)) {
    assert.match(markup, /<(path|circle|rect|line|polyline|polygon|ellipse)\b/, name + ": no geometry");
  }
  const css = read("assets/css/tool-icons.css");
  assert.ok(!css.includes(".si::before"), "white highlight blob removed");
  assert.ok(!css.includes("[fill]"), "no shadow-tree-unreachable fill rule");
});
