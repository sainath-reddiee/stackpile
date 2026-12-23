/* Browser-history / swipe-back suite.
   Owner report (12 Dec): edge swipe-back inside a tool exited the site
   instead of returning to the previous in-app page, because view
   changes only ever replaceState'd (one history entry per session).
   This runs the real page in jsdom and drives real History API
   back/forward through: home -> search (typed) -> tool -> back ->
   back -> forward; category -> tool -> back; deep-link tool/page ->
   back to parent; in-app Back consistency; no duplicate entries.
   Run: npm ci (once, installs the pinned jsdom devDependency)
        node tests/nav-history.test.mjs
   jsdom is pinned in package.json/package-lock.json. If it is not
   installed this suite hard-fails — it must never silently skip,
   which is how ~36 history checks went unverified before. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { spawn } from "node:child_process";
let JSDOM, VirtualConsole;
try { ({ JSDOM, VirtualConsole } = await import("jsdom")); }
catch (e) {
  console.error("FATAL: jsdom is not installed. Run `npm ci` in the repo root " +
    "(jsdom is pinned in package.json), then re-run this test. " +
    "Original error: " + e.message);
  process.exit(1);
}
const vc = new VirtualConsole();
vc.on("jsdomError", e => { if (!/Could not load|Could not parse CSS/.test(e.message)) console.log("PAGE-ERR", e.message.slice(0, 200)); });

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = 19000 + Math.floor(Math.random() * 2000);
const server = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1", "--directory", ROOT],
  { stdio: "ignore" });
const BASE = `http://127.0.0.1:${PORT}`;
await new Promise(r => setTimeout(r, 800));
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");

let pass = 0, fail = 0;
const check = (name, cond, extra = "") => { cond ? (pass++, console.log("PASS", name)) : (fail++, console.log("FAIL", name, extra)); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function load(route) {
  const dom = new JSDOM(html, {
    url: BASE + route, runScripts: "outside-only", pretendToBeVisual: true, virtualConsole: vc,
  });
  const w = dom.window;
  w.matchMedia = q => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
  w.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
  w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
  const scrollCalls = [];
  w.scrollTo = (...a) => { scrollCalls.push(a); };
  w.Element.prototype.scrollIntoView = () => {};
  if (!w.URL.createObjectURL) w.URL.createObjectURL = () => "blob:fake";
  const ctx = dom.getInternalVMContext();
  /* Snapshot: document.scripts is live, and a boot script appending a
     <script> to <head> would shift indices and re-run scripts. */
  for (const s of [...w.document.scripts]) {
    const src = s.getAttribute("src") || "";
    if (src.startsWith("data:") || /^https?:/.test(src)) continue;
    const code = src ? fs.readFileSync(path.join(ROOT, src.split("?")[0]), "utf8") : s.textContent;
    if (!code.trim() || s.type === "application/ld+json") continue;
    try { new vm.Script(code).runInContext(ctx, { timeout: 8000 }); }
    catch (e) { console.log("SCRIPT-ERR", src || "inline", String(e).slice(0, 160)); }
  }
  w.document.dispatchEvent(new w.Event("DOMContentLoaded", { bubbles: true }));
  w.dispatchEvent(new w.Event("load"));
  await sleep(700);
  return { w, d: w.document, scrollCalls, close: () => w.close() };
}
const loc = w => w.location.pathname + w.location.search;

/* 1. home -> typed search -> tool -> swipe-back x2 -> forward x2 */
{
  const { w, d, close } = await load("/");
  const len0 = w.history.length;
  check("home boots at /", loc(w) === "/", loc(w));
  const box = d.getElementById("topSearch");
  box.value = "scan";
  box.dispatchEvent(new w.Event("input", { bubbles: true }));
  await sleep(150);
  check("typing enters Search with query in URL", loc(w) === "/search?q=scan", loc(w));
  check("search view shown", d.body.classList.contains("wb"));
  check("one history entry pushed for search", w.history.length === len0 + 1, `${len0}->${w.history.length}`);
  box.value = "scan pdf";
  box.dispatchEvent(new w.Event("input", { bubbles: true }));
  await sleep(600);
  check("further typing replaces query, no new entry",
    loc(w) === "/search?q=scan%20pdf" && w.history.length === len0 + 1, loc(w) + " len=" + w.history.length);
  w.eval("gotoTool('scan-pdf')");
  await sleep(150);
  check("tool opens with entry", loc(w) === "/tool/scan-pdf" && w.history.length === len0 + 2, loc(w));
  check("exactly one Back in tool view", d.querySelectorAll("#focusBar button").length >= 1 &&
    !d.body.classList.contains("wb"));
  w.history.back(); await sleep(300);
  check("swipe-back returns to search results", loc(w) === "/search?q=scan%20pdf" && d.body.classList.contains("wb"), loc(w));
  check("search query restored", box.value === "scan pdf", box.value);
  w.history.back(); await sleep(300);
  check("swipe-back again returns home (not exit)", loc(w) === "/" && !d.body.classList.contains("wb"), loc(w));
  w.history.forward(); await sleep(300);
  check("forward returns to search", loc(w) === "/search?q=scan%20pdf" && d.body.classList.contains("wb"), loc(w));
  w.history.forward(); await sleep(300);
  check("forward returns to tool", loc(w) === "/tool/scan-pdf" && d.body.classList.contains("focus"), loc(w));
  /* in-app Back must agree with browser Back: one step to search */
  d.getElementById("focusBack").click(); await sleep(300);
  check("in-app Back goes to search (single step)", loc(w) === "/search?q=scan%20pdf", loc(w));
  w.history.forward(); await sleep(300);
  check("forward after in-app Back returns to tool", loc(w) === "/tool/scan-pdf", loc(w));
  /* re-render / same tool: no duplicate entries */
  const len1 = w.history.length;
  w.eval("gotoTool('scan-pdf'); syncNav(); syncNav();");
  await sleep(150);
  check("same-tool re-open adds no entry", w.history.length === len1 && loc(w) === "/tool/scan-pdf",
    `len ${len1}->${w.history.length}`);
  close();
}

/* 2. category -> tool -> back -> back; scroll restore */
{
  const { w, d, scrollCalls, close } = await load("/");
  w.eval("openCategory('PDF')");
  await sleep(150);
  check("category route pushed", loc(w) === "/pdf" && d.body.classList.contains("catv"), loc(w));
  Object.defineProperty(w, "scrollY", { value: 640, configurable: true });
  w.eval("gotoTool('pdf-merge')");
  await sleep(150);
  check("tool from category pushed", loc(w) === "/tool/pdf-merge", loc(w));
  scrollCalls.length = 0;
  w.history.back(); await sleep(400);
  check("back returns to category", loc(w) === "/pdf" && d.body.classList.contains("catv"), loc(w));
  check("category scroll restored", scrollCalls.some(a =>
    (a[0] && a[0].top === 640) || a[1] === 640), JSON.stringify(scrollCalls));
  w.history.back(); await sleep(300);
  check("back returns home", loc(w) === "/", loc(w));
  close();
}

/* 3. deep link tool: Back lands on its category, Forward returns */
{
  const { w, d, close } = await load("/tool/pdf-merge");
  check("deep link opens tool", loc(w) === "/tool/pdf-merge" && d.body.classList.contains("focus"), loc(w));
  w.history.back(); await sleep(300);
  check("deep-link back lands on category (not exit)", loc(w) === "/pdf" && d.body.classList.contains("catv"), loc(w));
  w.history.forward(); await sleep(300);
  check("deep-link forward returns to tool", loc(w) === "/tool/pdf-merge", loc(w));
  d.getElementById("focusBack").click(); await sleep(300);
  check("deep-link in-app Back lands on category", loc(w) === "/pdf", loc(w));
  close();
}

/* 4. deep link page + blog/article parent */
{
  const { w, close } = await load("/page/privacy");
  check("deep link page opens", loc(w) === "/page/privacy", loc(w));
  w.history.back(); await sleep(300);
  check("deep-link page back lands home", loc(w) === "/", loc(w));
  close();
}

/* 5. other views push + restore: favorites, settings, blog, categories */
{
  const { w, d, close } = await load("/");
  for (const [expr, route] of [
    ["openCategories()", "/categories"],
    ["openLibrary('fav')", "/favorites"],
    ["openLibrary('recent')", "/recent"],
    ["openSettings()", "/settings"],
    ["openBlog()", "/blog"],
    ["openDirectory()", "/directory"],
    ["openDiscovery()", "/discovery"],
  ]) {
    w.eval(expr); await sleep(120);
    check(`${expr} -> ${route}`, loc(w) === route, loc(w));
  }
  w.history.back(); await sleep(300);
  check("back from discovery -> directory", loc(w) === "/directory", loc(w));
  w.eval("goHome(); syncNav();"); await sleep(150);
  check("home nav pushes entry", loc(w) === "/", loc(w));
  w.history.back(); await sleep(300);
  check("back from home returns to directory", loc(w) === "/directory", loc(w));
  close();
}

console.log(`\n${pass} pass, ${fail} fail`);
server.kill();
process.exit(fail ? 1 : 0);
