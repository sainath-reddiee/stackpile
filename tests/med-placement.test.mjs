/* Placement guard (owner rule, 23 Dec 2026): the 36 Medical Coding tools
   + Medical Coding suite/pipelines across every placement surface —
   registry/category, homepage deck + category Featured, search (incl.
   medical synonym group and intent pins), related graph (>=2 inbound
   each), suite + 8 pipelines, sitemaps, route-meta, i18n name/desc x16,
   and the agent catalogs. Mirrors tests/de-placement.test.mjs; med
   registry is the bundle-stub variant (15 standalone __lt stubs in
   app-part-14..17 + 21 tuple stubs in bundle-stubs.js; manifest lists
   only the 15 standalone tools by design). */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const read = (p) => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");

const IDS = ["med-cm-lookup", "med-validator", "med-icd-booklet",
  "med-my-codebook", "med-code-compare", "med-7th-char", "med-note-reader",
  "med-multisheet-lookup", "med-denial-decoder", "med-835-reader",
  "med-pcs-builder", "med-hcpcs-lookup", "med-modifier-guide", "med-em-calc",
  "med-checklists", "med-cpt", "med-pos-lookup", "med-drug-units",
  "med-global-days", "med-productivity", "med-denial-analyzer",
  "med-appeal-deadlines", "med-ri-kpis", "med-underpayment-check",
  "med-audit-sampler", "med-codeset-diff", "med-cc-mcc-lookup",
  "med-charge-capture-audit", "med-modifier-check", "med-em-level-helper",
  "med-drg-weight-calc", "med-rev-worklist", "med-query-templates",
  "med-code-list-cleaner", "med-denial-code-map", "med-booklet-print"];
const LANGS = ["ar", "de", "es", "fr", "id", "it", "ja", "ko", "nl", "pl",
  "pt", "ru", "tr", "uk", "vi", "zh"]; // 16 shipped locales

function medTools() {
  const tools = [];
  for (const m of read("assets/js/bundle-stubs.js").matchAll(
    /\["([a-z0-9-]+)","([^"]+)","((?:[^"\\]|\\.)*)","((?:[^"\\]|\\.)*)","[a-z0-9]+","(?:office|med)",/g))
    tools.push({ id: m[1], cat: m[2], name: m[3], desc: m[4] });
  for (const f of [14, 15, 16, 17]) {
    const s = read(`assets/js/app-part-${f}.js`);
    for (const m of s.matchAll(
      /__lt\("medical-coding\/([a-z0-9-]+)",\{id:"\1",cat:"Medical Coding",name:"((?:[^"\\]|\\.)*)",desc:"((?:[^"\\]|\\.)*)"\}/g))
      tools.push({ id: m[1], cat: "Medical Coding", name: m[2], desc: m[3] });
  }
  return tools;
}

test("registry/category: 36/36 Medical Coding (15 standalone + 21 bundle)", () => {
  const med = medTools().filter((t) => t.cat === "Medical Coding");
  assert.deepEqual(med.map((t) => t.id).sort(), [...IDS].sort(),
    "36 med tools registered as Medical Coding");
  const man = JSON.parse(read("assets/tools/manifest.json"));
  const manMed = Object.keys(man).filter((id) => man[id].cat === "Medical Coding");
  assert.equal(manMed.length, 15, "manifest lists the 15 standalone med tools");
  for (const id of manMed) assert.ok(IDS.includes(id), `${id} manifest med id known`);
  assert.ok(read("assets/js/app-part-10.js")
    .includes("var tools=TOOLS.filter(function(t){return t.cat===cat;});"),
    "renderCatView lists by category field");
});

test("homepage deck 36/36 + category Featured is deck top-6", () => {
  const index = read("index.html");
  for (const id of IDS)
    assert.ok(index.includes(`data-open-tool="${id}"`), `${id} on homepage deck`);
  const app10 = read("assets/js/app-part-10.js");
  assert.ok(app10.includes(
    '"Medical Coding":["med-cm-lookup","med-validator","med-icd-booklet","med-my-codebook","med-code-compare","med-7th-char"]'),
    "SP_B6_FEATURED Medical Coding top-6");
});

test("search: 36/36 findable by name, medical synonyms + pins land first", () => {
  const boot = read("assets/js/boot-registry.js");
  const tools = [...boot.matchAll(
    /__lt\("[^"]+",\{id:"([^"]+)",cat:"([^"]*)",name:"((?:[^"\\]|\\.)*)",desc:"((?:[^"\\]|\\.)*)"\}/g)]
    .map((m) => ({ id: m[1], cat: m[2], name: m[3], desc: m[4] }));
  for (const t of medTools()) if (!tools.some((x) => x.id === t.id)) tools.push(t);
  const sb = { console, TOOLS: tools };
  sb.window = sb;
  vm.createContext(sb);
  vm.runInContext(read("assets/js/docs-lazy-map.js"), sb);
  vm.runInContext(read("assets/js/search-engine.js"), sb);
  for (const id of IDS) {
    assert.ok(sb.DOCS_MINI[id]?.lead, `${id} in DOCS_MINI search index`);
    const t = tools.find((x) => x.id === id);
    const byName = sb.SmartSearch.search(t.name).findIndex((r) => r.tool.id === id);
    assert.ok(byName >= 0 && byName < 5, `${id} name search rank ${byName}`);
  }
  const engine = read("assets/js/search-engine.js");
  assert.match(engine, /medical:"icd icd10 cpt hcpcs carc rarc 835 era remittance denial/,
    "medical synonym group present");
  const pins = { "835": "med-835-reader", era: "med-835-reader",
    remittance: "med-835-reader", carc: "med-denial-decoder",
    denial: "med-denial-decoder", icd: "med-cm-lookup", cpt: "med-cpt",
    hcpcs: "med-hcpcs-lookup", modifier: "med-modifier-guide",
    drg: "med-drg-weight-calc", pcs: "med-pcs-builder" };
  for (const [q, id] of Object.entries(pins))
    assert.equal(sb.SmartSearch.search(q)[0]?.tool.id, id, `pin ${q} -> ${id}`);
});

test("related: 36/36 docs entries, each referenced by 2+ others", () => {
  const order = ["more-2.js", "med-ri-a.js", "med-ri-b.js", "med-ri-c.js",
    "med-ri-d.js", "developer.js", "data-text.js", "more-1.js", "more-3.js",
    "more-4.js", "more-5.js", "more-6.js", "more-7.js", "office.js",
    "security-utilities.js", "business-design.js", "money-1.js", "money-2.js",
    "health-1.js", "students-prod.js", "cse-ee.js", "civil-1.js", "vlsi-1.js",
    "it-1.js"];
  const sb = { console };
  sb.window = sb;
  vm.createContext(sb);
  for (const f of order) vm.runInContext(read("assets/js/docs/" + f), sb);
  const docs = sb.TOOL_DOCS;
  const inbound = Object.fromEntries(IDS.map((id) => [id, 0]));
  for (const d of Object.values(docs))
    for (const r of d.related || []) if (r in inbound) inbound[r]++;
  for (const id of IDS) {
    const rel = docs[id]?.related || [];
    assert.ok(rel.length >= 3, `${id} has 3+ related, got ${rel.length}`);
    assert.ok(!rel.includes(id), `${id} related excludes itself`);
    for (const r of rel) assert.ok(docs[r], `${id} related target ${r} exists`);
    assert.ok(inbound[id] >= 2,
      `${id} referenced as related by ${inbound[id]} tools (need 2+)`);
  }
});

test("suite + pipelines: med suite page, 8 pipelines, Medical chip/meta", () => {
  for (const f of ["preset-wave1", "preset-wave2", "preset-wave3",
    "preset-de-wavea", "preset-cse-ee", "preset-civil-wave1", "preset-vlsi",
    "preset-it", "preset-med", "preset-soon"]) {
    try { require(`../assets/js/${f}.js`); } catch (e) { /* global-only waves */ }
  }
  const P = require("../assets/js/preset-pipelines.js");
  assert.equal(P.PRESETS.length, 60, "60 presets total (52 + 8 med)");
  const med = P.suitePipelines("med");
  assert.equal(med.length, 8, "8 Medical Coding suite pipelines");
  assert.ok(P.SPP_CATS.includes("Medical"), "Medical chip in SPP_CATS");
  const app13 = read("assets/js/app-part-13.js");
  for (const p of med) {
    assert.ok(p.blog, `${p.id} has guide slug`);
    assert.ok(app13.includes(`"slug": "${p.blog}"`), `${p.blog} guide article exists`);
    assert.strictEqual(P.sppMeta(p).cat, "Medical", `${p.id} SPP_META cat`);
    assert.ok(P.SPP_HINTS[p.id], `${p.id} SPP_HINTS entry`);
  }
  assert.deepEqual(P.presetsForFile("remit.835", ""), ["med-835-denial-pareto", "med-denial-worklist-appeal"],
    ".835 file routing");
  assert.ok(app13.includes('"suite-medical-coding":{'), "suite page exists");
  assert.ok(app13.includes('data-suite-pipelines="med"'), "suite page mounts med pipelines");
  assert.ok(app13.includes('data-suite-template="med-denial-tracker"') &&
    app13.includes('data-suite-template="med-coding-audit-checklist"'),
    "suite template buttons");
  assert.ok(app13.includes("/page/suite-medical-coding"), "suites page links med suite");
  assert.ok(app13.includes('"slug": "suite-medical-coding-guide"'), "suite guide article");
  const index = read("index.html");
  assert.ok(index.includes("/assets/js/preset-med.js"), "preset-med loaded on page");
  assert.ok(index.indexOf("preset-med.js") < index.indexOf("preset-pipelines.js"),
    "preset-med loads before preset-pipelines");
  assert.ok(index.includes("60 one-click pipelines") && !index.includes("52 one-click pipelines"),
    "homepage pipeline count is 60");
});

test("sitemap + routes: 36/36 tools, suite page and guides generated", () => {
  const sm = read("sitemap-tools.xml");
  const routes = JSON.parse(read("functions/route-meta.js")
    .replace(/^export default /, "").replace(/;\s*$/, "")).routes;
  for (const id of IDS) {
    assert.ok(sm.includes(`/tool/${id}<`), `${id} in sitemap-tools.xml`);
    assert.equal(routes[`/tool/${id}`]?.c, "Medical Coding",
      `${id} route-meta category`);
    assert.ok(routes[`/blog/${id}`], `${id} blog guide route`);
  }
  assert.ok(routes["/medical-coding"], "category route-meta");
  assert.ok(routes["/page/suite-medical-coding"], "suite page route-meta");
  assert.ok(routes["/blog/suite-medical-coding-guide"], "suite guide route-meta");
  assert.ok(read("sitemap-pages.xml").includes("/page/suite-medical-coding<"),
    "suite page in sitemap-pages.xml");
  assert.ok(read("sitemap-blog.xml").includes("/blog/suite-medical-coding-guide<"),
    "suite guide in sitemap-blog.xml");
  for (const lang of LANGS) {
    const t = read(`sitemap-i18n-${lang}.xml`);
    assert.equal(IDS.filter((id) => t.includes(`/tool/${id}`)).length, 36,
      `${lang} sitemap covers 36/36 med tools`);
    /* Localized suite route exists in the i18n-static pack (title
       translated x16). sitemap-i18n-<lang>.xml does not list it yet:
       regenerating those files with generate-i18n-static/blog drops
       ~1,129 localized blog locs per language (2,512 -> 1,383 in de),
       so that step is pending a safe sitemap pipeline — see slice D
       report. Do not assert it until the locs land. */
    const pack = JSON.parse(read(`assets/i18n-static/${lang}.json`));
    assert.ok(pack.routes["/page/suite-medical-coding"]?.[2],
      `${lang} i18n-static has localized suite page`);
  }
});

test("i18n: 36/36 name+desc in each of the 16 language packs", () => {
  for (const lang of LANGS) {
    const sb = { console, TOOL_I18N: {} };
    sb.window = sb;
    vm.createContext(sb);
    vm.runInContext(read(`assets/i18n-${lang}.js`), sb);
    const pack = sb.TOOL_I18N[lang] || {};
    for (const id of IDS)
      assert.ok(pack[id]?.[0]?.trim() && pack[id]?.[1]?.trim(),
        `${lang} name/desc for ${id}`);
  }
});

test("agent catalogs: 36/36 in llms-full.txt/tools.md, flagship in llms.txt", () => {
  for (const f of ["llms-full.txt", "tools.md"]) {
    const t = read(f);
    assert.deepEqual(IDS.filter((id) => !t.includes(`/tool/${id}`)), [],
      `${f} lists every med tool`);
    assert.ok(t.includes(f === "llms-full.txt"
      ? "## Medical Coding (36)" : "## Medical Coding\n"),
      `${f} has Medical Coding section`);
  }
  const llms = read("llms.txt");
  assert.ok(llms.includes("/tool/med-cm-lookup"), "llms.txt flagship med tool");
  assert.ok(llms.includes("/page/suite-medical-coding"), "llms.txt med suite link");
  assert.ok(llms.includes("60 one-click pipelines"), "llms.txt pipeline count 60");
});
