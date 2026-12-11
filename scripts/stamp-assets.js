/**
 * Stamp local asset URLs in index.html with content hashes so browsers
 * never run a stale bundle after a deploy.
 *
 * The hub's boot scripts (assets/js/app-part-*.js, app-02.js, docs, ...)
 * are served with long edge/browser caching and have no hash in their
 * names. After a deploy, a returning visitor could load a fresh index.html
 * with a stale app-part-13.js — and a deep link to a newly added tool or
 * article would then fail to resolve and fall back to Home / the blog
 * index. Stamping each URL with ?v=<first 8 of sha256(file)> makes a
 * changed file a new URL (fresh download) while unchanged files keep
 * their cached copy.
 *
 * Also writes a build stamp (window.__SPV) used by assets/js/tool-lazy.js
 * to bust lazily loaded tool files (assets/tools/*.js) after a deploy.
 *
 * Run before pushing: node scripts/stamp-assets.js
 * Idempotent and deterministic: same file contents produce the same stamp.
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.join(__dirname, "..");
const INDEX = path.join(ROOT, "index.html");

function hash8(file) {
  return crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex").slice(0, 8);
}

let html = fs.readFileSync(INDEX, "utf8");
const changed = [];

/* Stamp src=/href=/content= attributes that point at local assets.
   Only attribute values are matched (not JS string literals), and only
   paths under assets/ — CDN, font and mailto URLs are left alone. */
html = html.replace(
  /((?:src|href|content)=")(?:https:\/\/stackpile\.dev)?\/?(assets\/[^"]*?)(\?v=[A-Za-z0-9]+)?(")/g,
  function (all, pre, rel, oldV, post) {
    const file = path.join(ROOT, rel);
    let h;
    try {
      h = hash8(file);
    } catch (e) {
      return all;
    }
    const orig = all;
    let rebuilt;
    if (orig.indexOf('="https://stackpile.dev') >= 0) rebuilt = pre + "https://stackpile.dev/" + rel + "?v=" + h + post;
    else if (orig.indexOf('="/assets/') >= 0) rebuilt = pre + "/assets/" + rel.slice("assets/".length) + "?v=" + h + post;
    else rebuilt = pre + rel + "?v=" + h + post;
    if (rebuilt !== orig) changed.push(rel + " -> ?v=" + h);
    return rebuilt;
  }
);

/* Build stamp for lazy tool files (see assets/js/tool-lazy.js). */
const stamp = (function () {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return (
    d.getUTCFullYear() + p(d.getUTCMonth() + 1) + p(d.getUTCDate()) + "-" + p(d.getUTCHours()) + p(d.getUTCMinutes())
  );
})();
const spvTag = '<script>window.__SPV="' + stamp + '";</script>';
if (html.indexOf("window.__SPV=") >= 0) {
  html = html.replace(/<script>window\.__SPV="[^"]*";<\/script>/, spvTag);
} else {
  const anchor = '<script src="assets/js/tool-lazy.js';
  const i = html.indexOf(anchor);
  if (i >= 0) html = html.slice(0, i) + spvTag + "\n" + html.slice(i);
  else throw new Error("tool-lazy.js script tag not found in index.html");
}
changed.push("__SPV=" + stamp);

fs.writeFileSync(INDEX, html, "utf8");
console.log("Stamped index.html:");
changed.forEach(function (c) { console.log("  " + c); });
