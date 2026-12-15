// B9 shell + plumbing + intent parity guards.
// Run: node --test tests/shell-b9.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const routeMeta = JSON.parse(
  read("functions/route-meta.js").replace(/^export default /, "").replace(/;\s*$/, "")
);
const routes = routeMeta.routes || routeMeta;

function extractFn(src, name) {
  const i = src.indexOf("function " + name + "(");
  assert.ok(i >= 0, name + " not found");
  let depth = 0, j = src.indexOf("{", i);
  for (let k = j; k < src.length; k++) {
    if (src[k] === "{") depth++;
    else if (src[k] === "}" && --depth === 0) return src.slice(i, k + 1);
  }
  throw new Error("unbalanced " + name);
}

test("titles: formula applied, long titles cut from 461 to <=181", () => {
  const titles = Object.values(routes).map((r) => r.t || "");
  const long = titles.filter((t) => t.length > 60);
  assert.ok(long.length <= 181, "titles >60: " + long.length);
  assert.equal(routes["/blog/pdf-compress"].t, "Compress PDF: how to use it — Stackpile");
  assert.equal(routes["/blog"].t, "Tool Guides & How-Tos — Stackpile");
  assert.ok(!Object.values(routes).some((r) => /: how to use it — Stackpile Blog$/.test(r.t || "")));
  assert.ok(!Object.values(routes).some((r) => / — Stackpile Blog$/.test(r.t || "")));
  // tool titles over 60 drop the suffix instead of truncating the name
  for (const [p, r] of Object.entries(routes))
    if (r.k === "tool" && (r.t || "").length > 60)
      assert.ok(!r.t.endsWith(" — Stackpile"), p + " keeps suffix over 60");
});

test("intent guides: 9 routes, authored dates, FAQ in prerender chunk", () => {
  const slugs = ["cgst-sgst-vs-igst", "compress-image-to-target-size",
    "compress-pdf-under-upload-limit", "gst-invoice-checklist", "pdf-wont-open",
    "redact-pdf-properly", "remove-photo-location-data", "scanned-pdf-to-word",
    "which-pdf-split-tool"];
  const sitemap = read("sitemap-blog.xml");
  for (const s of slugs) {
    const r = routes["/blog/" + s];
    assert.ok(r, "missing route /blog/" + s);
    assert.equal(r.dt, "2026-12-12", s + " published date");
    assert.ok(sitemap.includes("/blog/" + s), s + " in sitemap");
  }
  const src = read("assets/js/articles-intent.js");
  const intent = JSON.parse(src.slice(src.indexOf("var INTENT=") + 11, src.lastIndexOf("];") + 1));
  assert.equal(intent.length, 9);
  const cats = new Set(Object.values(routes).filter((r) => r.k === "category").map((r) => r.n));
  for (const a of intent) {
    assert.equal(a.faq.length, 7, a.slug + " faq depth");
    assert.ok(cats.has(a.cat), a.slug + " cat exists: " + a.cat);
    assert.ok(routes["/tool/" + a.tool], a.slug + " tool exists");
    for (const m of a.body.matchAll(/data-(?:open-tool|article|nav-page)="([a-z0-9-]+)"/g)) {
      const id = m[1];
      assert.ok(routes["/tool/" + id] || routes["/blog/" + id] || routes["/page/" + id] || id === "blog",
        a.slug + " link target resolves: " + id);
    }
  }
});

test("faqRichText allowlist + faqPlainText strip; literal HTML stays literal", () => {
  const src = read("assets/js/app-part-13.js");
  const ctx = vm.createContext({ window: {} });
  vm.runInContext(
    "function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\"/g,'&quot;');}\n" +
    extractFn(src, "faqRichText") + "\n" + extractFn(src, "faqPlainText"), ctx);
  const rich = ctx.faqRichText, plain = ctx.faqPlainText;
  assert.match(rich("See [[tool:pdf-split|Split PDF]] now"),
    /href="\/tool\/pdf-split" data-open-tool="pdf-split">Split PDF<\/a>/);
  assert.match(rich("Read [[blog:pdf-wont-open|the guide]]"),
    /href="\/blog\/pdf-wont-open" data-article="pdf-wont-open">the guide<\/a>/);
  assert.match(rich("See [[page:privacy|Privacy]]"), /data-nav-page="privacy"/);
  // unknown kind / external / attrs never become links
  assert.ok(!rich("[[http:evil|x]]").includes("<a "));
  assert.ok(!/<a[^>]*onclick/.test(rich('[[tool:pdf-split" onclick="x|y]]')));
  // xml-diff style literal markup stays escaped text
  const lit = rich('Type <a href="https://example.com">link</a> exactly');
  assert.ok(!lit.includes('<a href="https://'), lit);
  assert.ok(lit.includes("&lt;a href="), lit);
  assert.equal(plain("See [[tool:pdf-split|Split PDF]]"), "See Split PDF");
  assert.equal(plain("See [[tool:pdf-split]]"), "See pdf-split");
});

test("comparePair normalises legacy bare-slug entries", () => {
  const src = read("assets/js/app-part-13.js");
  const ctx = vm.createContext({ window: {}, articleBySlug: (s) => ({ title: "T:" + s }) });
  vm.runInContext(extractFn(src, "comparePair"), ctx);
  assert.deepEqual([...ctx.comparePair("vs-sejda")], ["T:vs-sejda", "vs-sejda"]);
  assert.deepEqual([...ctx.comparePair(["Label", "vs-sejda"])], ["Label", "vs-sejda"]);
});

test("parseRouteQuery: mode + s.* accepted, junk rejected", () => {
  const src = read("assets/js/app-part-10.js");
  const ctx = vm.createContext({ window: {}, URLSearchParams, TAG_LABELS: {} });
  vm.runInContext(extractFn(src, "parseRouteQuery"), ctx);
  const q = ctx.parseRouteQuery("mode=ranges&s.quality=80&s.bad%20key=x&evil=1&mode2=y");
  assert.equal(q.toolState.mode, "ranges");
  assert.equal(q.toolState["s.quality"], "80");
  assert.ok(!("s.bad key" in q.toolState));
  assert.ok(!("evil" in q.toolState));
  const long = ctx.parseRouteQuery("mode=" + "a".repeat(61) + "&s.x=" + "b".repeat(201));
  assert.ok(!("mode" in long.toolState), "overlong mode rejected");
  assert.equal(long.toolState["s.x"].length, 200, "s.* value capped");
});

test("generator order: business blog excerpts use deep docs, not thin shadow", () => {
  // Thin more-7 gst-invoice lead vs deep business-design lead: route
  // description must come from the index-order winner.
  const d = routes["/blog/gst-invoice"].d;
  assert.ok(d.length > 80, "deep excerpt expected, got: " + d);
  assert.equal(routes["/blog/gst-invoice"].t, "GST Invoice Generator: how to use it — Stackpile");
});

test("validate-docs --all: 0 errors, known shadows are warnings", () => {
  const out = execFileSync("node", ["scripts/validate-docs.js", "--all"],
    { cwd: ROOT, encoding: "utf8" });
  assert.match(out, /0 errors/);
  assert.match(out, /16 known shadowed|known shadowed duplicate/);
  assert.ok(!/NEW duplicate/.test(out));
});

test("prerender chunks: cap respected, f pairs valid, intent faq=7", () => {
  const dir = path.join(ROOT, "assets/prerender");
  let faqRoutes = 0, intentFaq = null;
  for (const f of fs.readdirSync(dir).filter((x) => x.startsWith("chunk-"))) {
    const buf = fs.readFileSync(path.join(dir, f));
    assert.ok(buf.length <= 655360, f + " over chunk cap: " + buf.length);
    const chunk = JSON.parse(buf);
    for (const [p, rec] of Object.entries(chunk.routes)) {
      if (!rec.f) continue;
      faqRoutes++;
      assert.ok(rec.f.length >= 1 && rec.f.length <= 12, p);
      for (const [q, a] of rec.f) {
        assert.ok(q.trim() && a.trim() && q.length <= 300 && a.length <= 2000, p);
        assert.ok(!/\[\[(tool|blog|page):/.test(q + a), p + " schema carries link syntax");
        assert.ok(!/Basics for this kind of tool/.test(q), p + " basics contamination");
      }
      if (p === "/blog/pdf-wont-open") intentFaq = rec.f;
    }
  }
  assert.ok(faqRoutes >= 900, "faq routes: " + faqRoutes);
  assert.equal(intentFaq && intentFaq.length, 7);
});

test("middleware: FAQPage from chunk f, invalid f fails open", async () => {
  const mw = await import(path.join(ROOT, "functions/_middleware.js"));
  const T = mw.__prerenderTest;
  const ok = T.validEntry({ b: "focus", s: { howTo: "<p>x</p>" }, f: [["Q?", "A."]] });
  assert.deepEqual(ok.faq, [["Q?", "A."]]);
  assert.equal(T.validEntry({ b: "focus", s: { howTo: "x" }, f: [["Q?", ""]] }), null);
  assert.equal(T.validEntry({ b: "focus", s: { howTo: "x" }, f: "nope" }), null);
  assert.equal(T.validEntry({ b: "focus", s: { howTo: "x" }, f: [["q".repeat(301), "a"]] }), null);
  const html = '<html><head><title>t</title><meta name="description" content="d" />' +
    '<script type="application/ld+json">{}</script></head><body></body></html>';
  const m = routes["/tool/pdf-compress"];
  const out = T.rewritePage(html, "/tool/pdf-compress", m, [["Is it free?", "Yes."]]);
  assert.ok(out.includes('"FAQPage"') && out.includes("Is it free?"), "FAQPage injected");
  const bare = T.rewritePage(html, "/tool/pdf-compress", m, null);
  assert.ok(!bare.includes('"FAQPage"'), "no chunk, no FAQ schema");
});

test("shell-b9: badges/groups/share/filter/prompt present, capture is non-text only", () => {
  const src = read("assets/js/shell-b9.js");
  for (const marker of ["sp-badge", "Your tools", "Files & documents", "Data & code",
    "spShareBtn", "Copy link", "spLibFilter", "sp-rf-prompt", "spApplyToolState",
    "stackpile_rail_groups_v1", "aria-expanded"])
    assert.ok(src.includes(marker), "missing " + marker);
  // capture allowlist: safe input types only, never text/password/file
  assert.match(src, /SAFE_INPUT=\{number:1,range:1,color:1,date:1,time:1,month:1,week:1,checkbox:1,radio:1\}/);
  assert.ok(!/SAFE_INPUT=\{[^}]*text/.test(src));
  const index = read("index.html");
  assert.ok(!index.includes("articles-intent.js"), "intent articles lazy-loaded, not boot");
  assert.ok(index.indexOf("shell-b9.js") > index.indexOf("shell-batch8.js"));
  assert.ok(index.indexOf("shell-b9.js") < index.indexOf("pwa.js"));
});

test("i18n honesty copy + sponsors hold unchanged", () => {
  const all = ["assets/js/app-part-02.js", "assets/js/app-part-10.js", "index.html"]
    .map((p) => { try { return read(p); } catch { return ""; } }).join("\n");
  assert.ok(!/fully translated|every tool.*translated/i.test(all));
  const svc = read("functions/_lib/sponsors/service.js");
  assert.match(svc, /checkoutEnabled: config\.enabled/);
});

test("middleware onRequest: tool route gets FAQPage + prerendered body", async () => {
  const mw = await import(path.join(ROOT, "functions/_middleware.js"));
  mw.__prerenderTest.reset();
  const index = read("index.html");
  const chunkFile = mw.__prerenderTest.chunkFileForPath("/tool/pdf-compress");
  const assets = {
    fetch: async (url) => {
      const p = new URL(url.url || url).pathname;
      const file = path.join(ROOT, p.replace(/^\//, ""));
      if (fs.existsSync(file)) return new Response(fs.readFileSync(file), { status: 200 });
      return new Response("nf", { status: 404 });
    },
  };
  const ctx = {
    request: new Request("https://stackpile.dev/tool/pdf-compress"),
    env: { ASSETS: assets },
    next: async () => new Response(index, { status: 200, headers: { "content-type": "text/html" } }),
  };
  const res = await mw.onRequest(ctx);
  const html = await res.text();
  assert.equal(res.status, 200);
  assert.ok(html.includes('"FAQPage"'), "FAQPage in served head");
  assert.ok(html.includes("Compress PDF"), "tool content served");
  const ld = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1];
  const graph = JSON.parse(ld)["@graph"];
  const faq = graph.find((n) => n["@type"] === "FAQPage");
  assert.ok(faq && faq.mainEntity.length >= 5, "authored FAQ pairs in schema");
  for (const q of faq.mainEntity) {
    assert.ok(!/\[\[/.test(q.acceptedAnswer.text), "no link syntax in schema answer");
    assert.ok(html.includes(q.name.replace(/&/g, "&amp;")), "schema question visible: " + q.name);
  }
  // intent article route
  mw.__prerenderTest.reset();
  const ctx2 = { ...ctx, request: new Request("https://stackpile.dev/blog/pdf-wont-open") };
  const res2 = await mw.onRequest(ctx2);
  const html2 = await res2.text();
  assert.ok(html2.includes('"FAQPage"'), "intent FAQPage");
  assert.ok(html2.includes("2026-12-12"), "intent published date in head");
  // unknown route stays 404, audit stays noindex
  const ctx3 = { ...ctx, request: new Request("https://stackpile.dev/nope-not-real") };
  assert.equal((await mw.onRequest(ctx3)).status, 404);
});
