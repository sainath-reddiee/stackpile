/* Cloudflare Pages _routes.json contract:
 *   1. Valid v1 schema, <=100 combined rules, each rule <=100 chars, starts with "/".
 *   2. Static high-volume paths (/assets/js/*, /assets/css/*, /assets/tools/*,
 *      packs, sitemaps, sw.js, robots.txt, /admin/*) bypass Functions.
 *   3. Pages Function endpoints (/assets/fonts/*.woff2, /icon-*.png, /api/*)
 *      MUST NOT be excluded (exclude overrides include in Cloudflare Pages).
 *   4. Internal repo files (/tests/*, /scripts/*, /migrations/*, /README.md, /.env)
 *      and HTML/404 routes MUST remain included so _middleware.js blocks/rewrites them.
 */
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const routesCfg = JSON.parse(fs.readFileSync(path.join(ROOT, "_routes.json"), "utf8"));

let passed = 0;
const ok = (cond, msg) => {
  assert.ok(cond, msg);
  passed++;
};

/* Cloudflare Pages wildcard matcher: '*' matches 0+ chars INCLUDING '/' */
function ruleToRegex(rule) {
  const escaped = rule
    .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
    .replace(/\*/g, ".*");
  return new RegExp("^" + escaped + "$");
}

function invokesFunction(pathname) {
  const inc = routesCfg.include.some((r) => ruleToRegex(r).test(pathname));
  const exc = routesCfg.exclude.some((r) => ruleToRegex(r).test(pathname));
  /* In Cloudflare Pages, exclude always wins over include */
  return inc && !exc;
}

ok(routesCfg.version === 1, "version === 1");
ok(Array.isArray(routesCfg.include) && routesCfg.include.includes("/*"), 'include contains "/*"');
ok(Array.isArray(routesCfg.exclude) && routesCfg.exclude.length > 0, "exclude non-empty");
const totalRules = routesCfg.include.length + routesCfg.exclude.length;
ok(totalRules <= 100, "combined rules <= 100, got " + totalRules);

for (const r of [...routesCfg.include, ...routesCfg.exclude]) {
  ok(typeof r === "string" && r.startsWith("/") && r.length <= 100, "valid rule format: " + r);
}
ok(new Set(routesCfg.exclude).size === routesCfg.exclude.length, "no duplicate exclude rules");

/* Critical Pages Functions that MUST invoke Functions (not static files on disk) */
for (const fnPath of [
  "/assets/fonts/inter-latin.woff2",
  "/assets/fonts/nunito-latin.woff2",
  "/assets/fonts/plexmono-400.woff2",
  "/assets/fonts/plexmono-600.woff2",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-512.png",
  "/api/sponsors",
  "/api/sponsors/availability",
  "/api/sponsors/bookings",
  "/api/sponsors/webhook",
  "/api/sponsors/admin/session",
  "/api/signal/room-123",
]) {
  ok(invokesFunction(fnPath), "Pages Function endpoint MUST stay included: " + fnPath);
}

/* Internal repo files & page/404 routes MUST invoke _middleware.js */
for (const guarded of [
  "/",
  "/tool/pdf-merge",
  "/es/",
  "/es/tool/pdf-merge",
  "/es/blog/mock-data",
  "/fr/tool/basic-auth",
  "/unknown-route-404",
  "/README.md",
  "/README",
  "/tests/error1102.test.mjs",
  "/tests",
  "/scripts/stamp-assets.js",
  "/scripts",
  "/migrations/0001_sponsors.sql",
  "/.env",
]) {
  ok(invokesFunction(guarded), "Middleware-guarded/HTML path MUST stay included: " + guarded);
}

/* Static assets & sitemaps SHOULD bypass Functions AND exist on disk */
for (const [staticUrl, diskRel] of [
  ["/assets/js/app-02.js", "assets/js/app-02.js"],
  ["/assets/css/shell.css", "assets/css/shell.css"],
  ["/assets/tools/manifest.json", "assets/tools/manifest.json"],
  ["/assets/prerender/chunk-0.json", "assets/prerender/chunk-0.json"],
  ["/assets/i18n-static/es.json", "assets/i18n-static/es.json"],
  ["/assets/i18n-blog/es.json", "assets/i18n-blog/es.json"],
  ["/assets/i18n-blog/es-1.json", "assets/i18n-blog/es-1.json"],
  ["/assets/i18n-depth/index.json", "assets/i18n-depth/index.json"],
  ["/assets/i18n-es.js", "assets/i18n-es.js"],
  ["/assets/img/og-image.png", "assets/img/og-image.png"],
  ["/assets/precache-manifest.json", "assets/precache-manifest.json"],
  ["/assets/sql-wasm.wasm", "assets/sql-wasm.wasm"],
  ["/admin/sponsors/index.html", "admin/sponsors/index.html"],
  ["/sw.js", "sw.js"],
  ["/manifest.webmanifest", "manifest.webmanifest"],
  ["/robots.txt", "robots.txt"],
  ["/feed.xml", "feed.xml"],
  ["/llms.txt", "llms.txt"],
  ["/llms-full.txt", "llms-full.txt"],
  ["/sitemap.xml", "sitemap.xml"],
  ["/sitemap-i18n-es.xml", "sitemap-i18n-es.xml"],
]) {
  ok(!invokesFunction(staticUrl), "Static asset bypasses Functions: " + staticUrl);
  ok(fs.existsSync(path.join(ROOT, diskRel)), "Excluded static file exists on disk: " + diskRel);
}

/* End-to-end: internal paths stay included in _routes.json AND return 404 in _middleware.js */
{
  const { onRequest } = await import("../functions/_middleware.js");
  async function call(p, method = "GET") {
    let nextCalled = false;
    const res = await onRequest({
      request: new Request("https://stackpile.dev" + p, { method }),
      env: {},
      next: async () => {
        nextCalled = true;
        return new Response("STATIC", { headers: { "content-type": "text/plain" } });
      },
    });
    return { status: res.status, nextCalled };
  }
  for (const p of [
    "/README.md", "/readme.md", "/%52EADME.md", "/README",
    "/tests/seo-indexing.test.mjs", "/tests/", "/tests",
    "/scripts/stamp-assets.js", "/scripts/resplit-i18n-blog.js", "/SCRIPTS/x.js",
    "/migrations/0001_sponsors.sql", "/%74ests/x",
    "/tests%2f..%2fscripts/x.js", "/..%2fREADME.md",
  ]) {
    ok(invokesFunction(p), "Internal path routed to Functions: " + p);
    const r = await call(p);
    ok(r.status === 404 && !r.nextCalled, "Internal path 404s in _middleware: " + p);
  }
  const post = await call("/README.md", "POST");
  ok(post.status === 404 && !post.nextCalled, "Internal path 404s for POST");
}

console.log("routes-json: " + passed + " assertions passed");
