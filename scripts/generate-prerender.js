/**
 * Build the prerendered body HTML the edge middleware injects into the
 * served shell, so crawlers and no-JS visitors see each route's real
 * content instead of an empty SPA shell.
 *
 * Outputs (all generated, never edit by hand):
 *   assets/prerender/chunk-<n>.json   n = 0..95, route assigned by
 *                                     fnv1a32(path) % 96 (must match
 *                                     functions/_middleware.js exactly)
 *   assets/prerender/chunk-blog.json  only /blog (too big to hash-share)
 *   assets/prerender/chunk-home.json  only / and /categories
 *   assets/prerender/manifest.json    per-chunk sha256/bytes/routes, so a
 *                                     push can skip unchanged chunks
 *   functions/prerender-meta.js       { build, builds, chunks: 96, headCats } —
 *                                     the category rail HTML is identical
 *                                     on every route, so it ships once
 *                                     here and the middleware splices it
 *                                     into #headCats on injected routes
 *
 * Chunk shape: { "v": 1, "build": "<buildId>", "routes": {
 *   "/blog/x": { "b": "pagev", "s": { "pageBody": "<html>" },
 *                "a": { "focusCat": { "href": "/pdf" } } } } }
 * b = <body> class string ("" for home), s = slot id -> final innerHTML
 * (text slots are pre-escaped here), a = optional slot id -> attributes
 * to set (only focusCat href; #calcGuide's `hidden` is stripped by the
 * middleware whenever it splices that slot). Routes flagged x:1 in
 * route-meta.js (noindex: /search /recent /favorites /settings and the
 * *-deferred tools + guides) are excluded — they stay meta-only.
 *
 * buildId is the first 12 hex chars of sha256 over the canonical JSON of
 * all route records (paths sorted). Same content -> same buildId ->
 * byte-identical outputs; no timestamps anywhere. The middleware refuses
 * a chunk whose build is not listed in prerender-meta.js builds[], so a
 * stale deployment fails open to today's meta-only page. builds[] keeps
 * the previous build(s) from the meta file being replaced, so the new
 * meta can be pushed first and the chunk files then pushed in batches
 * (each batch deploys separately) without not-yet-updated chunks
 * failing open mid-rollout.
 *
 * How it renders: the whole app is loaded in a Node vm in exact
 * index.html script order (data:/CDN scripts skipped — they serve tool
 * execution, not rendering) with a minimal fake DOM, the lazy tool
 * registry is filled for real via window.loadAllTools() backed by a
 * disk-reading synchronous XMLHttpRequest stub, and each route is
 * rendered with the app's real renderers, reading back the slots they
 * write. Exceptions, each guarded by a source assertion below so drift
 * fails loudly instead of silently shipping stale markup:
 *   - selectTool() itself is not called per tool (it auto-runs samples,
 *     inits widgets, bumps localStorage usage); its slot assignments are
 *     replicated 1:1 from app-part-10.js selectTool + app-part-13.js
 *     enterFocus, using the real helpers/builders.
 *   - tool-docs.js builders live in an IIFE and are not exported, so
 *     their exact source is sliced out by brace-matching and evaluated
 *     in the app context; the bodies are stacked into #howTo.
 *   - /page/coffee support links are DOM-appended by support.js, not
 *     innerHTML; the equivalent markup is serialised from the live
 *     STACKPILE_SUPPORT config and substituted into the page body.
 *   - Article `mins` is state-dependent (estimate until the lazy body
 *     is built, then exact). Cold-load snapshots are restored for /blog
 *     and /discovery so records match a cold browser load and do not
 *     depend on render order (verified by a shuffled second pass).
 *
 * A per-route render failure skips that route (it stays meta-only, as
 * today) and is reported prominently; it never fails the whole build.
 * Structural problems (slot id missing/duplicated in index.html, boot
 * error, source drift, oversize route/chunk, noindex route leaking in)
 * fail loudly with a non-zero exit and write nothing.
 *
 * Run: node scripts/generate-prerender.js
 * Regenerate after adding tools or articles, alongside
 * generate-route-meta.js and generate-sitemap.js:
 *   node scripts/generate-route-meta.js && node scripts/generate-sitemap.js && node scripts/generate-prerender.js
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const zlib = require("zlib");
const crypto = require("crypto");

const ROOT = path.join(__dirname, "..");
const CHUNK_COUNT = 96;
const MAX_ROUTE_BODY = 576 * 1024; // total slot HTML bytes per route (must match PRERENDER_MAX_BODY in functions/_middleware.js; /blog is the largest route)
const MAX_CHUNK = 768 * 1024; // chunk JSON bytes (chunk-home ~740 KB after Direction A icon tiles + catalogue growth; raised from 640 KB 23 Dec 2026, must match PRERENDER_MAX_CHUNK)
/* Routes too big to share a hash chunk get a fixed own chunk and are
   excluded from the hash chunks. / and /categories share chunk-home. */
const OWN_CHUNK = { "/blog": "chunk-blog.json", "/": "chunk-home.json", "/categories": "chunk-home.json" };
/* Every slot id this generator can emit (incl. shared headCats). Each
   must occur exactly once in index.html — the middleware splices by
   first match and deliberately does no runtime uniqueness scan. */
const ALL_SLOTS = [
  "pageBody", "blogList", "blogCount", "toolName", "toolDesc", "toolTags",
  "toolExtras", "fileOpts", "calcGuide", "howTo", "catTitle", "catSub", "catEditorial",
  "catFeatured", "catPopular", "catAll", "catTagChips", "catFilterMeta",
  "discPicks", "discThemes", "discGuides", "dirGrid", "catChips", "headCats",
  "focusName", "focusCat", "quickGrid", "studioGrid", 
  "pileDeck", "mostUsed", "toolIco",
];
/* Slots the browser fills via textContent: recorded raw, pre-escaped
   here so the middleware can splice every slot as innerHTML. */
const TEXT_SLOTS = new Set(["catTitle", "catSub", "blogCount", "focusName", "focusCat", "toolName", "toolDesc"]);

const failures = []; // hard assertion failures -> exit 1, write nothing
function assert(cond, msg) { if (!cond) failures.push(msg); }
const bytes = (s) => Buffer.byteLength(s, "utf8");
const sha256 = (buf) => crypto.createHash("sha256").update(buf).digest("hex");
function escText(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
/* FNV-1a 32-bit over path char codes — identical to the middleware's
   fnv1a() in functions/_middleware.js. Do not change one without the other. */
function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i) & 0xff;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/* ------------------------------------------------------------------ */
/* Shell + route table + source-drift assertions                       */
/* ------------------------------------------------------------------ */
const indexHtml = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
for (const id of ALL_SLOTS) {
  const n = indexHtml.split('id="' + id + '"').length - 1;
  assert(n === 1, 'slot id "' + id + '" occurs ' + n + " times in index.html (expected exactly 1)");
}
/* Mirror the middleware's validEntry contract at build time. Parsing the
   actual sets from functions/_middleware.js means slot/body-class drift
   fails generation loudly instead of silently failing open at the edge. */
const middlewareSrc = fs.readFileSync(path.join(ROOT, "functions/_middleware.js"), "utf8");
function middlewareSet(name) {
  const m = middlewareSrc.match(new RegExp("const " + name + " = new Set\\(\\[([\\s\\S]*?)\\]\\);"));
  assert(!!m, "could not parse " + name + " from functions/_middleware.js");
  return new Set(m ? [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]) : []);
}
const MW_SLOT_IDS = middlewareSet("SLOT_IDS");
const MW_BODY_CLASSES = middlewareSet("BODY_CLASSES");
const MW_STUDIO_FOCUS_IDS = middlewareSet("STUDIO_FOCUS_IDS");
const MW_ATTR_VALUE_RE = /^\/[a-z0-9/-]*$/;
const MW_MAX_SLOTS = 30;
assert(
  JSON.stringify([...ALL_SLOTS].sort()) === JSON.stringify([...MW_SLOT_IDS].sort()),
  "generator ALL_SLOTS and middleware SLOT_IDS differ: generator-only [" +
    ALL_SLOTS.filter((id) => !MW_SLOT_IDS.has(id)).join(", ") + "], middleware-only [" +
    [...MW_SLOT_IDS].filter((id) => !ALL_SLOTS.includes(id)).join(", ") + "]"
);
const routes = JSON.parse(
  fs.readFileSync(path.join(ROOT, "functions/route-meta.js"), "utf8")
    .replace(/^export default /, "").replace(/;\s*$/, "")
).routes;

/* The selectTool/enterFocus slot replication below must still match the
   app source. If any needle disappears, update the replication (and
   this list) instead of shipping drifted markup. */
const part10 = fs.readFileSync(path.join(ROOT, "assets/js/app-part-10.js"), "utf8");
const part13 = fs.readFileSync(path.join(ROOT, "assets/js/app-part-13.js"), "utf8");
for (const needle of [
  '$("toolName").textContent=tName(activeTool);',
  'tiEl.innerHTML=spToolIcon(activeTool,"cat-ico tool-head-ico");',
  'fcEl.setAttribute("href","/"+spCatSlug(activeTool.cat));',
  '$("toolDesc").textContent=toolI18nEntry(activeTool)?toolI18nEntry(activeTool)[1]:activeTool.desc;',
  'toolTags(activeTool).map(function(g){return "<span>"+esc(tagLabel(g))+"</span>";}).join("");',
  '$("toolExtras").innerHTML=activeTool.extras||"";',
  '$("fileOpts").innerHTML=activeTool.fileOpts||"";',
  "var isStudioFocus=!!STUDIO_FOCUS_TOOLS[activeTool.id];",
]) assert(part10.includes(needle), "selectTool replication drift: app-part-10.js no longer contains: " + needle);
assert(
  part13.includes('$("focusName").textContent=tName(activeTool);$("focusCat").textContent=tStr("catPrefix")+tCat(activeTool.cat);'),
  "enterFocus replication drift: app-part-13.js focusName/focusCat line changed"
);
/* The isFile special list is replicated too; compare the sets. */
const FILE_SPECIALS = ["pdf", "pdfsig", "qpdf", "filecrypt", "exif", "file", "ocr", "docx", "xlsx", "pptx", "video", "aiimg", "aiaudio", "aipdf", "audiotool", "videotool", "batchimg", "spectro", "aicolor"];
const isFileLine = (part10.match(/var isFile=\(activeTool\.special[^;]*;/) || [""])[0];
const srcSpecials = [...isFileLine.matchAll(/activeTool\.special==="([^"]+)"/g)].map((m) => m[1]);
assert(
  JSON.stringify([...srcSpecials].sort()) === JSON.stringify([...FILE_SPECIALS].sort()),
  "selectTool isFile specials drift: source has [" + srcSpecials.join(",") + "], generator replicates [" + FILE_SPECIALS.join(",") + "]"
);
const studioFocusLine = (part10.match(/var STUDIO_FOCUS_TOOLS=[^;]*;/) || [""])[0];
const srcStudioFocus = [...studioFocusLine.matchAll(/"([^"]+)":1/g)].map((m) => m[1]);
assert(
  srcStudioFocus.length > 0 &&
    JSON.stringify([...srcStudioFocus].sort()) === JSON.stringify([...MW_STUDIO_FOCUS_IDS].sort()),
  "STUDIO_FOCUS_TOOLS drift: app-part-10.js has [" + srcStudioFocus.join(",") + "], middleware STUDIO_FOCUS_IDS has [" + [...MW_STUDIO_FOCUS_IDS].join(",") + "]"
);

/* ------------------------------------------------------------------ */
/* Fake DOM                                                            */
/* ------------------------------------------------------------------ */
let elSeq = 0;
function makeEl(id) {
  id = id || "";
  const qsCache = new Map();
  const el = {
    _seq: elSeq++, id, children: [], dataset: {}, className: "",
    innerHTML: "", textContent: "", value: "", hidden: false,
    disabled: false, checked: false, placeholder: "", title: "",
    href: "", src: "", type: "", files: [], options: [], selectedIndex: 0,
    tagName: "DIV", nodeType: 1, offsetWidth: 0, offsetHeight: 0,
    clientWidth: 0, clientHeight: 0, scrollWidth: 0, scrollHeight: 0, scrollTop: 0, scrollLeft: 0,
    style: { setProperty() {}, removeProperty() {}, getPropertyValue() { return ""; } },
    classList: {
      _s: new Set(),
      add(...c) { c.forEach((x) => this._s.add(x)); },
      remove(...c) { c.forEach((x) => this._s.delete(x)); },
      toggle(c, f) { if (f === undefined) f = !this._s.has(c); f ? this._s.add(c) : this._s.delete(c); return f; },
      contains(c) { return this._s.has(c); },
    },
    _attrs: {},
    setAttribute(k, v) { this._attrs[k] = String(v); },
    getAttribute(k) { return k in this._attrs ? this._attrs[k] : null; },
    hasAttribute(k) { return k in this._attrs; },
    removeAttribute(k) { delete this._attrs[k]; },
    addEventListener() {}, removeEventListener() {},
    appendChild(c) { this.children.push(c); if (c && typeof c === "object") c.parentNode = this; return c; },
    insertBefore(c) { this.children.push(c); if (c && typeof c === "object") c.parentNode = this; return c; },
    removeChild(c) { return c; }, replaceChild(c) { return c; }, remove() {},
    cloneNode() { return makeEl(id); },
    /* A created element's innerHTML children exist in a browser, so
       querySelector returns a (cached) element; querySelectorAll returns []
       because every renderer use of it is event wiring only. */
    querySelector(sel) { if (!qsCache.has(sel)) qsCache.set(sel, makeEl("")); return qsCache.get(sel); },
    querySelectorAll() { return []; },
    closest() { return null; }, contains() { return false; },
    focus() {}, blur() {}, click() {}, scrollIntoView() {}, scrollBy() {},
    setSelectionRange() {}, select() {}, dispatchEvent() { return true; },
    getBoundingClientRect() { return { top: 0, left: 0, width: 0, height: 0, bottom: 0, right: 0 }; },
    getContext() { return new Proxy({}, { get: (t, p) => (p === "canvas" ? el : () => ({ width: 0, data: new Uint8ClampedArray(4) })) }); },
    firstChild: null, lastChild: null, nextSibling: null, previousSibling: null,
    firstElementChild: null, lastElementChild: null,
  };
  el.parentNode = {
    insertBefore(c) { return c; }, appendChild(c) { return c; },
    replaceChild(c) { return c; }, removeChild(c) { return c; },
    querySelector() { return makeEl(""); }, querySelectorAll() { return []; },
    classList: el.classList,
  };
  el.parentElement = el.parentNode;
  return el;
}

const els = new Map();
const getEl = (id) => { if (!els.has(id)) els.set(id, makeEl(id)); return els.get(id); };
const body = makeEl("body"); body.tagName = "BODY";
const docQsCache = new Map();
const documentStub = {
  body, documentElement: makeEl("html"), head: makeEl("head"), title: "",
  readyState: "complete", hidden: false, visibilityState: "visible", activeElement: null,
  currentScript: { src: "https://stackpile.dev/assets/js/tool-lazy.js" },
  getElementById: getEl,
  querySelector(sel) { if (!docQsCache.has(sel)) docQsCache.set(sel, makeEl("")); return docQsCache.get(sel); },
  querySelectorAll() { return []; },
  createElement() { return makeEl(""); },
  createTextNode(t) { return { textContent: t }; },
  addEventListener() {}, removeEventListener() {}, execCommand() { return true; }, cookie: "",
};
const store = new Map();
const localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k), clear() { store.clear(); },
};
class XHR {
  open(m, url) { this.url = url; }
  send() {
    try {
      const u = new URL(this.url);
      this.responseText = fs.readFileSync(path.join(ROOT, u.pathname), "utf8");
      this.status = 200;
    } catch { this.status = 404; this.responseText = ""; }
  }
}
const sandbox = {
  console, document: documentStub, localStorage, sessionStorage: localStorage,
  XMLHttpRequest: XHR,
  navigator: { userAgent: "node-prerender", language: "en", clipboard: null, canShare: () => false, share: async () => {}, mediaDevices: {} },
  location: { protocol: "https:", pathname: "/", search: "", hash: "", href: "https://stackpile.dev/", origin: "https://stackpile.dev" },
  history: { replaceState() {}, pushState() {}, back() {} },
  matchMedia: (q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {} }),
  MutationObserver: class { observe() {} disconnect() {} },
  ResizeObserver: class { observe() {} disconnect() {} },
  IntersectionObserver: class { observe() {} disconnect() {} unobserve() {} },
  Event: class { constructor(t, o) { this.type = t; Object.assign(this, o); } },
  CustomEvent: class { constructor(t, o) { this.type = t; Object.assign(this, o); } },
  fetch: async () => { throw new Error("fetch disabled in prerender generator"); },
  requestAnimationFrame: () => 0, cancelAnimationFrame() {},
  setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {},
  alert() {}, confirm: () => false, prompt: () => null, scrollTo() {},
  innerWidth: 1280, innerHeight: 800, devicePixelRatio: 1,
  URL, Blob, File, TextEncoder, TextDecoder, atob, btoa, crypto: globalThis.crypto,
  getComputedStyle: () => ({ getPropertyValue: () => "" }),
  DOMParser: class { parseFromString() { return documentStub; } },
  XMLSerializer: class { serializeToString() { return ""; } },
  Image: class {}, Audio: class {},
  Worker: class { postMessage() {} terminate() {} },
  DataTransfer: class { constructor() { this.items = { add() {} }; this.files = []; } },
};
sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
sandbox.addEventListener = () => {}; sandbox.removeEventListener = () => {};
const ctx = vm.createContext(sandbox);
const run = (code, name) => vm.runInContext(code, ctx, { filename: name, timeout: 60000 });

/* ------------------------------------------------------------------ */
/* Load the app in index.html script order                             */
/* ------------------------------------------------------------------ */
const boot = { loaded: 0, skipped: [], errors: [] };
for (const m of indexHtml.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
  const attrs = m[1], bodyText = m[2];
  const srcM = attrs.match(/src="([^"]+)"/);
  if (srcM) {
    const src = srcM[1];
    /* data: libs and CDN scripts (JsBarcode/Tesseract/KaTeX) serve tool
       execution and widget init, never a captured slot. */
    if (src.startsWith("data:") || src.startsWith("http")) { boot.skipped.push(src.slice(0, 80)); continue; }
    const rel = src.split("?")[0];
    try { run(fs.readFileSync(path.join(ROOT, rel), "utf8"), rel); boot.loaded++; }
    catch (e) { boot.errors.push(rel + ": " + String(e && e.message || e).slice(0, 300)); }
  } else if (bodyText.trim() && !/ld\+json/.test(attrs)) {
    const name = "inline:" + bodyText.trim().slice(0, 40).replace(/\s+/g, " ");
    try { run(bodyText, name); boot.loaded++; }
    catch (e) { boot.errors.push(name + ": " + String(e && e.message || e).slice(0, 300)); }
  }
}
assert(boot.errors.length === 0, "app boot errors in vm (rendering would be unfaithful):\n  " + boot.errors.join("\n  "));

/* Discovery guides read ARTICLES directly; on a cold /discovery load
   nothing has called getAllArticles()/enrichHelperArticles() yet, so
   helper-article mins are still the literal values, not the enriched
   estimate /blog shows. Capture them before any probe calls
   getAllArticles(). */
run('window.__discMins=(typeof ARTICLES!=="undefined"?ARTICLES:[]).map(function(a){return [a,a.mins];})', "discMinsSnapshot");
const lazyStats = JSON.parse(run("JSON.stringify(window.loadAllTools())", "loadAllTools"));
const registry = JSON.parse(run(`JSON.stringify({
  tools: TOOLS.length,
  dupIds: TOOLS.length - new Set(TOOLS.map(t=>t.id)).size,
  docs: Object.keys(window.TOOL_DOCS||{}).length,
  articles: getAllArticles().length,
  curLang: CUR_LANG
})`, "registry"));
assert(registry.dupIds === 0, "duplicate tool ids in registry: " + registry.dupIds);
/* Docs collapse guard (13 Dec 2026): docs-lazy-map.js dropped out of
   index.html, so window.DOCS_CHUNK was undefined, __docsFor() returned
   null for every tool, and prerender silently shipped no guide/cheat/
   FAQ content and FAQPage schema on only the 9 intent articles
   (expected ~990 routes). Fail loudly instead of regenerating that. */
const docsChunkCount = run("Object.keys(window.DOCS_CHUNK||{}).length", "docsChunkCount");
assert(docsChunkCount > 900,
  "window.DOCS_CHUNK has " + docsChunkCount + " ids (expected >900): assets/js/docs-lazy-map.js " +
  "is not loaded by index.html, so tool docs/FAQ would collapse in prerender");
assert(registry.curLang === "en", 'CUR_LANG is "' + registry.curLang + '", expected "en" (prerender is English)');

/* Article `mins` is an estimate until the lazy body is built, then
   exact. A cold direct load of /blog shows estimates; rendering article
   routes first would silently switch the blog cards to exact values.
   Snapshot the cold estimates and restore them before rendering /blog
   so the record matches cold-browser output and is order-independent. */
run("window.__minsSnapshot=getAllArticles().map(function(a){return [a, a.mins];})", "minsSnapshot");
const restoreMins = () => run("window.__minsSnapshot.forEach(function(p){p[0].mins=p[1];})", "restoreMins");
const restoreDiscMins = () => run("window.__discMins.forEach(function(p){p[0].mins=p[1];})", "restoreDiscMins");

/* Slice the real tool-docs builders out of their IIFE (not exported).
   Extraction throws loudly if a builder is renamed/restructured. */
function extractFn(src, name) {
  const m = new RegExp("function " + name + "\\s*\\(").exec(src);
  if (!m) throw new Error("tool-docs builder not found: " + name);
  let i = src.indexOf("{", m.index), depth = 0, q = null, escCh = false;
  for (let j = i; j < src.length; j++) {
    const c = src[j];
    if (q) {
      if (escCh) escCh = false;
      else if (c === "\\") escCh = true;
      else if (c === q) q = null;
    } else if (c === '"' || c === "'" || c === "`") q = c;
    else if (c === "{") depth++;
    else if (c === "}") { depth--; if (depth === 0) return src.slice(m.index, j + 1); }
  }
  throw new Error("unbalanced braces extracting " + name);
}
const tdSrc = fs.readFileSync(path.join(ROOT, "assets/js/tool-docs.js"), "utf8");
const TD_BUILDERS = ["docsFor", "relatedFor", "relatedHtml", "list", "guideHtml", "cheatHtml", "recipesHtml", "faqHtml", "isByokTool", "fixBasics"];
run(TD_BUILDERS.map((n) => extractFn(tdSrc, n)).join("\n"), "tool-docs-builders(sliced)");

/* Coffee support block: serialisation of what support.js
   fillSupportLinks() DOM-appends into #supportLinks, driven by the live
   STACKPILE_SUPPORT config. The serialised form covers PayPal + Buy Me a
   Coffee (PayPal with QR; coffee is button-only), GitHub empty; if the config gains a GitHub link
   (or loses a provider/QR) this fails loudly so the serialisation is
   extended deliberately. */
const support = JSON.parse(run("JSON.stringify(window.STACKPILE_SUPPORT||{})", "supportConfig"));
assert(!!support.paypal, "STACKPILE_SUPPORT.paypal is empty — coffee support serialisation needs updating");
assert(!!support.paypalQr, "STACKPILE_SUPPORT.paypalQr is empty — coffee support serialisation needs updating");
assert(!!support.coffee, "STACKPILE_SUPPORT.coffee is empty — coffee support serialisation needs updating");
assert(!support.github, "STACKPILE_SUPPORT.github is now set — extend the coffee support serialisation in this generator");
const COFFEE_SUPPORT_HTML =
  '<div id="supportLinks"><h3>Chip in directly</h3>' +
  '<p>Two ways to send a one-off thank-you: PayPal, or Buy Me a Coffee if you prefer to chip in the price of a coffee. Both are handled entirely by the provider you choose — Stackpile never sees your card or payment details, and support never unlocks anything.</p>' +
  '<div class="actions"><a class="act" href="' + support.paypal + '" target="_blank" rel="noopener noreferrer">Support with PayPal</a>' +
  '<a class="act" href="' + support.coffee + '" target="_blank" rel="noopener noreferrer">Buy me a coffee</a></div>' +
  '<figure class="support-qr"><img src="' + support.paypalQr + '" width="200" height="200" loading="lazy" alt="QR code that opens the Stackpile PayPal page">' +
  "<figcaption>Scan for PayPal</figcaption></figure>" +
  '<p class="art-meta">Payments are handled entirely by the provider you choose. Stackpile never sees your payment details. Support is optional and does not unlock anything: every tool stays free.</p></div>';

/* ------------------------------------------------------------------ */
/* Rendering                                                           */
/* ------------------------------------------------------------------ */
function resetState() {
  run(`HOMEF={tags:[],sort:"rec"};SEARCHF={tags:[],sort:"rec"};CATVIEW={cat:null,filter:"",sort:"rec",tags:[]};
       BLOG_FILTER="";dirState={cat:"",q:"",price:""};deckOpen=null;USAGE={};MU_CLEARED=false;activeTool=null;ROUTEQ=null;`, "reset");
  for (const el of els.values()) { el.innerHTML = ""; el.textContent = ""; el.hidden = false; el._attrs = {}; el.children = []; }
  body.classList._s.clear();
}
function capture(ids) {
  const slots = {};
  for (const id of ids) {
    const el = getEl(id);
    const v = TEXT_SLOTS.has(id) ? el.textContent : el.innerHTML;
    if (v) slots[id] = v;
  }
  return slots;
}
const HOME_SLOTS = ["quickGrid", "studioGrid", "mostUsed", "pileDeck"];

/* Returns { cls, slots, attrs? } with raw (unescaped) text slots;
   finalise() escapes and shapes the chunk record. */
function renderRoute(p, meta) {
  resetState();
  const kind = meta.k;
  if (kind === "home") {
    run("renderChrome()", "renderChrome");
    return { cls: "", slots: capture(HOME_SLOTS) };
  }
  if (kind === "article") {
    const slug = p.slice("/blog/".length);
    /* Article page always shows exact mins (body built before mins is
       read); force it explicitly so a prior restoreMins() cannot leak
       the estimate into the article record. */
    run(`(function(){var a=articleBySlug(${JSON.stringify(slug)});var d=a&&Object.getOwnPropertyDescriptor(a,"body");if(a&&d&&d.get)a.mins=artMins(a.body);})()`, "exactMins");
    run(`renderArticle(${JSON.stringify(slug)})`, "renderArticle");
    /* Intent articles carry an authored faq field mirroring the visible
       FAQ section; emit it as schema pairs (B9). Auto/manual articles
       without the field stay visible-but-unmarked. */
    const faq = JSON.parse(run(
      `(function(){var a=articleBySlug(${JSON.stringify(slug)});` +
      `if(!a||!Array.isArray(a.faq)||a.faq.length<1)return "null";` +
      `var plain=(typeof faqPlainText==="function")?faqPlainText:function(x){return String(x);};` +
      `return JSON.stringify(a.faq.map(function(qa){return [plain(qa[0]),plain(qa[1])];}));})()`,
      "articleFaq"));
    return { cls: "pagev", slots: capture(["pageBody"]), faq: faq || undefined };
  }
  if (kind === "category") {
    const cat = run(`(function(){var m={};toolCats().forEach(function(c){m[catSlug(c[0])]=c[0];});return m[${JSON.stringify(p.slice(1))}]||null;})()`, "catLookup");
    if (!cat) throw new Error("no category for slug " + p);
    run(`CATVIEW.cat=${JSON.stringify(cat)};renderCatView()`, "renderCatView");
    return { cls: "catv", slots: capture(["catTitle", "catSub", "catEditorial", "catFeatured", "catPopular", "catAll", "catTagChips", "catFilterMeta"]) };
  }
  if (kind === "tool") {
    const id = p.slice("/tool/".length);
    /* Slot assignments replicated from selectTool (app-part-10.js) +
       enterFocus (app-part-13.js); helpers/builders are the real ones.
       toolExtras is the pre-init extras HTML (widget init fills preset
       buttons on boot and replaces innerHTML first, so no duplication).
       Sample input/output is deliberately excluded: it can be
       nondeterministic and is not indexable content. */
    const out = JSON.parse(run(`(function(){
      var t=toolById(${JSON.stringify(id)}); if(!t) return JSON.stringify({missing:true});
      activeTool=t;
      var slots={};
      slots.focusName=tName(t);
      slots.focusCat=tStr("catPrefix")+tCat(t.cat);
      slots.toolName=tName(t);
      if(typeof spToolIcon==="function")slots.toolIco=spToolIcon(t,"cat-ico tool-head-ico");
      slots.toolDesc=toolI18nEntry(t)?toolI18nEntry(t)[1]:t.desc;
      var tags=toolTags(t).map(function(g){return "<span>"+esc(tagLabel(g))+"</span>";}).join("");
      if(tags)slots.toolTags=tags;
      if(t.extras)slots.toolExtras=t.extras;
      var isFile=(${FILE_SPECIALS.map((s) => `t.special===${JSON.stringify(s)}`).join("||")});
      if(isFile&&t.fileOpts)slots.fileOpts=t.fileOpts;
      buildCalcGuide();
      var cg=$("calcGuide"); if(cg.innerHTML)slots.calcGuide=cg.innerHTML;
      buildHowTo(); /* real: basics + appendToolGuide into #howTo */
      var how=(typeof fixBasics==="function")?fixBasics(t,$("howTo").innerHTML):$("howTo").innerHTML;
      var d=docsFor(t), rel=relatedFor(t,d);
      if(d){
        how+=guideHtml(t,d,"");
        if(d.cheat&&d.cheat.length)how+="<h4>Cheatsheet</h4>"+cheatHtml(d);
        if(d.recipes&&d.recipes.length)how+="<h4>Recipes</h4>"+recipesHtml(d);
        if(d.faq&&d.faq.length)how+="<h4>FAQ</h4>"+faqHtml(d);
      }
      if(rel.length)how+="<h4>Related tools</h4>"+relatedHtml(rel);
      how+='<a class="td-relbtn td-guidebtn" href="/blog/'+esc(t.id)+'" data-article="'+esc(t.id)+'">Read the guide</a>';
      slots.howTo=how;
      var faq=null;
      if(d&&Array.isArray(d.faq)&&d.faq.length>=3){
        var plain=(typeof faqPlainText==="function")?faqPlainText:function(x){return String(x);};
        faq=d.faq.map(function(qa){return [plain(qa[0]),plain(qa[1])];});
      }
      return JSON.stringify({slots:slots,cat:t.cat,faq:faq,studioFocus:!!(typeof STUDIO_FOCUS_TOOLS!=="undefined"&&STUDIO_FOCUS_TOOLS[t.id])});
    })()`, "renderTool"));
    if (out.missing) throw new Error("tool not in registry: " + id);
    if (id === "workflow-builder") {
      /* Widget init never runs in the generator, so extras is just
         "Loading workflow builder…". Serialise the real step catalogue
         (parsed from the tool source) + preset pipelines instead. */
      const wfSrc = fs.readFileSync(path.join(ROOT, "assets/tools/productivity/workflow-builder.js"), "utf8");
      const steps = [...wfSrc.matchAll(/"([a-z0-9-]+)":\{label:"([^"]+)",group:"([^"]+)"/g)]
        .map((m) => ({ id: m[1], label: m[2], group: m[3] }));
      assert(steps.length >= 20, "workflow-builder STEPS parse found only " + steps.length);
      const escG = (x) => x.replace(/&/g, "&amp;").replace(/</g, "&lt;");
      const groups = [...new Set(steps.map((x) => x.group))];
      out.slots.toolExtras =
        '<div id="workflowRoot"><p>Stack any Stackpile tools into your own reusable chain — files carry from step to step, with progress and downloads at the end. Your workflow is saved on this device. ' +
        steps.length + ' step types:</p>' +
        groups.map((g) => "<h3>" + escG(g) + "</h3><ul>" +
          steps.filter((x) => x.group === g).map((x) => "<li>" + escG(x.label) + "</li>").join("") + "</ul>").join("") +
        "</div>";
    }
    return {
      cls: out.studioFocus ? "focus studio-focus" : "focus",
      slots: out.slots,
      attrs: { focusCat: { href: run(`"/"+spCatSlug(${JSON.stringify(out.cat)})`, "focusCatHref") } },
      faq: out.faq || undefined,
    };
  }
  if (kind === "page") {
    if (p === "/blog") { restoreMins(); run("renderBlog()", "renderBlog"); return { cls: "blogv", slots: capture(["blogList", "blogCount"]) }; }
    if (p === "/categories") { run("renderChrome()", "renderChrome"); return { cls: "catsv", slots: capture(HOME_SLOTS) }; }
    if (p === "/discovery") { restoreDiscMins(); run("renderDiscovery()", "renderDiscovery"); return { cls: "discv", slots: capture(["discPicks", "discThemes", "discGuides"]) }; }
    if (p === "/directory") { run("renderChips();renderDir()", "renderDir"); return { cls: "dirv", slots: capture(["catChips", "dirGrid"]) }; }
    if (p.startsWith("/page/")) {
      const key = p.slice("/page/".length);
      run(`renderPage(${JSON.stringify(key)})`, "renderPage");
      const slots = capture(["pageBody"]);
      if (key === "coffee" && slots.pageBody) {
        const needle = '<div id="supportLinks" hidden><h3>Chip in directly</h3><p>Two ways to send a one-off thank-you: PayPal, or Buy Me a Coffee if you prefer to chip in the price of a coffee. Both are handled entirely by the provider you choose — Stackpile never sees your card or payment details, and support never unlocks anything.</p></div>';
        if (!slots.pageBody.includes(needle)) throw new Error("coffee supportLinks needle not found in page body");
        slots.pageBody = slots.pageBody.replace(needle, COFFEE_SUPPORT_HTML);
      }
      /* JS-mounted hosts (preset-pipelines mountPage/mountSuites) never
         fill in the fake DOM: splice the real cards via the exported
         StackpilePipelines API, like the coffee serialisation above. */
      if (slots.pageBody && slots.pageBody.includes('<div id="sppPageCards"></div>')) {
        const cards = run(
          "(function(){var api=window.StackpilePipelines;if(!api||!api.PRESETS||!api.cardHtml)return '';" +
          "return '<section class=\"spp-hero\"><span class=\"spp-badge\">1-CLICK PIPELINES</span>" +
          "<h2>Whole workflows. One tap.</h2><p>Pick a pipeline, choose your file, and every step runs itself " +
          "with carry-over and progress. No tool-hopping, no uploads. ' + api.PRESETS.length + ' pipelines, " +
          "free forever, 100% on-device, no sign-up.</p></section>" +
          "<h3>All pipelines</h3><div class=\"spp-cards spp-cards-all\">' + api.PRESETS.map(api.cardHtml).join('') + '</div>';})()",
          "pipelineCards");
        assert(cards && cards.includes("spp-card"), "pipeline cards serialisation empty for " + p);
        slots.pageBody = slots.pageBody.replace('<div id="sppPageCards"></div>',
          '<div id="sppPageCards">' + cards + "</div>");
      }
      if (slots.pageBody && slots.pageBody.includes("data-suite-pipelines=")) {
        slots.pageBody = slots.pageBody.replace(
          /<div data-suite-pipelines="([a-z]+)"><\/div>/g,
          (m, suiteKey) => {
            const cards = run(
              "(function(){var api=window.StackpilePipelines;if(!api||!api.suitePipelines)return '';" +
              "var list=api.suitePipelines(" + JSON.stringify(suiteKey) + ");" +
              "return '<div class=\"spp-cards spp-cards-all\">' + list.map(api.cardHtml).join('') + '</div>';})()",
              "suiteCards");
            assert(cards && cards.includes("spp-card"), "suite cards serialisation empty for " + suiteKey);
            return '<div data-suite-pipelines="' + suiteKey + '">' + cards + "</div>";
          });
      }
      return { cls: "pagev", slots };
    }
    throw new Error("unhandled page route " + p);
  }
  throw new Error("unhandled kind " + kind + " for " + p);
}

/* Shared category rail: identical on every route, shipped once in
   functions/prerender-meta.js instead of copied into every record. */
resetState();
run("renderChrome()", "renderChrome(headCats)");
const headCats = getEl("headCats").innerHTML || "";
assert(headCats.length > 0, "headCats rendered empty — shared rail would ship blank");

/* ------------------------------------------------------------------ */
/* Render every indexable route                                        */
/* ------------------------------------------------------------------ */
/* Shape a raw render into the chunk record { b, s, a? }: text slots
   pre-escaped, slot keys sorted, "a" omitted when empty. Key order is
   fixed so JSON.stringify is the canonical form buildId hashes. */
function finalise(rec) {
  const s = {};
  for (const id of Object.keys(rec.slots).sort()) {
    s[id] = TEXT_SLOTS.has(id) ? escText(rec.slots[id]) : rec.slots[id];
  }
  const out = { b: rec.cls, s };
  if (rec.attrs && Object.keys(rec.attrs).length) out.a = rec.attrs;
  if (rec.faq && rec.faq.length) out.f = rec.faq;
  return out;
}
const bodyBytes = (rec) =>
  Object.values(rec.s).reduce((n, v) => n + bytes(v), 0) +
  (rec.f || []).reduce((n, qa) => n + bytes(qa[0]) + bytes(qa[1]), 0);

const allPaths = Object.keys(routes).sort();
const skipped = []; // { path, reason } — explicit, never silent
const records = new Map(); // path -> finalised record
for (const p of allPaths) {
  if (routes[p].x) { skipped.push({ path: p, reason: "noindex (x:1 in route-meta)" }); continue; }
  try {
    const rec = finalise(renderRoute(p, routes[p]));
    if (!Object.keys(rec.s).length || bodyBytes(rec) === 0) {
      skipped.push({ path: p, reason: "rendered empty (no slot content)" });
      continue;
    }
    records.set(p, rec);
  } catch (e) {
    skipped.push({ path: p, reason: "render error: " + String(e && e.message || e).slice(0, 300) });
  }
}
const renderSkips = skipped.filter((s) => !s.reason.startsWith("noindex"));

/* Determinism / order-independence self-check: re-render every route in
   shuffled order and require byte-identical records. Catches app state
   leaking between routes (the article-mins trap class). */
{
  let seed = 123456789;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const shuffled = [...records.keys()].sort(() => rnd() - 0.5);
  const nondet = [];
  for (const p of shuffled) {
    try {
      if (JSON.stringify(finalise(renderRoute(p, routes[p]))) !== JSON.stringify(records.get(p))) nondet.push(p);
    } catch (e) { nondet.push(p + " (error on 2nd pass: " + e.message + ")"); }
  }
  assert(nondet.length === 0, "nondeterministic records on shuffled re-render: " + nondet.slice(0, 10).join(", ") + (nondet.length > 10 ? " … (" + nondet.length + " total)" : ""));
}

/* ------------------------------------------------------------------ */
/* Assertions on the record set                                        */
/* ------------------------------------------------------------------ */
for (const p of allPaths) {
  assert(records.has(p) || skipped.some((s) => s.path === p), "route neither rendered nor explicitly skipped: " + p);
}
for (const [p, rec] of records) {
  assert(!routes[p].x, "noindex route leaked into records: " + p);
  const bb = bodyBytes(rec);
  const bodyChars = Object.values(rec.s).reduce((n, v) => n + v.length, 0) +
    (rec.f || []).reduce((n, qa) => n + qa[0].length + qa[1].length, 0);
  if (rec.f) {
    assert(Array.isArray(rec.f) && rec.f.length >= 1 && rec.f.length <= 12,
      "faq pair count out of range for " + p);
    for (const qa of rec.f) {
      assert(Array.isArray(qa) && qa.length === 2 &&
        typeof qa[0] === "string" && typeof qa[1] === "string" &&
        qa[0].trim() && qa[1].trim() && qa[0].length <= 300 && qa[1].length <= 2000,
        "invalid faq pair for " + p + ": " + JSON.stringify(qa).slice(0, 120));
      assert(!/\[\[(tool|blog|page):/.test(qa[0] + qa[1]),
        "faq schema pair still carries link syntax for " + p);
    }
  }
  /* Middleware caps total slot HTML including the shared headCats rail,
     in JS string chars; assert bytes too so UTF-8-heavy content cannot
     pass here and fail open per-request. */
  assert(
    bb + bytes(headCats) <= MAX_ROUTE_BODY,
    "route body " + bb + " bytes + headCats " + bytes(headCats) + " exceeds " + MAX_ROUTE_BODY + " cap: " + p
  );
  assert(
    bodyChars + headCats.length <= MAX_ROUTE_BODY,
    "route body " + bodyChars + " chars + headCats " + headCats.length + " exceeds " + MAX_ROUTE_BODY + " cap: " + p
  );
  assert(
    Object.keys(rec.s).length + 1 <= MW_MAX_SLOTS,
    "route has " + Object.keys(rec.s).length + " slots + headCats, exceeds middleware cap " + MW_MAX_SLOTS + ": " + p
  );
  const classes = rec.b.trim() ? rec.b.trim().split(/\s+/) : [];
  for (const cls of classes) {
    assert(MW_BODY_CLASSES.has(cls), "body class \"" + cls + "\" not allowlisted by middleware for " + p);
  }
  for (const id of Object.keys(rec.s)) {
    assert(ALL_SLOTS.includes(id) && id !== "headCats", "unexpected slot id " + id + " in record for " + p);
  }
  const allSlotHtml = Object.values(rec.s).join("");
  assert(!allSlotHtml.includes('<div id="sppPageCards"></div>'),
    "empty sppPageCards host leaked into prerender: " + p);
  assert(!/<div data-suite-pipelines="[a-z]+"><\/div>/.test(allSlotHtml),
    "empty suite pipelines host leaked into prerender: " + p);
  assert(!allSlotHtml.includes("Loading workflow builder"),
    "workflow-builder loading placeholder leaked into prerender: " + p);
  for (const [id, attrs] of Object.entries(rec.a || {})) {
    assert(ALL_SLOTS.includes(id), "unexpected attr slot id " + id + " in record for " + p);
    for (const [name, value] of Object.entries(attrs || {})) {
      assert(
        name === "href" && typeof value === "string" && MW_ATTR_VALUE_RE.test(value),
        "invalid attr " + id + "." + name + "=" + JSON.stringify(value) + " in record for " + p
      );
    }
  }
}

/* ------------------------------------------------------------------ */
/* Chunking                                                            */
/* ------------------------------------------------------------------ */
const canonical = {};
for (const p of [...records.keys()].sort()) canonical[p] = records.get(p);
const buildId = sha256(Buffer.from(JSON.stringify(canonical), "utf8")).slice(0, 12);

const chunkRoutes = new Map(); // filename -> { path: record } (paths inserted sorted)
for (let n = 0; n < CHUNK_COUNT; n++) chunkRoutes.set("chunk-" + n + ".json", {});
chunkRoutes.set("chunk-blog.json", {});
chunkRoutes.set("chunk-home.json", {});
for (const p of Object.keys(canonical)) {
  const file = OWN_CHUNK[p] || "chunk-" + (fnv1a(p) % CHUNK_COUNT) + ".json";
  chunkRoutes.get(file)[p] = canonical[p];
}

const outputs = new Map(); // repo-relative path -> Buffer
const manifestChunks = {};
let totalBytes = 0, totalGzip = 0;
for (const file of [...chunkRoutes.keys()].sort()) {
  const buf = Buffer.from(JSON.stringify({ v: 1, build: buildId, routes: chunkRoutes.get(file) }), "utf8");
  assert(buf.length <= MAX_CHUNK, "chunk " + file + " is " + buf.length + " bytes, exceeds " + MAX_CHUNK + " cap");
  outputs.set(path.join("assets", "prerender", file), buf);
  const gz = zlib.gzipSync(buf, { level: 9 }).length;
  manifestChunks[file] = { sha256: sha256(buf), bytes: buf.length, routes: Object.keys(chunkRoutes.get(file)).length };
  totalBytes += buf.length;
  totalGzip += gz;
}
const manifest = {
  build: buildId,
  chunks: manifestChunks,
  totals: { routes: records.size, bytes: totalBytes, gzipBytes: totalGzip },
};
outputs.set(path.join("assets", "prerender", "manifest.json"), Buffer.from(JSON.stringify(manifest, null, 2) + "\n", "utf8"));
/* Previous builds, read from the meta file being replaced, stay accepted
   by the middleware during the batched chunk push (see header). Keep at
   most 3 previous builds; re-running with unchanged content is stable
   because the current build is filtered out of the previous list. */
const previousBuilds = (() => {
  try {
    const old = JSON.parse(
      fs.readFileSync(path.join(ROOT, "functions", "prerender-meta.js"), "utf8")
        .replace(/^export default /, "").replace(/;\s*$/, "")
    );
    const seen = [];
    for (const b of [old.build, ...(Array.isArray(old.builds) ? old.builds : [])]) {
      if (typeof b === "string" && b && b !== buildId && !seen.includes(b)) seen.push(b);
    }
    return seen.slice(0, 3);
  } catch (e) {
    return [];
  }
})();
outputs.set(
  path.join("functions", "prerender-meta.js"),
  Buffer.from(
    "export default " +
      JSON.stringify({ build: buildId, builds: [buildId, ...previousBuilds], chunks: CHUNK_COUNT, headCats }) +
      ";\n",
    "utf8"
  )
);

/* ------------------------------------------------------------------ */
/* Report, then write (only if every hard assertion passed)            */
/* ------------------------------------------------------------------ */
const byKind = {};
for (const p of records.keys()) byKind[routes[p].k] = (byKind[routes[p].k] || 0) + 1;
const chunkSizes = Object.values(manifestChunks).map((c) => c.bytes).sort((a, b) => a - b);
const hashChunkSizes = Object.entries(manifestChunks)
  .filter(([f]) => /^chunk-\d+\.json$/.test(f)).map(([, c]) => c.bytes).sort((a, b) => a - b);
const median = (a) => (a.length ? a[Math.floor(a.length / 2)] : 0);

console.log("prerender: build " + buildId);
console.log("  app: " + boot.loaded + " scripts loaded, " + boot.skipped.length + " skipped (data:/CDN), " +
  registry.tools + " tools (lazy " + JSON.stringify(lazyStats) + "), " + registry.docs + " tool docs, " + registry.articles + " articles");
console.log("  routes: " + records.size + " rendered of " + allPaths.length + " in route-meta " +
  JSON.stringify(byKind) + "; " + skipped.length + " skipped (" +
  skipped.filter((s) => s.reason.startsWith("noindex")).length + " noindex, " + renderSkips.length + " render/empty)");
console.log("  headCats: " + bytes(headCats) + " bytes (shared, in functions/prerender-meta.js)");
console.log("  chunks: " + chunkSizes.length + " files, min " + chunkSizes[0] + " / median " + median(chunkSizes) +
  " / max " + chunkSizes[chunkSizes.length - 1] + " bytes" +
  " (hash chunks median " + median(hashChunkSizes) + ", max " + hashChunkSizes[hashChunkSizes.length - 1] + ")");
console.log("  totals: " + totalBytes + " bytes raw, " + totalGzip + " gzip (sum of per-chunk gzip-9)");
{
  let faqRoutes = 0, faqPairs = 0;
  for (const rec of records.values()) if (rec.f) { faqRoutes++; faqPairs += rec.f.length; }
  console.log("  faq schema: " + faqRoutes + " routes, " + faqPairs + " authored pairs in chunk f fields; " +
    "max chunk " + chunkSizes[chunkSizes.length - 1] + " of " + MAX_CHUNK + " byte cap");
  assert(faqRoutes > 900,
    "faq schema collapsed to " + faqRoutes + " routes (expected >900 tool+intent routes with " +
    "authored faq>=3): tool docs are not loading in the generator (see DOCS_CHUNK guard above)");
}

if (renderSkips.length) {
  console.log("\n  *** WARNING: " + renderSkips.length + " route(s) SKIPPED and will stay meta-only: ***");
  for (const s of renderSkips) console.log("  ***   " + s.path + " — " + s.reason);
}

if (failures.length) {
  console.error("\nprerender: " + failures.length + " assertion failure(s) — NOTHING WRITTEN:");
  for (const f of failures) console.error("  - " + f);
  process.exit(1);
}

for (const [rel, buf] of outputs) {
  const abs = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, buf);
}
/* Remove stale generated files from an older chunking scheme so they
   are not deployed/pushed forever. Only our own file patterns. */
const prerenderDir = path.join(ROOT, "assets", "prerender");
for (const f of fs.readdirSync(prerenderDir)) {
  if (/^chunk-.*\.json$/.test(f) && !outputs.has(path.join("assets", "prerender", f))) {
    fs.unlinkSync(path.join(prerenderDir, f));
    console.log("  removed stale " + f);
  }
}
console.log("  wrote " + outputs.size + " files (assets/prerender/*, functions/prerender-meta.js)");
