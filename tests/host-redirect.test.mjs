// Canonical-host redirect: production pages.dev alias and www must 301
// to the apex (308 for non-GET/HEAD); preview aliases and the apex
// itself must pass through untouched.
import assert from "node:assert";
import { onRequest } from "../functions/_middleware.js";

let passed = 0;
function check(name, fn) {
  return Promise.resolve()
    .then(fn)
    .then(() => { passed++; console.log("ok -", name); });
}

function ctx(url, method = "GET") {
  return {
    request: new Request(url, { method }),
    env: {},
    next: async () =>
      new Response("<html><head><title>x</title></head><body>ok</body></html>", {
        status: 200,
        headers: { "content-type": "text/html" },
      }),
  };
}

await check("pages.dev tool URL 301s to apex preserving path+query", async () => {
  const res = await onRequest(ctx("https://stackpile.pages.dev/tool/json-format?x=1"));
  assert.equal(res.status, 301);
  assert.equal(res.headers.get("location"), "https://stackpile.dev/tool/json-format?x=1");
});

await check("pages.dev root 301s to apex root", async () => {
  const res = await onRequest(ctx("https://stackpile.pages.dev/"));
  assert.equal(res.status, 301);
  assert.equal(res.headers.get("location"), "https://stackpile.dev/");
});

await check("www 301s to apex", async () => {
  const res = await onRequest(ctx("https://www.stackpile.dev/page/pipelines"));
  assert.equal(res.status, 301);
  assert.equal(res.headers.get("location"), "https://stackpile.dev/page/pipelines");
});

await check("pages.dev POST 308s (method preserved)", async () => {
  const res = await onRequest(ctx("https://stackpile.pages.dev/api/sponsors/webhook", "POST"));
  assert.equal(res.status, 308);
  assert.equal(res.headers.get("location"), "https://stackpile.dev/api/sponsors/webhook");
});

await check("preview alias is not redirected", async () => {
  const res = await onRequest(ctx("https://preview-sponsors-test.stackpile.pages.dev/tool/json-format"));
  assert.notEqual(res.status, 301);
  assert.notEqual(res.status, 308);
});

await check("apex is not redirected", async () => {
  const res = await onRequest(ctx("https://stackpile.dev/tool/json-format"));
  assert.notEqual(res.status, 301);
  assert.notEqual(res.status, 308);
});

console.log(`host-redirect: ${passed}/6 passed`);
