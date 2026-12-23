// P1 group A security: Markdown/Office click-XSS, public sponsor admin
// panel removal, internal-file blocking, narrow CSP/Permissions-Policy.
// Run: node tests/p1-security-a.test.mjs
import fs from "node:fs";
import assert from "node:assert";
import vm from "node:vm";

const root = new URL("../", import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, root), "utf8");
let n = 0;
const ok = (c, msg) => { assert(c, msg); n++; };
const noAttrBreakout = (html, msg) =>
  ok(!/href="[^"]*"\s+on\w+\s*=/.test(html) && !/src="[^"]*"\s+on\w+\s*=/.test(html),
     msg + " (got: " + html + ")");

/* ---- 1a. Every escH/escHtml definition escapes quotes ---- */
function* jsFiles(dir) {
  for (const e of fs.readdirSync(new URL(dir, root), { withFileTypes: true })) {
    if (e.name === "vendor") continue;
    const rel = dir + e.name;
    if (e.isDirectory()) yield* jsFiles(rel + "/");
    else if (e.name.endsWith(".js")) yield rel;
  }
}
let escDefs = 0;
for (const f of jsFiles("assets/")) {
  for (const line of read(f).split("\n")) {
    if (/(function escH|var escH|function escHtml|function escT)\b/.test(line) &&
        line.includes("replace")) {
      escDefs++;
      ok(line.includes("&quot;") && line.includes("&#39;"),
         f + ": escaper escapes both quotes: " + line.trim().slice(0, 120));
      ok(!/return s;/.test(line), f + ": escaper is not identity");
    }
  }
}
ok(escDefs >= 12, "found escH/escHtml definitions: " + escDefs);

/* ---- 1b. Markdown preview (app-part-13 mdToHtml) click-XSS ---- */
{
  const src = read("assets/js/app-part-13.js");
  const a = src.indexOf("function mdToHtml(md){");
  const b = src.indexOf("\nfunction qrBuild(){", a);
  assert(a >= 0 && b > a, "mdToHtml slice");
  const mdToHtml = new Function(src.slice(a, b) + "; return mdToHtml;")();
  const payload = mdToHtml('[x](https://a"onclick="alert(1))');
  noAttrBreakout(payload, "md preview: quote in link URL cannot add onclick");
  ok(payload.includes("&quot;onclick=&quot;"), "md preview: quote escaped in href");
  ok(mdToHtml("[x](https://example.com)").includes('<a href="https://example.com"'),
     "md preview: normal https link still renders");
  ok(!mdToHtml("[x](javascript:alert(1))").includes("<a "),
     "md preview: javascript: link not rendered");
}

/* ---- 1c. Office renderer (office-core mdToHtml) scheme allowlist ---- */
{
  const ctx = vm.createContext({ console });
  ctx.window = ctx; ctx.globalThis = ctx;
  vm.runInContext(read("assets/js/office-core.js"), ctx);
  const md = ctx.OFFICE.mdToHtml;
  ok(!md("[x](data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==)").includes("<a "),
     "office md: data:text/html link blocked");
  ok(!md("[x](javascript:alert(1))").includes("<a "), "office md: javascript: blocked");
  ok(!md("[x](vbscript:msgbox)").includes("<a "), "office md: vbscript: blocked");
  ok(!md("[x](file:///etc/passwd)").includes("<a "), "office md: file: blocked");
  ok(!md("![a](data:text/html;base64,AAAA)").includes("<img"),
     "office md: data:text/html image blocked");
  ok(md("![a](data:image/png;base64,iVBORw0KGgo=)").includes('<img alt="a" src="data:image/png'),
     "office md: embedded data:image/png still renders");
  ok(md("[y](https://example.com/?a=1&b=2)").includes('href="https://example.com/?a=1&amp;b=2"'),
     "office md: https link with query still renders");
  ok(md("[m](mailto:a@b.c)").includes('href="mailto:a@b.c"'), "office md: mailto kept");
  ok(md("[r](/tool/x) [s](docs/page.md)").includes('href="/tool/x"') &&
     md("[s](docs/page.md)").includes('href="docs/page.md"'),
     "office md: absolute/relative links kept");
  noAttrBreakout(md('[x](https://a"onclick="alert(1))'), "office md: quote breakout");
}

/* ---- 1d. Lazy converters with the same pattern ---- */
function lazyTool(path, fields) {
  let def = null;
  const ctx = vm.createContext({
    console,
    __lazyFill: (id, d) => { def = d; },
    $: (id) => (fields && fields[id] != null ? { value: fields[id], checked: false } : null),
  });
  vm.runInContext(read(path), ctx);
  assert(def, path + " registered");
  return def;
}
{
  const mdHtml = lazyTool("assets/tools/text/md-html.js");
  ok(!mdHtml.run("[x](data:text/html;base64,AAAA)").includes("<a "), "md-html: data: blocked");
  ok(!mdHtml.run("[x](javascript:alert(1))").includes("<a "), "md-html: javascript: blocked");
  noAttrBreakout(mdHtml.run('[x](https://a"onclick="alert(1))'), "md-html: quote breakout");
  ok(mdHtml.run("[x](https://example.com)").includes('<a href="https://example.com">x</a>'),
     "md-html: https link kept");

  const textHtml = lazyTool("assets/tools/developer/text-to-html.js");
  noAttrBreakout(textHtml.run('[x](https://a"onclick="alert(1))'), "text-to-html: quote breakout");

  const bb = lazyTool("assets/tools/developer/bbcode-convert.js");
  ok(!bb.run("[url=javascript:alert(1)]x[/url]").includes("<a "), "bbcode: javascript: blocked");
  ok(!bb.run("[url=data:text/html;base64,AAAA]x[/url]").includes("<a "), "bbcode: data: blocked");
  ok(!bb.run("[img]data:text/html;base64,AAAA[/img]").includes("<img"), "bbcode: data: img blocked");
  noAttrBreakout(bb.run('[url=https://a"onclick="alert(1)]x[/url]'), "bbcode: quote breakout");
  ok(bb.run("[url=https://example.com]Read[/url]").includes('<a href="https://example.com">Read</a>'),
     "bbcode: https link kept");
  ok(bb.run("[color=red]x[/color]").includes('style="color: red"'), "bbcode: colour kept");
  ok(!bb.run('[color=red"onclick="alert(1)]x[/color]').includes("onclick="),
     "bbcode: colour cannot break out of style");

  const sig = lazyTool("assets/tools/business-and-finance/email-signature.js", {
    esName: 'A "B" <C>', esTitle: "", esCo: "", esMail: 'a@b.c"onclick="alert(1)',
    esPhone: "", esWeb: 'example.com"onclick="alert(1)',
  });
  noAttrBreakout(sig.run(), "email-signature: quote breakout in mailto/https hrefs");
}

/* ---- 2. No inline sponsor admin panel/token on the public page ---- */
{
  const sp = read("assets/js/sponsors.js");
  /* Intentional hardening (23 Dec 2026 triage): no public link to the
     admin console at all — it is reached directly, never advertised. */
  ok(!sp.includes("/admin/sponsors/") && !sp.includes("Sponsor admin"),
     "sponsors page has NO public /admin/sponsors/ link");
  ok(!sp.includes("spAdminToken") && !sp.includes("buildAdmin"),
     "sponsors page: no admin token field/panel code");
  ok(!sp.includes("/api/sponsors/admin/"), "sponsors page: no admin API calls");
  ok(!/sessionStorage\.setItem\([^)]*token/i.test(sp) &&
     !/sessionStorage\.getItem\([^)]*token/i.test(sp),
     "sponsors page: token never stored/read in sessionStorage");
  ok(sp.includes('sessionStorage.removeItem("stackpile_sp_admin_token")'),
     "sponsors page: legacy stored token purged");
  const css = read("assets/css/shell.css");
  ok(!/\.sp-admin-(summary|body|row|card|head|state|meta|btn|status|empty)\b/.test(css),
     "shell.css: dead admin panel styles removed");
  ok(!css.includes(".sp-admin-link"), "shell.css: dead admin link style removed");
  // The real console is untouched: HttpOnly cookie, no storage.
  const admin = read("assets/js/sponsors-admin.js");
  ok(!admin.includes("sessionStorage") && !admin.includes("localStorage"),
     "admin console keeps no token in storage");
}

/* ---- 6. Internal files 404 in middleware; real routes pass ---- */
{
  const { onRequest } = await import(new URL("functions/_middleware.js", root));
  async function call(path, method = "GET") {
    let nextCalled = false;
    const res = await onRequest({
      request: new Request("https://stackpile.dev" + path, { method }),
      env: {},
      next: async () => {
        nextCalled = true;
        return new Response("STATIC", { headers: { "content-type": "text/plain" } });
      },
    });
    return { status: res.status, nextCalled, headers: res.headers };
  }
  for (const p of ["/README.md", "/readme.md", "/%52EADME.md", "/README",
                   "/tests/seo-indexing.test.mjs", "/tests/", "/tests",
                   "/scripts/stamp-assets.js", "/SCRIPTS/x.js",
                   "/migrations/0001_sponsors.sql", "/%74ests/x",
                   "/tests%2f..%2fscripts/x.js", "/..%2fREADME.md"]) {
    const r = await call(p);
    ok(r.status === 404 && !r.nextCalled, "internal blocked: " + p + " -> " + r.status);
  }
  const post = await call("/README.md", "POST");
  ok(post.status === 404 && !post.nextCalled, "internal blocked for POST too");
  const head = await call("/tests/x", "HEAD");
  ok(head.status === 404, "internal blocked for HEAD");
  ok((head.headers.get("content-security-policy") || "").includes("object-src 'none'"),
     "404 response carries narrow CSP");
  for (const p of ["/tool/dbt-tests", "/tool/readme-gen", "/assets/js/sponsors.js",
                   "/llms.txt", "/admin/sponsors/", "/api/sponsors", "/robots.txt"]) {
    const r = await call(p);
    ok(r.nextCalled && r.status === 200, "public path passes through: " + p);
  }
}

/* ---- 7. Narrow CSP + Permissions-Policy in _headers ---- */
{
  const headers = read("_headers");
  const global = headers.split("\n/admin/*")[0]
    .split("\n").filter((l) => !l.trim().startsWith("#")).join("\n");
  for (const d of ["frame-ancestors 'self'", "base-uri 'self'", "object-src 'none'",
                   "form-action 'self' https: mailto:", "upgrade-insecure-requests",
                   "X-Content-Type-Options: nosniff",
                   "camera=(self)", "microphone=(self)", "display-capture=(self)",
                   "clipboard-read=(self)", "clipboard-write=(self)",
                   "geolocation=()", "payment=()", "usb=()", "bluetooth=()"]) {
    ok(global.includes(d), "_headers /* has " + d);
  }
  // Nothing that would break inline scripts/CDN/BYOK/P2P/blob previews.
  ok(!/script-src|connect-src|default-src|style-src|img-src|worker-src|frame-src/.test(global),
     "_headers /*: no risky src directives");
  const admin = headers.split("\n/admin/*")[1].split("\n/")[0];
  ok(admin.includes("frame-ancestors 'none'") && admin.includes("X-Frame-Options: DENY") &&
     admin.includes("camera=()") && admin.includes("microphone=()"),
     "_headers /admin/* stays strict");
}

console.log("p1-security-a:", n, "assertions passed");
