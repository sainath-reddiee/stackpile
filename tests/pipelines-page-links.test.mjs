/* /page/pipelines link audit: dynamic "Want your own chain?" link must
   navigate (delegated handler), guide hrefs exist, cards bind on mount. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const part13 = fs.readFileSync(new URL("../assets/js/app-part-13.js", import.meta.url), "utf8");
const preset = fs.readFileSync(new URL("../assets/js/preset-pipelines.js", import.meta.url), "utf8");

test("data-goto-tool is delegated, not load-time direct binding", () => {
  assert.ok(!part13.includes('querySelectorAll("[data-goto-tool]")'));
  const m = part13.match(/document\.addEventListener\("click",function\(e\)\{\s*var b=e\.target\.closest&&e\.target\.closest\("\[data-goto-tool\]"\);\s*if\(b\)gotoTool\(b\.getAttribute\("data-goto-tool"\)\);\s*\}\);/);
  assert.ok(m, "delegated handler present");
  // Simulate: link injected AFTER handler registration still navigates.
  let handler, went = null;
  const documentStub = { addEventListener: (t, fn) => { handler = fn; } };
  new Function("document", "gotoTool", m[0])(documentStub, (id) => { went = id; });
  const lateLink = { getAttribute: () => "workflow-builder" };
  handler({ target: { closest: (sel) => sel === "[data-goto-tool]" ? lateLink : null } });
  assert.equal(went, "workflow-builder");
  handler({ target: { closest: () => null } });
  assert.equal(went, "workflow-builder");
});

test("pipelines page: 31 guide links + workflow link, cards mount+bind", () => {
  const _i=part13.indexOf("pipelines:{title:"); const page = part13.slice(_i, part13.indexOf("</ul></details>",_i)+15);
  const guides = [...page.slice(0, page.indexOf("</ul></details>")).matchAll(/href="\/blog\/(pipeline-[^"]+)"/g)].map(x => x[1]);
  assert.equal(guides.length, 31);
  assert.equal(new Set(guides).size, 31);
  assert.ok(!page.includes("Want your own chain"), "no duplicated bottom Workflow Builder CTA in static body");
  assert.ok(preset.includes('Open Workflow Builder'), "Workflow Builder CTA lives in hero");
  assert.ok(preset.includes('document.getElementById("sppPageCards")'));
  assert.ok(preset.includes("bindCards(host)"));
  assert.ok(preset.includes("MutationObserver")); // remounts when page injected
});

test("pipelines page shows ALL 31 as visible grid, not mobile swipe row", async () => {
  const vm = await import("node:vm");
  const ctx = { console, setTimeout, clearTimeout };
  ctx.self = ctx; ctx.window = ctx; ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const f of ["preset-wave1.js", "preset-wave2.js", "preset-wave3.js", "preset-de-wavea.js", "preset-pipelines.js"])
    vm.runInContext(fs.readFileSync(new URL("../assets/js/" + f, import.meta.url), "utf8"), ctx, { filename: f });
  const api = ctx.StackpilePipelines || ctx.module?.exports;
  assert.ok(api, "pipeline api exported");
  assert.equal(api.PRESETS.length, 31);
  assert.equal(new Set(api.PRESETS.map(p => p.id)).size, 31);
  // Page mount: count label + all-cards grid class (no slice, no swipe)
  assert.ok(preset.includes("spp-count"));
  assert.ok(preset.includes('PRESETS.length + \' pipelines'));
  assert.ok(preset.includes('class="spp-cards spp-cards-all"'));
  assert.ok(!/mountPage[\s\S]{0,300}slice\(0, 6\)/.test(preset));
  // CSS: page grid stays grid + visible on mobile; swipe only for home strip
  assert.ok(preset.includes(".spp-cards-all{display:grid"));
  assert.ok(preset.includes("@media(max-width:640px){.spp-cards-all{display:grid;grid-template-columns:1fr;overflow:visible}"));
});
