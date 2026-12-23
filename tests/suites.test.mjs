import assert from "node:assert";
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
// Load wave modules in browser order so PRESETS is complete (60).
for (const f of ["preset-wave1","preset-wave2","preset-wave3","preset-de-wavea","preset-cse-ee","preset-civil-wave1","preset-vlsi","preset-it","preset-med","preset-soon"]) {
  try { require(`../assets/js/${f}.js`); } catch (e) { /* some waves export via global only */ }
}
const P = require("../assets/js/preset-pipelines.js");
let n = 0;
for (const key of ["de","gst","it","med"]) {
  const list = P.suitePipelines(key);
  assert.ok(list.length >= 7, `${key} suite pipelines resolved: ${list.length}`);
  for (const p of list) assert.ok(p.blog, `${p.id} has guide`);
  n++;
}
assert.strictEqual(Object.keys(P.SUITE_TEMPLATES).length, 8);
assert.strictEqual(P.PRESETS.length, 60, "52 + 8 Medical Coding pipelines");
assert.ok(P.SPP_CATS.includes("Medical"), "Medical chip in SPP_CATS");
for (const p of P.suitePipelines("med")) assert.strictEqual(P.sppMeta(p).cat, "Medical", `${p.id} SPP_META cat`);
for (const [id,[name,body]] of Object.entries(P.SUITE_TEMPLATES)) {
  assert.ok(/\.(md|yml|csv)$/.test(name) && body.length > 80, id);
  n++;
}
const page13 = fs.readFileSync(new URL("../assets/js/app-part-13.js", import.meta.url), "utf8");
for (const key of ["suite-data-engineering","suite-gst-business","suite-it-incident","suite-medical-coding","suites"]) {
  assert.ok(page13.includes(`"${key}":{`) || page13.includes(`${key}:{`), `PAGES ${key}`);
  assert.ok(page13.includes(`/page/${key}`), `internal link ${key}`);
  n++;
}
for (const slug of ["suite-data-engineering-guide","suite-gst-business-guide","suite-it-incident-guide","suite-medical-coding-guide"]) {
  assert.ok(page13.includes(`"slug": "${slug}"`), slug); n++;
}
// Every tool/guide linked from suite bodies exists in route-meta or articles.
const routes = JSON.parse(fs.readFileSync(new URL("../functions/route-meta.js", import.meta.url),"utf8").replace(/^export default /,"").replace(/;\s*$/,"")).routes;
const suiteBlock = page13.slice(page13.indexOf('"suite-data-engineering"'), page13.indexOf("function renderPage"));
for (const m of suiteBlock.matchAll(/href="(\/(?:tool|blog)\/[a-z0-9-]+)"/g)) {
  assert.ok(routes[m[1]] || page13.includes(`"slug": "${m[1].slice(6)}"`) || m[1].includes("suite-"), `link target ${m[1]}`);
  n++;
}
console.log(`suites.test: ${n} checks pass, presets=${P.PRESETS.length}`);
