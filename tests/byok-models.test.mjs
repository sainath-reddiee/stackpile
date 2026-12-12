import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import fs from "node:fs";
const require = createRequire(import.meta.url);
const A = require("../assets/js/ai-byok.js");

test("curated lists expanded per provider", () => {
  for (const p of A.PROVIDERS) assert.ok(p.curatedModels.length >= 2, p.id);
  assert.ok(A.provider("openai").curatedModels.length >= 8);
  assert.ok(A.provider("gemini").curatedModels.length >= 5);
});

test("listModels fetches live, caches, allModels merges deduped", async () => {
  A.saveKey("groq", "gsk_testkey123456", { persist: false });
  const orig = global.fetch;
  let seenUrl = "", seenAuth = "";
  global.fetch = async (url, opts) => {
    seenUrl = String(url); seenAuth = (opts.headers || {}).Authorization || "";
    return { ok: true, status: 200, text: async () => JSON.stringify({ data: [
      { id: "llama-3.3-70b-versatile" }, { id: "some-new-model-xyz", name: "New XYZ" }] }) };
  };
  try {
    const models = await A.listModels("groq");
    assert.equal(models.fallback, false);
    assert.match(seenUrl, /api\.groq\.com\/openai\/v1\/models/);
    assert.equal(seenAuth, "Bearer gsk_testkey123456");
    assert.ok(!seenUrl.includes("gsk_"), "key never in URL");
    const all = A.allModels("groq");
    assert.ok(all.some(m => m.id === "some-new-model-xyz" && m.fetched));
    assert.equal(all.filter(m => m.id === "llama-3.3-70b-versatile").length, 1);
    assert.ok(A.cachedModels("groq").length >= 2);
  } finally { global.fetch = orig; }
});

test("gemini parse + header-only key; CORS failure falls back curated", async () => {
  A.saveKey("gemini", "AIzaTestKey123456", { persist: false });
  const orig = global.fetch;
  global.fetch = async (url, opts) => {
    assert.ok(!String(url).includes("AIza"), "key not in URL");
    assert.equal(opts.headers["x-goog-api-key"], "AIzaTestKey123456");
    return { ok: true, status: 200, text: async () => JSON.stringify({ models: [
      { name: "models/gemini-9-ultra", displayName: "Gemini 9 Ultra", supportedGenerationMethods: ["generateContent"] },
      { name: "models/embed-1", supportedGenerationMethods: ["embedContent"] }] }) };
  };
  try {
    const m = await A.listModels("gemini");
    assert.deepEqual(m.map(x => x.id), ["gemini-9-ultra"]);
  } finally { global.fetch = orig; }
  global.fetch = async () => { throw new TypeError("Failed to fetch"); };
  try {
    const fb = await A.listModels("openai");
    assert.equal(fb.fallback, true);
    assert.ok(fb.length >= 8 && fb.error);
  } finally { global.fetch = orig; }
});

test("settings + tool bar expose fetch/search/custom", () => {
  const settings = fs.readFileSync(new URL("../assets/tools/ai-tools/ai-settings.js", import.meta.url), "utf8");
  assert.match(settings, /Fetch models from/);
  assert.match(settings, /model-search/);
  assert.match(settings, /Custom model ID/);
  const ui = fs.readFileSync(new URL("../assets/js/ai-byok-ui.js", import.meta.url), "utf8");
  assert.match(ui, /Fetch all/);
  assert.match(ui, /allModels/);
});
