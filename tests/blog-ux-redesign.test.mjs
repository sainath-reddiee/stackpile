// Blog UX redesign regression suite (Open Canvas + Sticky Rail + /blog index)
// Run: node --test tests/blog-ux-redesign.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { onRequest } from "../functions/_middleware.js";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const shell = read("index.html");
const shellCss = read("assets/css/shell.css");
const toolDocsCss = read("assets/css/tool-docs.css");
const app13 = read("assets/js/app-part-13.js");

const env = {
  ASSETS: {
    fetch: async (req) => {
      const p = new URL(req.url).pathname;
      const f = path.join(ROOT, p);
      return fs.existsSync(f)
        ? new Response(fs.readFileSync(f), { status: 200 })
        : new Response("nf", { status: 404 });
    },
  },
};

async function fetchRoute(u) {
  const res = await onRequest({
    request: new Request("https://stackpile.dev" + u, { headers: { accept: "text/html" } }),
    env,
    next: async () => new Response(shell, { status: 200, headers: { "content-type": "text/html" } }),
  });
  return { status: res.status, html: await res.text() };
}

test("pageView places #pageBack pill in top bar above #pageShell and includes #artRail", () => {
  const pv = shell.slice(shell.indexOf('id="pageView"'), shell.indexOf("</section>", shell.indexOf('id="pageView"')));
  const topAt = pv.indexOf('id="pageTopbar"');
  const backAt = pv.indexOf('id="pageBack"');
  const bodyAt = pv.indexOf('id="pageBody"');
  const railAt = pv.indexOf('id="artRail"');
  assert.ok(topAt > 0 && backAt > topAt && backAt < bodyAt, "#pageBack sits in #pageTopbar above #pageBody");
  assert.ok(railAt > bodyAt, "#artRail sits alongside #pageBody inside #pageShell");
  assert.match(pv, /class="act2 view-back" id="pageBack"/, "#pageBack uses consistent .act2.view-back pill style");
});

test("Open Canvas + Sticky Rail CSS rules and CTA button non-underline guard", () => {
  assert.match(shellCss, /#pageView:has\(\.art-body\)>#pageShell\{background:transparent;border:0/, "open canvas strips outer panel box on articles");
  assert.match(shellCss, /grid-template-columns:minmax\(0,740px\) 270px/, "desktop 2-col open canvas + sticky rail");
  assert.match(shellCss, /@media \(max-width:720px\)[\s\S]*\.blog-chips\{flex-wrap:nowrap;overflow-x:auto/, "mobile horizontal swipe chips on /blog");
  assert.match(toolDocsCss, /\.art-body a:not\(\.act\):not\(\.act2\):not\(\.spp-btn\)/, "prose link underline excludes .act CTA buttons");
  assert.match(toolDocsCss, /\.art-related ul\{[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/, "2-column related guides grid");
});

test("app-part-13 wires syncArticleChrome, resetPageChrome, TOC scroll, and BLOG_CAT filter", () => {
  assert.ok(app13.includes("function syncArticleChrome("), "syncArticleChrome defined");
  assert.ok(app13.includes("function resetPageChrome("), "resetPageChrome defined");
  assert.ok(app13.includes('var BLOG_FILTER="",BLOG_CAT="";'), "BLOG_CAT state defined");
  assert.ok(app13.includes("data-blog-cat"), "category filter chips wired in renderBlog");
  assert.ok(app13.includes("data-art-jump"), "sticky rail TOC jump links wired");
});

test("edge SSR splices English blog article, localized blog article, /blog index, and /page/pipelines cleanly", async () => {
  const rArt = await fetchRoute("/blog/pipeline-email-list-validate-dedupe-clean");
  assert.equal(rArt.status, 200);
  assert.ok(rArt.html.includes('class="pagev"'), "article body class pagev");
  assert.ok(rArt.html.includes('id="pageTopbar"'), "article topbar rendered");
  assert.ok(rArt.html.includes("Clean an Email List: Validate, Flag Role Addresses, Dedupe"), "article H1 spliced");

  const rEs = await fetchRoute("/es/blog/pipeline-email-list-validate-dedupe-clean");
  assert.equal(rEs.status, 200);
  assert.ok(rEs.html.includes('class="pagev"'), "es article body class pagev");
  assert.ok(rEs.html.includes('class="art-body"'), "es article art-body spliced");

  const rBlog = await fetchRoute("/blog");
  assert.equal(rBlog.status, 200);
  assert.ok(rBlog.html.includes('class="blogv"'), "blog index class blogv");
  assert.ok(rBlog.html.includes("<h1>Blog</h1>"), "blog index H1 preserved");
  assert.ok(rBlog.html.includes('class="blog-grid"'), "blogList spliced");

  const rPipe = await fetchRoute("/page/pipelines");
  assert.equal(rPipe.status, 200);
  assert.ok(rPipe.html.includes('class="pagev"'), "pipelines pagev");
  assert.ok(rPipe.html.includes("1-Click Pipelines"), "pipelines body spliced");
});
