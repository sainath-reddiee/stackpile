import { test } from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const S = require("../assets/js/de-scenarios.js");
const Prompt = require("../assets/js/de-prompt.js");
const Pipelines = require("../assets/js/de-pipelines.js");

const EXPECTED_CATEGORIES = ["ecommerce", "payments", "clickstream",
  "cdc-scd2", "subscription", "inventory", "marketing", "fraud",
  "iot", "healthcare"];

function loadTool(id) {
  const src = fs.readFileSync(
    new URL(`../assets/tools/data-engineering/${id}.js`, import.meta.url), "utf8");
  let tool;
  new Function("__lazyFill", "$", src)((name, obj) => { tool = obj; }, () => null);
  return tool;
}

test("library shape: >=18 scenarios, unique ids, full category coverage", () => {
  const all = S.listScenarios();
  assert.ok(all.length >= 18, `expected >=18 scenarios, got ${all.length}`);
  assert.equal(new Set(all.map(s => s.id)).size, all.length, "unique ids");
  assert.deepEqual([...S.CATEGORIES].sort(), [...EXPECTED_CATEGORIES].sort());
  for (const cat of EXPECTED_CATEGORIES) {
    assert.ok(S.listScenarios(cat).length >= 2, `${cat} has >=2 scenarios`);
  }
  const chainIds = new Set(Pipelines.CHAINS.map(c => c.id));
  for (const s of all) {
    assert.ok(s.title && s.description && s.prompt, `${s.id} title/description/prompt`);
    assert.ok(Array.isArray(s.expectedArtifacts) && s.expectedArtifacts.length,
      `${s.id} expectedArtifacts`);
    if (s.chainId) assert.ok(chainIds.has(s.chainId), `${s.id} chain ${s.chainId} exists`);
    if (s.toolId) {
      assert.ok(s.toolInput, `${s.id} toolInput present with toolId`);
      assert.ok(fs.existsSync(new URL(
        `../assets/tools/data-engineering/${s.toolId}.js`, import.meta.url)),
        `${s.id} tool file ${s.toolId} exists`);
    }
  }
});

test("every prompt parses via DePrompt generateAll, artifacts non-empty", () => {
  for (const s of S.listScenarios()) {
    const bundle = Prompt.generateAll(s.prompt); // throws loudly if unparseable
    for (const key of s.expectedArtifacts) {
      assert.ok(bundle[key] && typeof bundle[key].code === "string" &&
        bundle[key].code.trim().length > 0,
        `${s.id}: artifact ${key} generated`);
    }
    assert.ok(bundle.intent.source.name, `${s.id}: source extracted`);
  }
});

test("every toolInput runs ok through the real tool", () => {
  const cache = {};
  let ran = 0;
  for (const s of S.listScenarios()) {
    if (!s.toolId) continue;
    const tool = cache[s.toolId] ||= loadTool(s.toolId);
    const out = tool.run(s.toolInput);
    assert.ok(typeof out === "string" && out.trim().length > 0,
      `${s.id}: ${s.toolId} produced output`);
    ran++;
  }
  assert.ok(ran >= 18, `expected >=18 tool runs, got ${ran}`);
});

test("API: list filter, getScenario, search ranking, loud unknowns", () => {
  assert.equal(S.listScenarios("payments").length, 3);
  assert.ok(S.listScenarios({ toolId: "soda-gen" }).length >= 3);
  assert.ok(S.listScenarios({ chainId: "incident-checks" })
    .every(s => s.chainId === "incident-checks"));
  assert.throws(() => S.listScenarios(42), /filter must be/);

  const one = S.getScenario("ecommerce-daily-revenue");
  assert.equal(one.category, "ecommerce");
  assert.throws(() => S.getScenario("nope"), /unknown scenario 'nope'/);

  const hits = S.searchScenarios("scd type 2");
  assert.ok(hits.length >= 2 && hits.every(s => s.category === "cdc-scd2"));
  assert.equal(S.searchScenarios("")[0].id, S.listScenarios()[0].id);
  assert.deepEqual(S.searchScenarios("zzzz-not-a-thing"), []);
  // Returned objects are copies: mutating one must not poison the library.
  one.title = "mutated";
  assert.notEqual(S.getScenario("ecommerce-daily-revenue").title, "mutated");
});
