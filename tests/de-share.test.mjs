import { test } from "node:test";
import assert from "node:assert";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const DeShare = require("../assets/js/de-share.js");
const {
  encodeState, decodeState, encodeStateAsync, decodeStateAsync,
  buildShareUrl, parseShareUrl, parseShareUrlAsync, MAX_ENCODED_LENGTH
} = DeShare;

test("round-trip: full state", () => {
  const state = {
    toolId: "dbt-model",
    prompt: "daily revenue by region from orders, exclude cancelled, incremental",
    chainId: "table-onboarding",
    input: "CREATE TABLE raw.orders (order_id NUMBER, total NUMERIC(10,2));",
    tab: "prompt"
  };
  const encoded = encodeState(state);
  assert.match(encoded, /^v1\.[A-Za-z0-9_-]+$/);
  assert.deepStrictEqual(decodeState(encoded), state);
});

test("round-trip: unicode, emoji, newlines, quotes, jinja", () => {
  const state = {
    toolId: "soda-gen",
    input: "models:\n  - name: commandes\n    description: \"café ☕ ₹1,000 — naïve\"\n    sql: \"{{ ref('stg_orders') }} where note = 'it''s 🚀'\"\n",
    prompt: "日本語のプロンプト\n2行目\tタブ"
  };
  assert.deepStrictEqual(decodeState(encodeState(state)), state);
});

test("unknown keys dropped on encode and decode; empty values dropped", () => {
  const encoded = encodeState({ toolId: "kafka-topic", prompt: "", evil: "x", nested: { a: 1 } });
  assert.deepStrictEqual(decodeState(encoded), { toolId: "kafka-topic" });

  // Hand-craft a payload with an unknown key (future link, old build).
  const payload = Buffer.from(JSON.stringify({ toolId: "dbt-model", futureKey: "y" }), "utf8")
    .toString("base64url");
  assert.deepStrictEqual(decodeState("v1." + payload), { toolId: "dbt-model" });
});

test("garbage and tamper fail loudly", () => {
  assert.throws(() => decodeState(""), /non-empty/);
  assert.throws(() => decodeState("not-a-share-string"), /version prefix/);
  assert.throws(() => decodeState("v9.abc"), /unsupported share version 'v9'/);
  assert.throws(() => decodeState("v1."), /payload is empty/);
  assert.throws(() => decodeState("v1.!!!"), /not valid base64url/);
  assert.throws(() => decodeState("v1.abcde"), /impossible base64url length/);
  assert.throws(() => decodeState(42), /non-empty share string/);

  // Valid base64url, but not JSON.
  const notJson = "v1." + Buffer.from("hello world", "utf8").toString("base64url");
  assert.throws(() => decodeState(notJson), /not valid JSON/);

  // Valid JSON, wrong types / invalid id / nothing known.
  const wrongType = "v1." + Buffer.from(JSON.stringify({ prompt: 42 }), "utf8").toString("base64url");
  assert.throws(() => decodeState(wrongType), /'prompt' must be a string/);
  const badId = "v1." + Buffer.from(JSON.stringify({ toolId: "../etc" }), "utf8").toString("base64url");
  assert.throws(() => decodeState(badId), /not a valid id/);
  const nothing = "v1." + Buffer.from(JSON.stringify({ unknown: "x" }), "utf8").toString("base64url");
  assert.throws(() => decodeState(nothing), /nothing to share/);

  // Flip a character in a real payload: must not silently decode to
  // the original state (either loud error or different state).
  const good = encodeState({ toolId: "dbt-model", prompt: "daily revenue" });
  const tampered = good.slice(0, -2) + (good.endsWith("A") ? "B" : "A") + good.slice(-1);
  let result = null;
  try { result = decodeState(tampered); } catch (e) { result = "threw"; }
  assert.notDeepStrictEqual(result, { toolId: "dbt-model", prompt: "daily revenue" });
});

test("encode validation is loud", () => {
  assert.throws(() => encodeState(null), /state must be an object/);
  assert.throws(() => encodeState({}), /nothing to share/);
  assert.throws(() => encodeState({ prompt: ["x"] }), /'prompt' must be a string/);
  assert.throws(() => encodeState({ toolId: "has space" }), /not a valid id/);
});

test("oversize state refused with guidance; oversize decode refused", () => {
  const big = { toolId: "dbt-model", input: "x".repeat(20000) };
  assert.throws(() => encodeState(big), (e) =>
    /too long/.test(e.message) && e.message.includes(String(MAX_ENCODED_LENGTH)) &&
    /zip/.test(e.message));
  assert.throws(() => decodeState("v1." + "A".repeat(MAX_ENCODED_LENGTH)), /oversize/);

  // Just under the limit still works.
  const ok = { input: "y".repeat(5000) };
  assert.deepStrictEqual(decodeState(encodeState(ok)), ok);
});

test("buildShareUrl / parseShareUrl round-trip, params and hash preserved", () => {
  const state = { toolId: "scd2-merge", tab: "pipelines", chainId: "table-onboarding" };
  const url = buildShareUrl("https://stackpile.dev/tool/scd2-merge?lang=de#studio", state);
  assert.ok(url.startsWith("https://stackpile.dev/tool/scd2-merge?lang=de&s=v1."));
  assert.ok(url.endsWith("#studio"));
  assert.deepStrictEqual(parseShareUrl(url), state);

  // Relative base, existing s replaced not duplicated.
  const rel = buildShareUrl("/tool/dbt-model?s=v1.old&x=1", { prompt: "hi" });
  assert.strictEqual((rel.match(/[?&]s=/g) || []).length, 1);
  assert.deepStrictEqual(parseShareUrl(rel), { prompt: "hi" });

  // No share param -> null (ordinary visit), garbage param -> loud.
  assert.strictEqual(parseShareUrl("https://stackpile.dev/tool/dbt-model"), null);
  assert.strictEqual(parseShareUrl("https://stackpile.dev/tool/dbt-model?lang=ja"), null);
  assert.throws(() => parseShareUrl("https://stackpile.dev/tool/dbt-model?s=garbage"),
    /version prefix/);

  // Bare encoded string accepted.
  assert.deepStrictEqual(parseShareUrl(encodeState(state)), state);
  assert.throws(() => buildShareUrl("", state), /non-empty URL/);
});

test("async: compression round-trip, sync fallback shape, v1z guidance", async () => {
  const repetitive = {
    toolId: "dbt-model",
    input: "select order_id, customer_id, total from raw.orders\n".repeat(60)
  };
  const encoded = await encodeStateAsync(repetitive);
  assert.match(encoded, /^v1z?\.[A-Za-z0-9_-]+$/);
  assert.deepStrictEqual(await decodeStateAsync(encoded), repetitive);
  if (encoded.startsWith("v1z.")) {
    assert.ok(encoded.length < encodeState(repetitive).length, "compressed should win");
    assert.throws(() => decodeState(encoded), /decodeStateAsync/);
    const url = "https://stackpile.dev/tool/dbt-model?s=" + encoded;
    assert.deepStrictEqual(await parseShareUrlAsync(url), repetitive);
    assert.throws(() => parseShareUrl(url), /decodeStateAsync/);
  }

  // Small state: plain v1. is fine and sync-decodable either way.
  const small = await encodeStateAsync({ prompt: "hi" });
  assert.deepStrictEqual(await decodeStateAsync(small), { prompt: "hi" });

  // Async errors reject, not throw synchronously.
  await assert.rejects(() => encodeStateAsync({}), /nothing to share/);
  await assert.rejects(() => decodeStateAsync("v1.!!!"), /not valid base64url/);
  await assert.rejects(() => decodeStateAsync("v1z.!!!"), /not valid base64url/);
  assert.strictEqual(await parseShareUrlAsync("https://stackpile.dev/"), null);
});
