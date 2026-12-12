import assert from "node:assert";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.document = undefined;
const B = require("../assets/js/bergamot.js");
let passed = 0;
async function t(name, fn) { await fn(); passed++; console.log("ok -", name); }

await t("all UI languages have Bergamot models with hashes", async () => {
  for (const lang of ["es","fr","de","hi","te","ja"]) {
    assert.ok(B.MODELS[lang], lang);
    for (const [part, f] of Object.entries(B.MODELS[lang].files)) {
      assert.match(f[0], /\.bin$|\.spm$/, part);
      assert.ok(f[1] > 1000, part);
      assert.match(f[2], /^[0-9a-f]{64}$/, part);
    }
  }
});
await t("model sizes honest: hi/te/es ~20-21MB, ja ~64MB", async () => {
  assert.ok(B.modelBytes("hi") > 20e6 && B.modelBytes("hi") < 22e6, B.mb(B.modelBytes("hi")));
  assert.ok(B.modelBytes("te") > 20e6 && B.modelBytes("te") < 22e6);
  assert.ok(B.modelBytes("es") > 20e6 && B.modelBytes("es") < 22e6);
  assert.ok(B.modelBytes("ja") > 60e6 && B.modelBytes("ja") < 70e6, B.mb(B.modelBytes("ja")));
});
await t("file URLs pinned mirror + pair path", async () => {
  assert.ok(B.fileUrl("hi", "model.enhi.intgemm.alphas.bin").includes("32fd180b"));
  assert.ok(B.fileUrl("hi", "model.enhi.intgemm.alphas.bin").endsWith("/enhi/model.enhi.intgemm.alphas.bin"));
});
await t("ensure() refuses unknown language without prompt", async () => {
  assert.strictEqual(await B.ensure("ur"), false);
  assert.strictEqual(await B.ensure("en"), false);
});
await t("translateBatch refuses non-English source / unknown target", async () => {
  assert.deepStrictEqual(await B.translateBatch(["hello"], "hi", "te"), [null]);
  assert.deepStrictEqual(await B.translateBatch(["hello"], "en", "ur"), [null]);
});
await t("isDownloaded false without Cache Storage (Node)", async () => {
  assert.strictEqual(await B.isDownloaded("hi"), false);
});
console.log(`bergamot: ${passed} passed`);
