/* Batch 8 shell suite: persistence, clear-data, breadcrumbs, keyboard,
   nudge budget, studios coherence, i18n honesty.
   Runs the real page + scripts in jsdom (headless Chrome is unavailable
   in the build VM: "Hatch WebGL domain policy is required"). Reloads are
   simulated by seeding a fresh window with the previous window's
   localStorage dump — the storage logic under test is the real code.
   IndexedDB/Cache Storage are recording fakes (jsdom has neither), so
   those assertions cover "Clear data asks for deletion", not the
   browser's own deletion. Mobile/dark are checked statically.
   Run:  npm ci (once, installs the pinned jsdom devDependency)
         node tests/shell-batch8.test.mjs
   jsdom is pinned in package.json/package-lock.json. If it is not
   installed this suite hard-fails — it must never silently skip.    */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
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
/* Static server in a SEPARATE process: the page does sync XHR for lazy
   tool files, which would deadlock an in-process server. */
import { spawn } from "node:child_process";
const PORT = 18000 + Math.floor(Math.random() * 2000);
const server = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1", "--directory", ROOT],
  { stdio: "ignore" });
const BASE = `http://127.0.0.1:${PORT}`;
await new Promise(r => setTimeout(r, 800));
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");

let pass = 0, fail = 0;
const check = (name, cond, extra = "") => { cond ? (pass++, console.log("PASS", name)) : (fail++, console.log("FAIL", name, extra)); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function load(route, seed = {}) {
  const deletedDbs = [], deletedCaches = [];
  const dom = new JSDOM(html, {
    url: BASE + route, runScripts: "outside-only", pretendToBeVisual: true, virtualConsole: vc,
  });
  const w = dom.window;
  w.matchMedia = q => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
  w.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
  w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
  w.scrollTo = () => {};
  w.Element.prototype.scrollIntoView = () => {};
  if (!w.URL.createObjectURL) w.URL.createObjectURL = () => "blob:fake";
  w.indexedDB = {
    deleteDatabase(n) { deletedDbs.push(n); return {}; },
    databases: async () => [{ name: "stackpile_drafts" }, { name: "stackpile-files" }, { name: "other-db" }],
    open() { const r = {}; setTimeout(() => r.onerror && r.onerror(), 0); return r; },
  };
  w.caches = { keys: async () => ["transformers-cache"], delete: async n => { deletedCaches.push(n); return true; } };
  for (const [k, v] of Object.entries(seed.local || {})) w.localStorage.setItem(k, v);
  for (const [k, v] of Object.entries(seed.session || {})) w.sessionStorage.setItem(k, v);
  /* jsdom's own script loading stalls on this page's subresources, so run
     the page's scripts in document order ourselves (local files only;
     data:/CDN bundles are not shell code). Snapshot the list first:
     document.scripts is a live collection, and a boot script that
     appends a <script> to <head> (loadToolI18n on a locale URL) shifts
     the indices and makes a live iteration re-run scripts forever. */
  const ctx = dom.getInternalVMContext();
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
  return { w, d: w.document, deletedDbs, deletedCaches, close: () => w.close() };
}
const dump = w => Object.fromEntries(Array.from({ length: w.localStorage.length }, (_, i) => {
  const k = w.localStorage.key(i); return [k, w.localStorage.getItem(k)];
}));

/* home: studios coherence, dead cat-strip, lang select, no crumbs */
let { w, d, close } = await load("/");
check("page boots with tools", !!(w.TOOLS && w.TOOLS.length > 500), w.TOOLS && w.TOOLS.length);
check("catStrip removed", !d.getElementById("catStrip"));
check("studios count coherent", (() => {
  const n = w.STACKPILE_STUDIOS.length;
  return d.getElementById("studioCount").textContent === n + " studios" &&
    d.querySelectorAll("#studioGrid .studio-card").length === n;
})(), d.getElementById("studioCount")?.textContent);
check("langSel lists all 22 languages", d.getElementById("langSel").options.length === w.LANGS.length && w.LANGS.length === 22,
  d.getElementById("langSel").options.length + "/" + w.LANGS.length);
check("no crumbs on home", d.getElementById("spCrumbs").hidden);

/* keyboard layer */
d.dispatchEvent(new w.KeyboardEvent("keydown", { key: "?", bubbles: true }));
check("? opens shortcuts help", !!d.querySelector(".sp-kbd-back:not([hidden])"));
d.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
check("Esc closes help", d.querySelector(".sp-kbd-back").hidden);
d.dispatchEvent(new w.KeyboardEvent("keydown", { key: "/", bubbles: true }));
check("/ focuses search", d.activeElement.id === "topSearch", d.activeElement.id);
d.getElementById("topSearch").blur();
d.dispatchEvent(new w.KeyboardEvent("keydown", { key: "k", ctrlKey: true, bubbles: true }));
await sleep(300);
check("Ctrl+K opens palette", d.body.innerHTML.includes("tools indexed"));
d.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));

/* paste-to-upload on home (fake DataTransfer; jsdom has none) */
const before = w.location.pathname;
const pasteEv = new w.Event("paste", { bubbles: true, cancelable: true });
pasteEv.clipboardData = { files: [new w.File(["hello"], "note.txt", { type: "text/plain" })] };
d.dispatchEvent(pasteEv);
await sleep(500);
check("paste file routes from home", w.location.pathname !== before || !d.getElementById("dropFiles").hidden, w.location.pathname);

/* settings save */
const imgQ = d.getElementById("setImgQ");
imgQ.value = "92"; imgQ.dispatchEvent(new w.Event("change", { bubbles: true }));
d.getElementById("setAiAuto").click();
await sleep(200);
check("settings saved", (() => { const v = JSON.parse(w.localStorage.getItem("stackpile_settings_v1") || "{}");
  return v.imgQ === "92" && v.aiAuto === true; })(), w.localStorage.getItem("stackpile_settings_v1"));

/* language save + honesty. Picking a static locale no longer switches
   in place: setLanguage saves the choice and navigates to the locale
   endpoint (/es/, owner rule 16 Dec 2026). jsdom cannot navigate to
   another document, so assert the saved key, the exact target the
   picker computes, and that the note honestly describes the deal. */
w.setLanguage("es"); await sleep(300);
check("language saved", w.localStorage.getItem("stackpile_lang_v1") === "es");
check("spanish pick targets /es/ endpoint", w.spLocaleTarget("es", "/", "", "") === "/es/",
  w.spLocaleTarget("es", "/", "", ""));
check("lang note honest (es)", (() => {
  const note = d.querySelector('[data-i18n="langModalNote"]').textContent;
  return /remembered/.test(note) && /Spanish/.test(note) &&
    /results stay/.test(note);
})(), d.querySelector('[data-i18n="langModalNote"]').textContent);
check("tool names stay English", w.tName(w.toolById("pdf-merge")) === w.toolById("pdf-merge").name);
const seed1 = dump(w); close();

/* reload at the locale endpoint the pick navigates to: settings +
   language restored (locale is pinned by the /es/ URL, not by
   localStorage on the unprefixed home page) */
({ w, d, close } = await load("/es/", { local: seed1 }));
check("settings restored after reload", w.SETTINGS.imgQ === "92" && w.SETTINGS.aiAuto === true && d.getElementById("setImgQ").value === "92");
check("language restored after reload", w.CUR_LANG === "es" && d.getElementById("langSel").value === "es" && d.documentElement.lang === "es",
  w.CUR_LANG + "/" + d.getElementById("langSel").value);
w.setLanguage("en"); await sleep(200);
check("english clears lang key", w.localStorage.getItem("stackpile_lang_v1") === null);
close();

/* tool route: crumbs + JSON-LD + favorite persistence */
({ w, d, close } = await load("/tool/pdf-merge"));
const crumbs = d.getElementById("spCrumbs");
check("tool crumbs visible", !crumbs.hidden && crumbs.textContent.includes("Stackpile") && crumbs.textContent.includes("PDF"), crumbs.textContent);
check("crumbs match JSON-LD", (() => {
  const ld = JSON.parse(d.querySelector('script[type="application/ld+json"]').textContent);
  const bc = ld["@graph"].find(n => n["@type"] === "BreadcrumbList");
  const vis = [...d.querySelectorAll("#spCrumbs a,#spCrumbs [aria-current]")].map(e => e.textContent);
  return bc && JSON.stringify(bc.itemListElement.map(i => i.name)) === JSON.stringify(vis);
})());
d.getElementById("favBtn").click();
check("favorite saved", JSON.parse(w.localStorage.getItem("stackpile_favorites_v1") || "[]").includes("pdf-merge"));
const seed2 = dump(w); close();
({ w, d, close } = await load("/tool/pdf-merge", { local: seed2 }));
check("favorite survives reload", w.favorites.includes("pdf-merge") && d.getElementById("favBtn").classList.contains("on"));
close();

/* category + page crumbs */
({ w, d, close } = await load("/pdf"));
check("category crumbs", !d.getElementById("spCrumbs").hidden && d.getElementById("spCrumbs").textContent.includes("PDF"),
  d.getElementById("spCrumbs").textContent);
close();
({ w, d, close } = await load("/page/privacy"));
check("page crumbs", !d.getElementById("spCrumbs").hidden && d.getElementById("spCrumbs").textContent.includes("Privacy"),
  d.getElementById("spCrumbs").textContent);

/* nudge budget */
check("nudge claim once/session", w.StackpileNudge.claim() === true && w.StackpileNudge.claim() === false);
w.sessionStorage.removeItem("stackpile_nudge_session_v1");
w.localStorage.setItem("spSupportNever", "1");
check("don't-ask-again silences both", w.StackpileNudge.claim() === false);
w.localStorage.removeItem("spSupportNever");
close();
({ w, d, close } = await load("/page/coffee"));
check("nudge never on support page", w.StackpileNudge.claim() === false);

/* clear data: seeded keys across every family */
const keys = ["stackpile_favorites_v1","stackpile_settings_v1","stackpile_lang_v1","stackpile_recent_v1",
  "stackpile_usage_v1","stackpile_theme_v1","stackpile_rail_v1","stackpile_coffee_v1",
  "stackpile_biz5_gst_invoice_v1","stackpile_biz5_pos_v1","stackpile_biz5_resume_v1",
  "stackpile_ai_keys_v1","stackpile_ai_settings_v1","stackpile-period","stackpile_shopping_list_v1",
  "stackpile_medria_payer_rules","stackpile.medcc.mapping.v1","stackpile_user_codes_v1",
  "stackpile_my_codebook_v1","stackpile_denial_map_v1","stackpile_doc_draft_v1",
  "sp-doc-clients","sp-doc-draft","sp-doc-seq","spGlyphs","spWhiteboard","spWorkflows","spSupportNever"];
keys.forEach(k => w.localStorage.setItem(k, "seed"));
["spSupportShown","stackpile_ai_keys_session_v1","stackpile_sp_admin_token","stackpile_nudge_session_v1"]
  .forEach(k => w.sessionStorage.setItem(k, "seed"));
w.localStorage.setItem("unrelated_key", "keep");
const ctx = { deletedDbs: null };
d.getElementById("setClearData").click();
d.getElementById("setClearDataYes").click();
await sleep(1000);
const bad = [];
for (let i = 0; i < w.localStorage.length; i++) { const k = w.localStorage.key(i); if (/^(stackpile|sp[-_A-Z])/i.test(k)) bad.push("L:" + k); }
for (let i = 0; i < w.sessionStorage.length; i++) { const k = w.sessionStorage.key(i); if (/^(stackpile|sp[-_A-Z])/i.test(k)) bad.push("S:" + k); }
check("clear data wipes all key families", bad.length === 0, bad.join(","));
check("clear data keeps unrelated keys", w.localStorage.getItem("unrelated_key") === "keep");
check("defaults after clear", w.favorites.length === 0 && w.CUR_LANG === "en");
close();

/* clear-data IDB/cache deletion requests (recording fakes) */
const c2 = await load("/");
c2.d.getElementById("setClearData").click();
c2.d.getElementById("setClearDataYes").click();
await sleep(600);
check("clear data deletes IDBs", c2.deletedDbs.includes("stackpile-files") && c2.deletedDbs.includes("stackpile_drafts"),
  c2.deletedDbs.join(","));
check("clear data deletes caches", c2.deletedCaches.includes("transformers-cache"), c2.deletedCaches.join(","));
c2.close();

/* dark + mobile, statically (jsdom has no layout) */
const dark = await load("/", { local: { stackpile_theme_v1: "dark" } });
check("dark theme restored", dark.d.documentElement.getAttribute("data-theme") === "dark");
dark.close();
const css = html + fs.readFileSync(path.join(ROOT, "assets/js/shell-batch8.js"), "utf8");
check("mobile crumb CSS present", /@media \(max-width:720px\)\{\.sp-crumbs/.test(css));
/* The global focus ring moved out of index.html into the external
   shell stylesheet; assert it there, with its outline intact. */
const shellCss = fs.readFileSync(path.join(ROOT, "assets/css/shell.css"), "utf8");
check("focus-visible global rule present",
  /a:focus-visible,button:focus-visible,summary:focus-visible,select:focus-visible,input:focus-visible,textarea:focus-visible,\[tabindex\]:focus-visible\{outline:3px solid var\(--teal\);outline-offset:2px\}/.test(shellCss));

console.log(`\n${pass} passed, ${fail} failed`);
server.kill();
process.exit(fail ? 1 : 0);
