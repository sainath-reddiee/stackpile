/* Live-verification regressions (23 Dec 2026): bundle-tool deep links
   bounced Home, validator silently dotted J1100, category/stamp counts. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");

test("defer order: bundle-stubs registers after studios-pro, so studios must boot on DOMContentLoaded", () => {
  const srcs = [...read("index.html").matchAll(/<script defer src="\/assets\/js\/([^"?]+)/g)].map((m) => m[1]);
  assert.ok(srcs.indexOf("studios-pro.js") < srcs.indexOf("bundle-stubs.js"), "premise: stubs register last");
  const sp = read("assets/js/studios-pro.js");
  assert.ok(sp.includes('document.addEventListener("DOMContentLoaded",boot)'), "boot waits for all defer scripts");
  assert.ok(!sp.includes('readyState==="loading")document.addEventListener("DOMContentLoaded",boot);\nelse boot();'),
    "old guard booted at readyState=interactive, before stubs existed");
  assert.ok(sp.includes("__booted"), "boot is once-only (DCL + load fallback)");
});

test("router: unknown tool before window load holds the URL instead of bouncing Home", () => {
  const r = read("assets/js/app-part-17.js");
  const i = r.indexOf('document.readyState!=="complete"');
  assert.ok(i > 0, "hold guard present");
  const seg = r.slice(i, i + 400);
  assert.ok(seg.includes("holdUrl=true") && seg.includes("ROUTE_FINAL_DONE=false"), "holds + retries on load");
  assert.ok(r.indexOf("goHome();", i) > i, "bounce only after the hold guard");
});

test("all 62 bundle stubs: registered, in sitemap route table, med total 36", () => {
  const ctx = { console, TOOLS: [], location: { origin: "https://stackpile.dev" } };
  ctx.window = ctx; ctx.toolById = (id) => ctx.TOOLS.find((t) => t.id === id);
  vm.createContext(ctx);
  vm.runInContext(read("assets/js/bundle-stubs.js"), ctx);
  assert.equal(ctx.TOOLS.length, 62);
  assert.equal(ctx.TOOLS.filter((t) => t.cat === "Medical Coding").length, 21);
  assert.equal(ctx.TOOLS.filter((t) => t.cat === "Office").length, 41);
  const sitemap = read("sitemap-tools.xml");
  for (const t of ctx.TOOLS) assert.ok(sitemap.includes(`/tool/${t.id}`), `${t.id} missing route`);
  const standalone = [...read("assets/js/app-part-14.js").matchAll(/cat:"Medical Coding"/g)].length;
  assert.ok(standalone >= 4);
  const medFiles = fs.readdirSync(path.join(ROOT, "assets/tools/medical-coding")).filter((f) => f.endsWith(".js"));
  assert.equal(medFiles.length + 21, 36, "15 standalone + 21 bundle = 36 Medical Coding");
  const gen = read("scripts/generate-bundle-stubs.js");
  assert.ok(gen.includes("renderChrome") && gen.includes("applyRoute(true)"),
    "stubs re-render counts (15->36) and apply held deep link");
});

/* Validator ambiguity + stamp counts, real shell block + datasets. */
globalThis.window = globalThis;
globalThis.$ = () => null;
globalThis.WIDGET = { data: {} };
const shell = read("assets/js/app-part-13.js");
const block = shell.slice(shell.indexOf("var MED_CM_STAMP"), shell.indexOf("/* Report-a-bug"));
eval(block.replace(/^var /gm, "globalThis.").replace(/^function (med\w+|medLoad)/gm, "globalThis.$1 = function $1"));
globalThis.__MEDDATA_2 = "/assets/data/med-cm27.js";
globalThis.__MEDDATA_5 = "/assets/data/med-poa27.js";
globalThis.medLoad = (src, gn) => { if (!globalThis[gn]) eval(read(src.replace(/^\//, ""))); return Promise.resolve(globalThis[gn]); };
const tools = {};
globalThis.__lazyFill = (id, def) => { tools[id] = def; };
eval(read("assets/tools/medical-coding/med-validator.js"));

test("validator: J1100 and E1165 flagged ambiguous, never silently dotted", async () => {
  const out = await tools["med-validator"].run("J1100\nE1165");
  assert.match(out, /J1100 — ⚠ AMBIGUOUS/);
  assert.match(out, /J11\.00 \(Flu due to/);
  assert.match(out, /E1165 — ⚠ AMBIGUOUS/);
  assert.match(out, /E11\.65/);
  assert.match(out, /HCPCS Lookup/);
  assert.match(out, /0 billable, 2 needing attention/);
});
test("validator: dotted E11.65 and J11.00 unchanged (billable)", async () => {
  const out = await tools["med-validator"].run("E11.65\nJ11.00");
  assert.match(out, /E11\.65 — .*✓ Billable/s);
  assert.match(out, /J11\.00 — .*✓ Billable/s);
  assert.ok(!out.includes("AMBIGUOUS"));
});
test("stamps carry labelled recomputed counts matching datasets + desc", async () => {
  await medLoad("/assets/data/med-cm27.js", "MED_CM27");
  const cm = window.MED_CM27.map((x) => x.split("|"));
  assert.equal(cm.length, 98403);
  assert.equal(cm.filter((x) => x[1] === "1").length, 74879);
  assert.equal(cm.filter((x) => x[1] === "0").length, 23524);
  assert.ok(MED_CM_STAMP.includes("98,403 entries (74,879 billable + 23,524 category headers)"));
  await medLoad("/assets/data/med-hcpcs27.js", "MED_HCPCS27");
  assert.equal(window.MED_HCPCS27.codes.length, 8929);
  assert.equal(window.MED_HCPCS27.codes.filter((x) => x.split("|")[4]).length, 1364);
  assert.equal(window.MED_HCPCS27.mods.length, 389);
  assert.ok(MED_HCPCS_STAMP.includes("8,929 code rows in file (incl. 1,364 with a termination date"));
  assert.ok(MED_PCS_STAMP.includes("79,256 codes"));
});
