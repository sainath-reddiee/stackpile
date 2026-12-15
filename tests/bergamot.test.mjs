import assert from "node:assert";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.document = undefined;
const B = require("../assets/js/bergamot.js");
let passed = 0;
async function t(name, fn) { await fn(); passed++; console.log("ok -", name); }

await t("all UI languages have Bergamot models with hashes", async () => {
  for (const lang of ["es","fr","de","hi","te","ja","pt","id","vi","ar"]) {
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
await t("pt/id/vi/ar exact files, sizes, SHA-256 (Mozilla registry cross-checked)", async () => {
  const exact = {
    pt: ["Portuguese", 22303753, {
      lex: ["lex.50.50.enpt.s2t.bin", 4345620, "dd0e64865277f0a1cf15a26a5b50e9e0570235afd8dab7c5e0249ad7057531d6"],
      model: ["model.enpt.intgemm.alphas.bin", 17140899, "8fb05a27509bea3f67d2f59506485584d5cdbdcafa82b251576c27e91bd7011e"],
      vocab: ["vocab.enpt.spm", 817234, "2326a27577b5ffa0b822c55fe850986961728097521de35fcc186f7d6dce72d4"] }],
    id: ["Indonesian", 21429690, {
      lex: ["lex.50.50.enid.s2t.bin", 3515428, "d37f72bcab6e7bc52fd223350f95521b5810bb2486a97275f86077988fced3f4"],
      model: ["model.enid.intgemm.alphas.bin", 17141051, "f81f13eef703a4e0650ffc3138a0f4bab7b6c8bfd173ef1b7bda68d16b8bc7e8"],
      vocab: ["vocab.enid.spm", 773211, "61bc7db24d3b6de638a02a280580a273fe0c942ecbe8a8204b2f81978211db22"] }],
    vi: ["Vietnamese", 36944671, {
      lex: ["lex.50.50.envi.s2t.bin", 4597684, "18116817fcd3d24dcdfd97cb57e9e60472800dae3b8a007f6f36d61d645f699c"],
      model: ["model.envi.intgemm.alphas.bin", 31561787, "04fa6044593a404c2aa02b3096f203880852df6f8f41e5eb966ed9f2b4366737"],
      vocab: ["vocab.envi.spm", 785200, "76daa9a49e393e50c865c889290e4dc36e9453e5e1ec9df7b9f3bc39ea782537"] }],
    ar: ["Arabic", 46985810, {
      lex: ["lex.50.50.enar.s2t.bin", 3129264, "ac28575c27b29839009c67ccadb3968c2bf15638dc077bbfe6b042b4e5506a6c"],
      model: ["model.enar.intgemm.alphas.bin", 42992955, "988c78be70a37ae8a63eb8e8ecbef5fc6854522a6f3275a08e2c693e261f8518"],
      vocab: ["vocab.enar.spm", 863591, "8d93c54aa5e2044c416ec680b5ff9af0227bd698521666e8b1a1ea1b041fbae8"] }]
  };
  for (const [lang, [name, total, files]] of Object.entries(exact)) {
    assert.strictEqual(B.MODELS[lang].name, name, lang);
    assert.deepStrictEqual(B.MODELS[lang].files, files, lang);
    assert.strictEqual(B.modelBytes(lang), total, lang);
  }
  /* Consent/picker size = model + shared WASM engine, honest MB. */
  assert.strictEqual(B.mb(B.modelBytes("pt") + B.WASM_BYTES), "26.2 MB");
  assert.strictEqual(B.mb(B.modelBytes("id") + B.WASM_BYTES), "25.4 MB");
  assert.strictEqual(B.mb(B.modelBytes("vi") + B.WASM_BYTES), "40.2 MB");
  assert.strictEqual(B.mb(B.modelBytes("ar") + B.WASM_BYTES), "49.7 MB");
});
await t("pt/id/ar on pinned 93-pairs mirror; vi on its pinned mirror", async () => {
  for (const lang of ["pt", "id", "ar"]) {
    const u = B.fileUrl(lang, B.MODELS[lang].files.model[0]);
    assert.ok(u.includes("32fd180b178abf56cb0ff01410ab23d470074966/en" + lang + "/"), u);
  }
  const vi = B.fileUrl("vi", B.MODELS.vi.files.model[0]);
  assert.ok(vi.includes("19ea8486ab831fbfd6aeda799f0da6f66eaf575f/models/en-vi/2.0/model.envi"), vi);
});
console.log(`bergamot: ${passed} passed`);
