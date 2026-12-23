/* PageSpeed/CLS — INTERIM GUARD of the current known-good contract
   (owner decision 23 Dec 2026 23:11 IST).
   The 12 Dec 2026 perf batch (async CSS, self-hosted-font swap, JS
   minification) broke the live layout sitewide and was fully
   reverted. This test therefore guards what is actually live and
   known-good today — Google Fonts chain with preconnects, plain
   synchronous stylesheets, deferred unminified scripts — and fails
   if any piece of that reverted batch sneaks back in piecemeal.
   RELAND TICKET: re-attempt self-hosted fonts / minification only
   as a deliberate batch with on-screen browser verification before
   pushing and a known-good revert point (owner standing rule);
   when that lands, rewrite this guard to the new contract in the
   same commit. Do not loosen this file to reland it silently. */
import assert from "node:assert";
import fs from "node:fs";
const index = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
/* Fonts: the known-good Google Fonts chain, preconnected. */
assert(index.includes('<link rel="preconnect" href="https://fonts.googleapis.com" />'), "fonts preconnect");
assert(index.includes('<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />'), "gstatic preconnect");
assert(/href="https:\/\/fonts\.googleapis\.com\/css2\?family=IBM\+Plex\+Mono[^"]*family=Inter[^"]*family=Nunito[^"]*display=swap" rel="stylesheet"/.test(index),
  "Google Fonts stylesheet (Inter/Nunito/Plex Mono, display=swap)");
/* No piece of the reverted batch: no async-CSS trick, no self-hosted
   font preload swap, no minified boot scripts. */
assert(!/rel="preload"[^>]*as="style"/.test(index), "no async-CSS preload trick");
assert(!/media="print"[^>]*onload/.test(index), "no media=print onload CSS trick");
assert(!index.includes('rel="preload" as="font"'), "no self-hosted font preload (reland ticket)");
assert(!/\.min\.js\?v=/.test(index), "no minified boot scripts (reland ticket)");
/* Stylesheets: plain synchronous local CSS, in known order. */
const sheets = [...index.matchAll(/<link rel="stylesheet" href="\/assets\/css\/([a-z-]+)\.css\?v=[0-9a-f]+" ?\/?>/g)].map(m => m[1]);
assert.deepEqual(sheets, ["shell", "tool-docs", "recent-files", "rail", "tool-icons"],
  "synchronous stylesheet contract");
/* Scripts: every external script deferred, cache-stamped. */
const scripts = [...index.matchAll(/<script([^>]*) src="([^"]+)"[^>]*>/g)];
assert.ok(scripts.length >= 60, "boot script count " + scripts.length);
for (const [, attrs, src] of scripts) {
  assert.ok(/\bdefer\b/.test(attrs), "deferred: " + src);
  assert.ok(/\?v=[0-9a-f]+$/.test(src), "cache-stamped: " + src);
}
/* Static rail-tip ships in HTML with its accessible name (no CLS /
   a11y pop-in when rail.js runs). */
assert(index.includes('<div class="rail-tip" role="tooltip" aria-label="Sidebar tooltip"'),
  "static rail-tip with name");
/* Footer tap targets 48px (rules live in rail.css). */
const rail = fs.readFileSync(new URL("../assets/css/rail.css", import.meta.url), "utf8");
assert(rail.includes(".sp-foot .fx-pill{display:inline-flex;align-items:center;min-height:48px"), "fx-pill 48px");
assert(rail.includes(".sp-foot .fx-a{appearance:none;display:inline-flex;align-items:center;min-height:48px"), "fx-a 48px");
assert(rail.includes(".sp-foot .fx-legal .fx-a{font-size:.84rem;font-weight:650;color:var(--ink-2);min-height:48px}"), "fx-legal 48px");
assert(/\.sp-foot \.fx-credits summary\{[^}]*min-height:48px/.test(rail), "credits summary 48px");
assert(/\.sp-foot \.fx-agents a\{[^}]*min-height:48px/.test(rail), "fx-agents 48px");
console.log("pagespeed-cls PASS (interim guard)");
