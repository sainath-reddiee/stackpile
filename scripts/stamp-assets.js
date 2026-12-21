/**
 * Stamp local asset URLs in index.html (and the sponsors admin page)
 * with content hashes so browsers never run a stale bundle after a
 * deploy.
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
 * The admin page (admin/sponsors/index.html) is stamped too: its HTML
 * is no-store, but sponsors-admin.css/.js live under /assets/css|js/*
 * which _headers serves as 1-year immutable. Unstamped, an admin fix
 * could stay cached for a year. (_headers also detaches those two
 * files to no-store as a second line of defence.)
 *
 * Also writes a build stamp (window.__SPV) used by assets/js/tool-lazy.js
 * to bust lazily loaded tool files (assets/tools/*.js) after a deploy.
 *
 * Run before pushing: node scripts/stamp-assets.js
 * Idempotent and deterministic apart from __SPV (a minute stamp):
 * same file contents produce the same ?v= stamps and the same SW
 * BUILD hash (the index hash below normalises __SPV out).
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.join(__dirname, "..");
const INDEX = path.join(ROOT, "index.html");
const ADMIN_INDEX = path.join(ROOT, "admin", "sponsors", "index.html");

function sha256(data) {
  return crypto.createHash("sha256").update(data).digest("hex");
}
function hash8(file) {
  return sha256(fs.readFileSync(file)).slice(0, 8);
}

/* Stamp src=/href=/content= attributes that point at local assets.
   Only attribute values are matched (not JS string literals), and only
   paths under assets/ — CDN, font and mailto URLs are left alone. */
function stampRefs(html, changed) {
  return html.replace(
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
}

let html = fs.readFileSync(INDEX, "utf8");
const changed = [];
html = stampRefs(html, changed);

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

/* Admin page: same ?v= stamping, no __SPV (it loads no lazy tools).
   Required, not optional — a missing admin page means the tree moved
   and the immutable-cache trap would silently come back. */
(function stampAdmin() {
  const adminChanged = [];
  const adminHtml = stampRefs(fs.readFileSync(ADMIN_INDEX, "utf8"), adminChanged);
  /* Fail loud if any local asset ref is still unstamped (e.g. a new
     admin asset added under a path stampRefs does not cover). */
  const unstamped = [...adminHtml.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)]
    .map((m) => m[1]).filter((u) => u.indexOf("?v=") < 0);
  if (unstamped.length)
    throw new Error("admin page has unstamped asset refs: " + unstamped.join(", "));
  fs.writeFileSync(ADMIN_INDEX, adminHtml, "utf8");
  console.log("Stamped admin/sponsors/index.html:");
  (adminChanged.length ? adminChanged : ["(already current)"])
    .forEach(function (c) { console.log("  " + c); });
})();

/* ---- PWA precache manifest (B8) ----
 * The service worker precaches the shell only: /index.html, the manifest,
 * the install icons, and every ?v=-stamped boot asset index.html already
 * loads. Lazy tool files, vendor engines, data and models are runtime-
 * cached by sw.js after first use, never precached. The list and a build
 * hash derived from it are written into sw.js between the __SP_BUILD
 * markers, so any shell change changes sw.js bytes (browser update
 * detection) and the shell cache name (atomic swap, no mixed builds).
 * assets/precache-manifest.json is the human/test-readable record.
 *
 * BUILD hashes url + content hash for EVERY entry, not just the URL
 * list. /index.html and /manifest.webmanifest carry no ?v=, so a
 * URL-only hash missed index-only changes (inline markup/scripts) and
 * manifest edits entirely: sw.js bytes stayed identical, browsers saw
 * no update, and the old shell cache kept serving the stale index.
 * The index hash normalises the __SPV minute stamp out, so re-running
 * this script with no real change keeps the same BUILD. */
(function precache() {
  const refs = [];
  const seen = new Set();
  const re = /(?:src|href)="(\/assets\/[^"]+\?v=[A-Za-z0-9]+)"/g;
  let m;
  while ((m = re.exec(html))) {
    if (!seen.has(m[1])) { seen.add(m[1]); refs.push(m[1]); }
  }
  function iconData(name) {
    try {
      const src = fs.readFileSync(path.join(ROOT, "functions", name + ".png.js"), "utf8");
      const b64 = (src.match(/"([A-Za-z0-9+/=]{40,})"/g) || [])
        .map((s) => s.slice(1, -1)).join("");
      const buf = Buffer.from(b64, "base64");
      return { bytes: buf.length, hash: sha256(buf).slice(0, 16) };
    } catch (e) { return { bytes: 0, hash: sha256("").slice(0, 16) }; }
  }
  function fileEntry(url, file) {
    const buf = fs.readFileSync(file);
    return { url: url, bytes: buf.length, hash: sha256(buf).slice(0, 16) };
  }
  const indexHash = sha256(
    html.replace(/<script>window\.__SPV="[^"]*";<\/script>/, '<script>window.__SPV="";</script>')
  ).slice(0, 16);
  const entries = [
    { url: "/index.html", bytes: Buffer.byteLength(html, "utf8"), hash: indexHash },
    fileEntry("/manifest.webmanifest", path.join(ROOT, "manifest.webmanifest")),
    Object.assign({ url: "/icon-192.png" }, iconData("icon-192")),
    Object.assign({ url: "/icon-512.png" }, iconData("icon-512")),
    Object.assign({ url: "/icon-maskable-512.png" }, iconData("icon-maskable-512")),
  ];
  for (const url of refs) {
    const rel = url.slice(1).split("?")[0];
    entries.push(fileEntry(url, path.join(ROOT, rel)));
  }
  const totalBytes = entries.reduce((s, e) => s + e.bytes, 0);
  const build = sha256(entries.map((e) => e.url + " " + e.hash).join("\n")).slice(0, 12);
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

  /* ---- Edge HTML cache deploy stamp (functions/deploy-stamp.js) ----
   * Deterministic 12-char SHA-256 over the shell BUILD hash plus every
   * localized pack, lazy tool file and edge function module (excluding
   * deploy-stamp.js itself and prerender-meta.js, whose build id is
   * already in htmlCacheKey). Rotating htmlCacheKey whenever any of
   * these change makes long edge caching (s-maxage=86400) safe across
   * shell-only, pack-only, tool-only and middleware deploys. */
  const edgeHasher = crypto.createHash("sha256");
  edgeHasher.update("shell:" + build + "\n");
  function walkHash(relDir, skipRel) {
    const absDir = path.join(ROOT, relDir);
    if (!fs.existsSync(absDir)) return;
    const items = fs.readdirSync(absDir, { withFileTypes: true }).sort((a, b) =>
      a.name < b.name ? -1 : a.name > b.name ? 1 : 0
    );
    for (const it of items) {
      const childRel = relDir + "/" + it.name;
      if (skipRel && skipRel.has(childRel)) continue;
      if (it.isDirectory()) {
        walkHash(childRel, skipRel);
      } else if (it.isFile()) {
        edgeHasher.update(childRel + "\0");
        edgeHasher.update(fs.readFileSync(path.join(ROOT, childRel)));
        edgeHasher.update("\n");
      }
    }
  }
  walkHash("assets/tools", null);
  walkHash("assets/i18n-static", null);
  walkHash("assets/i18n-blog", null);
  walkHash("assets/i18n-depth", null);
  walkHash(
    "functions",
    new Set(["functions/deploy-stamp.js", "functions/prerender-meta.js"])
  );
  const deployStamp = edgeHasher.digest("hex").slice(0, 12);
  fs.writeFileSync(
    path.join(ROOT, "functions", "deploy-stamp.js"),
    "/* Generated by scripts/stamp-assets.js — deterministic edge HTML cache stamp.\n" +
      " * Do not edit by hand. */\n" +
      "export default " + JSON.stringify(deployStamp) + ";\n",
    "utf8"
  );
  console.log("Edge HTML deploy stamp: " + deployStamp);
})();
