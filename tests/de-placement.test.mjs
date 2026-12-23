/* Placement audit guard (owner rule, 23 Dec 2026): every implemented
   tool/feature must sit in its proper sections and be highlighted where
   required. This pins the 44 blog-ported DE tools (ids = keys of
   assets/js/de-blog-links.js) + DE Studio across every placement surface:
   category listing, search, related tools, homepage/suite/pipelines
   highlights, scenarios/examples/pipelines coverage, blog companion
   links, sitemaps, i18n name/desc, and the agent catalogs.
   Scenarios/examples are library totals (49/43) with partial ported
   coverage by design; click pipelines cover all 44. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const read = (p) => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");
const exists = (p) => fs.existsSync(new URL("../" + p, import.meta.url));

const BlogLinks = require("../assets/js/de-blog-links.js");
const IDS = Object.keys(BlogLinks.LINKS);
const LANGS = ["ar", "de", "es", "fr", "id", "it", "ja", "ko", "nl", "pl",
  "pt", "ru", "tr", "uk", "vi", "zh"]; // 16 shipped locales (hi/te not built)

test("ported set is exactly the 44 blog-companion ids", () => {
  assert.equal(IDS.length, 44);
  for (const id of IDS) {
    assert.equal(BlogLinks.blogUrl(id),
      `https://dataengineerhub.blog/tools/${id}/`, `${id} companion link`);
  }
});

test("category: 44/44 in boot registry + manifest as Data Engineering", () => {
  const boot = read("assets/js/boot-registry.js");
  const man = JSON.parse(read("assets/tools/manifest.json"));
  const deTotal = Object.values(man).filter((v) => v.cat === "Data Engineering").length;
  assert.equal(deTotal, 105, "DE category size");
  for (const id of IDS) {
    const stub = boot.match(new RegExp(
      `__lt\\("data-engineering/${id}",\\{id:"${id}",cat:"Data Engineering",name:"[^"]+",desc:"[^"]+"`));
    assert.ok(stub, `${id} boot-registry stub in Data Engineering`);
    assert.equal(man[id]?.cat, "Data Engineering", `${id} manifest category`);
    assert.ok(exists("assets/tools/" + man[id].file), `${id} tool file exists`);
  }
  /* Category page lists TOOLS.filter(cat), so registry presence = listing. */
  assert.ok(read("assets/js/app-part-10.js")
    .includes("var tools=TOOLS.filter(function(t){return t.cat===cat;});"),
    "renderCatView lists by category field");
});

test("search: 44/44 findable by name (top 5) and by id keywords", () => {
  const boot = read("assets/js/boot-registry.js");
  const tools = [...boot.matchAll(
    /__lt\("[^"]+",\{id:"([^"]+)",cat:"([^"]*)",name:"((?:[^"\\]|\\.)*)",desc:"((?:[^"\\]|\\.)*)"\}/g)]
    .map((m) => ({ id: m[1], cat: m[2], name: m[3], desc: m[4] }));
  const sb = { console, TOOLS: tools };
  sb.window = sb;
  vm.createContext(sb);
  vm.runInContext(read("assets/js/docs-lazy-map.js"), sb); // DOCS_MINI doc text
  vm.runInContext(read("assets/js/search-engine.js"), sb);
  for (const id of IDS) {
    assert.ok(sb.DOCS_MINI[id]?.lead, `${id} in DOCS_MINI search index`);
    const t = tools.find((x) => x.id === id);
    const byName = sb.SmartSearch.search(t.name).findIndex((r) => r.tool.id === id);
    assert.ok(byName >= 0 && byName < 5, `${id} name search rank ${byName}`);
    const byId = sb.SmartSearch.search(id.replace(/-/g, " "))
      .findIndex((r) => r.tool.id === id);
    assert.ok(byId >= 0, `${id} keyword search found`);
  }
});

test("related: 44/44 semantic related, each referenced by 2+ others", () => {
  const order = ["developer.js", "data-text.js", "more-1.js", "more-2.js",
    "more-3.js", "more-4.js", "more-5.js", "more-6.js", "more-7.js",
    "office.js", "med-ri-a.js", "med-ri-b.js", "med-ri-c.js", "med-ri-d.js",
    "security-utilities.js", "business-design.js", "money-1.js", "money-2.js",
    "health-1.js", "students-prod.js", "cse-ee.js", "civil-1.js", "vlsi-1.js",
    "it-1.js"];
  const sb = { console };
  sb.window = sb;
  vm.createContext(sb);
  for (const f of order) vm.runInContext(read("assets/js/docs/" + f), sb);
  const docs = sb.TOOL_DOCS;
  const man = JSON.parse(read("assets/tools/manifest.json"));
  const inbound = Object.fromEntries(IDS.map((id) => [id, 0]));
  for (const d of Object.values(docs)) {
    for (const r of d.related || []) if (r in inbound) inbound[r]++;
  }
  for (const id of IDS) {
    const rel = docs[id]?.related || [];
    assert.ok(rel.length >= 4, `${id} has 4+ related, got ${rel.length}`);
    assert.ok(!rel.includes(id), `${id} related excludes itself`);
    for (const r of rel) {
      assert.ok(man[r] || docs[r], `${id} related target ${r} exists`);
    }
    /* Not a ported-only silo: at least one link into the original DE set. */
    assert.ok(rel.some((r) => !IDS.includes(r)),
      `${id} related reaches beyond the ported set`);
    assert.ok(inbound[id] >= 2,
      `${id} referenced as related by ${inbound[id]} tools (need 2+)`);
  }
});

test("sitemap + routes: 44/44 in tools sitemap, route-meta, i18n sitemaps", () => {
  const sm = read("sitemap-tools.xml");
  const routes = JSON.parse(read("functions/route-meta.js")
    .replace(/^export default /, "").replace(/;\s*$/, "")).routes;
  for (const id of IDS) {
    assert.ok(sm.includes(`/tool/${id}<`), `${id} in sitemap-tools.xml`);
    assert.equal(routes[`/tool/${id}`]?.c, "Data Engineering",
      `${id} route-meta category`);
  }
  for (const lang of LANGS) {
    const t = read(`sitemap-i18n-${lang}.xml`);
    assert.equal(IDS.filter((id) => t.includes(`/tool/${id}`)).length, 44,
      `${lang} sitemap covers 44/44`);
  }
});

test("i18n: 44/44 name+desc in each of the 16 language packs", () => {
  for (const lang of LANGS) {
    const sb = { console, TOOL_I18N: {} };
    sb.window = sb;
    vm.createContext(sb);
    vm.runInContext(read(`assets/i18n-${lang}.js`), sb);
    const pack = sb.TOOL_I18N[lang] || {};
    for (const id of IDS) {
      assert.ok(pack[id]?.[0]?.trim() && pack[id]?.[1]?.trim(),
        `${lang} name/desc for ${id}`);
    }
  }
});

test("scenarios/examples/pipelines: 49/43 library, 44/44 in click pipelines", () => {
  const S = require("../assets/js/de-scenarios.js");
  const X = require("../assets/js/de-examples.js");
  const P = require("../assets/js/de-pipelines.js");
  assert.ok(S.listScenarios().length >= 49, "49 scenarios");
  assert.ok(X.EXAMPLES.length >= 43, "43 examples");
  const scenCovered = IDS.filter((id) =>
    S.listScenarios().some((s) => s.toolId === id)).length;
  const exCovered = IDS.filter((id) =>
    X.EXAMPLES.some((e) => e.toolId === id)).length;
  assert.ok(scenCovered >= 29, `scenarios cover ${scenCovered}/44 ported`);
  assert.ok(exCovered >= 31, `examples cover ${exCovered}/44 ported`);
  assert.equal(P.CHAINS.length, 15, "15 click pipelines");
  const stepTools = new Set(P.CHAINS.flatMap((c) => c.steps.map((s) => s.toolId)));
  assert.deepEqual(IDS.filter((id) => !stepTools.has(id)), [],
    "every ported tool is a step in a click pipeline");
});

test("homepage/suite/pipelines: DE Studio highlighted, not duplicated", () => {
  const index = read("index.html");
  assert.equal(index.split('id="deStudioHome"').length - 1, 1,
    "one baked #deStudioHome section");
  const section = index.slice(index.indexOf('id="deStudioHome"'));
  assert.ok(section.slice(0, 6000).includes("/page/pipelines"),
    "homepage card links pipelines page");
  assert.ok(section.slice(0, 6000).includes("/page/suite-data-engineering"),
    "homepage card links DE suite");
  for (const src of ["de-studio.js", "de-blog-links.js", "de-scenarios.js",
    "de-examples.js", "de-pipelines.js"]) {
    assert.ok(index.includes(`/assets/js/${src}`), `${src} loaded on page`);
  }
  const app13 = read("assets/js/app-part-13.js");
  assert.ok(app13.includes('$("deStudioHome")'), "renderChrome re-renders DE Studio home");
  assert.ok(app13.includes('"suite-data-engineering":{'), "DE suite page exists");
  assert.ok(app13.includes("spp-de-chains"), "pipelines page DE Studio section");
  assert.ok(app13.includes("105 DE tools") && app13.includes("15 click pipelines")
    && app13.includes("49 scenarios") && app13.includes("43 examples"),
    "suite stats match library counts");
  const studio = read("assets/js/de-studio.js");
  assert.ok(studio.includes("maybeMount") && studio.includes("Data Engineering"),
    "DE Studio mounts on Data Engineering tools");
});

test("agent catalogs: 44/44 in llms-full.txt and tools.md", () => {
  for (const f of ["llms-full.txt", "tools.md"]) {
    const t = read(f);
    assert.deepEqual(IDS.filter((id) => !t.includes(`/tool/${id}`)), [],
      `${f} lists every ported tool`);
    assert.ok(t.includes(f === "llms-full.txt"
      ? "## Data Engineering (105)" : "## Data Engineering\n"),
      `${f} has Data Engineering section`);
  }
});
