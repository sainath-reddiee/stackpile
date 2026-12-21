/* Localized "depth" segments: one source of truth for how English
   prerender HTML is split into translatable text segments and keyed.

   Used by BOTH the edge middleware (functions/_middleware.js imports it)
   and scripts/generate-i18n-depth.js (reads this file as text, strips the
   trailing export line and evaluates it in a vm), so the extractor and the
   runtime can never disagree about segment boundaries or hashes.

   Keep this file dependency-free, ES5-compatible and free of top-level
   side effects. The ONLY export statement must stay the last line. */

/* cyrb53 (public domain) -> 53-bit hash, base36. ~49k unique segments:
   collision odds ~1e-7, versus ~28% for a 32-bit hash. */
function segHash(str) {
  var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (var i = 0; i < str.length; i++) {
    var ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

function decodeEntities(s) {
  return s
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, "\u00a0")
    .replace(/&amp;/g, "&");
}
function encodeText(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function encodeAttr(s) {
  return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}
function normSeg(t) {
  return decodeEntities(t).replace(/\s+/g, " ").trim();
}

/* A segment is translatable prose when it has two Latin letters in a
   row AND is not an identifier-like single token (JSON, dbt_run, v2.1,
   file.ext, SELECT, URLs). Plain single words (Copy, Run, Download)
   stay translatable. */
function isTranslatable(seg) {
  if (!/[A-Za-z]{2}/.test(seg)) return false;
  if (/^https?:\/\//i.test(seg)) return false;
  if (!/\s/.test(seg)) {
    if (/^[A-Za-z][a-z]+[.,:;!?]?$/.test(seg)) return true; // Copy, Run, copy
    return false; // JSON, dbt_run, v2.1, a.b, CSV, SELECT
  }
  return true;
}

/* Split HTML into [outside, protected, outside, ...]: <code>, <pre>,
   <kbd>, <samp> and <script>/<style> are never translated. Even indexes
   are translatable regions. */
var PROTECTED_RE = /(<(code|pre|kbd|samp|script|style)\b[^>]*>[\s\S]*?<\/\2>)/gi;
function splitProtected(html) {
  return html.split(PROTECTED_RE).filter(function (_, i) { return i % 3 !== 2; });
}

/* Anchors to /tool/<id>: the text is a tool NAME, resolved from the
   localized tool-name pack, never sent for translation. */
var TOOL_LINK_RE = /(<a\b[^>]*\bhref="\/tool\/([a-z0-9-]+)"[^>]*>)([^<]*)(<\/a>)/g;

var ATTR_RE = /(\s(?:placeholder|aria-label|title|alt)=")([^"]*)(")/g;

/* Every translatable segment of one slot's HTML, in document order
   (duplicates kept; callers dedupe). Text nodes first, then the
   placeholder / aria-label / title / alt attributes. */
function slotSegments(html) {
  var out = [];
  /* Text-only slots (catSub, blogCount...) have no surrounding tags:
     wrap so the ">text<" scan sees them. */
  var parts = splitProtected(">" + html + "<");
  for (var i = 0; i < parts.length; i += 2) {
    var region = parts[i].replace(TOOL_LINK_RE, "$1$4");
    region.replace(/>([^<>]+)</g, function (m, t) {
      var seg = normSeg(t);
      if (isTranslatable(seg)) out.push(seg);
      return m;
    });
    region.replace(ATTR_RE, function (m, a, v, c) {
      var seg = normSeg(v);
      if (isTranslatable(seg)) out.push(seg);
      return m;
    });
  }
  return out;
}

/* Translate one slot's HTML. get(seg) -> translated string or
   null/undefined when missing. nameOf(toolId) -> localized tool name or
   null (left English: a tool name is a proper noun, not prose).
   Returns {html, hit, missing}. */
function translateSlot(html, get, nameOf) {
  var hit = 0, missing = 0;
  var parts = splitProtected(">" + html + "<");
  var out = "";
  for (var i = 0; i < parts.length; i++) {
    var region = parts[i];
    if (i % 2 === 1) { out += region; continue; }
    region = region.replace(TOOL_LINK_RE, function (m, open, id, text, close) {
      var nm = nameOf ? nameOf(id) : null;
      return open + (nm ? encodeText(nm) : text) + close;
    });
    // Mark the already-localized tool-link text so the text pass skips
    // it: swap the tool-link text for a sentinel-free protected copy.
    var linkTexts = [];
    region = region.replace(TOOL_LINK_RE, function (m, open, id, text, close) {
      linkTexts.push(text);
      return open + "\u0000" + (linkTexts.length - 1) + "\u0000" + close;
    });
    region = region.replace(/>([^<>]+)</g, function (m, t) {
      if (t.indexOf("\u0000") >= 0) return m;
      var seg = normSeg(t);
      if (!isTranslatable(seg)) return m;
      var tr = get(seg);
      if (tr == null || tr === "") { missing++; return m; }
      hit++;
      var lead = t.match(/^\s*/)[0], trail = t.match(/\s*$/)[0];
      return ">" + lead + encodeText(tr) + trail + "<";
    });
    region = region.replace(ATTR_RE, function (m, a, v, c) {
      var seg = normSeg(v);
      if (!isTranslatable(seg)) return m;
      var tr = get(seg);
      if (tr == null || tr === "") { missing++; return m; }
      hit++;
      return a + encodeAttr(tr) + c;
    });
    region = region.replace(/\u0000(\d+)\u0000/g, function (m, n) { return linkTexts[Number(n)]; });
    out += region;
  }
  return { html: out.slice(1, -1), hit: hit, missing: missing };
}

export { segHash, normSeg, isTranslatable, slotSegments, translateSlot, encodeText, decodeEntities };
