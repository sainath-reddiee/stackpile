import test from "node:test"; import assert from "node:assert/strict";
import { createRequire } from "node:module"; import fs from "node:fs";
const require = createRequire(import.meta.url);
require("../assets/js/preset-wave1.js"); require("../assets/js/preset-wave2.js"); require("../assets/js/preset-wave3.js"); require("../assets/js/preset-de-wavea.js");
const P = require("../assets/js/preset-pipelines.js");
test("Batch1: 31 presets, every preset has a chain + blog guide in app", () => {
  assert.equal(P.PRESETS.length, 31);
  const app = fs.readFileSync(new URL("../assets/js/app-part-13.js", import.meta.url), "utf8");
  const src = fs.readFileSync(new URL("../assets/js/preset-pipelines.js", import.meta.url), "utf8");
  for (const p of P.PRESETS) {
    assert.ok(p.blog && app.includes(p.blog), p.id + " blog " + p.blog);
    assert.ok(p.steps.length >= 3, p.id + " steps");
  }
  assert.ok(src.includes("PRESETS.slice(0, 6)"), "home top 6");
  assert.ok(app.includes("/page/pipelines") || app.includes("sppPageCards"));
});
test("Batch1 sample chains run with fake files (pure paths)", async () => {
  const json = { name: "data.json", type: "application/json",
    text: async () => JSON.stringify([{id:1,name:"Asha",amount:10.5},{id:2,name:"Ravi",amount:20}]),
    arrayBuffer: async () => new TextEncoder().encode('[{"id":1}]').buffer };
  const r = await P.runPreset("json-schema-mock-ddl", [json], {});
  assert.ok(r.output.downloads.length >= 1);
  const sql = { name: "q.sql", type: "text/plain",
    text: async () => "select id, amount from orders where amount > 0",
    arrayBuffer: async () => new TextEncoder().encode("select 1").buffer };
  const r2 = await P.runPreset("sql-dbt-tests", [sql], {});
  assert.ok(r2.output.downloads.length >= 1);
});
