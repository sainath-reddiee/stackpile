"use strict";
/* Lazy CDN libraries (JsBarcode, Tesseract.js, KaTeX). Previously three
   synchronous jsDelivr tags blocked boot on every route. Now they load
   after first paint at idle, or immediately when a tool that needs one is
   hovered/focused/opened. SRI hashes are preserved exactly. Call sites
   already guard with typeof checks and show a plain message if a library
   has not arrived yet. */
(function () {
  var LIBS = {
    jsbarcode: { src: "https://cdn.jsdelivr.net/npm/jsbarcode@3.12.1/dist/JsBarcode.all.min.js", integrity: "sha256-nG0Hm2mnYxkeON6PPWmiUsskE+qPNa8VR4pahwx+36I=" },
    tesseract: { src: "https://cdn.jsdelivr.net/npm/tesseract.js@5.0.5/dist/tesseract.min.js", integrity: "sha384-sZlPHqJ8Pk1GMyFXfg9vOgDjyUZZe7wE2c0NoPg2z1vs2fmI4wOC0O1ONVyr73qa" },
    katex: { src: "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js", integrity: "sha384-7zkQWkzuo3B5mTepMUcHkMB5jZaolc2xDwL6VFqjFALcbeS9Ggm/Yr2r3Dy4lfFg",
      css: "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css", cssIntegrity: "sha384-nB0miv6/jRmo5UMMR1wu3Gz6NLsoTkbqJghGIsx//Rlm+ZU03BU6SQNC66uf4l5+" }
  };
  var pending = Object.create(null);
  window.__cdnLoad = function (name) {
    if (pending[name]) return pending[name];
    var lib = LIBS[name];
    if (!lib) return Promise.reject(new Error("unknown CDN library " + name));
    pending[name] = new Promise(function (res, rej) {
      if (lib.css) {
        var l = document.createElement("link");
        l.rel = "stylesheet"; l.href = lib.css; l.integrity = lib.cssIntegrity; l.crossOrigin = "anonymous";
        document.head.appendChild(l);
      }
      var s = document.createElement("script");
      s.src = lib.src; s.integrity = lib.integrity; s.crossOrigin = "anonymous"; s.async = true;
      s.onload = function () { res(true); };
      s.onerror = function () { delete pending[name]; rej(new Error(name + " could not be downloaded")); };
      document.head.appendChild(s);
    });
    return pending[name];
  };
  /* Tesseract is NOT idle-prefetched: it is a large engine most
     visitors never use, so it loads only on intent — hovering,
     tapping or opening an OCR/scan tool (below). The small
     barcode/maths libraries still warm at idle. */
  function loadAll() {
    Object.keys(LIBS).forEach(function (n) {
      if (n !== "tesseract") window.__cdnLoad(n).catch(function () {});
    });
  }
  function maybeTesseract(id) {
    if (/ocr|scan|handwriting|gst-filing|workflow|auto-redact-pii/.test(id || ""))
      window.__cdnLoad("tesseract").catch(function () {});
  }
  function routeToolId() {
    var m = /\/tool\/([a-z0-9-]+)/.exec(location.pathname || "");
    return m ? m[1] : "";
  }
  /* Immediate load when a relevant tool is about to open. */
  var NEEDS = { "barcode-gen": "jsbarcode", "latex-editor": "katex" };
  document.addEventListener("pointerover", function (e) {
    var a = e.target && e.target.closest && e.target.closest("[data-open-tool],[href^='/tool/']");
    if (!a) return;
    var id = a.getAttribute("data-open-tool") || (a.getAttribute("href") || "").replace("/tool/", "");
    if (NEEDS[id]) window.__cdnLoad(NEEDS[id]).catch(function () {});
    else maybeTesseract(id);
  }, { passive: true });
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest && e.target.closest("[data-open-tool],[href^='/tool/']");
    if (a) maybeTesseract(a.getAttribute("data-open-tool") ||
      (a.getAttribute("href") || "").replace("/tool/", ""));
  }, { passive: true });
  window.addEventListener("popstate", function () { maybeTesseract(routeToolId()); });
  maybeTesseract(routeToolId());
  if (window.requestIdleCallback) requestIdleCallback(loadAll, { timeout: 4000 });
  else setTimeout(loadAll, 2500);
})();
