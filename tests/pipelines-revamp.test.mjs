import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const preset = fs.readFileSync(new URL("../assets/js/preset-pipelines.js", import.meta.url), "utf8");
const part13 = fs.readFileSync(new URL("../assets/js/app-part-13.js", import.meta.url), "utf8");
const mount = preset.slice(preset.indexOf("function mountPage"), preset.indexOf("/* Vertical suites"));
test("Workflow Builder highlighted at top, before search/featured/all", () => {
  const wb = mount.indexOf("Open Workflow Builder");
  assert.ok(wb > -1 && wb < mount.indexOf("data-spp-search"), "WB before search");
  assert.ok(wb < mount.indexOf("data-spp-featured"), "WB before featured");
  assert.ok(mount.includes("spp-wb") && mount.includes("BUILD YOUR OWN"));
  assert.equal((mount.match(/Open Workflow Builder/g) || []).length, 1, "exactly one WB CTA on page");
  assert.ok(!mount.includes("spp-cta"), "bottom CTA removed");
  assert.ok(!mount.includes("Can I build my own pipeline"), "FAQ duplicate removed");
});
test("static body deduped, guides collapsed, count current", () => {
  const _i=part13.indexOf("pipelines:{title:"); const page = part13.slice(_i, part13.indexOf("</ul></details>",_i)+15);
  assert.ok(page.includes("All 52 Stackpile"));
  assert.ok(!page.includes("Want your own chain"));
  assert.ok(page.includes("<details") && page.includes("Pipeline guides"));
});
test("hero responsive grid", () => {
  assert.ok(preset.includes(".spp-hero-grid{display:grid"));
  assert.ok(preset.includes("@media(max-width:760px){.spp-hero-grid{grid-template-columns:1fr}}"));
});
