/* Whole-page translation on top of the interface dictionaries.

   The dictionaries (I18N, CAT_I18N, TOOL_I18N) translate menus, headings,
   categories and tool names. Everything else on a page (tool descriptions,
   guides, FAQ, blog, sponsors copy) is English. When a non-English language
   is chosen, this layer translates that remaining text on the visitor's own
   device with the browser's built-in Translator API (Chrome / Edge). No text
   is sent to a Stackpile server and no third-party script is loaded; the
   browser may download a small language pack the first time.

   Browsers without the API keep the dictionary translations and show a short
   note. Never translated: tool inputs and outputs, code, form fields, anything
   marked translate="no" or .notranslate. Original English is kept on each
   node and restored when the language changes back. */
(function () {
  "use strict";
  if (window.StackpilePT) return;

  var SKIP = 'script,style,noscript,svg,canvas,textarea,input,select,pre,code,kbd,samp,' +
    '[translate="no"],.notranslate,[contenteditable=""],[contenteditable="true"],' +
    '#toolOutput,#toolInput,#fileResult,#spResult,#spImgResult,#spPreview,#ptStatus,.cm-editor,.monaco-editor';
  var ATTRS = ["placeholder", "title", "aria-label"];
  var CACHE_PREFIX = "stackpile_pt_v1_";
  var CACHE_MAX = 400000; /* characters kept per language in localStorage */
  var CONCURRENCY = 4, CHUNK = 24;

  var S = {
    lang: "en", token: 0, translators: {}, info: new Map(), touched: [], attrTouched: [],
    cache: {}, cacheLang: "", mo: null, pending: new Set(), timer: 0, saveTimer: 0,
    noted: {}
  };

  function isEn(l) { return !l || l === "en"; }
  function timeout(p, ms, v) {
    return Promise.race([p, new Promise(function (r) { setTimeout(function () { r(v); }, ms); })]);
  }

  /* ---------- status pill ---------- */
  var pill = null, pillTimer = 0;
  function status(msg, ms) {
    try {
      if (!pill) {
        var st = document.createElement("style");
        st.textContent = "#ptStatus{position:fixed;left:14px;bottom:14px;z-index:9999;max-width:min(92vw,420px);" +
          "padding:9px 14px;border:2px solid var(--ink,#241a10);border-radius:12px;background:var(--panel,#fffdf7);" +
          "color:var(--ink,#241a10);font:600 .84rem/1.35 system-ui,sans-serif;box-shadow:3px 3px 0 rgba(38,25,14,.2)}" +
          "#ptStatus[hidden]{display:none}";
        document.head.appendChild(st);
        pill = document.createElement("div");
        pill.id = "ptStatus"; pill.setAttribute("role", "status"); pill.setAttribute("translate", "no");
        pill.hidden = true; document.body.appendChild(pill);
      }
      clearTimeout(pillTimer);
      if (!msg) { pill.hidden = true; return; }
      pill.textContent = msg; pill.hidden = false;
      if (ms) pillTimer = setTimeout(function () { pill.hidden = true; }, ms);
    } catch (e) {}
  }

  /* ---------- translator ---------- */
  function getTranslator(lang) {
    if (S.translators[lang] !== undefined) return Promise.resolve(S.translators[lang]);
    var test = window.__PT_TEST_TRANSLATE;
    if (typeof test === "function") {
      return Promise.resolve(S.translators[lang] = { translate: function (t) { return Promise.resolve(test(t, lang)); } });
    }
    if (typeof window.Translator === "undefined" || typeof Translator.create !== "function") {
      return Promise.resolve(S.translators[lang] = null);
    }
    var opts = { sourceLanguage: "en", targetLanguage: lang };
    return timeout(Translator.availability(opts).catch(function () { return "unavailable"; }), 5000, "unavailable")
      .then(function (av) {
        if (av === "unavailable") return (S.translators[lang] = null);
        var needDownload = av !== "available";
        if (needDownload) status("Downloading the " + lang.toUpperCase() + " language pack for your browser…");
        var o = { sourceLanguage: "en", targetLanguage: lang };
        if (needDownload) {
          o.monitor = function (m) {
            m.addEventListener("downloadprogress", function (e) {
              status("Downloading the " + lang.toUpperCase() + " language pack… " + Math.round((e.loaded || 0) * 100) + "%");
            });
          };
        }
        return timeout(Translator.create(o).catch(function () { return null; }), needDownload ? 180000 : 10000, null)
          .then(function (t) { return (S.translators[lang] = t || null); });
      }, function () { return (S.translators[lang] = null); });
  }

  /* ---------- cache ---------- */
  function loadCache(lang) {
    if (S.cacheLang === lang) return;
    S.cacheLang = lang; S.cache = {};
    try { S.cache = JSON.parse(localStorage.getItem(CACHE_PREFIX + lang) || "{}") || {}; } catch (e) { S.cache = {}; }
  }
  function saveCacheSoon() {
    clearTimeout(S.saveTimer);
    S.saveTimer = setTimeout(function () {
      try {
        var keys = Object.keys(S.cache), size = 0, out = {};
        for (var i = keys.length - 1; i >= 0; i--) { /* newest entries win */
          size += keys[i].length + S.cache[keys[i]].length;
          if (size > CACHE_MAX) break;
          out[keys[i]] = S.cache[keys[i]];
        }
        localStorage.setItem(CACHE_PREFIX + S.cacheLang, JSON.stringify(out));
      } catch (e) {}
    }, 1500);
  }

  /* ---------- what counts as translatable ---------- */
  function knownTexts(lang) {
    var set = new Set();
    try { var d = I18N[lang]; if (d) Object.keys(d).forEach(function (k) { set.add(String(d[k]).trim()); }); } catch (e) {}
    try { var c = CAT_I18N[lang]; if (c) Object.keys(c).forEach(function (k) { c[k].forEach(function (v) { set.add(String(v).trim()); }); }); } catch (e) {}
    try { var t = TOOL_I18N[lang]; if (t) Object.keys(t).forEach(function (k) { t[k].forEach(function (v) { if (v) set.add(String(v).trim()); }); }); } catch (e) {}
    return set;
  }
  function wanted(text) {
    if (!/[A-Za-z]{2}/.test(text)) return false;              /* needs real English words */
    if (/^(https?:\/\/|www\.)\S+$/i.test(text)) return false;   /* bare URLs */
    if (/^[\w.+-]+@[\w.-]+\.\w+$/.test(text)) return false;    /* emails */
    if (/^[\w./\\:-]+\.[a-z0-9]{1,5}$/i.test(text)) return false; /* file names */
    return text.length < 2400;
  }

  function collect(root, known) {
    var items = [];
    if (!root) return items;
    var base = root.nodeType === 3 ? root.parentNode : root;
    if (!base || (base.closest && base.closest(SKIP))) return items;
    var vh = window.innerHeight || 800;
    function addText(n) {
      var raw = n.nodeValue; if (!raw) return;
      var text = raw.trim(); if (!text) return;
      var inf = S.info.get(n);
      if (inf && raw === inf.tr) return;                        /* already translated by us */
      var p = n.parentElement; if (!p || p.closest(SKIP)) return;
      var key = p.getAttribute("data-i18n") || p.getAttribute("data-i18n-html");
      if (key) { try { if (I18N[S.lang] && I18N[S.lang][key]) return; } catch (e) {} }
      if (known.has(text) || !wanted(text)) return;
      var top = 0; try { top = p.getBoundingClientRect().top; } catch (e) {}
      items.push({ kind: "t", node: n, text: text, lead: raw.slice(0, raw.indexOf(text)), trail: raw.slice(raw.indexOf(text) + text.length), d: Math.abs(top - vh / 2) });
    }
    if (root.nodeType === 3) { addText(root); }
    else {
      var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode: function (n) { var p = n.parentElement; return (p && p.closest(SKIP)) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; }
      });
      var n; while ((n = w.nextNode())) addText(n);
      var els = root.querySelectorAll ? root.querySelectorAll("[placeholder],[title],[aria-label]") : [];
      for (var i = 0; i < els.length; i++) {
        var el = els[i]; if (el.closest(SKIP) && !/^(INPUT|TEXTAREA)$/.test(el.tagName)) continue;
        if (el.closest("#ptStatus,#toolOutput,#toolInput")) continue;
        ATTRS.forEach(function (a) {
          var v = el.getAttribute(a); if (!v) return;
          var t = v.trim();
          if (el.__ptAttr && el.__ptAttr[a] && el.__ptAttr[a].tr === v) return;
          if (known.has(t) || !wanted(t)) return;
          items.push({ kind: "a", el: el, attr: a, text: t, d: 99999 });
        });
      }
    }
    return items;
  }

  /* ---------- translate ---------- */
  function runBatch(items, translator, token, lang, onProgress) {
    var uniq = [], seen = {};
    items.forEach(function (it) { if (!seen[it.text]) { seen[it.text] = 1; uniq.push(it.text); } });
    uniq.sort(function (a, b) {
      var da = 1e9, db = 1e9;
      for (var i = 0; i < items.length; i++) { if (items[i].text === a) da = Math.min(da, items[i].d); if (items[i].text === b) db = Math.min(db, items[i].d); }
      return da - db;
    });
    var byText = {};
    items.forEach(function (it) { (byText[it.text] = byText[it.text] || []).push(it); });
    var idx = 0, done = 0;
    function apply(text, tr) {
      (byText[text] || []).forEach(function (it) {
        if (it.kind === "t") {
          if (!it.node.isConnected || it.node.nodeValue.trim() !== text) return;
          if (!S.info.has(it.node)) S.touched.push(it.node);
          S.info.set(it.node, { orig: it.node.nodeValue, tr: it.lead + tr + it.trail });
          it.node.nodeValue = it.lead + tr + it.trail;
        } else {
          if (!it.el.isConnected || it.el.getAttribute(it.attr) !== it.text && it.el.getAttribute(it.attr).trim() !== text) return;
          it.el.__ptAttr = it.el.__ptAttr || {};
          if (!it.el.__ptAttr[it.attr]) { it.el.__ptAttr[it.attr] = { orig: it.el.getAttribute(it.attr), tr: tr }; S.attrTouched.push({ el: it.el, attr: it.attr }); }
          else it.el.__ptAttr[it.attr].tr = tr;
          it.el.setAttribute(it.attr, tr);
        }
      });
    }
    function worker() {
      if (token !== S.token) return Promise.resolve();
      var chunk = uniq.slice(idx, idx + CHUNK); idx += CHUNK;
      if (!chunk.length) return Promise.resolve();
      return Promise.all(chunk.map(function (text) {
        if (S.cache[text]) { apply(text, S.cache[text]); done++; return null; }
        return Promise.resolve().then(function () { return translator.translate(text); }).then(function (tr) {
          if (token !== S.token) return;
          tr = String(tr || "").trim();
          if (tr) { S.cache[text] = tr; apply(text, tr); saveCacheSoon(); }
        }, function () {}).then(function () { done++; });
      })).then(function () { if (onProgress) onProgress(done, uniq.length); return worker(); });
    }
    var ws = []; for (var i = 0; i < CONCURRENCY; i++) ws.push(worker());
    return Promise.all(ws);
  }

  function translateRoots(roots) {
    var lang = S.lang, token = S.token;
    if (isEn(lang)) return Promise.resolve();
    return getTranslator(lang).then(function (tr) {
      if (token !== S.token) return;
      if (!tr) { unsupported(lang); return; }
      loadCache(lang);
      var known = knownTexts(lang), items = [];
      roots.forEach(function (r) { items = items.concat(collect(r, known)); });
      if (!items.length) { status(""); return; }
      var big = items.length > 40;
      if (big) status("Translating this page on your device…");
      return runBatch(items, tr, token, lang, function (d, n) {
        if (big && token === S.token && d < n) status("Translating this page on your device… " + Math.round(d / n * 100) + "%");
      }).then(function () {
        if (token !== S.token) return;
        if (big) { status("Page translated on your device.", 2500); } else status("");
      });
    });
  }

  function unsupported(lang) {
    if (S.noted[lang]) return;
    S.noted[lang] = 1;
    status("Menus, categories and tool names are in your language. Translating the rest of each page needs the built-in translator in desktop Chrome or Edge, so some text stays English here.", 9000);
  }

  /* ---------- keep up with SPA changes ---------- */
  function observe() {
    if (S.mo || typeof MutationObserver === "undefined") return;
    S.mo = new MutationObserver(function (muts) {
      if (isEn(S.lang)) return;
      var add = false;
      muts.forEach(function (m) {
        if (m.target && m.target.closest && m.target.closest("#ptStatus")) return;
        if (m.type === "childList") {
          m.addedNodes.forEach(function (n) { if (n.nodeType === 1 || n.nodeType === 3) { S.pending.add(n); add = true; } });
        } else if (m.type === "characterData") {
          var inf = S.info.get(m.target);
          if (!inf || m.target.nodeValue !== inf.tr) { S.pending.add(m.target); add = true; }
        }
      });
      if (!add) return;
      clearTimeout(S.timer);
      S.timer = setTimeout(function () {
        var roots = Array.from(S.pending); S.pending.clear();
        roots = roots.filter(function (r) { return r.isConnected; });
        if (roots.length) translateRoots(roots);
      }, 300);
    });
    S.mo.observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  function unobserve() { if (S.mo) { S.mo.disconnect(); S.mo = null; } S.pending.clear(); clearTimeout(S.timer); }

  /* ---------- public ---------- */
  function restore() {
    S.token++;
    if (S.mo) S.mo.disconnect();
    S.touched.forEach(function (n) {
      var inf = S.info.get(n);
      if (inf && n.isConnected && n.nodeValue === inf.tr) n.nodeValue = inf.orig;
    });
    S.attrTouched.forEach(function (a) {
      var rec = a.el.__ptAttr && a.el.__ptAttr[a.attr];
      if (rec && a.el.getAttribute(a.attr) === rec.tr) a.el.setAttribute(a.attr, rec.orig);
      if (a.el.__ptAttr) delete a.el.__ptAttr[a.attr];
    });
    S.touched = []; S.attrTouched = []; S.info = new Map();
    status("");
  }
  function applyLanguage(lang) {
    restore();
    S.lang = lang || "en";
    if (isEn(S.lang)) { unobserve(); return Promise.resolve(); }
    S.mo = null; observe();
    return translateRoots([document.body]);
  }

  window.StackpilePT = { apply: applyLanguage, restore: restore, _state: S };

  /* Run after every interface-language change. applyLang is a global function
     declaration in app-02.js, so reassigning the property is picked up by callers. */
  if (typeof window.applyLang === "function") {
    var orig = window.applyLang;
    window.applyLang = function (code) {
      restore();
      var r = orig.apply(this, arguments);
      var lang = (typeof CUR_LANG !== "undefined" && CUR_LANG) || code || "en";
      setTimeout(function () { applyLanguage(lang); }, 0);
      return r;
    };
  }
  if (typeof CUR_LANG !== "undefined" && !isEn(CUR_LANG)) {
    var go = function () { applyLanguage(CUR_LANG); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else setTimeout(go, 0);
  }
})();
