// Guard: one Back control per view + featured revamp ordering/validity.
// Run: node --test tests/nav-featured.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const html = read("index.html") + read("assets/css/shell.css");
const app10 = read("assets/js/app-part-10.js");
const app13 = read("assets/js/app-part-13.js");
const search = read("assets/js/search-engine.js");

// Registry: id -> category, from every {id:"...",cat:"..."} literal.
const registry = new Map();
for (const dir of ["assets/js", "assets/tools"]) {
  const walk = (d) => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })
    .flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  for (const f of walk(dir).filter((f) => f.endsWith(".js"))) {
    for (const m of read(f).matchAll(/\{id:"([a-z0-9-]+)",cat:"([^"]+)"/g))
      if (!registry.has(m[1])) registry.set(m[1], m[2]);
  }
}
for (const m of html.matchAll(/\{id:"([a-z0-9-]+)",cat:"([^"]+)"/g))
  if (!registry.has(m[1])) registry.set(m[1], m[2]);
/* Bundle tools (Office + 21 Medical Coding) register from tuple stubs
   ["id","Category",name,desc,widget,bundle,null] in bundle-stubs.js. */
for (const m of read("assets/js/bundle-stubs.js")
  .matchAll(/\["([a-z0-9-]+)","([^"]+)","(?:[^"\\]|\\.)*","(?:[^"\\]|\\.)*","[a-z0-9]+","(?:office|med)",/g))
  if (!registry.has(m[1])) registry.set(m[1], m[2]);

function idList(src, anchor) {
  const i = src.indexOf(anchor);
  assert.ok(i >= 0, `anchor missing: ${anchor}`);
  const seg = src.slice(i, src.indexOf("];", i));
  return [...seg.matchAll(/"([a-z0-9-]+)"/g)].map((m) => m[1]);
}

test("tool view has exactly one Back (focus bar), section heads hidden in focus", () => {
  const focusBar = html.slice(html.indexOf('id="focusBar"'), html.indexOf('class="tool-list"'));
  assert.equal((focusBar.match(/← Back/g) || []).length, 1, "focusBar Back count");
  assert.match(html, /body\.focus #wbHead,body\.focus #catHead,body\.focus #dirHead,body\.focus #discHead\{display:none!important\}/,
    "CSS guard hides section heads in focus view");
  const enter = app13.slice(app13.indexOf("function enterFocus()"));
  const body = enter.slice(0, enter.indexOf("\n}\n"));
  assert.match(body, /clearViews\(\)/, "enterFocus clears view classes (wb/catv/discv/…)");
});

test("every other view head carries at most one Back", () => {
  for (const id of ["wbHead", "catHead", "discHead", "dirHead"]) {
    const seg = html.slice(html.indexOf(`id="${id}"`), html.indexOf("</div>", html.indexOf(`id="${id}"`)));
    assert.equal((seg.match(/← Back/g) || []).length, 1, `${id} Back count`);
  }
  for (const id of ["libBack", "setBack", "pageBack"])
    assert.equal((html.match(new RegExp(`id="${id}"`, "g")) || []).length, 1, `${id} unique`);
  const blog = html.slice(html.indexOf('id="blogView"'), html.indexOf('id="pageView"'));
  assert.equal((blog.match(/← Back/g) || []).length, 1, "blog view Back count");
});

test("featured lists: valid ids, everyday jobs first", () => {
  const quick = idList(app13, "var quickPool=");
  const most = idList(app10, "var MOST_USED=");
  assert.ok(!app10.includes("COMMON_TASKS") && !html.includes('id="commonTasks"'), "Common tasks section removed (Quick actions covers it)");
  for (const [name, list] of [["quick", quick], ["most", most]]) {
    assert.equal(list[0], "scan-pdf", `${name} leads with Scan to PDF`);
    assert.ok(list.includes("pdf-merge") && list.includes("pdf-compress"), `${name} has merge/compress`);
    for (const id of list) assert.ok(registry.has(id), `${name} id exists: ${id}`);
    assert.equal(new Set(list).size, list.length, `${name} has no duplicates`);
  }
  assert.ok(quick.includes("workflow-builder") && most.includes("workflow-builder"),
    "all-in-one Workflow Builder featured");
  assert.equal(most.length, 20);
});

test("category Featured curated for every category including Medical Coding", () => {
  const seg = app10.slice(app10.indexOf("var SP_B6_FEATURED={"));
  const block = seg.slice(0, seg.indexOf("};"));
  const cats = [...block.matchAll(/"([^"]+)":\[([^\]]*)\]/g)];
  assert.ok(cats.length >= 20, `curated categories: ${cats.length}`);
  for (const [, cat, idsRaw] of cats) {
    const ids = [...idsRaw.matchAll(/"([a-z0-9-]+)"/g)].map((m) => m[1]);
    assert.ok(ids.length >= 4, `${cat} featured count ${ids.length}`);
    for (const id of ids) {
      if (id.startsWith("oc-") || cat === "Office") continue; // office tools register via UI.register, no cat literal
      assert.ok(registry.has(id), `${cat} featured id exists: ${id}`);
      assert.equal(registry.get(id), cat, `${id} belongs to ${cat}`);
    }
  }
  const med = cats.find((c) => c[1] === "Medical Coding");
  assert.ok(med, "Medical Coding featured list present (unpaused)");
  assert.deepEqual([...med[2].matchAll(/"([a-z0-9-]+)"/g)].map((m) => m[1]),
    ["med-cm-lookup", "med-validator", "med-icd-booklet", "med-my-codebook",
     "med-code-compare", "med-7th-char"], "Medical Coding featured = deck top-6");
  const pdf = cats.find((c) => c[1] === "PDF")[2];
  assert.ok(pdf.indexOf('"scan-pdf"') < pdf.indexOf('"pdf-merge"'), "PDF featured: scan first");
});

test("search pins: scan and workflow intent, PDF order", () => {
  assert.match(search, /t\.id==="scan-pdf"\)score\+=16/, "scan intent pin");
  assert.match(search, /t\.id==="workflow-builder"\)score\+=16/, "workflow intent pin");
  const pop = idList(search, "var PDF_POP=");
  assert.ok(pop.indexOf("scan-pdf") <= 2, "scan in PDF_POP top 3");
  const order = idList(app10, "var SP5_PDF_ORDER=");
  assert.ok(order.indexOf("scan-pdf") <= 2, "scan in PDF category order top 3");
});

test("category order leads with PDF/Images, studios lead with PDF studio", () => {
  const seg = app13.slice(app13.indexOf("var CATORDER=["));
  const cats = [...seg.slice(0, seg.indexOf("];")).matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(cats.slice(0, 2), ["PDF", "Images"]);
  const studios = app13.slice(app13.indexOf("window.STACKPILE_STUDIOS=["));
  assert.ok(studios.indexOf('"pdf-studio"') < studios.indexOf('"photo-editor"'),
    "PDF studio first");
});
