// Regression: /admin/sponsors/ must serve the static owner console,
// never the SPA shell (which boots its default json-format tool and
// showed "This tool file could not be downloaded (json-format)").
import { readFileSync } from "node:fs";
import assert from "node:assert";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

// 1. _redirects: explicit admin rewrites; NO /* catch-all (native Pages
// SPA fallback serves the shell; a /* proxy would shadow skills/404.html).
const redirects = read("_redirects");
const adminRule = redirects.indexOf("/admin/sponsors/  /admin/sponsors/index.html  200");
assert(adminRule >= 0, "admin rewrite rule missing");
assert(!/^\/\*\s+\/index\.html\s+200/m.test(redirects),
  "/* catch-all must stay removed (native SPA fallback + skills/404.html)");
assert(redirects.includes("/admin/sponsors  /admin/sponsors/index.html  200"));

// 2. Static admin page exists and is not the SPA shell.
const admin = read("admin/sponsors/index.html");
assert(admin.includes("<title>Sponsors admin</title>"));
assert(!admin.includes("json-format"));

// 3. SPA shell hard-bypasses /admin/* before tool code boots.
const index = read("index.html");
assert(index.includes("sp-admin-bypass"), "index admin guard missing");
assert(index.indexOf("sp-admin-bypass") < index.indexOf("tool-lazy.js"),
  "admin guard must run before tool loader scripts");

// 4. Router reserves admin/api and hard-navigates instead of goHome/tool.
const router = read("assets/js/app-part-17.js");
assert(router.includes("admin:1,api:1"), "admin/api must be reserved routes");
assert(router.includes('parts[0]==="admin"'), "applyRoute admin guard missing");

// 5. Service worker never intercepts /admin/ (no cached shell fallback).
const sw = read("sw.js");
assert(sw.includes('url.pathname.indexOf("/admin/") === 0'),
  "SW admin bypass missing");

// 6. Middleware never 404s/rewrites /admin/.
const mw = read("functions/_middleware.js");
assert(mw.includes('"/admin/"'), "middleware admin pass-through missing");

console.log("admin-route: 6/6 pass");
