/* Existing-features audit fixes (owner approved 15 Dec 2026):
   search tokenizer + translated index, sponsor copy/counts, middleware
   crawler strip + /page/advertise redirect, blog excerpt normalisation,
   cheat-sheet tool-id links, SQL widget+Run wording.
   Run: node tests/existing-features-2026-12-15.test.mjs */
import assert from "node:assert";
import fs from "node:fs";
let passed = 0;
async function t(name, fn) { await fn(); passed++; console.log("ok -", name); }
const read = (p) => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");

await t("search: Hindi/Telugu/Spanish queries match translated names", () => {
  globalThis.window = globalThis;
  globalThis.TOOLS = [
    { id: "pdf-merge", name: "Merge PDF", cat: "PDF", desc: "Combine PDFs" },
    { id: "password", name: "Password Generator", cat: "Security", desc: "Generate passwords" },
    { id: "image-compress", name: "Image Compressor", cat: "Images", desc: "Compress images" },
    { id: "qr-code", name: "QR Code Generator", cat: "Utilities", desc: "Make QR codes" },
  ];
  const NAMES = {
    hi: { "pdf-merge": "PDF मर्ज करें", password: "पासवर्ड जनरेटर" },
    te: { "pdf-merge": "PDF విలీనం", password: "పాస్‌వర్డ్ జనరేటర్" },
    es: { "image-compress": "Compresor de imágenes", password: "Generador de contraseñas", "qr-code": "Generador de códigos QR" },
  };
  globalThis.CUR_LANG = "hi";
  globalThis.tName = (tool) => (NAMES[globalThis.CUR_LANG] || {})[tool.id] || tool.name;
  globalThis.tDesc = (tool) => tool.desc;
  globalThis.tCat = (c) => c;
  eval(read("assets/js/search-engine.js"));
  const top = (q) => (globalThis.SmartSearch.search(q)[0] || {}).tool?.id;
  assert.equal(top("मर्ज"), "pdf-merge");
  assert.equal(top("पासवर्ड"), "password");
  globalThis.CUR_LANG = "te";
  assert.equal(top("విలీనం"), "pdf-merge", "language switch rebuilds index");
  assert.equal(top("పాస్‌వర్డ్"), "password");
  globalThis.CUR_LANG = "es";
  assert.equal(top("imágenes"), "image-compress");
  assert.equal(top("imagenes"), "image-compress", "accent-folded query");
  assert.equal(top("contraseñas"), "password");
  assert.equal(top("códigos"), "qr-code");
  globalThis.CUR_LANG = "en";
  assert.equal(top("merge pdf"), "pdf-merge", "English regression");
});

await t("sponsor copy: Dodo checkout + email fallback, counts current", () => {
  const index = read("index.html");
  const app13 = read("assets/js/app-part-13.js");
  const sponsors = read("assets/js/sponsors.js");
  const service = read("functions/_lib/sponsors/service.js");
  assert(!index.includes("sponsor booking is on hold"), "home FAQ no longer says on hold");
  /* Checkout is Dodo hosted checkout with manual approval; email is
     the fallback when checkout is off/unreachable, never the only path
     claimed while checkout copy exists. */
  assert(index.includes("Sponsor slots can be booked online via Dodo hosted checkout"),
    "home FAQ names Dodo checkout");
  assert(!index.includes("booking is by email enquiry"), "email-only booking copy retired");
  assert(!index.includes("seven interface languages"), "language FAQ updated");
  assert(index.includes("22 interface languages"));
  assert(!app13.includes("1,137 free on-device tools"), "old sponsor tool count gone");
  assert(!app13.includes("1,142 free on-device tools"), "previous sponsor tool count gone");
  assert(app13.includes("1,186 free on-device tools"), "sponsor tool count current");
  assert(!app13.includes("Book with the form below"), "no stale form copy");
  assert(sponsors.includes('"Book by email — pre-filled"'), "email fallback button present");
  assert(sponsors.includes("Online checkout not open yet"), "checkout-off state copy");
  assert(sponsors.includes("plus any tax Dodo adds at checkout"), "Dodo tax disclosure");
  /* Hold copy renders only when checkout is enabled: the field is
     created with email-mode copy and refresh swaps by state. */
  assert(!sponsors.includes('field("Start date","spBkStart","date",{required:""},"Booking holds'),
    "45-minute hold not claimed at field creation (email mode default)");
  assert(sponsors.includes("Nothing is held while online checkout is off"),
    "email-mode start-date hint");
  assert(/bk\.f\.start\.hint\.textContent=state\.checkoutEnabled\s*\?"Booking holds your dates for 45 minutes/.test(sponsors),
    "hold copy gated on checkoutEnabled");
  assert(service.includes('reason: "checkout_disabled", datesFree'),
    "availability never claims bookable while checkout disabled");
  assert(index.includes("<noscript>") && index.includes("hello@stackpile.dev"),
    "noscript sponsor email fallback");
  assert(!app13.includes('href="#" data-fb='), "no dead mail fallback links");
});

await t("middleware: advertise redirect + boilerplate strip wiring", async () => {
  const mw = read("functions/_middleware.js");
  assert(mw.includes('path === "/page/advertise"'), "advertise alias");
  assert(mw.includes('"/page/sponsors"'), "advertise target");
  assert(mw.includes('"homeFaq"') && mw.includes('"pileDeck"'), "strip list");
  const mod = await import("../functions/_middleware.js");
  const shell = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const entry = {
    bodyClass: "pagev",
    slots: [["pageBody", "<p>REAL ROUTE CONTENT</p>", null]],
  };
  const out = mod.__prerenderTest.injectBody(shell, entry);
  assert(out && out.includes("REAL ROUTE CONTENT"), "injection succeeds");
  assert(!out.includes('id="homeFaq"'), "home FAQ stripped off-home");
  assert(out.length < shell.length, "boilerplate removed, not added");
});

await t("blog/cheat/SQL copy fixes wired", () => {
  const app13 = read("assets/js/app-part-13.js");
  const app02 = read("assets/js/app-02.js");
  const td = read("assets/js/tool-docs.js");
  assert(app13.includes("artNormalizeExcerpt"), "excerpt normalisation");
  assert(app13.includes("artDecodeEntities"), "entity decode");
  assert(app13.includes("seenTitle"), "exact-duplicate title dedupe in list");
  assert(td.includes("var linked=null") && td.includes("tName(linked)"), "cheat tool-id link resolution");
  assert(app13.includes("Widget panel + explicit Run"), "SQL widget+Run wording");
  assert(!app02.includes("it starts with <span"), "with-with typo template fixed");
  assert(app02.includes("its first line is <span"));
});

console.log(passed + " passed");
