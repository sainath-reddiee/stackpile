/**
 * Shared registry helpers for the generators + docs validator (B9).
 *
 * One source of truth for:
 *  - docs load order: parsed from index.html script tags (the order the
 *    browser runs them), NOT alphabetical. Alphabetical loading made the
 *    thin more-7 copies win over the deep business-design entries for
 *    the 10 business duplicates, so blog meta excerpts came from thin
 *    leads while the live article used the deep lead.
 *  - article source files: app-part-13.js + articles-intent.js.
 *  - known tool ids / article slugs / page keys for validation, read
 *    from the generated route table plus the lazy-tool manifest, so
 *    office oc-* converters, studios and med-ri tools are known
 *    (validate-docs used to flag all of them as unknown).
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const JS_DIR = path.join(ROOT, "assets", "js");

/* Docs files in index.html load order, e.g. ["developer.js", ...]. */
function docsOrder() {
  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const out = [];
  const re = /<script src="\/assets\/js\/docs\/([a-z0-9-]+\.js)(?:\?[^"]*)?"><\/script>/g;
  let m;
  while ((m = re.exec(html))) out.push(m[1]);
  return out;
}

/* Files that carry literal {slug:"..."} article entries. */
function articleFiles() {
  return ["app-part-13.js", "articles-intent.js"]
    .map((n) => path.join(JS_DIR, n))
    .filter((p) => fs.existsSync(p));
}

/* Route table as generated (functions/route-meta.js). */
function routeTable() {
  try {
    const src = fs.readFileSync(path.join(ROOT, "functions", "route-meta.js"), "utf8");
    return JSON.parse(src.replace(/^export default /, "").replace(/;\s*$/, "")).routes || {};
  } catch (e) {
    return {};
  }
}

function knownIds() {
  const routes = routeTable();
  const tools = new Set();
  const articles = new Set();
  const pages = new Set();
  for (const p of Object.keys(routes)) {
    if (p.startsWith("/tool/")) tools.add(p.slice(6));
    else if (p.startsWith("/blog/")) articles.add(p.slice(6));
    else if (p.startsWith("/page/")) pages.add(p.slice(6));
  }
  try {
    const man = JSON.parse(
      fs.readFileSync(path.join(ROOT, "assets", "tools", "manifest.json"), "utf8")
    );
    Object.keys(man).forEach((id) => tools.add(id));
  } catch (e) {}
  /* Intent slugs exist before the first route-meta regen that includes
     them; scan the article files so validation never lags a regen. */
  for (const file of articleFiles()) {
    const text = fs.readFileSync(file, "utf8");
    const re = /\{slug:"([a-z0-9-]+)"/g;
    let m;
    while ((m = re.exec(text))) articles.add(m[1]);
    const re2 = /"slug":"([a-z0-9-]+)"/g;
    while ((m = re2.exec(text))) articles.add(m[1]);
  }
  return { tools, articles, pages };
}

/* The 18 shadowed TOOL_DOCS ids (B9 disposition: named, not deleted —
   deletions/merges are an owner decision; see README "Shadowed docs").
   validate-docs --all reports these as known shadows, and any NEW
   duplicate as an error, so the set cannot regrow silently. */
/* 18 ids were audited shadowed; pos-bill and gst-filing were already
   single-assignment when B9 re-checked (resolved before B9), leaving
   these 16. */
const SHADOWED_DOCS = [
  "gst-invoice", "invoice-gen", "receipt-gen",
  "credit-note", "proforma-invoice", "quote-gen", "timesheet-invoice",
  "vat-calc", "jwt", "hash", "encrypt-text", "api-key-gen", "file-hash",
  "thumbnail-outline", "whiteboard", "pdf-flip",
];

module.exports = { ROOT, JS_DIR, docsOrder, articleFiles, routeTable, knownIds, SHADOWED_DOCS };
