import { test } from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import vm from "node:vm";

/* Language picker -> locale endpoint navigation (Jellykit-style),
   native instant dictionary + Bergamot preserved on landing. */
const app10 = fs.readFileSync("assets/js/app-part-10.js", "utf8");
const app17 = fs.readFileSync("assets/js/app-part-17.js", "utf8");

function extract(src, startNeedle, endNeedle) {
  const a = src.indexOf(startNeedle);
  const b = src.indexOf(endNeedle, a);
  assert.ok(a >= 0 && b > a, startNeedle);
  return src.slice(a, b);
}

const STATIC = ["ar","de","es","fr","id","it","ja","ko","nl","pl","pt","ru","tr","uk","vi","zh"];

test("picker target: every static locale navigates, route/query/hash preserved", () => {
  const code = extract(app10, "var SP_STATIC_LOCALES", "function setLanguage");
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  for (const l of STATIC) {
    assert.equal(sandbox.spLocaleTarget(l, "/", "", ""), `/${l}/`, l);
    assert.equal(sandbox.spLocaleTarget(l, "/tool/pdf-merge", "", ""), `/${l}/tool/pdf-merge`, l);
    assert.equal(sandbox.spLocaleTarget(l, "/de/blog/x", "?a=1", "#frag"), `/${l}/blog/x?a=1#frag`, l);
    assert.equal(sandbox.spLocaleTarget(l, "/categories", "", ""), `/${l}/categories`, l);
    /* Owner-reported route: blog article must prefix immediately. */
    assert.equal(
      sandbox.spLocaleTarget(l, "/blog/pipeline-screenshot-strip-compress-share", "", ""),
      `/${l}/blog/pipeline-screenshot-strip-compress-share`, l);
    assert.equal(
      sandbox.spLocaleTarget(l, "/blog/pipeline-screenshot-strip-compress-share", "", "#how"),
      `/${l}/blog/pipeline-screenshot-strip-compress-share#how`, l);
  }
  assert.equal(sandbox.spLocaleTarget("en", "/ar/tool/pdf-merge", "", ""), "/tool/pdf-merge");
  assert.equal(sandbox.spLocaleTarget("en", "/zh/", "", ""), "/");
  assert.equal(sandbox.spLocaleTarget("de", "/", "", "#/tool/pdf-merge"), "/de/tool/pdf-merge");
  assert.equal(sandbox.spLocaleTarget("ar", "/page/pipelines", "", "#gst"), "/ar/page/pipelines#gst");
  /* In-place-only languages: no static endpoint, so they land on the
     unprefixed route. From a localized page they must leave /xx/,
     otherwise the /xx/ pin snaps the language back on the next load. */
  for (const l of ["hi", "te", "bn", "ta", "ur"]) {
    assert.equal(sandbox.spLocaleTarget(l, "/tool/pdf-merge", "", ""), "/tool/pdf-merge", l);
    assert.equal(sandbox.spLocaleTarget(l, "/es/blog", "", ""), "/blog", l);
    assert.equal(sandbox.spLocaleTarget(l, "/de/blog/x", "?a=1", "#f"), "/blog/x?a=1#f", l);
  }
});

test("setLanguage navigates on explicit pick, boot restore stays in place", () => {
  assert.ok(app10.includes("location.assign(target)"));
  assert.ok(app10.includes('localStorage.setItem("stackpile_lang_v1",code)'));
  const shell = fs.readFileSync("assets/js/shell-batch8.js", "utf8");
  assert.ok(shell.includes("setLanguage(saved,{inPlace:true})"), "restore in place");
  /* Delegated capture handler: picker navigation cannot be lost to
     grid re-renders/overlays; download icons excluded. */
  assert.ok(app10.includes("__SP_LANGNAV_DELEGATED"), "delegated picker handler");
  assert.ok(app10.includes('closest("[data-lang-pick]")'), "delegated pick target");
  assert.ok(app10.includes('closest("[data-lang-dl]")'), "download icon excluded");
  /* Boot self-heal: saved static locale + unprefixed URL (stale
     in-place session) replaces to the locale endpoint. Already-on
     locale paths (pathLang/__SP_LOCALE match) stay in place — no
     replace↔strip reload loop. */
  assert.ok(shell.includes("location.replace(target)"), "boot heal redirect");
  assert.ok(shell.includes("spLocaleTarget(saved,location.pathname"), "boot heal target");
  assert.ok(shell.includes("pathLang===saved||window.__SP_LOCALE===saved"), "skip replace on locale path");
  assert.ok(app17.includes("spPinLocaleFromBoot"), "early CUR_LANG pin before syncRoute");
  const part13 = fs.readFileSync("assets/js/app-part-13.js", "utf8");
  assert.ok(part13.includes('setLanguage("en",{inPlace:true})'), "clear-data in place");
  assert.ok(/onLocaleUrl[\s\S]{0,200}setLanguage\("en"\)/.test(part13), "clear-data leaves /xx/ prefix");
  assert.ok(part13.includes("spLocaleUrl(\"/blog/\"+a.slug)"), "blog cards keep locale href");
  assert.ok(part13.includes("pauseWatch"), "blog render pauses translate observer");
  assert.ok(part13.includes("fail open to English") || /paintEn[\s\S]*pauseWatch/.test(part13),
    "pack miss fail-open pauses translate observer");
  assert.ok(app17.includes("function spLocaleizeAnchors"), "SPA anchor locale rewrite helper");
  const pt = fs.readFileSync("assets/js/page-translate.js", "utf8");
  assert.ok(pt.includes("__SP_LOCALE === next"), "edge locale skips explicit full-page translate");
  assert.ok(pt.includes("function pauseWatch"), "page-translate exposes pauseWatch");
});

test("router writes locale-prefixed URLs, logical routes unprefixed", () => {
  const code = extract(app17, "var SP_LOCALES", "function readRouteRaw");
  const sandbox = {
    window: { __SP_LOCALE: "de" },
    CUR_LANG: "de",
    location: { pathname: "/" },
  };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  assert.equal(sandbox.spLocaleUrl("/"), "/de/");
  assert.equal(sandbox.spLocaleUrl("/tool/pdf-merge"), "/de/tool/pdf-merge");
  assert.equal(sandbox.spLocaleUrl("/search?q=pdf"), "/de/search?q=pdf");
  assert.equal(sandbox.stripLocale("/de/tool/pdf-merge"), "/tool/pdf-merge");
  sandbox.CUR_LANG = "hi"; sandbox.window.__SP_LOCALE = "de";
  assert.equal(sandbox.spLocaleUrl("/tool/pdf-merge"), "/tool/pdf-merge", "hi in-place unprefixed");
  sandbox.CUR_LANG = "en";
  sandbox.location.pathname = "/";
  assert.equal(sandbox.spLocaleUrl("/tool/pdf-merge"), "/tool/pdf-merge", "en unprefixed");
  /* Boot: CUR_LANG still default en, but URL already /ru/... — keep prefix
     so syncRoute does not strip and fight restoreLang's location.replace. */
  sandbox.CUR_LANG = "en";
  sandbox.window.__SP_LOCALE = "ru";
  sandbox.location.pathname = "/ru/blog";
  assert.equal(sandbox.spActiveLocale(), "ru", "pathname wins over default en");
  assert.equal(sandbox.spLocaleUrl("/blog"), "/ru/blog", "boot keeps /ru prefix");
  /* every history write goes through spLocaleUrl */
  const writes = app17.match(/history\.(push|replace)State\([^;]*;/g) || [];
  assert.ok(writes.length >= 8);
  for (const w of writes) assert.ok(w.includes("spLocaleUrl("), w);
  assert.ok(!app10.includes("translateStatus"), "no status pill");
});
