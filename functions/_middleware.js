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
 */
import META from "./route-meta.js";

const ORIGIN = "https://stackpile.dev";
const OG_IMAGE = ORIGIN + "/assets/img/og-image.png";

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
  return out;
}

export async function onRequest(context) {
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
    const url = new URL(context.request.url);
    const path = url.pathname;
    const m = META.routes && META.routes[path];
    if (!m) return res;
    const html = await res.text();
    const out = rewrite(html, path, m);
    if (out === html) return res;
    const headers = new Headers(res.headers);
    headers.delete("content-length");
    headers.delete("content-encoding");
    return new Response(out, { status: res.status, statusText: res.statusText, headers });
  } catch (e) {
    return res;
  }
}
