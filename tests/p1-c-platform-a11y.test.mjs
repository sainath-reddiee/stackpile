/* P1 group C: platform cache/versioning + accessibility.
 * 8) Admin assets must not sit under the 1-year immutable policy
 *    unstamped, and the SW BUILD hash must move on index-only and
 *    manifest-only changes (neither URL carries a ?v=).
 * 9) One <main> landmark + skip link, tool/category titles are the
 *    view's <h1>, and text on the pink accent is ink (AA), not white.
 * Run: node tests/p1-c-platform-a11y.test.mjs */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import assert from "node:assert";
import { execFileSync } from "node:child_process";

const root = new URL("../", import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, root), "utf8");
let n = 0;
const ok = (c, m) => { assert.ok(c, m); n++; };
const eq = (g, w, m) => { assert.deepStrictEqual(g, w, m); n++; };
const sha = (d) => crypto.createHash("sha256").update(d).digest("hex");

/* ---------- 8a: admin assets are ?v=-stamped with the file hash ---------- */
const admin = read("admin/sponsors/index.html");
const adminRefs = [...admin.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
ok(adminRefs.length >= 2, "admin page references its css/js");
for (const ref of adminRefs) {
  const [file, v] = ref.slice(1).split("?v=");
  ok(v, `admin asset stamped: ${ref}`);
  eq(v, sha(fs.readFileSync(new URL(file, root))).slice(0, 8),
    `admin stamp is the content hash: ${file}`);
}
const index = read("index.html");
const unstamped = [...index.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)]
  .map((m) => m[1]).filter((u) => !u.includes("?v="));
eq(unstamped, [], "index.html has no unstamped /assets refs");

/* ---------- 8b: _headers, simulated with Cloudflare semantics ----------
 * Rules run in file order; matching rules all apply; a repeated header
 * is comma-joined; "! Name" detaches what earlier rules added. */
function headersFor(urlPath) {
  const blocks = [];
  let cur = null;
  for (const line of read("_headers").split("\n")) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    if (!/^\s/.test(line)) { cur = { pattern: line.trim(), lines: [] }; blocks.push(cur); }
    else if (cur) cur.lines.push(line.trim());
  }
  const out = {};
  for (const b of blocks) {
    const pat = b.pattern;
    const match = pat.endsWith("/*")
      ? urlPath.startsWith(pat.slice(0, -1))
      : urlPath === pat;
    if (!match) continue;
    for (const l of b.lines) {
      if (l.startsWith("! ")) { delete out[l.slice(2).toLowerCase()]; continue; }
      const i = l.indexOf(":");
      const name = l.slice(0, i).toLowerCase(), val = l.slice(i + 1).trim();
      out[name] = name in out ? out[name] + ", " + val : val;
    }
  }
  return out;
}
for (const p of ["/assets/css/sponsors-admin.css", "/assets/js/sponsors-admin.js"]) {
  eq(headersFor(p)["cache-control"], "no-store",
    `${p} is no-store, not immutable (detach after the broad rule)`);
}
eq(headersFor("/admin/sponsors/")["cache-control"], "no-store", "admin HTML no-store");
ok(headersFor("/assets/js/app-02.js")["cache-control"].includes("immutable"),
  "ordinary boot assets keep the immutable policy");
ok(headersFor("/assets/css/shell.css")["cache-control"].includes("immutable"),
  "ordinary css keeps the immutable policy");

/* ---------- 8c: stamp script behaviour on a minimal fixture tree ---------- */
{
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sp-p1c-"));
  try {
    const w = (rel, data) => {
      fs.mkdirSync(path.join(tmp, path.dirname(rel)), { recursive: true });
      fs.writeFileSync(path.join(tmp, rel), data);
    };
    w("scripts/stamp-assets.js", read("scripts/stamp-assets.js"));
    w("assets/js/tool-lazy.js", "// lazy\n");
    w("assets/css/sponsors-admin.css", "body{}\n");
    w("assets/js/sponsors-admin.js", "// admin\n");
    w("manifest.webmanifest", JSON.stringify({ name: "x" }));
    w("sw.js", "/* __SP_BUILD_START__ */\nconst BUILD = \"old\";\n" +
      "const PRECACHE = [];\n/* __SP_BUILD_END__ */\n");
    for (const icon of ["icon-192", "icon-512", "icon-maskable-512"])
      w(`functions/${icon}.png.js`, `export default "${"A".repeat(64)}";\n`);
    const page = (body) =>
      `<html><head><link rel="stylesheet" href="/assets/css/sponsors-admin.css"></head>` +
      `<body>${body}<script src="assets/js/tool-lazy.js"></script></body></html>`;
    w("admin/sponsors/index.html",
      `<link rel="stylesheet" href="/assets/css/sponsors-admin.css">` +
      `<script src="/assets/js/sponsors-admin.js"></script>`);
    const run = () => {
      execFileSync(process.execPath, ["scripts/stamp-assets.js"], { cwd: tmp });
      const sw = fs.readFileSync(path.join(tmp, "sw.js"), "utf8");
      return sw.match(/const BUILD = "([a-f0-9]+)"/)[1];
    };

    w("index.html", page("hello"));
    const b1 = run();
    const adminOut = fs.readFileSync(path.join(tmp, "admin/sponsors/index.html"), "utf8");
    ok(/sponsors-admin\.css\?v=[a-f0-9]{8}/.test(adminOut) &&
       /sponsors-admin\.js\?v=[a-f0-9]{8}/.test(adminOut),
      "stamp script stamps the admin page assets");
    eq(run(), b1, "re-stamp with no change keeps BUILD (deterministic)");

    /* __SPV minute roll alone must not roll BUILD. */
    const idx = fs.readFileSync(path.join(tmp, "index.html"), "utf8");
    fs.writeFileSync(path.join(tmp, "index.html"),
      idx.replace(/window\.__SPV="[^"]*"/, 'window.__SPV="19990101-0000"'));
    eq(run(), b1, "__SPV-only change keeps BUILD");

    w("index.html", page("hello, edited inline copy"));
    const b2 = run();
    ok(b2 !== b1, "index-only change rolls BUILD");

    w("manifest.webmanifest", JSON.stringify({ name: "y" }));
    const b3 = run();
    ok(b3 !== b2, "manifest-only change rolls BUILD");

    w("assets/js/sponsors-admin.js", "// admin v2\n");
    run();
    ok(fs.readFileSync(path.join(tmp, "admin/sponsors/index.html"), "utf8")
        .includes("sponsors-admin.js?v=" + sha("// admin v2\n").slice(0, 8)),
      "admin asset change re-stamps its ?v=");
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

/* ---------- 9a: main landmark + skip link (DOM structure) ---------- */
eq((index.match(/<main[\s>]/g) || []).length, 1, "exactly one <main>");
ok(index.includes('<main class="main" id="main" tabindex="-1">'),
  "main landmark keeps .main layout class, focusable skip target");
ok(!index.includes('<div class="main"'), "old .main div is gone");
const bodyAt = index.indexOf("<body>");
const skipAt = index.indexOf('<a class="skip-link" href="#main">Skip to main content</a>');
ok(skipAt > bodyAt && skipAt < index.indexOf('<div class="layout">'),
  "skip link is the first thing in body, before the shell");
ok(index.indexOf("<main") < index.indexOf('id="toolName"') &&
   index.indexOf('id="toolName"') < index.indexOf("</main>"),
  "tool view lives inside main");
eq((index.match(/<\/main>/g) || []).length, 1, "exactly one </main>");

const shell = read("assets/css/shell.css");
ok(/\.skip-link\{[^}]*position:fixed[^}]*transform:translateY\(-300%\)/.test(shell),
  "skip link hidden off-screen until focus (no layout shift)");
ok(/\.skip-link:focus-visible\{transform:none/.test(shell),
  "skip link appears on keyboard focus");

/* ---------- 9b: tool/category h1, one visible h1 per view ---------- */
ok(index.includes('<h1 id="toolName"></h1>'), "tool title is h1");
ok(index.includes('<h1 id="catTitle"></h1>'), "category title is h1");
ok(!/<h2 id="(toolName|catTitle)"/.test(index), "no leftover h2 tool/category title");
ok(/<h1 class="hero home-h"/.test(index), "home hero stays h1");
/* Home (hero h1) is display:none in tool/category views, so the
   promoted titles are the only visible h1 there. */
ok(/body\.focus \.content>\*\{display:none\}/.test(shell),
  "tool focus view hides home content incl. hero h1");
ok(/body\.catv \.content>\*\{display:none\}/.test(shell),
  "category view hides home content incl. hero h1");
/* Size/margin rules already key off the ids / :is(h1,h2), so the tag
   swap does not change layout. */
ok(/#toolName,[^{]*\{font-size:1\.3rem/.test(shell), "#toolName size rule is tag-agnostic");
ok(/#catHead :is\(h1,h2\)[^{]*\{font-size:1\.18rem\}/.test(shell),
  "#catHead heading size covers h1");

/* ---------- 9c: ink-on-pink contrast (AA) ---------- */
function lum(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((x) => (x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const ratio = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const accent = shell.match(/--accent:(#[0-9a-f]{6})/i)[1];
const accentInk = shell.match(/--accent-ink:(#[0-9a-f]{6})/i)[1];
ok(ratio(accentInk, accent) >= 4.5,
  `--accent-ink ${accentInk} on --accent ${accent} is AA (${ratio(accentInk, accent).toFixed(2)}:1)`);
ok(ratio("#ffffff", accent) < 4.5,
  `white on accent really was sub-AA (${ratio("#ffffff", accent).toFixed(2)}:1)`);
/* Dark theme must not flip --accent-ink light: --ink flips there, so
   the token is a fixed ink colour in both themes. */
const darkBlock = shell.match(/html\[data-theme="dark"\]\{[^}]+\}/)[0];
ok(!darkBlock.includes("--accent-ink"), "dark theme keeps the fixed ink --accent-ink");
for (const [name, css] of [["shell.css", shell],
                           ["studios-pro.js", read("assets/js/studios-pro.js")]]) {
  ok(!/background:(?:var\(--accent\)|#f2517c);color:#fff/.test(css),
    `${name}: no white text on accent/pink background`);
}
ok(/button\.act\{background:var\(--accent\);color:var\(--accent-ink\)/.test(shell),
  "primary button text uses --accent-ink");
ok(/\.sp-badge-state\{[^}]*background:var\(--accent\);color:var\(--accent-ink\)/.test(shell),
  "Available badge text uses --accent-ink (was inherited white)");

console.log(`p1-c-platform-a11y: ${n} assertions passed`);
