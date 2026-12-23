import test from "node:test"; import assert from "node:assert/strict";
import { createRequire } from "node:module"; import fs from "node:fs";
const require = createRequire(import.meta.url);
/* Load every preset pack index.html loads, in index order — the
   published registry is whatever the page actually ships (60 today),
   derived here from the page, not hard-coded per wave. */
const index = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const packs = [...index.matchAll(/src="\/assets\/js\/(preset-[a-z0-9-]+)\.js/g)].map(m => m[1]);
assert.ok(packs.length >= 10 && packs[packs.length - 1] === "preset-pipelines", "preset packs in index order: " + packs);
for (const p of packs) if (p !== "preset-pipelines") require("../assets/js/" + p + ".js");
const P = require("../assets/js/preset-pipelines.js");
test("registry: published count, every preset has a chain + blog guide in app", () => {
  /* Published contract: copy says "All 60" — registry must match it. */
  const app13 = fs.readFileSync(new URL("../assets/js/app-part-13.js", import.meta.url), "utf8");
  const m = app13.match(/desc:"All (\d+) Stackpile 1-click pipelines/);
  assert.ok(m, "published pipeline count copy");
  assert.equal(P.PRESETS.length, +m[1], "registry matches published count");
  assert.equal(new Set(P.PRESETS.map(p => p.id)).size, P.PRESETS.length, "preset ids unique");
  /* Blog guides live across the app-part-*.js article registry. */
  const app = fs.readdirSync(new URL("../assets/js", import.meta.url))
    .filter(f => /^app.*\.js$/.test(f) && !f.includes(".min."))
    .map(f => fs.readFileSync(new URL("../assets/js/" + f, import.meta.url), "utf8")).join("\n");
  for (const p of P.PRESETS) {
    assert.ok(p.blog && app.includes(p.blog), p.id + " blog " + p.blog);
    assert.ok(p.steps.length >= 3, p.id + " steps");
  }
  /* Home featured is the curated featuredPresets(), not slice(0, 6). */
  const featured = P.featuredPresets();
  assert.deepEqual(featured.map(p => p.id), P.SPP_FEATURED, "featured = curated SPP_FEATURED");
  assert.ok(featured.length >= 3 && featured.every(p => P.presetById(p.id)), "featured resolve");
  const src = fs.readFileSync(new URL("../assets/js/preset-pipelines.js", import.meta.url), "utf8");
  assert.ok(!src.includes("PRESETS.slice(0, 6)"), "no slice(0,6) home featured");
  assert.ok(app13.includes("/page/pipelines") && app13.includes("sppPageCards"));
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
