/* usage:
     node scripts/validate-docs.js assets/js/docs/more-1.js   (one file)
     node scripts/validate-docs.js --all                      (index order)
   Checks TOOL_DOCS shape against the real registry (route table +
   lazy manifest via scripts/lib-registry.js), so office oc-*,
   studios and med-ri tools are known ids — the old manifest+worklist
   set flagged all of them. Recipes are a shipped feature and are
   shape-checked, not rejected. Compare targets and FAQ
   [[tool|blog|page:id|label]] link targets must exist.
   --all loads docs in index.html order with a set-trap: the 18 known
   shadowed ids (B9 disposition, owner decision pending) are reported
   as warnings; any NEW duplicate assignment is an error.
   Exit 1 on errors only; warnings (faq<5, cheat missing, dash style)
   are reported but do not fail, so content batches can gate on
   errors while depth work is in flight. */
const fs = require("fs"), path = require("path"), vm = require("vm");
const { docsOrder, knownIds, SHADOWED_DOCS } = require("./lib-registry");

const arg = process.argv[2];
if (!arg) { console.error("give a docs file, or --all"); process.exit(2); }
const all = arg === "--all";
const files = all
  ? docsOrder().map((n) => path.join(__dirname, "..", "assets", "js", "docs", n))
  : [arg];

const known = knownIds();
const shadowed = new Set(SHADOWED_DOCS);
let errors = 0, warnings = 0;
const err = (id, m) => { errors++; console.log("  ERROR " + id + ": " + m); };
const warn = (id, m) => { warnings++; console.log("  warn  " + id + ": " + m); };
const isS = (x) => typeof x === "string" && x.trim().length > 0;

const assignments = new Map();
const store = {};
let currentFile = "";
const docsProxy = new Proxy(store, {
  set(t, k, v) {
    if (!assignments.has(k)) assignments.set(k, []);
    assignments.get(k).push(currentFile);
    t[k] = v;
    return true;
  },
});
const win = { TOOL_DOCS: docsProxy };
const ctx = vm.createContext({ window: win, TOOL_DOCS: docsProxy, console });
for (const file of files) {
  currentFile = path.basename(file);
  let src;
  try { src = fs.readFileSync(file, "utf8"); }
  catch (e) { console.error("cannot read " + file + ": " + e.message); process.exit(2); }
  try { vm.runInContext(src, ctx, { filename: file }); }
  catch (e) { console.error("PARSE/RUN ERROR " + file + ": " + e.message); process.exit(1); }
}
const D = store;

if (all) {
  for (const [id, where] of assignments) {
    if (where.length < 2) continue;
    if (shadowed.has(id))
      warn(id, "known shadowed duplicate (" + where.join(" -> ") +
        "); disposition named in README, deletion/merge is an owner decision");
    else
      err(id, "NEW duplicate TOOL_DOCS assignment (" + where.join(" -> ") +
        "); later copy silently wins — remove one or add to the shadowed disposition");
  }
  for (const id of SHADOWED_DOCS)
    if (!assignments.has(id) || assignments.get(id).length < 2)
      warn(id, "listed as shadowed but no longer duplicated — update SHADOWED_DOCS/README disposition");
}

const FAQ_LINK = /\[\[(tool|blog|page):([a-z0-9-]+)(?:\|([^\]]+))?\]\]/g;
for (const id of Object.keys(D)) {
  const d = D[id];
  if (!d || typeof d !== "object") { err(id, "entry is not an object"); continue; }
  if (!known.tools.has(id)) err(id, "unknown tool id");
  if (!isS(d.lead) || d.lead.length < 40 || d.lead.length > 320)
    warn(id, "lead missing or length not 40-320 (" + (d.lead || "").length + ")");
  if (!Array.isArray(d.steps) || d.steps.length < 2 || d.steps.length > 8 || !d.steps.every(isS))
    err(id, "steps needs 2-8 strings");
  if (d.tips && !(Array.isArray(d.tips) && d.tips.every(isS))) err(id, "tips shape");
  if (d.traps && !(Array.isArray(d.traps) && d.traps.every(isS))) err(id, "traps shape");
  if (!d.tips && !d.traps) err(id, "needs tips or traps");
  if (!Array.isArray(d.cheat) || !d.cheat.length) warn(id, "cheat needs at least one table");
  else d.cheat.forEach((t) => {
    if (!isS(t.t) || !Array.isArray(t.c) || !Array.isArray(t.r) || !t.r.length)
      err(id, "cheat table shape");
    else t.r.forEach((r) => {
      if (!Array.isArray(r) || r.length !== t.c.length)
        err(id, "cheat row width " + JSON.stringify(r).slice(0, 50));
    });
  });
  if (!Array.isArray(d.faq) || d.faq.length < 1 ||
      !d.faq.every((q) => Array.isArray(q) && q.length === 2 && isS(q[0]) && isS(q[1])))
    err(id, "faq needs 1+ [q,a] pairs");
  else {
    if (d.faq.length < 5) warn(id, "faq depth " + d.faq.length + " (<5, no FAQ schema yet)");
    for (const [q, a] of d.faq) {
      for (const text of [q, a]) {
        let m; FAQ_LINK.lastIndex = 0;
        while ((m = FAQ_LINK.exec(text))) {
          const set = m[1] === "tool" ? known.tools : m[1] === "blog" ? known.articles : known.pages;
          if (!set.has(m[2])) err(id, "faq link target does not exist: [[" + m[1] + ":" + m[2] + "]]");
        }
        const stripped = text.replace(FAQ_LINK, "");
        if (stripped.includes("[[")) err(id, "malformed faq link syntax: " + text.slice(0, 80));
      }
    }
  }
  if (!Array.isArray(d.related) || d.related.length < 2 ||
      !d.related.every((r) => known.tools.has(r)))
    err(id, "related needs 2+ existing ids: " +
      JSON.stringify((d.related || []).filter((r) => !known.tools.has(r))));
  if (Array.isArray(d.related) && d.related.includes(id)) err(id, "related includes itself");
  if (d.compare !== undefined) {
    if (!Array.isArray(d.compare)) err(id, "compare shape");
    else for (const c of d.compare) {
      /* Bare slug strings are a legacy form the renderers now
         normalise (comparePair); pairs are preferred for new copy. */
      const slug = typeof c === "string" ? c
        : (Array.isArray(c) && c.length === 2 && isS(c[0]) && isS(c[1])) ? c[1] : null;
      if (!slug) err(id, "compare entry shape " + JSON.stringify(c).slice(0, 60));
      else if (!known.articles.has(slug))
        err(id, "compare target is not an article slug: " + slug);
    }
  }
  if (d.recipes !== undefined) {
    if (!Array.isArray(d.recipes)) err(id, "recipes shape");
    else for (const r of d.recipes) {
      if (!r || !isS(r.t)) { err(id, "recipe needs a title"); continue; }
      if (r.note !== undefined && !isS(r.note)) err(id, "recipe note shape");
      if (r.input !== undefined && typeof r.input !== "string") err(id, "recipe input shape");
      if (r.run !== undefined && typeof r.run !== "boolean") err(id, "recipe run shape");
      if (r.set !== undefined) {
        if (!r.set || typeof r.set !== "object" || Array.isArray(r.set))
          err(id, "recipe set shape");
        else for (const [k, v] of Object.entries(r.set))
          if (typeof v !== "string" && typeof v !== "boolean")
            err(id, "recipe set value for " + k + " must be string/bool");
      }
    }
  }
  if (d.uses !== undefined && !(Array.isArray(d.uses) && d.uses.every(isS))) err(id, "uses shape");
  if (d.limits !== undefined && !(Array.isArray(d.limits) && d.limits.every(isS))) err(id, "limits shape");
  if (d.updated !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(d.updated)) err(id, "updated must be YYYY-MM-DD");
  const txt = JSON.stringify(d);
  if (/[^\d][\u2013\u2014]|[\u2013\u2014][^\d]/.test(txt)) warn(id, "contains en/em dash");
  if (/\b(certainly|absolutely|great question)\b/i.test(txt)) warn(id, "filler phrase");
}
console.log(Object.keys(D).length + " entries, " + errors + " errors, " + warnings + " warnings" +
  (all ? " (" + assignments.size + " assignments in index order)" : ""));
process.exit(errors ? 1 : 0);
