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

/* ---- PWA precache manifest (B8) ----
 * The service worker precaches the shell only: /index.html, the manifest,
 * the install icons, and every ?v=-stamped boot asset index.html already
 * loads. Lazy tool files, vendor engines, data and models are runtime-
 * cached by sw.js after first use, never precached. The list and a build
 * hash derived from it are written into sw.js between the __SP_BUILD
 * markers, so any shell change changes sw.js bytes (browser update
 * detection) and the shell cache name (atomic swap, no mixed builds).
 * assets/precache-manifest.json is the human/test-readable record. */
(function precache() {
  const refs = [];
  const seen = new Set();
  const re = /(?:src|href)="(\/assets\/[^"]+\?v=[A-Za-z0-9]+)"/g;
  let m;
  while ((m = re.exec(html))) {
    if (!seen.has(m[1])) { seen.add(m[1]); refs.push(m[1]); }
  }
  function iconBytes(name) {
    try {
      const src = fs.readFileSync(path.join(ROOT, "functions", name + ".png.js"), "utf8");
      const b64 = (src.match(/"([A-Za-z0-9+/=]{40,})"/g) || [])
        .map((s) => s.slice(1, -1)).join("");
      return Buffer.from(b64, "base64").length;
    } catch (e) { return 0; }
  }
  const entries = [
    { url: "/index.html", bytes: Buffer.byteLength(html, "utf8") },
    { url: "/manifest.webmanifest", bytes: fs.statSync(path.join(ROOT, "manifest.webmanifest")).size },
    { url: "/icon-192.png", bytes: iconBytes("icon-192") },
    { url: "/icon-512.png", bytes: iconBytes("icon-512") },
    { url: "/icon-maskable-512.png", bytes: iconBytes("icon-maskable-512") },
  ];
  for (const url of refs) {
    const rel = url.slice(1).split("?")[0];
    entries.push({ url: url, bytes: fs.statSync(path.join(ROOT, rel)).size });
  }
  const totalBytes = entries.reduce((s, e) => s + e.bytes, 0);
  const build = crypto.createHash("sha256")
    .update(entries.map((e) => e.url).join("\n")).digest("hex").slice(0, 12);
  const swPath = path.join(ROOT, "sw.js");
  let sw = fs.readFileSync(swPath, "utf8");
  const block =
    "/* __SP_BUILD_START__ */\n" +
    "const BUILD = " + JSON.stringify(build) + ";\n" +
    "const PRECACHE = " + JSON.stringify(entries.map((e) => e.url)) + ";\n" +
    "/* __SP_BUILD_END__ */";
  if (!/\/\* __SP_BUILD_START__ \*\/[\s\S]*?\/\* __SP_BUILD_END__ \*\//.test(sw))
    throw new Error("sw.js __SP_BUILD markers not found");
  sw = sw.replace(/\/\* __SP_BUILD_START__ \*\/[\s\S]*?\/\* __SP_BUILD_END__ \*\//, block);
  fs.writeFileSync(swPath, sw, "utf8");
  fs.writeFileSync(
    path.join(ROOT, "assets", "precache-manifest.json"),
    JSON.stringify({ build: build, totalBytes: totalBytes, entries: entries }, null, 1) + "\n",
    "utf8"
  );
  console.log("PWA precache: build " + build + ", " + entries.length +
    " entries, " + totalBytes + " bytes (" + (totalBytes / 1048576).toFixed(2) + " MiB shell)");
})();
