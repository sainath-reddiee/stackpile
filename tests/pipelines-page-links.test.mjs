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

test("pipelines page: 24 guide links + workflow link, cards mount+bind", () => {
  const page = part13.slice(part13.indexOf("pipelines:{title:"));
  const guides = [...page.slice(0, page.indexOf("Want your own")).matchAll(/href="\/blog\/(pipeline-[^"]+)"/g)].map(x => x[1]);
  assert.equal(guides.length, 24);
  assert.equal(new Set(guides).size, 24);
  assert.ok(page.includes('<a href="/tool/workflow-builder" data-goto-tool="workflow-builder">Workflow Builder</a>'));
  assert.ok(preset.includes('document.getElementById("sppPageCards")'));
  assert.ok(preset.includes("bindCards(host)"));
  assert.ok(preset.includes("MutationObserver")); // remounts when page injected
});
