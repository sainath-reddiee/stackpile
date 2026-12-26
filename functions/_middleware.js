/**
 * Cloudflare Pages Function (middleware): serve correct per-route SEO meta.
 *
 * The hub is a single-page app: every URL serves the same static index.html
 * with generic title / description / canonical. The app fixes those with
 * JavaScript after load, but crawlers and link previews read the served
 * HTML. This middleware rewrites the served HTML at the edge using the
 * generated route table (functions/route-meta.js) before it leaves
 * Cloudflare, so every route carries its own title, description,
 * canonical, Open Graph / Twitter tags and JSON-LD.
 *
 * Safety: it only touches successful GET responses with a text/html
 * content-type, only for routes present in the table, and any failure
 * returns the original response untouched.
 *
 * It also splices pre-rendered body HTML into the shell's empty slot
 * elements for allowlisted routes (see "Prerender body injection"
 * below; kill switch = empty both allowlists). Every failure there
 * fails open to the meta-only page.
 *
 * It also closes the SPA fallback's soft-200 hole (the _redirects rule
 * serves index.html with HTTP 200 for every unknown path):
 *   - GET/HEAD page navigations to an extensionless path that is not a
 *     known route get a real 404 (minimal cream page, noindex).
 *   - A trailing-slash variant of a known route 301-redirects to the
 *     canonical route, preserving the query string.
 *   - A route entry flagged `x: 1` in route-meta.js (e.g. /search,
 *     *-deferred tools) is served with a robots noindex meta tag and an
 *     X-Robots-Tag: noindex header.
 * Paths with a file extension, /assets/*, /functions/*, /.well-known/*
 * and the known root static files are never intercepted, and non-GET/HEAD
 * requests pass through untouched. The one exception, checked before
 * everything else and for every method: internal repo files that happen
 * to be in the deploy tree (README, /tests/*, /scripts/*, /migrations/*)
 * get a real 404 instead of being served as static files. If the route table is missing or
 * implausibly small (bad/truncated generated file) the 404/redirect
 * logic disables itself and the middleware fails open to the old
 * behaviour rather than 404-ing the whole site.
 */
import META from "./route-meta.js";
import PRERENDER_META from "./prerender-meta.js";
import I18N_LOCALES from "./i18n-locales.js";
import I18N_BLOG from "./i18n-blog-index.js";
import DEPTH_INDEX from "./i18n-depth-index.js";
import { segHash, normSeg, translateSlot } from "./_lib/depth-segments.js";

const ORIGIN = "https://stackpile.dev";
const OG_IMAGE = ORIGIN + "/assets/img/og-image.png";

// Fail-open guard: only enforce 404s/redirects when the generated route
// table looks whole. A truncated route-meta.js must not 404 the site.
const ROUTES =
  META && META.routes && Object.keys(META.routes).length >= 100
    ? META.routes
    : null;

// Root files that are real static assets. All carry an extension (so the
// extension rule below already spares them); listed explicitly so they
// stay spared even if that rule ever changes.
const STATIC_FILES = new Set([
  "/index.html",
  "/robots.txt",
  "/sitemap.xml",
  "/llms.txt",
  "/llms-full.txt",
  "/tools.md",
  "/ai.txt",
  "/favicon.ico",
  "/favicon.svg",
  "/apple-touch-icon.png",
  "/sw.js",
  "/manifest.webmanifest",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-512.png",
]);

// Directory prefixes that are never page navigations.
const STATIC_PREFIXES = ["/assets/", "/functions/", "/.well-known/", "/api/", "/admin/"]; // /api/ = sponsor Pages Functions; /admin/ = owner console (static, noindex): never 404/rewrite
const STATIC_DIRS = new Set(["/assets", "/functions", "/.well-known"]);

// Internal files present in the deploy tree but never public: the repo
// README, the test suite, build scripts and DB migrations. Judged on a
// normalized path (repeated percent-decoding, backslashes, dot segments,
// duplicate slashes, case) so /%52EADME.md, /tests/../scripts/x and
// /SCRIPTS/x cannot slip past, while real routes that merely contain
// those words (/tool/dbt-tests, /tool/readme-gen) are untouched: only a
// top-level segment exactly matching is blocked.
const INTERNAL_DIRS = new Set(["tests", "scripts", "migrations"]);
function isInternalPath(rawPath) {
  let path = String(rawPath || "");
  for (let i = 0; i < 3; i++) {
    try {
      const decoded = decodeURIComponent(path);
      if (decoded === path) break;
      path = decoded;
    } catch (e) {
      break; // malformed encoding: judge what we have
    }
  }
  const segs = [];
  for (const seg of path.replace(/\\/g, "/").split("/")) {
    if (seg === "" || seg === ".") continue;
    if (seg === "..") segs.pop();
    else segs.push(seg.toLowerCase());
  }
  if (!segs.length) return false;
  if (INTERNAL_DIRS.has(segs[0])) return true;
  return segs.length === 1 && /^readme(\..*)?$/.test(segs[0]);
}

function hasRoute(path) {
  return !!ROUTES && Object.prototype.hasOwnProperty.call(ROUTES, path);
}

// A file extension is a dot followed by alphanumerics at the end of the
// last path segment, with something before the dot — so "/.env" and
// "/foo." count as extensionless (page-like) and 404, while
// "/assets/js/app.js" and "/sitemap.xml" pass through.
function hasExtension(path) {
  const seg = path.slice(path.lastIndexOf("/") + 1);
  return /^.+\.[A-Za-z0-9]+$/.test(seg);
}

/**
 * Pure routing decision for one request. Returns one of:
 *   { action: "route",    path }  known route — serve + rewrite meta
 *   { action: "redirect", path }  trailing-slash variant of a known route
 *   { action: "notfound", path }  unknown page navigation — real 404
 *   { action: "pass" }            never intercept (static file, asset
 *                                 prefix, file extension, non-GET/HEAD,
 *                                 or route table unavailable)
 * Not exported: Pages Functions route on onRequest* exports, so the
 * harness exercises this through onRequest instead of importing it.
 */
function decide(method, rawPath, accept) {
  if (isInternalPath(rawPath)) return { action: "notfound", path: rawPath };
  if (method !== "GET" && method !== "HEAD") return { action: "pass" };
  if (!ROUTES) return { action: "pass" };
  let path = rawPath;
  try {
    path = decodeURIComponent(rawPath);
  } catch (e) {
    // Malformed percent-encoding: judge the raw path as-is.
  }
  if (path === "/page/advertise" || path === "/page/advertise/") {
    return { action: "redirect", path: "/page/sponsors" };
  }
  /* Localized static pages: /<lang><path> for active locales (edge-rendered
     from assets/i18n-static/<lang>.json). Article bodies are not translated
     yet (Batch 3), so /<lang>/blog/<slug> 301s to the English article —
     no untranslated duplicates, no fake hreflang. */
  const locMatch = /^\/([a-z]{2})(\/.*)?$/.exec(path);
  if (locMatch && I18N_LOCALES[locMatch[1]]) {
    const lang = locMatch[1];
    let base = locMatch[2] || "/";
    if (base.length > 1 && base.endsWith("/")) {
      const trimmed = base.replace(/\/+$/, "") || "/";
      if (hasRoute(trimmed)) return { action: "redirect", path: "/" + lang + (trimmed === "/" ? "/" : trimmed) };
      base = trimmed;
    }
    if (base === "/page/advertise") return { action: "redirect", path: "/" + lang + "/page/sponsors" };
    if (hasRoute(base)) {
      const bm = ROUTES[base];
      /* Utility / noindex routes (/search, /settings, /recent, /favorites,
         deferred placeholders) and articles that are not
         translated yet are served at the visitor's locale URL as the
         plain shell (noindex, English canonical, no hreflang) instead of
         a 301 to English. A 301 here dropped the language and, because
         the client self-heals a saved locale by replacing to /<lang>/...,
         bounced forever (reload loop on /ja/settings, /ja/recent, ...). */
      if (bm.x) {
        return { action: "route", path: base, locale: lang, plain: true };
      }
      if (bm.k === "article") {
        const slug = base.slice("/blog/".length);
        const langs = I18N_BLOG && I18N_BLOG[slug];
        if (!langs || langs.indexOf(lang) < 0) {
          return { action: "route", path: base, locale: lang, plain: true };
        }
      }
      return { action: "route", path: base, locale: lang };
    }
    return { action: "notfound", path };
  }
  if (hasRoute(path)) return { action: "route", path };
  if (path.length > 1 && path.endsWith("/")) {
    const trimmed = path.replace(/\/+$/, "") || "/";
    if (hasRoute(trimmed)) return { action: "redirect", path: trimmed };
    path = trimmed; // judge the rest of the rules on the trimmed path
  }
  if (STATIC_FILES.has(path) || STATIC_DIRS.has(path)) return { action: "pass" };
  for (const prefix of STATIC_PREFIXES) {
    if (path.startsWith(prefix)) return { action: "pass" };
  }
  if (hasExtension(path)) return { action: "pass" };
  // Page navigation: Accept asks for HTML, or the path has no file
  // extension (already established above, so this never blocks a 404
  // for an extensionless path — it documents the intent).
  const navigation =
    !accept || accept.indexOf("text/html") >= 0 || !hasExtension(path);
  if (!navigation) return { action: "pass" };
  return { action: "notfound", path };
}

const NOT_FOUND_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex" />
    <meta name="theme-color" content="#faf1e2" />
    <title>Page not found — Stackpile</title>
    <style>
      * { box-sizing: border-box; }
      body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center;
             padding: 24px; background: #faf1e2; color: #26190e;
             font-family: "Nunito", "Inter", system-ui, -apple-system, sans-serif; line-height: 1.5; }
      main { max-width: 560px; width: 100%; background: #fffdf7; border: 2px solid #26190e;
             border-radius: 16px; box-shadow: 8px 8px 0 #26190e; padding: 36px 32px; text-align: center; }
      .code { display: inline-block; background: #ffcf4d; border: 2px solid #26190e; border-radius: 999px;
              padding: 2px 14px; font-weight: 800; letter-spacing: .08em; font-size: .85rem; }
      h1 { margin: 18px 0 8px; font-size: 1.9rem; font-weight: 900; letter-spacing: -.02em; }
      p { margin: 0 0 24px; color: #6b5b48; }
      nav { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; }
      nav a { display: inline-block; padding: 9px 18px; border: 2px solid #26190e; border-radius: 999px;
              background: #fffdf7; color: #26190e; font-weight: 700; text-decoration: none; }
      nav a:first-child { background: #f2517c; color: #fff; }
      nav a:hover { background: #f6ecda; }
      nav a:first-child:hover { background: #d93d67; }
    </style>
  </head>
  <body>
    <main>
      <span class="code">404</span>
      <h1>This page is not here</h1>
      <p>The page you are looking for does not exist on Stackpile — it may have moved, or the link may be mistyped. Everything else is still here:</p>
      <nav>
        <a href="https://stackpile.dev/">Home</a>
        <a href="https://stackpile.dev/blog">Blog</a>
        <a href="https://stackpile.dev/categories">All categories</a>
      </nav>
    </main>
  </body>
</html>
`;

function notFoundResponse(method) {
  return new Response(method === "HEAD" ? null : NOT_FOUND_HTML, {
    status: 404,
    statusText: "Not Found",
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, s-maxage=600",
      "x-robots-tag": "noindex",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
      "content-security-policy":
        "frame-ancestors 'self'; base-uri 'none'; object-src 'none'",
    },
  });
}

/* HTML responses must declare UTF-8 explicitly: the static host's
   content-type is not guaranteed to carry a charset, and _headers
   cannot set Content-Type per content type. Middleware owns it. */
function ensureHtmlCharset(headers) {
  const ct = headers.get("content-type") || "";
  if (ct.indexOf("text/html") >= 0 && !/charset=/i.test(ct)) {
    headers.set("content-type", "text/html; charset=utf-8");
  }
}
function escAttr(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");
}
function escText(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
function safeJson(v) {
  return JSON.stringify(v).replace(/<\//g, "<\\/");
}
/* hreflang tag -> Open Graph locale (language_TERRITORY). */
const OG_LOCALES = {
  en: "en_US", ar: "ar_AR", de: "de_DE", es: "es_ES", fr: "fr_FR", id: "id_ID",
  it: "it_IT", ja: "ja_JP", ko: "ko_KR", nl: "nl_NL", pl: "pl_PL", "pt-BR": "pt_BR",
  pt: "pt_BR", ru: "ru_RU", tr: "tr_TR", uk: "uk_UA", vi: "vi_VN", "zh-CN": "zh_CN",
  zh: "zh_CN",
};
function ogLocale(lang) {
  return OG_LOCALES[lang || "en"] || "en_US";
}
function repOnce(html, re, replacement) {
  if (!re.test(html)) return html;
  return html.replace(re, replacement);
}

function catSlug(c) {
  return String(c).toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

/* Per-tool / intent-article FAQPage (B9): pairs arrive in the prerender
   chunk entry's "f" field, sourced by the generator from authored
   TOOL_DOCS faq (tool routes, faq>=5) or the article's faq field —
   never scraped from rendered HTML, so templated basics questions can
   never contaminate schema. Fail-open: no chunk, no FAQ schema. */
function faqPageNode(faq) {
  return {
    "@type": "FAQPage",
    mainEntity: faq.map(function (qa) {
      return {
        "@type": "Question",
        name: qa[0],
        acceptedAnswer: { "@type": "Answer", text: qa[1] },
      };
    }),
  };
}
function jsonLd(path, m, faq, lang) {
  const url = ORIGIN + path;
  const graph = [];
  if (m.k === "home") {
    graph.push({
      "@type": "WebSite",
      "@id": ORIGIN + "/#site",
      name: "Stackpile",
      url: ORIGIN + "/",
      description: m.d,
      inLanguage: lang || "en",
      publisher: { "@id": ORIGIN + "/#org" },
    });
    graph.push({
      "@type": "Organization",
      "@id": ORIGIN + "/#org",
      name: "Stackpile",
      url: ORIGIN + "/",
      founder: {
        "@type": "Person",
        name: "Sainath",
        url: "https://dataengineerhub.blog",
        sameAs: ["https://dataengineerhub.blog"],
      },
    });
    graph.push({
      "@type": "WebApplication",
      name: "Stackpile",
      url: ORIGIN + "/",
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any (web browser)",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    });
    if (META._faq && META._faq.length) {
      graph.push({
        "@type": "FAQPage",
        mainEntity: META._faq.map(function (qa) {
          return {
            "@type": "Question",
            name: qa[0],
            acceptedAnswer: { "@type": "Answer", text: qa[1] },
          };
        }),
      });
    }
    return graph;
  }
  if (m.k === "tool") {
    graph.push({
      "@type": "SoftwareApplication",
      name: m.n,
      description: m.d,
      applicationCategory: m.c || "Utilities",
      operatingSystem: "Any (web browser)",
      browserRequirements: "Requires JavaScript. Runs on-device in a modern browser.",
      inLanguage: lang || "en",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      url,
    });
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Stackpile", item: ORIGIN + "/" },
        { "@type": "ListItem", position: 2, name: m.c || "Tools", item: ORIGIN + "/" + catSlug(m.c || "Utilities") },
        { "@type": "ListItem", position: 3, name: m.n, item: url },
      ],
    });
    if (faq && faq.length) graph.push(faqPageNode(faq));
    return graph;
  }
  if (m.k === "article") {
    graph.push({
      "@type": "Article",
      headline: m.n,
      description: m.d,
      datePublished: m.dt,
      dateModified: m.dm || m.dt,
      author: { "@type": "Person", name: "Sainath", url: "https://dataengineerhub.blog", sameAs: ["https://dataengineerhub.blog"] },
      publisher: { "@type": "Organization", "@id": ORIGIN + "/#org", name: "Stackpile", url: ORIGIN + "/" },
      mainEntityOfPage: url,
      image: OG_IMAGE,
      inLanguage: lang || "en",
      isAccessibleForFree: true,
    });
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Stackpile", item: ORIGIN + "/" },
        { "@type": "ListItem", position: 2, name: "Blog", item: ORIGIN + "/blog" },
        { "@type": "ListItem", position: 3, name: m.n, item: url },
      ],
    });
    if (faq && faq.length) graph.push(faqPageNode(faq));
    return graph;
  }
  if (m.k === "category") {
    const collection = {
      "@type": "CollectionPage",
      name: lang ? m.n : m.n + " tools",
      description: m.d,
      url,
      inLanguage: lang || "en",
      isAccessibleForFree: true,
    };
    /* Top tools as an ItemList so crawlers see the category's contents,
       not just its label (route-meta "top" from the generator). */
    if (Array.isArray(m.top) && m.top.length) {
      collection.mainEntity = {
        "@type": "ItemList",
        numberOfItems: m.top.length,
        itemListElement: m.top.map(function (t, i) {
          return { "@type": "ListItem", position: i + 1, name: t[1], url: ORIGIN + "/tool/" + t[0] };
        }),
      };
    }
    graph.push(collection);
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Stackpile", item: ORIGIN + "/" },
        { "@type": "ListItem", position: 2, name: m.n, item: url },
      ],
    });
    return graph;
  }
  graph.push({ "@type": "WebPage", name: m.n, description: m.d, url });
  graph.push({
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Stackpile", item: ORIGIN + "/" },
      { "@type": "ListItem", position: 2, name: m.n, item: url },
    ],
  });
  return graph;
}

function rewrite(html, path, m, faq, lang) {
  const url = ORIGIN + path;
  let out = html;
  out = repOnce(out, /<title>[^<]*<\/title>/, "<title>" + escText(m.t) + "</title>");
  out = repOnce(
    out,
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
    '<meta name="description" content="' + escAttr(m.d) + '" />'
  );
  out = repOnce(
    out,
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/,
    '<link rel="canonical" href="' + escAttr(url) + '" />'
  );
  const og = function (prop, val) {
    const re = new RegExp(
      '<meta\\s+property="' + prop.replace(/:/g, "\\:") + '"\\s+content="[^"]*"\\s*\\/?>'
    );
    out = repOnce(out, re, '<meta property="' + prop + '" content="' + escAttr(val) + '" />');
  };
  const tw = function (name, val) {
    const re = new RegExp('<meta\\s+name="' + name + '"\\s+content="[^"]*"\\s*\\/?>');
    out = repOnce(out, re, '<meta name="' + name + '" content="' + escAttr(val) + '" />');
  };
  og("og:title", m.t);
  og("og:description", m.d);
  og("og:type", m.k === "article" ? "article" : "website");
  og("og:url", url);
  /* og:locale per served language (the shell carries none, so it was
     absent on every route). English = en_US; localized routes pass the
     hreflang tag as `lang` (pt-BR, zh-CN, ...). */
  out = repOnce(
    out,
    /(<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>)/,
    '$1\n    <meta property="og:locale" content="' + ogLocale(lang) + '" />'
  );
  og("og:image", OG_IMAGE);
  tw("twitter:title", m.t);
  tw("twitter:description", m.d);
  tw("twitter:url", url);
  tw("twitter:image", OG_IMAGE);
  if (m.k === "article" && m.dt) {
    out = repOnce(
      out,
      /(<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>)/,
      '$1\n    <meta property="article:published_time" content="' + escAttr(m.dt) + '" />' +
        (m.dm ? '\n    <meta property="article:modified_time" content="' + escAttr(m.dm) + '" />' : "")
    );
  }
  const ld = '<script type="application/ld+json">' + safeJson({
    "@context": "https://schema.org",
    "@graph": jsonLd(path, m, faq, lang),
  }) + "</script>";
  out = repOnce(out, /<script type="application\/ld\+json">[\s\S]*?<\/script>/, ld);
  if (m.x) {
    // Route flagged noindex in route-meta.js (x: 1). Replace an existing
    // robots meta if there is one, else insert right after the title
    // (falling back to </head>, then the very start) so the tag is always
    // present. Normal routes (no x) are untouched by this block.
    const robots = '<meta name="robots" content="noindex" />';
    if (/<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/.test(out)) {
      out = repOnce(out, /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/, robots);
    } else if (/<\/title>/.test(out)) {
      out = repOnce(out, /<\/title>/, "</title>\n    " + robots);
    } else if (/<\/head>/.test(out)) {
      out = repOnce(out, /<\/head>/, "    " + robots + "\n  </head>");
    } else {
      out = robots + "\n" + out;
    }
  }
  return out;
}


// One H1 per route: the SPA shell carries eight <h1>s (hero, tool, category
// and five section heads) on every served page, which blurs each route's
// topic for crawlers. On non-home routes demote the shell headings that are
// not this route's own heading to <h2> (CSS covers both tags; ids/classes
// unchanged, so SPA behaviour is identical). Home keeps the hero H1 and
// demotes the rest. The route's own heading (toolName / catTitle / the
// prerendered article or page H1 / matching section head) stays <h1>.
function demoteShellHeadings(html, path, m) {
  const keep = new Set();
  if (path === "/") keep.add("hero");
  if (m && m.k === "tool") keep.add("toolName");
  if (m && m.k === "category") keep.add("catTitle");
  if (path === "/blog") keep.add("blogHead");
  if (path === "/discovery") keep.add("discHead");
  if (path === "/directory") keep.add("dirHead");
  let out = html;
  const demoteAt = (at) => {
    if (at < 0) return;
    const close = out.indexOf("</h1>", at);
    if (close < 0) return;
    out = out.slice(0, at) + "<h2" + out.slice(at + 3, close) + "</h2>" + out.slice(close + 5);
  };
  if (!keep.has("hero")) demoteAt(out.indexOf('<h1 class="hero home-h"'));
  if (!keep.has("toolName")) demoteAt(out.indexOf('<h1 id="toolName">'));
  if (!keep.has("catTitle")) demoteAt(out.indexOf('<h1 id="catTitle">'));
  if (!keep.has("discHead")) demoteAt(out.indexOf("<h1>Discovery</h1>"));
  if (!keep.has("dirHead")) demoteAt(out.indexOf('<h1 data-i18n="navDir">'));
  demoteAt(out.indexOf('<h1 id="libViewTitle"'));
  demoteAt(out.indexOf('<h1 data-i18n="navSettings">'));
  if (!keep.has("blogHead")) demoteAt(out.indexOf("<h1>Blog</h1>"));
  return out;
}

// Head-slice rewrite: every rewrite() target lives in <head> (~140KB of
// the 1.64MB shell), so run the regexes on the head slice only and
// concatenate the untouched body — ~10x less CPU against the Workers
// 10ms/request budget. Output is byte-identical to rewrite(html, ...)
// on the real shell for all 2,119 routes (harness-verified). If the
// head ever loses an expected marker (shell drift), fall back to the
// original full-document rewrite rather than silently skipping meta.
const HEAD_MARKERS = [
  "<title>",
  'name="description"',
  'rel="canonical"',
  'property="og:',
  'name="twitter:',
  "application/ld+json",
];
function rewritePage(html, path, m, faq, lang) {
  const headEnd = html.indexOf("</head>");
  if (headEnd < 0) return rewrite(html, path, m, faq, lang);
  const head = html.slice(0, headEnd + 7);
  for (const marker of HEAD_MARKERS) {
    if (head.indexOf(marker) < 0) return rewrite(html, path, m, faq, lang);
  }
  return rewrite(head, path, m, faq, lang) + html.slice(headEnd + 7);
}


// ==================== Prerender body injection ====================
// Pre-rendered body HTML for allowlisted routes, generated at build time
// into chunked static JSON under /assets/prerender/ and spliced into the
// shell's slot elements at the edge, so crawlers (and first paint)
// see real content instead of an empty SPA shell. The app hydrates over
// it as before; bots and users get identical HTML (no UA sniffing).
//
// Data contract (generator: scripts/*, do not hand-edit chunks):
//   assets/prerender/chunk-<n>.json   n = fnv1a32(path) % PRERENDER_META.chunks
//   assets/prerender/chunk-blog.json  /blog only (body too big to share)
//   assets/prerender/chunk-home.json  / and /categories only
//   chunk JSON: {"v":1,"build":"<buildId>","routes":{path:entry}}
//   entry: {"b":"<body classes>","s":{slotId:innerHTML},
//           "a":{slotId:{attr:value}}}        ("a" optional)
//   functions/prerender-meta.js (generated, imported above):
//     {"build":"<buildId>","builds":["<buildId>",...previous builds],
//      "chunks":96,"headCats":"<category rail HTML>"}
//   headCats is spliced into #headCats on every injected route.
// Fixed chunk filenames (no content hash): a chunk whose build id is not
// in prerender-meta.js builds[] is ignored, so a stale cached chunk or a
// mixed deploy fails open to the meta-only page instead of serving a
// wrong body. builds[] also carries the previous build(s) so chunk data
// can be pushed in batches (each batch is its own deploy) without the
// not-yet-updated chunks failing open mid-rollout: push meta first, then
// chunks in any order. Caps: chunk <=640KB, route slot HTML <=576KB,
// <=30 slots.
//
// KILL SWITCH: empty BOTH allowlists below and redeploy — injection
// stops entirely (no chunk fetches) and output is byte-identical to the
// meta-only middleware. Widening rollout is one line each: add exact
// paths to PRERENDER_PATHS and/or route kinds ("article", "tool",
// "category", "page", "home") to PRERENDER_KINDS.
// SHIP STATE (Phase 2b, rollback-tested in Phase 3): all indexable kinds
// — article, category, page, home and tool. Noindex routes stay meta-only
// regardless of kind.
const PRERENDER_PATHS = new Set([]);
const PRERENDER_KINDS = new Set(["article", "category", "page", "home", "tool"]);
const PRERENDER_MAX_BODY = 576 * 1024;  // total slot HTML per route (/blog index of 1,287 guides is the largest route; raised from 512KB 13 Dec 2026 when docs loading was restored)
const PRERENDER_MAX_CHUNK = 832 * 1024; // chunk JSON size (640->768->832 KB 23 Dec 2026: explicit viewBox/use attrs on icon tiles; extractKeyJson + per-path cache bound CPU)
const PRERENDER_MAX_SLOTS = 30;         // slot edits per route (incl. headCats)
const PRERENDER_CACHE_MAX = 192;         // extracted route entries per isolate (LRU)
const PRERENDER_FAIL_TTL_MS = 60 * 1000;
const SLOT_IDS = new Set([
  "pageBody", "blogList", "blogCount", "toolName", "toolDesc", "toolTags",
  "toolExtras", "calcGuide", "howTo", "catTitle", "catSub", "catEditorial",
  "catFeatured", "catPopular", "catAll", "catTagChips", "catFilterMeta",
  "discPicks", "discThemes", "discGuides", "dirGrid", "headCats", "focusName",
  "focusCat", "quickGrid", "studioGrid", "pileDeck", "mostUsed",
  "catChips",   "fileOpts", "toolIco",
]);
const BODY_CLASSES = new Set([
  "wb", "focus", "pagev", "blogv", "catv", "catsv", "discv", "dirv",
  "library", "lib-fav", "lib-recent", "settings", "studio-focus",
]);
const STUDIO_FOCUS_IDS = new Set([
  "photo-editor", "screenshot-studio", "pdf-studio", "image-compress",
  "image-redaction-studio", "csv-studio", "json-studio", "audio-studio",
  "video-studio", "invoice-gen", "sql-playground", "er-diagrammer", "whiteboard",
]);

function staticBodyClass(path, m) {
  if (!m) return null;
  if (m.k === "home") return "";
  if (m.k === "article") return "pagev";
  if (m.k === "category") return "catv";
  if (m.k === "tool") {
    return path.startsWith("/tool/") && STUDIO_FOCUS_IDS.has(path.slice(6))
      ? "focus studio-focus"
      : "focus";
  }
  if (m.k === "page") {
    if (path === "/blog") return "blogv";
    if (path === "/categories") return "catsv";
    if (path === "/discovery") return "discv";
    if (path === "/directory") return "dirv";
    if (path.startsWith("/page/")) return "pagev";
  }
  return null;
}

function localeNeedsPrerenderChunk(locale, plain, path, m) {
  if (plain || m.k === "home" || m.k === "article") return false;
  const files = DEPTH_INDEX && DEPTH_INDEX[locale];
  return !!(files && files.indexOf(chunkFileForPath(path)) >= 0);
}
// Attribute edits ("a") are deliberately narrow: href only, site-local
// path values only (focusCat's category link is the use case).
const ATTR_VALUE_RE = /^\/[a-z0-9/-]*$/;

// Defensive shape check on the generated meta. Static import means a
// MISSING prerender-meta.js fails the deploy build (previous deployment
// stays live) rather than failing per-request; a present-but-malformed
// one disables prerendering here and the meta rewrite carries on.
const PRERENDER_BUILDS = new Set(
  PRERENDER_META && Array.isArray(PRERENDER_META.builds)
    ? PRERENDER_META.builds.filter((b) => typeof b === "string" && b.length > 0)
    : []
);
if (PRERENDER_META && typeof PRERENDER_META.build === "string") {
  PRERENDER_BUILDS.add(PRERENDER_META.build);
}
const PRERENDER_OK =
  !!PRERENDER_META &&
  typeof PRERENDER_META === "object" &&
  typeof PRERENDER_META.build === "string" &&
  PRERENDER_META.build.length > 0 &&
  PRERENDER_BUILDS.size >= 1 &&
  PRERENDER_BUILDS.size <= 4 &&
  Number.isInteger(PRERENDER_META.chunks) &&
  PRERENDER_META.chunks >= 1 &&
  PRERENDER_META.chunks <= 1024 &&
  typeof PRERENDER_META.headCats === "string" &&
  PRERENDER_META.headCats.length > 0 &&
  PRERENDER_META.headCats.length <= PRERENDER_MAX_BODY;

function prerenderAllowed(path, m) {
  return PRERENDER_OK && (PRERENDER_PATHS.has(path) || PRERENDER_KINDS.has(m.k));
}

// FNV-1a 32-bit over char codes — generator must implement identically.
function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i) & 0xff;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}
function chunkFileForPath(path) {
  if (path === "/blog") return "chunk-blog.json";
  if (path === "/" || path === "/categories") return "chunk-home.json";
  return "chunk-" + (fnv1a(path) % PRERENDER_META.chunks) + ".json";
}

// Module-scope LRU: chunk filename -> {at, data|null}. data=null is a
// cached failure (TTL above) so a broken chunk is not re-fetched and
// re-parsed on every request. The in-chunk build check guards
// correctness across deploys (new deployment = new isolates anyway).
const chunkCache = new Map(); // file+"\n"+path -> {at, data:entry|null}

/* Error 1102 fix: never JSON.parse a whole pack/chunk to serve one
   route. Extract the single value for a key by balanced scanning the
   raw text (strings/escapes respected) and parse only that slice.
   Caches hold extracted entries only, bounded — a long-lived isolate
   can no longer accumulate whole locale packs in memory. */
function extractJsonValue(text, start) {
  let depth = 0, inStr = false, esc = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') inStr = true;
    else if (c === "{" || c === "[") depth++;
    else if (c === "}" || c === "]") {
      depth--;
      if (depth === 0) return text.slice(start, i + 1);
    }
  }
  return null;
}
function extractKeyJson(text, key, open) {
  const needle = JSON.stringify(key) + ":" + open;
  const at = text.indexOf(needle);
  if (at < 0) return null;
  const raw = extractJsonValue(text, at + needle.length - 1);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (e) { return null; }
}
function boundedSet(map, key, value, max) {
  if (map.has(key)) map.delete(key);
  map.set(key, value);
  while (map.size > max) map.delete(map.keys().next().value);
  return value;
}

async function loadChunk(env, origin, file, path) {
  const cacheKey = file + "\n" + path;
  const hit = chunkCache.get(cacheKey);
  if (hit) {
    if (hit.data || Date.now() - hit.at < PRERENDER_FAIL_TTL_MS) {
      chunkCache.delete(cacheKey);
      chunkCache.set(cacheKey, hit); // LRU touch
      return hit.data;
    }
    chunkCache.delete(cacheKey);
  }
  let data = null;
  try {
    const url = origin + "/assets/prerender/" + file;
    const res = await env.ASSETS.fetch(new Request(url, { method: "GET" }));
    if (res && res.status === 200) {
      const cl = Number(res.headers.get("content-length") || 0);
      if (!cl || cl <= PRERENDER_MAX_CHUNK) {
        const text = await res.text();
        if (text.length <= PRERENDER_MAX_CHUNK) {
          const bm = text.slice(0, 200).match(/"build":"([^"]+)"/);
          if (bm && PRERENDER_BUILDS.has(bm[1])) {
            data = extractKeyJson(text, path, "{");
          }
        }
      } else if (res.body) {
        try { await res.body.cancel(); } catch (e) {}
      }
    } else if (res && res.body) {
      try { await res.body.cancel(); } catch (e) {}
    }
  } catch (e) {
    data = null;
  }
  boundedSet(chunkCache, cacheKey, { at: Date.now(), data }, PRERENDER_CACHE_MAX);
  return data;
}

// Validate one route entry and merge in the headCats constant.
// Returns {bodyClass, slots:[[id, innerHTML|null, attrs|null], ...]}
// (innerHTML null = attribute-only edit, keep placeholder inner) or
// null on any violation — injection is all-or-nothing.
function validEntry(entry) {
  if (!entry || typeof entry !== "object") return null;
  if (typeof entry.b !== "string") return null;
  const cls = entry.b.trim(); // "" is valid (home route: no body class)
  if (cls && cls.split(/\s+/).some((c) => !BODY_CLASSES.has(c))) return null;
  const s = entry.s === undefined ? {} : entry.s;
  const a = entry.a === undefined ? {} : entry.a;
  if (!s || typeof s !== "object" || Array.isArray(s)) return null;
  if (!a || typeof a !== "object" || Array.isArray(a)) return null;
  const byId = new Map();
  let total = PRERENDER_META.headCats.length;
  for (const [id, html] of Object.entries(s)) {
    if (!SLOT_IDS.has(id) || typeof html !== "string") return null;
    total += html.length;
    if (total > PRERENDER_MAX_BODY) return null;
    byId.set(id, [id, html, null]);
  }
  for (const [id, attrs] of Object.entries(a)) {
    if (!SLOT_IDS.has(id) || !attrs || typeof attrs !== "object" || Array.isArray(attrs)) {
      return null;
    }
    const clean = {};
    for (const [name, value] of Object.entries(attrs)) {
      if (name !== "href" || typeof value !== "string" || !ATTR_VALUE_RE.test(value)) {
        return null;
      }
      clean[name] = value;
    }
    if (!Object.keys(clean).length) return null;
    const slot = byId.get(id) || [id, null, null];
    slot[2] = clean;
    byId.set(id, slot);
  }
  // Optional FAQ pairs ("f"): authored questions only, length-capped,
  // counted toward the body cap. Any violation drops the whole entry
  // (fail-open to meta-only), never emits partial/wrong schema.
  let faq = null;
  if (entry.f !== undefined) {
    if (!Array.isArray(entry.f) || entry.f.length < 1 || entry.f.length > 12) return null;
    faq = [];
    for (const pair of entry.f) {
      if (!Array.isArray(pair) || pair.length !== 2) return null;
      const [q, a] = pair;
      if (typeof q !== "string" || typeof a !== "string") return null;
      if (!q.trim() || !a.trim() || q.length > 300 || a.length > 2000) return null;
      total += q.length + a.length;
      if (total > PRERENDER_MAX_BODY) return null;
      faq.push([q, a]);
    }
  }
  // headCats constant wins over any entry copy; counts as a slot edit.
  const hc = byId.get("headCats");
  if (hc) {
    total -= hc[1] ? hc[1].length : 0;
    hc[1] = PRERENDER_META.headCats;
  } else {
    byId.set("headCats", ["headCats", PRERENDER_META.headCats, null]);
  }
  if (total > PRERENDER_MAX_BODY || byId.size > PRERENDER_MAX_SLOTS) return null;
  return { bodyClass: cls, slots: [...byId.values()], faq };
}

// Splice slots + body class into the shell. All-or-nothing: any slot
// that cannot be matched exactly aborts injection (returns null) so a
// drifted shell never yields a half-filled visible view.
//
// Slot offsets are cached per isolate after the first successful locate
// and re-verified with startsWith on every request (the shell is
// byte-identical within a deployment; head length varies per route, so
// verification failure simply falls back to a full search). NOTE: no
// runtime uniqueness scan for id="..." — that full-document re-scan
// measured ~1ms/slot locally against a 10ms CPU budget. Uniqueness of
// slot ids in the shell must be asserted by the generator/CI instead
// (verified: each of the 33 ids occurs exactly once in the current
// shell); the empty-inner check below still guards against splicing
// into a script string.
const slotOffsetCache = new Map(); // id -> {relTagStart, relTagEnd, openTag, newOpen, relCloseAt, closeTag}
let bodyOffsetCache = null;        // {relBodyAt, bodyTag}
let slotCacheHits = 0;
let slotCacheMisses = 0;

function locateSlot(html, headEnd, id, allowCacheWrite = true) {
  const cached = slotOffsetCache.get(id);
  if (cached) {
    const tagStart = headEnd + cached.relTagStart;
    const closeAt = headEnd + cached.relCloseAt;
    if (
      tagStart >= headEnd &&
      html.startsWith(cached.openTag, tagStart) &&
      html.startsWith(cached.closeTag, closeAt)
    ) {
      slotCacheHits++;
      return {
        tagStart,
        tagEnd: headEnd + cached.relTagEnd,
        openTag: cached.openTag,
        newOpen: cached.newOpen,
        closeAt,
        closeTag: cached.closeTag,
      };
    }
  }
  slotCacheMisses++;
  const needle = 'id="' + id + '"';
  const idAt = html.indexOf(needle, headEnd);
  if (idAt < 0) return null;
  const tagStart = html.lastIndexOf("<", idAt);
  if (tagStart < headEnd || idAt - tagStart > 512) return null;
  const tagEnd = html.indexOf(">", idAt);
  if (tagEnd < 0 || tagEnd - tagStart > 512) return null;
  const openTag = html.slice(tagStart, tagEnd + 1);
  const m = openTag.match(/^<([a-z][a-z0-9]*)\b[^>]*>$/);
  if (!m) return null;
  const closeTag = "</" + m[1] + ">";
  // Balanced close-tag match: several shell slots ship pre-filled with
  // baked home/rail HTML for first paint (#headCats, #quickGrid,
  // #studioGrid, #pileDeck, #mostUsed, #homeTagChips),
  // and that markup nests same-name elements (divs inside #pileDeck).
  // The slot's real close is where same-tag depth returns to zero;
  // other tags, void elements, self-closing tags and comments do not
  // change depth. Injection replaces the baked inner wholesale, and
  // the app re-renders these slots on boot, so hydration still yields
  // exactly one copy. Fail closed (null) on unbalanced markup or an
  // implausibly large inner.
  const VOID = new Set(["area","base","br","col","embed","hr","img","input","link","meta","param","source","track","wbr"]);
  const tagRe = /<!--[^]*?-->|<\/?([a-z][a-z0-9]*)\b[^>]*?(\/?)>/g;
  tagRe.lastIndex = tagEnd + 1;
  let depth = 1;
  let closeAt = -1;
  let tm;
  while ((tm = tagRe.exec(html)) !== null) {
    if (tm[1] === undefined) continue; // comment
    if (tm[1] !== m[1]) continue;
    if (tm[0][1] === "/") {
      depth--;
      if (depth === 0) { closeAt = tm.index; break; }
    } else if (tm[2] !== "/" && !VOID.has(tm[1])) {
      depth++;
    }
    if (tm.index - tagEnd > 512 * 1024) return null;
  }
  if (closeAt < 0 || closeAt - tagEnd > 512 * 1024) return null;
  // calcGuide ships `hidden`; injected content must be visible pre-JS.
  const newOpen = openTag.replace(/\shidden(?=[\s>])/, "");
  if (allowCacheWrite) {
    slotOffsetCache.set(id, {
      relTagStart: tagStart - headEnd,
      relTagEnd: tagEnd - headEnd,
      openTag,
      newOpen,
      relCloseAt: closeAt - headEnd,
      closeTag,
    });
  }
  return {
    tagStart,
    tagEnd,
    openTag,
    newOpen,
    closeAt,
    closeTag,
  };
}

// Set/replace validated attributes on an opening tag. Values are
// pre-validated to ^/[a-z0-9/-]*$ so no escaping is needed.
function applyAttrs(openTag, attrs) {
  let out = openTag;
  for (const [name, value] of Object.entries(attrs)) {
    const re = new RegExp("\\s" + name + '="[^"]*"');
    if (re.test(out)) {
      out = out.replace(re, " " + name + '="' + value + '"');
    } else if (out.endsWith("/>")) {
      out = out.slice(0, -2) + " " + name + '="' + value + '" />';
    } else {
      out = out.slice(0, -1) + " " + name + '="' + value + '">';
    }
  }
  return out;
}

function injectBody(html, entry, skipGridStrip = false) {
  const edits = []; // {start, end, text} replace html[start:end] with text
  // body class + slots (offsets cached relative to headEnd + verified)
  const headEnd = html.indexOf("</head>");
  if (headEnd < 0) return null;
  let bodyAt, bodyTag;
  if (
    bodyOffsetCache &&
    headEnd + bodyOffsetCache.relBodyAt >= headEnd &&
    html.startsWith(bodyOffsetCache.bodyTag, headEnd + bodyOffsetCache.relBodyAt)
  ) {
    bodyAt = headEnd + bodyOffsetCache.relBodyAt;
    bodyTag = bodyOffsetCache.bodyTag;
  } else {
    bodyAt = html.indexOf("<body", headEnd);
    if (bodyAt < 0) return null;
    const bodyTagEnd = html.indexOf(">", bodyAt);
    if (bodyTagEnd < 0 || bodyTagEnd - bodyAt > 256) return null;
    bodyTag = html.slice(bodyAt, bodyTagEnd + 1);
    bodyOffsetCache = { relBodyAt: bodyAt - headEnd, bodyTag };
  }
  let newBodyTag;
  const classMatch = bodyTag.match(/\sclass="([^"]*)"/);
  if (!entry.bodyClass) {
    newBodyTag = classMatch ? bodyTag.replace(/\sclass="[^"]*"/, "") : bodyTag;
  } else if (classMatch) {
    const merged = (classMatch[1] + " " + entry.bodyClass).trim();
    newBodyTag = bodyTag.replace(/\sclass="[^"]*"/, ' class="' + merged + '"');
  } else if (/^<body(\s[^>]*)?>$/.test(bodyTag)) {
    newBodyTag = bodyTag.replace(/^<body/, '<body class="' + entry.bodyClass + '"');
  } else {
    return null;
  }
  edits.push({ start: bodyAt, end: bodyAt + bodyTag.length, text: newBodyTag });
  for (const [id, slotHtml, attrs] of entry.slots) {
    const loc = locateSlot(html, headEnd, id, !skipGridStrip);
    if (!loc) return null; // incl. headCats: abort all-or-nothing
    const newOpen = attrs ? applyAttrs(loc.newOpen, attrs) : loc.newOpen;
    if (slotHtml === null) {
      // Attribute-only edit: keep the placeholder inner content.
      edits.push({ start: loc.tagStart, end: loc.tagEnd + 1, text: newOpen });
    } else {
      edits.push({ start: loc.tagStart, end: loc.closeAt, text: newOpen + slotHtml });
    }
  }
  // Crawler hygiene: the shell bakes the home FAQ (~20k text) and home
  // grids into every route; CSS hides them off-home, but text extractors
  // read them and discard the real route content as link-dense boiler-
  // plate. On injected non-home routes, drop the FAQ section entirely
  // and empty baked grids that are not this route's injected slots
  // (elements stay for hydration; the app re-renders them on boot).
  // Localized non-home routes already stripped these in localizeHtml.
  if (entry.bodyClass && !skipGridStrip) {
    const slotIds = new Set(entry.slots.map(([id]) => id));
    const stripEdit = (start, end, text) => {
      if (edits.some((e) => start < e.end && e.start < end)) return;
      edits.push({ start, end, text });
    };
    const faqLoc = locateSlot(html, headEnd, "homeFaq");
    if (faqLoc && !slotIds.has("homeFaq")) {
      stripEdit(faqLoc.tagStart, faqLoc.closeAt + faqLoc.closeTag.length, "");
    }
    for (const gid of ["quickGrid", "studioGrid", "mostUsed", "pileDeck", "homeTagChips", "deStudioHome"]) {
      if (slotIds.has(gid)) continue;
      const gl = locateSlot(html, headEnd, gid);
      if (gl) stripEdit(gl.tagStart, gl.closeAt, gl.newOpen);
    }
  }
  edits.sort((x, y) => x.start - y.start);
  // Rope concatenation, not join(): join copies the whole 1.64MB shell
  // here; concatenation defers flattening to the runtime's single
  // UTF-8 encode of the response body (measured ~4ms saved locally).
  let out = "";
  let pos = 0;
  for (const e of edits) {
    if (e.start < pos) return null; // overlapping edits
    out += html.slice(pos, e.start) + e.text;
    pos = e.end;
  }
  out += html.slice(pos);
  return out;
}


/* ================= Localized static pages =================
   /<lang><path> serves the SPA shell with localized title/description/
   canonical, hreflang cluster (all active locales + x-default English),
   html lang/dir, localized H1/description slots, and a boot script that
   pins stackpile_lang_v1 so the SPA renders in that language with the
   instant dictionary pack. English prerender body is NOT injected on
   localized routes (it would show English body text). Data:
   assets/i18n-static/<lang>.json via ASSETS, cached per isolate. */
const I18N_TEXT_CACHE_MAX = 16;
const i18nTextCache = new Map();   // lang -> pack text (<=16 locales)
const i18nEntryCache = new Map();  // lang+"\n"+path -> route entry|null
const i18nFaqCache = new Map();    // lang -> faq pairs
async function loadI18nText(env, origin, lang) {
  const hit = i18nTextCache.get(lang);
  if (hit) { i18nTextCache.delete(lang); i18nTextCache.set(lang, hit); return hit; }
  let text = null;
  try {
    const res = await env.ASSETS.fetch(new Request(origin + "/assets/i18n-static/" + lang + ".json"));
    if (res && res.ok) text = await res.text();
  } catch (e) { text = null; }
  if (text) boundedSet(i18nTextCache, lang, text, I18N_TEXT_CACHE_MAX);
  return text;
}
/* One route entry (+ FAQ pairs on home) extracted from the static
   pack text — the whole 1186-route pack is never parsed. Pack-text
   residency is NOT required here: localized depth routes get tool
   names from the per-locale name map (loadPackToolNamer below), so a
   cached entry is served even after the raw pack text was evicted. */
async function loadI18nEntry(env, origin, lang, path, needFaq) {
  const key = lang + "\n" + path;
  let entry = i18nEntryCache.get(key);
  let faq = needFaq ? i18nFaqCache.get(lang) : null;
  if (entry !== undefined && (!needFaq || faq !== undefined)) {
    return { entry, faq };
  }
  const text = await loadI18nText(env, origin, lang);
  if (!text) return { entry: entry !== undefined ? entry : null, faq: faq !== undefined ? faq : null };
  if (entry === undefined) {
    entry = extractKeyJson(text, path, "[");
    boundedSet(i18nEntryCache, key, entry, 64);
  }
  if (needFaq && faq === undefined) {
    faq = extractKeyJson(text, "faq", "[") || [];
    boundedSet(i18nFaqCache, lang, faq, 16);
  }
  return { entry, faq };
}
const i18nBlogManifestCache = new Map(); // lang -> manifest
const i18nBlogArticleCache = new Map();  // lang+"/"+slug -> article|null
/* One article from one part: manifest v3 ranges (sorted-slug first/
   last per part) pick the part; the article array is extracted from
   that part's text. Whole-locale merge/parse/retain is gone. */
async function loadI18nBlogArticle(env, origin, lang, slug) {
  const key = lang + "/" + slug;
  const hit = i18nBlogArticleCache.get(key);
  if (hit !== undefined) {
    i18nBlogArticleCache.delete(key);
    i18nBlogArticleCache.set(key, hit);
    return hit;
  }
  let art = null;
  try {
    let man = i18nBlogManifestCache.get(lang);
    if (!man) {
      const res = await env.ASSETS.fetch(new Request(origin + "/assets/i18n-blog/" + lang + ".json"));
      if (res && res.ok) man = await res.json();
      if (man && man.parts) boundedSet(i18nBlogManifestCache, lang, man, 16);
      else man = null;
    }
    if (man && man.articles) {
      art = man.articles[slug] || null; // legacy single-file pack
    } else if (man && man.parts) {
      let parts = man.parts;
      if (Array.isArray(man.ranges) && man.ranges.length === man.parts.length) {
        const idx = man.ranges.findIndex((r) => slug >= r[0] && slug <= r[1]);
        parts = idx >= 0 ? [man.parts[idx]] : [];
      }
      for (const part of parts) {
        const pr = await env.ASSETS.fetch(new Request(origin + "/assets/i18n-blog/" + part));
        if (!pr || !pr.ok) continue;
        const text = await pr.text();
        art = extractKeyJson(text, slug, "[");
        if (art) break;
      }
    }
  } catch (e) { art = null; }
  if (art) boundedSet(i18nBlogArticleCache, key, art, 128);
  return art;
}
function hreflangLinks(basePath, onlyLangs) {
  const links = ['<link rel="alternate" hreflang="x-default" href="' + ORIGIN + basePath + '" />',
    '<link rel="alternate" hreflang="en" href="' + ORIGIN + basePath + '" />'];
  for (const [lang, cfg] of Object.entries(I18N_LOCALES)) {
    if (onlyLangs && onlyLangs.indexOf(lang) < 0) continue;
    links.push('<link rel="alternate" hreflang="' + cfg.hreflang + '" href="' +
      ORIGIN + "/" + lang + (basePath === "/" ? "/" : basePath) + '" />');
  }
  return links.join("\n    ");
}
/* Batch 4: server-side home-FAQ phrase swap. Localized home serves the
   FAQ in-language (section + FAQPage JSON-LD) from data.faq pairs;
   non-home localized routes strip the baked English FAQ section, same
   crawler hygiene injectBody applies on English non-home routes. */
const faqSwapCache = new Map(); // lang -> {section, ld}
function localizeFaq(html, lang, basePath, faqPairs) {
  const start = html.indexOf('<section class="home-faq" id="homeFaq"');
  if (start < 0) return html;
  const end = html.indexOf("</section>", start);
  if (end < 0) return html;
  if (basePath !== "/") return html.slice(0, start) + html.slice(end + 10);
  const cachedSwap = faqSwapCache.get(lang);
  if (cachedSwap) {
    let out = html.slice(0, start) + cachedSwap.section + html.slice(end + 10);
    if (cachedSwap.ld) {
      const ld0 = out.match(/<script type="application\/ld\+json">[\s\S]*?<\/script>/);
      if (ld0 && ld0[0].includes('"FAQPage"')) out = out.replace(ld0[0], cachedSwap.ld);
    }
    return out;
  }
  const pairs = faqPairs || [];
  if (!pairs.length) return html;
  /* Single-pass alternation swap: 187 sequential global regexes over
     the section + JSON-LD measured ~16ms locally — a guaranteed
     1102 on first localized home per isolate. One compiled
     alternation (longest first, word-boundary guarded) does each
     text in one pass; result is then cached per locale above. */
  const swap = (text, json) => {
    const map = new Map();
    for (const [en, tr] of pairs) {
      if (!en || !tr || en === tr) continue;
      map.set(json ? JSON.stringify(en).slice(1, -1) : en,
              json ? JSON.stringify(tr).slice(1, -1) : escText(tr));
    }
    if (!map.size) return text;
    const alt = [...map.keys()].sort((a, b) => b.length - a.length)
      .map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
    const re = new RegExp("(?<![A-Za-z])(?:" + alt + ")(?![A-Za-z])", "g");
    return text.replace(re, (m) => map.get(m));
  };
  let section = swap(html.slice(start, end + 10));
  section = section.replace(/href="\/(tool|page|blog|categories)\//g,
    'href="/' + lang + '/$1/');
  let out = html.slice(0, start) + section + html.slice(end + 10);
  let swappedLd = null;
  const ld = out.match(/<script type="application\/ld\+json">[\s\S]*?<\/script>/);
  if (ld && ld[0].includes('"FAQPage"')) {
    swappedLd = swap(ld[0], true);
    out = out.replace(ld[0], swappedLd);
  }
  boundedSet(faqSwapCache, lang, { section, ld: swappedLd }, 16);
  return out;
}
/* Crawler hygiene for localized routes (mirrors injectBody on English
   non-home routes): the shell bakes English home grids into every page.
   Localized non-article routes get no prerender injection, so without
   this Google sees the same English link-dense boilerplate on ~39k
   localized URLs and treats them as near-duplicates. Empty the baked
   grids (elements stay for hydration) and point internal links at the
   localized routes so crawl discovery follows the hreflang cluster
   instead of funnelling every localized page back to English. */
function stripBakedHomeGrids(html) {
  const headEnd = html.indexOf("</head>");
  if (headEnd < 0) return html;
  const edits = [];
  for (const gid of ["quickGrid", "studioGrid", "mostUsed", "pileDeck", "homeTagChips", "deStudioHome"]) {
    const loc = locateSlot(html, headEnd, gid);
    if (loc) edits.push([loc.tagStart, loc.closeAt, loc.newOpen]);
  }
  edits.sort((a, b) => a[0] - b[0]);
  let out = "";
  let pos = 0;
  for (const [start, end, text] of edits) {
    if (start < pos) continue;
    out += html.slice(pos, start) + text;
    pos = end;
  }
  out += html.slice(pos);
  return out;
}
const LOCALE_PREFIX_RE = /^\/(ar|de|es|fr|id|it|ja|ko|nl|pl|pt|ru|tr|uk|vi|zh)(\/|$)/;
function localizeInternalLinks(html, lang) {
  return html.replace(/href="(\/[^"#]*)"/g, (m, p) => {
    if (p.startsWith("/tool/") || p.startsWith("/page/") || p.startsWith("/blog/")) {
      return 'href="/' + lang + p + '"';
    }
    if (p === "/" || p === "/categories" || p === "/blog" || p === "/directory" ||
        p === "/discovery" || p === "/agent-skills") {
      return 'href="/' + lang + (p === "/" ? "/" : p) + '"';
    }
    if (p.startsWith("/assets/") || p.startsWith("/api/") || p.startsWith("/admin") ||
        p.startsWith("/functions/") || p.startsWith("/.well-known/")) return m;
    if (LOCALE_PREFIX_RE.test(p)) return m;
    if (/\.[a-z0-9]+($|\?)/i.test(p)) return m;
    /* /search, /settings, /recent, /favorites are served at the locale
       URL too (noindex plain shell), so they keep the language. */
    return 'href="/' + lang + p + '"';
  });
}
/* ================= Localized page depth =================
   Translated "segment" packs (assets/i18n-depth/<lang>/, built by
   scripts/generate-i18n-depth.js) turn the English prerender slots of a
   tool / category / page into in-language How-to, Worked example, FAQ,
   control labels and related links. Each slot is injected only when EVERY
   segment in it is translated, so a localized page is never half English;
   anything not translated yet keeps today's output (localized head + H1),
   and nothing is removed. functions/i18n-depth-index.js lists the pack
   files that exist per language so the edge never requests a missing
   file (the SPA fallback would answer it with the 1.6MB shell). */
const depthTextCache = new Map();    // lang+"\n"+file -> text|null
const depthCommonCache = new Map();  // lang -> {hash: translation}
async function fetchDepthFile(env, origin, lang, file) {
  const files = DEPTH_INDEX && DEPTH_INDEX[lang];
  if (!files || files.indexOf(file) < 0) return null;
  const key = lang + "\n" + file;
  const hit = depthTextCache.get(key);
  if (hit !== undefined) return hit;
  let text = null;
  try {
    const res = await env.ASSETS.fetch(new Request(origin + "/assets/i18n-depth/" + lang + "/" + file));
    if (res && res.ok) {
      const t = await res.text();
      if (t.charCodeAt(0) === 123 && t.slice(0, 16).indexOf('"v"') > 0) text = t;
    }
  } catch (e) { text = null; }
  boundedSet(depthTextCache, key, text, 48);
  return text;
}
async function loadI18nDepth(env, origin, lang, path) {
  const [ctext, rtext] = await Promise.all([
    fetchDepthFile(env, origin, lang, "common.json"),
    fetchDepthFile(env, origin, lang, chunkFileForPath(path)),
  ]);
  if (!ctext && !rtext) return null;
  let common = depthCommonCache.get(lang);
  if (!common) {
    try { common = ctext ? JSON.parse(ctext).t || {} : {}; } catch (e) { common = {}; }
    boundedSet(depthCommonCache, lang, common, 16);
  }
  let own = {};
  if (rtext) {
    try { own = extractKeyJson(rtext, path, "{") || {}; } catch (e) { own = {}; }
  }
  return { common, own: typeof own === "string" ? JSON.parse(own) : own };
}
const DEPTH_SKIP_SLOTS = new Set(["toolName", "toolDesc", "focusName", "focusCat", "catTitle", "headCats"]);
/* English entry -> localized entry: {bodyClass, slots, faq}. */
function localizeEntryDepth(enEntry, depth, lang, nameOf) {
  const get = (seg) => {
    const h = segHash(seg);
    const v = depth.own[h];
    return v !== undefined ? v : depth.common[h];
  };
  const slots = [];
  let hit = 0, dropped = 0;
  for (const slot of enEntry.slots) {
    const id = slot[0], html = slot[1];
    if (DEPTH_SKIP_SLOTS.has(id) || html == null) continue;
    const r = translateSlot(html, get, nameOf);
    if (r.missing) { dropped++; continue; }
    hit += r.hit;
    slots.push([id, localizeInternalLinks(r.html, lang), slot[2] || null]);
  }
  let faq = null;
  if (enEntry.faq && enEntry.faq.length) {
    const pairs = [];
    for (const qa of enEntry.faq) {
      const tq = get(normSeg(qa[0])), ta = get(normSeg(qa[1]));
      if (tq == null || ta == null) { pairs.length = 0; break; }
      pairs.push([tq, ta]);
    }
    if (pairs.length) faq = pairs;
  }
  return { bodyClass: enEntry.bodyClass, slots, faq, hit, dropped };
}
/* Tool-name lookup for related-tool links. The per-locale id->name map
   (~1.2k short names) is extracted once from the static pack text and
   cached for all 16 locales, so depth routes no longer force the raw
   pack text (~0.5-1MB per locale) to stay resident in i18nTextCache.
   Built lazily on first depth use; the pack is re-fetched only if the
   map was never built and the text has since been evicted. */
const i18nToolNameCache = new Map(); // lang -> Map(toolId -> localized name)
const TOOL_NAME_RE = /"\/tool\/([a-z0-9-]+)":\["(?:[^"\\]|\\.)*","(?:[^"\\]|\\.)*","((?:[^"\\]|\\.)*)"/g;
async function loadPackToolNamer(env, origin, lang) {
  let names = i18nToolNameCache.get(lang);
  if (names) {
    i18nToolNameCache.delete(lang);
    i18nToolNameCache.set(lang, names); // LRU touch
  } else {
    const text = i18nTextCache.get(lang) || (await loadI18nText(env, origin, lang));
    if (!text) return null;
    names = new Map();
    TOOL_NAME_RE.lastIndex = 0;
    let m;
    while ((m = TOOL_NAME_RE.exec(text)) !== null) {
      if (!m[2]) continue;
      try {
        const name = JSON.parse('"' + m[2] + '"');
        if (name) names.set(m[1], name);
      } catch (e) { /* skip malformed name; namer falls back to null */ }
    }
    boundedSet(i18nToolNameCache, lang, names, 16);
  }
  return function (id) {
    return names.get(id) || null;
  };
}

/* Crawlable language links. The picker is JS-only, so on their own the
   hreflang <link>s were the only English -> localized path. This adds a
   real <nav> of <a hreflang> anchors in the footer of every indexable
   route (English and localized), so each page links to its siblings in
   the raw HTML. Articles list only locales that have the translation. */
const LANG_NATIVE = {
  en: "English", ar: "العربية", de: "Deutsch", es: "Español", fr: "Français",
  id: "Bahasa Indonesia", it: "Italiano", ja: "日本語", ko: "한국어",
  nl: "Nederlands", pl: "Polski", pt: "Português", ru: "Русский",
  tr: "Türkçe", uk: "Українська", vi: "Tiếng Việt", zh: "中文",
};
function languageNav(basePath, onlyLangs, currentLang) {
  const items = [];
  const one = (code, href, hreflang, label) => {
    const cur = (currentLang || "en") === code;
    const pin = code === "en"
      ? "try{localStorage.removeItem('stackpile_lang_v1')}catch(e){}"
      : "try{localStorage.setItem('stackpile_lang_v1','" + code + "')}catch(e){}";
    items.push('<a href="' + escAttr(href) + '" hreflang="' + escAttr(hreflang) + '" lang="' +
      escAttr(hreflang) + '"' + (cur ? ' aria-current="true"' : "") +
      ' onclick="' + pin + '" style="color:inherit">' + escText(label) + "</a>");
  };
  one("en", basePath, "en", LANG_NATIVE.en);
  for (const [lang, cfg] of Object.entries(I18N_LOCALES)) {
    if (onlyLangs && onlyLangs.indexOf(lang) < 0) continue;
    one(lang, "/" + lang + (basePath === "/" ? "/" : basePath), cfg.hreflang, LANG_NATIVE[lang] || lang);
  }
  return '<nav class="sp-langnav" aria-label="Languages" data-no-translate ' +
    'style="display:flex;flex-wrap:wrap;gap:6px 14px;justify-content:center;padding:14px 16px;font-size:12px;opacity:.85">' +
    items.join("") + "</nav>";
}
function addLanguageNav(html, basePath, onlyLangs, currentLang) {
  const at = html.indexOf("</footer>");
  if (at < 0) return html;
  return html.slice(0, at) + languageNav(basePath, onlyLangs, currentLang) + html.slice(at);
}
function localizeHtml(html, lang, basePath, entry, onlyLangs, faqPairs, plain) {
  const cfg = I18N_LOCALES[lang] || {};
  let out = html.replace(/<html lang="[^"]*"/,
    '<html lang="' + (cfg.hreflang || lang) + '"' + (cfg.dir === "rtl" ? ' dir="rtl"' : ""));
  if (!plain) out = repOnce(out, /(<link rel="canonical"[^>]*>)/,
    "$1\n    " + hreflangLinks(basePath, onlyLangs));
  /* Pin the edge locale for the SPA router. Only write localStorage when
     empty or already this locale — never clobber an in-place-only language
     (hi/te/…) the visitor chose, which has no /{lang}/ endpoint. */
  const boot = '<script>window.__SP_LOCALE=' + JSON.stringify(lang) +
    ';try{var _k="stackpile_lang_v1",_v=localStorage.getItem(_k);if(!_v||_v===' +
    JSON.stringify(lang) + ')localStorage.setItem(_k,' + JSON.stringify(lang) +
    ')}catch(e){}</script>';
  out = repOnce(out, /(<meta charset="[^"]*" \/>)/, "$1\n    " + boot);
  /* Strip baked home grids BEFORE #toolName/#toolDesc/#catTitle/FAQ edits
     so body offsets relative to </head> match the unmodified shell and hit
     slotOffsetCache without re-running balanced HTML scans. */
  try {
    if (basePath !== "/") out = stripBakedHomeGrids(out);
  } catch (e) { /* fail open */ }
  if (entry) {
    out = out.replace('<h1 id="toolName"></h1>',
      '<h1 id="toolName">' + escText(entry[2] || "") + "</h1>");
    /* entry[3] = full translated description (entry[1] is the head
       meta description, cut to snippet length). Older packs carry no
       [3]: fall back to [1]. */
    out = out.replace('<p class="desc" id="toolDesc"></p>',
      '<p class="desc" id="toolDesc">' + escText(entry[3] || entry[1] || "") + "</p>");
    out = out.replace('<h1 id="catTitle"></h1>',
      '<h1 id="catTitle">' + escText(entry[2] || "") + "</h1>");
  }
  try { out = localizeFaq(out, lang, basePath, faqPairs); } catch (e) { /* fail open */ }
  try {
    out = localizeInternalLinks(out, lang);
  } catch (e) { /* fail open */ }
  return out;
}

// Test-only hooks (harmless in production: nothing external can call
// them; Pages routes only on onRequest*). The harness uses these to
// widen/narrow the allowlists and reset isolate caches between cases.
export const __prerenderTest = {
  reset() {
    chunkCache.clear();
    slotOffsetCache.clear();
    bodyOffsetCache = null;
    slotCacheHits = 0;
    slotCacheMisses = 0;
    i18nTextCache.clear();
    i18nEntryCache.clear();
    i18nFaqCache.clear();
    i18nBlogManifestCache.clear();
    i18nBlogArticleCache.clear();
    faqSwapCache.clear();
    depthTextCache.clear();
    depthCommonCache.clear();
    i18nToolNameCache.clear();
  },
  setAllowlists(paths, kinds) {
    PRERENDER_PATHS.clear();
    for (const p of paths || []) PRERENDER_PATHS.add(p);
    PRERENDER_KINDS.clear();
    for (const k of kinds || []) PRERENDER_KINDS.add(k);
  },
  chunkFileForPath,
  staticBodyClass,
  validEntry,
  decide,
  hreflangLinks,
  localizeHtml,
  localizeInternalLinks,
  extractKeyJson,
  loadI18nBlogArticle,
  loadI18nEntry,
  loadChunk,
  cacheSizes() {
    return {
      chunk: chunkCache.size, i18nText: i18nTextCache.size,
      i18nEntry: i18nEntryCache.size, blogArticle: i18nBlogArticleCache.size,
      faqSwap: faqSwapCache.size,
      slotOffset: slotOffsetCache.size,
      slotHits: slotCacheHits,
      slotMisses: slotCacheMisses,
      depthText: depthTextCache.size,
      depthCommon: depthCommonCache.size,
      i18nToolName: i18nToolNameCache.size,
    };
  },
  stripBakedHomeGrids,
  injectBody,
  rewritePage,
  demoteShellHeadings,
};

export async function onRequest(context) {
  // Canonical host: the production pages.dev alias (and www, if a zone
  // redirect ever lapses) must not serve a duplicate copy of the site —
  // 301 GET/HEAD and 308 other methods to the apex, preserving path and
  // query. Preview deployments (*.stackpile.pages.dev) are untouched.
  try {
    const hostUrl = new URL(context.request.url);
    if (
      hostUrl.hostname === "stackpile.pages.dev" ||
      hostUrl.hostname === "www.stackpile.dev"
    ) {
      const method = context.request.method;
      const status = method === "GET" || method === "HEAD" ? 301 : 308;
      const headers = { location: ORIGIN + hostUrl.pathname + hostUrl.search };
      if (status === 301) headers["cache-control"] = "public, s-maxage=86400";
      return new Response(null, { status, headers });
    }
  } catch (e) {
    // Fall through and serve the request the original way.
  }
  // Decide first: redirects and 404s are answered here without calling
  // next(), so the SPA fallback never serves a soft-200 for them. Any
  // failure in the decision falls through to the original behaviour.
  let decision = { action: "pass" };
  let url = null;
  try {
    url = new URL(context.request.url);
    decision = decide(
      context.request.method,
      url.pathname,
      context.request.headers.get("accept") || ""
    );
  } catch (e) {
    decision = { action: "pass" };
  }
  try {
    if (decision.action === "redirect") {
      return new Response(null, {
        status: 301,
        statusText: "Moved Permanently",
        headers: {
          location: decision.path + (url ? url.search : ""),
          "cache-control": "public, s-maxage=86400",
        },
      });
    }
    if (decision.action === "notfound") {
      return notFoundResponse(context.request.method);
    }
  } catch (e) {
    // Fall through and serve the request the original way.
  }
  /* Edge HTML caching (Error 1102 / Workers CPU): the transformed
     shell is identical for every visitor of a route (no cookie/UA
     variance anywhere in the rewrite), so responses carry s-maxage
     and the zone cache fronts repeat hits — indexable routes 3 days
     (+ stale-while-revalidate / stale-if-error), noindex/plain shells
     1 hour; see the header block at the end of the transform. The old
     internal caches.default match/put pair is gone: put duplicated
     the zone cache at clone+store CPU cost, and match without put
     would be dead weight once pre-existing entries expire. Deploys
     that change the shell need a head-URL purge (never purge-all).
     The one response kept out of the edge cache is the transient
     degraded shell served when a translated article pack fails to
     load (noEdgeCache below). */
  let noEdgeCache = false;
  // Start the prerender chunk fetch now so it overlaps next(); it never
  // rejects (loadChunk fails open to null). Only for known, allowlisted,
  // indexable routes on GET — 404/301/noindex/HEAD/non-allowlisted
  // routes never fetch a chunk.
  let chunkPromise = null;
  try {
    if (
      decision.action === "route" &&
      context.request.method === "GET" &&
      context.env &&
      context.env.ASSETS &&
      url
    ) {
      const m0 = META.routes && META.routes[decision.path];
      /* Localized routes derive bodyClass statically and only fetch the
         English prerender chunk when DEPTH_INDEX[locale] covers that
         chunk (for localizeEntryDepth). Articles, home, plain shells and
         locales/chunks without depth packs skip the chunk fetch entirely. */
      if (
        m0 &&
        !m0.x &&
        prerenderAllowed(decision.path, m0) &&
        (!decision.locale || localeNeedsPrerenderChunk(decision.locale, decision.plain, decision.path, m0))
      ) {
        chunkPromise = loadChunk(context.env, url.origin, chunkFileForPath(decision.path), decision.path);
      }
    }
  } catch (e) {
    chunkPromise = null;
  }
  let res;
  try {
    res = await context.next();
  } catch (e) {
    throw e;
  }
  let html = null;
  try {
    if (context.request.method === "HEAD") {
      /* HEAD parity: same cache headers as the GET for this route, so
         the zone cache can answer HEAD from the cached GET (and cache
         the HEAD itself) instead of invoking the transform path.
         Body/headers otherwise untouched. */
      if (decision.action !== "route" || res.status !== 200) return res;
      const ctH = res.headers.get("content-type") || "";
      if (ctH.indexOf("text/html") < 0) return res;
      const mH = META.routes && META.routes[decision.path];
      if (!mH) return res;
      const headersH = new Headers(res.headers);
      headersH.delete("etag");
      headersH.delete("last-modified");
      ensureHtmlCharset(headersH);
      if (mH.x || decision.plain) {
        headersH.set("x-robots-tag", "noindex");
        headersH.set("cache-control", "public, max-age=0, s-maxage=3600");
      } else {
        headersH.set("cache-control",
          "public, max-age=0, s-maxage=259200, stale-while-revalidate=86400, stale-if-error=86400");
      }
      return new Response(null, { status: res.status, statusText: res.statusText, headers: headersH });
    }
    if (context.request.method !== "GET") return res;
    if (res.status !== 200) return res;
    const ct = res.headers.get("content-type") || "";
    if (ct.indexOf("text/html") < 0) return res;
    const path =
      decision.action === "route"
        ? decision.path
        : (url || new URL(context.request.url)).pathname;
    const m = META.routes && META.routes[path];
    if (!m) return res;
    html = await res.text();
    // res body is consumed from here on: never return res itself again
    // (Workers throws "Body is unusable" -> 1101). Every path below
    // builds a fresh Response from html/out, including fail-open.
    // Chunk first (fetch already overlapped next()): the entry's FAQ
    // pairs belong in the head JSON-LD that rewritePage emits.
    let entry = null;
    if (chunkPromise && !m.x) {
      try {
        const chunk = await chunkPromise;
        entry = chunk && validEntry(chunk);
      } catch (e) {
        entry = null; /* fail open to meta-only */
      }
    }
    let out;
    let plainLocale = false;
    if (decision.locale && url) {
      /* Class only: the English prerender body is never injected on a
         localized route (it would show English text), but the body view
         class (focus / studio-focus / catv / blogv / pagev) must be, or
         the home view paints first. A translated article replaces this
         with its own localized entry below. */
      const enEntry = entry;
      if (entry) {
        entry = { bodyClass: entry.bodyClass, slots: [], faq: null };
      } else if (!m.x && prerenderAllowed(path, m)) {
        const bc = staticBodyClass(path, m);
        if (bc !== null) entry = { bodyClass: bc, slots: [], faq: null };
      }
      const cfgL = I18N_LOCALES[decision.locale] || {};
      if (decision.plain || (m.k === "article" && !(I18N_BLOG && I18N_BLOG[path.slice("/blog/".length)] &&
          I18N_BLOG[path.slice("/blog/".length)].indexOf(decision.locale) >= 0))) {
        /* Untranslated / utility route: localized shell only. Canonical
           stays the English URL, no hreflang cluster, always noindex. */
        out = rewritePage(html, path, m, null);
        out = localizeHtml(out, decision.locale, path, null, null, null, true);
        plainLocale = true;
      } else if (m.k === "article") {
        const slug = path.slice("/blog/".length);
        const art = context.env && context.env.ASSETS
          ? await loadI18nBlogArticle(context.env, url.origin, decision.locale, slug) : null;
        if (!art) {
          /* Index said translated but the pack could not be loaded (rate
             limit, cold asset fetch). Do NOT 301 to English: the client
             heals a saved locale back to /<lang>/..., so the redirect
             looped. Serve the localized shell (SPA renders the article)
             and keep this response out of the edge cache. */
          out = rewritePage(html, path, m, null);
          out = localizeHtml(out, decision.locale, path, null, null, null, true);
          noEdgeCache = true;
        } else {
        const mL = Object.assign({}, m, { t: art[0] + " — Stackpile", d: art[1], n: art[0] });
        out = rewritePage(html, "/" + decision.locale + path, mL, null, cfgL.hreflang || decision.locale);
        out = localizeHtml(out, decision.locale, path, null, I18N_BLOG[slug]);
        let artBody = art[2];
        try { artBody = localizeInternalLinks(artBody, decision.locale); } catch (e) { /* fail open */ }
        entry = validEntry({ b: "pagev", s: { pageBody: artBody } });
        }
      } else {
        const loc = context.env && context.env.ASSETS
          ? await loadI18nEntry(context.env, url.origin, decision.locale, path, path === "/")
          : { entry: null, faq: null };
        const entryL = loc.entry;
        /* Localized depth: translated How-to / FAQ / controls / related
           links where a depth pack covers every segment of a slot. */
        let depthFaq = null;
        if (enEntry && entryL && m.k !== "home" && DEPTH_INDEX && DEPTH_INDEX[decision.locale]) {
          try {
            const depth = await loadI18nDepth(context.env, url.origin, decision.locale, path);
            if (depth) {
              const nameOf = await loadPackToolNamer(context.env, url.origin, decision.locale);
              const de = localizeEntryDepth(enEntry, depth, decision.locale, nameOf);
              if (de.slots.length) entry = { bodyClass: de.bodyClass, slots: de.slots, faq: null };
              depthFaq = de.faq;
            }
          } catch (e) { /* fail open to head + H1 only */ }
        }
        /* n = localized route name so schema/breadcrumb names are in the
           page language; lang -> inLanguage + og:locale. */
        const mL = entryL
          ? Object.assign({}, m, { t: entryL[0], d: entryL[1], n: entryL[2] || m.n })
          : m;
        out = rewritePage(html, "/" + decision.locale + (path === "/" ? "/" : path), mL, depthFaq,
          cfgL.hreflang || decision.locale);
        out = localizeHtml(out, decision.locale, path, entryL, null, loc.faq);
      }
    } else {
      out = rewritePage(html, path, m, entry && entry.faq);
      /* hreflang cluster on English indexable routes; articles only
         list locales that actually have the translation (Batch 3). */
      if (!m.x) {
        const only = m.k === "article"
          ? (I18N_BLOG && I18N_BLOG[path.slice("/blog/".length)]) : null;
        if (m.k !== "article" || (only && only.length)) {
          out = repOnce(out, /(<link rel="canonical"[^>]*>)/,
            "$1\n    " + hreflangLinks(path, only));
        }
      }
    }
    /* Demote shell headings BEFORE body injection: same-length tag
       edits, and injected article/blog H1s stay untouched. Running
       it after injection copied the ~930KB /blog response per edit. */
    try { out = demoteShellHeadings(out, path, m); } catch (e) { /* keep original */ }
    /* Crawlable language links on every indexable route (not on
       noindex utility routes or plain, untranslated locale shells). */
    if (!m.x && !plainLocale) {
      try {
        const navOnly = m.k === "article"
          ? (I18N_BLOG && I18N_BLOG[path.slice("/blog/".length)]) : null;
        if (m.k !== "article" || (navOnly && navOnly.length)) {
          out = addLanguageNav(out, path, navOnly, decision.locale || "en");
        }
      } catch (e) { /* nav is additive: fail open */ }
    }
    let injected = false;
    if (entry) {
      try {
        const withBody = injectBody(out, entry, Boolean(decision.locale && path !== "/"));
        if (withBody) {
          out = withBody;
          injected = true;
        }
      } catch (e) {
        /* keep meta + FAQ schema output */
      }
    }
    const headers = new Headers(res.headers);
    headers.delete("content-length");
    headers.delete("content-encoding");
    // The served body is always rewritten (per-route meta, hreflang,
    // localization, prerender), so the shell ETag/Last-Modified never
    // describe it. Keeping them lets revalidation 304 a stale body —
    // e.g. a localized page whose translation pack changed while the
    // shell did not. Drop them on every rewritten response.
    headers.delete("etag");
    headers.delete("last-modified");
    ensureHtmlCharset(headers);
    if (m.x || plainLocale) headers.set("x-robots-tag", "noindex");
    if (decision.action === "route" && !noEdgeCache) {
      headers.set("cache-control", (m.x || plainLocale)
        ? "public, max-age=0, s-maxage=3600"
        : "public, max-age=0, s-maxage=259200, stale-while-revalidate=86400, stale-if-error=86400");
    }
    return new Response(out, { status: res.status, statusText: res.statusText, headers });
  } catch (e) {
    // Fail open with a fresh response if the body was already read;
    // only return res untouched when it was never consumed.
    if (html === null) return res;
    try {
      const headers = new Headers(res.headers);
      headers.delete("content-length");
      headers.delete("content-encoding");
      ensureHtmlCharset(headers);
      return new Response(html, { status: res.status, statusText: res.statusText, headers });
    } catch (e2) {
      return res;
    }
  }
}
