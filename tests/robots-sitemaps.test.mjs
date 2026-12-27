// Guard: robots.txt declares the sitemap index AND every child sitemap
// directly (GSC index stuck at 0 discovered while children read fine
// individually, 27 Dec 2026). Disallow rules must stay exactly as-is.
import { readFileSync } from "node:fs";
import assert from "node:assert";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

const robots = read("robots.txt");
const index = read("sitemap.xml");
const children = [...index.matchAll(/<loc>(https:\/\/stackpile\.dev\/[^<]+)<\/loc>/g)].map((m) => m[1]);
assert.strictEqual(children.length, 20, `sitemap.xml index has 20 children (got ${children.length})`);

const sitemapLines = robots.split("\n").filter((l) => l.startsWith("Sitemap: "));
assert.deepStrictEqual(
  sitemapLines,
  ["Sitemap: https://stackpile.dev/sitemap.xml", ...children.map((u) => `Sitemap: ${u}`)],
  "robots.txt: 21 Sitemap lines, index first, children in index order"
);

// Disallows unchanged: /api/ + /admin/ in each of the two User-agent groups, nothing else.
const disallows = robots.split("\n").filter((l) => l.startsWith("Disallow:"));
assert.deepStrictEqual(disallows, [
  "Disallow: /api/",
  "Disallow: /admin/",
  "Disallow: /api/",
  "Disallow: /admin/",
]);

// Generator must re-emit the same lines on regeneration (mirrors the
// sync block in scripts/generate-sitemap.js; strip + re-add is a no-op).
const gen = read("scripts/generate-sitemap.js");
assert(gen.includes('["sitemap.xml", ...childFiles]'), "generator syncs robots Sitemap lines from childFiles");
const base = robots.replace(/^Sitemap:.*\r?\n?/gm, "");
const regenerated =
  (base.endsWith("\n") ? base : base + "\n") + sitemapLines.join("\n") + "\n";
assert.strictEqual(regenerated, robots, "robots regeneration is byte-identical (idempotent)");

console.log("robots-sitemaps: OK (21 Sitemap lines, disallows unchanged, regeneration idempotent)");
