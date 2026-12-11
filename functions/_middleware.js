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
 * returns the original response untouched. It never changes the page
 * body, scripts or behaviour — only <head> meta.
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
 * requests pass through untouched. If the route table is missing or
 * implausibly small (bad/truncated generated file) the 404/redirect
 * logic disables itself and the middleware fails open to the old
 * behaviour rather than 404-ing the whole site.
 */
import META from "./route-meta.js";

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
]);

// Directory prefixes that are never page navigations.
const STATIC_PREFIXES = ["/assets/", "/functions/", "/.well-known/"];
const STATIC_DIRS = new Set(["/assets", "/functions", "/.well-known"]);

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
  if (method !== "GET" && method !== "HEAD") return { action: "pass" };
  if (!ROUTES) return { action: "pass" };
  let path = rawPath;
  try {
    path = decodeURIComponent(rawPath);
  } catch (e) {
    // Malformed percent-encoding: judge the raw path as-is.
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
      "x-robots-tag": "noindex",
    },
  });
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
function repOnce(html, re, replacement) {
  if (!re.test(html)) return html;
  return html.replace(re, replacement);
}

function catSlug(c) {
  return String(c).toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

function jsonLd(path, m) {
  const url = ORIGIN + path;
  const graph = [];
  if (m.k === "home") {
    graph.push({
      "@type": "WebSite",
      "@id": ORIGIN + "/#site",
      name: "Stackpile",
      url: ORIGIN + "/",
      description: m.d,
      inLanguage: "en",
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
      applicationCategory: m.c || "Utilities",
      operatingSystem: "Any (web browser)",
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
    return graph;
  }
  if (m.k === "article") {
    graph.push({
      "@type": "Article",
      headline: m.n,
      description: m.d,
      datePublished: m.dt,
      dateModified: m.dt,
      author: { "@type": "Person", name: "Sainath", url: "https://dataengineerhub.blog" },
      publisher: { "@type": "Organization", name: "Stackpile", url: ORIGIN + "/" },
      mainEntityOfPage: url,
    });
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Stackpile", item: ORIGIN + "/" },
        { "@type": "ListItem", position: 2, name: "Blog", item: ORIGIN + "/blog" },
        { "@type": "ListItem", position: 3, name: m.n, item: url },
      ],
    });
    return graph;
  }
  if (m.k === "category") {
    graph.push({
      "@type": "CollectionPage",
      name: m.n + " tools",
      description: m.d,
      url,
    });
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

function rewrite(html, path, m) {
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
  og("og:image", OG_IMAGE);
  tw("twitter:title", m.t);
  tw("twitter:description", m.d);
  tw("twitter:url", url);
  tw("twitter:image", OG_IMAGE);
  if (m.k === "article" && m.dt) {
    out = repOnce(
      out,
      /(<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>)/,
      '$1\n    <meta property="article:published_time" content="' + escAttr(m.dt) + '" />'
    );
  }
  const ld = '<script type="application/ld+json">' + safeJson({
    "@context": "https://schema.org",
    "@graph": jsonLd(path, m),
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

export async function onRequest(context) {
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
        headers: { location: decision.path + (url ? url.search : "") },
      });
    }
    if (decision.action === "notfound") {
      return notFoundResponse(context.request.method);
    }
  } catch (e) {
    // Fall through and serve the request the original way.
  }
  let res;
  try {
    res = await context.next();
  } catch (e) {
    throw e;
  }
  try {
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
    const html = await res.text();
    const out = rewrite(html, path, m);
    if (out === html && !m.x) return res;
    const headers = new Headers(res.headers);
    headers.delete("content-length");
    headers.delete("content-encoding");
    if (m.x) headers.set("x-robots-tag", "noindex");
    return new Response(out, { status: res.status, statusText: res.statusText, headers });
  } catch (e) {
    return res;
  }
}
