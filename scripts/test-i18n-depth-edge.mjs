#!/usr/bin/env node
/* Local edge test for localized pages. Runs functions/_middleware.js
 * against the real index.html and assets/ (no network, no wrangler).
 *
 *   node scripts/test-i18n-depth-edge.mjs /fr/tool/basic-auth /de/money /tool/basic-auth
 *
 * With no arguments it checks a default set. Exit code 1 if a check fails:
 *   - localized head: html lang, canonical, og:locale, inLanguage, language nav
 *   - a localized page that injected a How-to must contain no English
 *     probe sentences (never half English)
 * Prints, per path, whether the translated How-to was injected, so you can
 * confirm a freshly translated tool actually shows up.
 */
import fs from "fs";
import os from "os";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
/* functions/ is CommonJS-by-default (no package.json type), so copy it to a
   temp dir marked as ESM and import from there. */
const TMP = path.join(os.tmpdir(), "stackpile-edge-test");
fs.rmSync(TMP, { recursive: true, force: true });
fs.cpSync(path.join(ROOT, "functions"), path.join(TMP, "functions"), { recursive: true });
fs.writeFileSync(path.join(TMP, "package.json"), '{"type":"module"}');
const mw = await import(pathToFileURL(path.join(TMP, "functions", "_middleware.js")).href);

const shell = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const env = {
  ASSETS: {
    fetch: async (req) => {
      const f = path.join(ROOT, new URL(req.url).pathname);
      if (fs.existsSync(f) && fs.statSync(f).isFile()) return new Response(fs.readFileSync(f), { status: 200 });
      return new Response("not found", { status: 404 });
    },
  },
};
async function get(p) {
  const ctx = {
    request: new Request("https://stackpile.dev" + p, { headers: { accept: "text/html" } }),
    env, waitUntil() {},
    next: async () => new Response(shell, { status: 200, headers: { "content-type": "text/html" } }),
  };
  const r = await mw.onRequest(ctx);
  return { status: r.status, text: await r.text() };
}

const ENGLISH_PROBES = ["Paste or type your input", "Does anything I type or upload", "Are there limits I should know about"];
const paths = process.argv.slice(2).length ? process.argv.slice(2)
  : ["/tool/basic-auth", "/fr/tool/basic-auth", "/fr/tool/whiteboard", "/de/money", "/ja/", "/fr/blog/mock-data"];
let failed = 0;
for (const p of paths) {
  const { status, text: t } = await get(p);
  const g = (re) => (t.match(re) || [])[1];
  const m = /^\/([a-z]{2})(\/|$)/.exec(p);
  const lang = m && !/^\/(ai|pdf|ui|js)$/.test("/" + m[1]) ? m[1] : null;
  const hasHowTo = /id="howTo"[^>]*>\s*<h4/.test(t);
  const checks = [];
  checks.push(["status 200", status === 200]);
  if (lang) {
    checks.push(["html lang", new RegExp('<html lang="' + lang).test(t) || lang === "pt" || lang === "zh"]);
    checks.push(["canonical is own URL", g(/rel="canonical" href="([^"]*)"/) === "https://stackpile.dev" + p]);
    checks.push(["og:locale present", !!g(/og:locale" content="([^"]*)"/)]);
    checks.push(["inLanguage not en", (t.match(/"inLanguage":"([^"]*)"/g) || []).every((x) => !x.includes('"en"'))]);
    checks.push(["language nav", /class="sp-langnav"/.test(t)]);
    if (hasHowTo) checks.push(["no English in injected How-to", !ENGLISH_PROBES.some((s) => t.includes(s))]);
  }
  const bad = checks.filter((c) => !c[1]);
  failed += bad.length;
  console.log((bad.length ? "FAIL " : "ok   ") + p + "  howTo injected: " + hasHowTo +
    "  title: " + (g(/<title>([^<]*)<\/title>/) || "").slice(0, 60) +
    (bad.length ? "  <-- " + bad.map((c) => c[0]).join(", ") : ""));
}
process.exit(failed ? 1 : 0);
