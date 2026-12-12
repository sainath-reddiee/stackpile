/* Batch B2 studio finishing: pure-helper + structural tests.
   Slices the SPB2 block out of app-part-10.js between its markers so
   the shipped code is tested, not a copy.
   Run: node tests/pdf-b2.test.mjs */
import fs from "node:fs";
import assert from "node:assert";

const root = new URL("../", import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, root), "utf8");
const src = read("assets/js/app-part-10.js");
const a = src.indexOf("/*SPB2-PURE-START*/"), b = src.indexOf("/*SPB2-PURE-END*/");
assert(a >= 0 && b > a, "SPB2 pure markers present");
const SPB2 = new Function(src.slice(a, b) + "; return SPB2;")();
let n = 0;
const eq = (got, want, msg) => { assert.deepStrictEqual(got, want, msg); n++; };
const ok = (cond, msg) => { assert.ok(cond, msg); n++; };

/* initials */
eq(SPB2.initials("Alex Morgan"), "A.M.", "initials two names");
eq(SPB2.initials("  priya   sharma-rao "), "P.S.", "initials spacing/hyphen");
eq(SPB2.initials(""), "", "initials empty");
eq(SPB2.initials("Madonna"), "M.", "initials single");

/* annotation boxes, hit, move, resize */
const rect = { type: "rect", x: 0.1, y: 0.1, x2: 0.4, y2: 0.3 };
eq(SPB2.annBox(rect), { x: 0.1, y: 0.1, x2: 0.4, y2: 0.3 }, "rect box");
const note = { type: "note", x: 0.5, y: 0.5, text: "Check this figure", size: 0.03 };
ok(SPB2.annBox(note).x2 > 0.66 && SPB2.annBox(note).y2 > 0.55, "note box has area");
const list = [rect, note, { type: "text", x: 0.1, y: 0.1, text: "Top", size: 0.03 }];
eq(SPB2.hitAnn(list, 0.12, 0.11), 2, "hit picks topmost");
eq(SPB2.hitAnn(list, 0.55, 0.52), 1, "hit note");
eq(SPB2.hitAnn(list, 0.9, 0.9), -1, "hit miss");
const moved = SPB2.moveAnn({ type: "rect", x: 0.8, y: 0.8, x2: 0.95, y2: 0.95 }, 0.5, 0.5);
ok(moved.x2 <= 1 && moved.y2 <= 1, "move clamps on-page");
const draw = { type: "draw", pts: [[0.1, 0.1], [0.3, 0.2]] };
SPB2.moveAnn(draw, 0.1, 0.05);
ok(Math.abs(draw.pts[0][0]-0.2)<1e-9 && Math.abs(draw.pts[1][1]-0.25)<1e-9, "draw move shifts points");
const rs = SPB2.resizeAnn({ type: "rect", x: 0.1, y: 0.1, x2: 0.3, y2: 0.2 }, 0.5, 0.45);
eq([rs.x2, rs.y2], [0.5, 0.45], "shape resize");
const rt = SPB2.resizeAnn({ type: "text", x: 0.1, y: 0.1, text: "Hi", size: 0.03 }, 0.3, 0.1 + 0.075);
ok(rt.size > 0.03, "text resize scales font");
const ri = SPB2.resizeAnn({ type: "image", x: 0.1, y: 0.1, iw: 0.2, ih: 0.1 }, 0.5, 0.3);
ok(Math.abs(ri.iw-0.4)<1e-9 && Math.abs(ri.ih-0.2)<1e-9, "image resize keeps aspect");
const snap = SPB2.snapshot([{ type: "image", x: 0, y: 0, iw: 0.2, img: { big: 1 } }]);
ok(!("img" in snap[0]), "snapshot strips image objects for history");

/* redaction terms + colour */
eq(SPB2.parseRedactTerms(" acct-1, Asha Verma\nacct-1; a@b.example "), ["acct-1", "Asha Verma", "a@b.example"], "multi-term parse + dedupe");
eq(SPB2.parseRedactTerms(""), [], "empty terms");
eq(SPB2.termHits("Contact ASHA VERMA today", ["asha verma", "other"]), ["asha verma"], "term hits case-insensitive");
eq(SPB2.redactColour("white"), "#ffffff", "white box");
eq(SPB2.redactColour("nonsense"), "#000000", "colour fallback black");

/* invert + sign scopes (parser stub mirrors spParsePages contract) */
const parse = (spec, total) => {
  const pages = [];
  for (const tok of spec.split(",")) {
    const m = tok.trim().match(/^(\d+)(?:-(\d+))?$/);
    if (!m) return { error: "bad token " + tok };
    const lo = +m[1], hi = m[2] ? +m[2] : lo;
    if (lo < 1 || hi > total || hi < lo) return { error: "range " + tok };
    for (let i = lo; i <= hi; i++) if (!pages.includes(i)) pages.push(i);
  }
  return { pages };
};
eq(SPB2.invertPages("all", "", 3, parse).pages, [1, 2, 3], "invert all");
eq(SPB2.invertPages("odd", "", 5, parse).pages, [1, 3, 5], "invert odd");
eq(SPB2.invertPages("even", "", 5, parse).pages, [2, 4], "invert even");
eq(SPB2.invertPages("range", "2,4-5", 6, parse).pages, [2, 4, 5], "invert range");
ok(SPB2.invertPages("range", "", 6, parse).error.includes("Type the pages"), "invert empty range named");
ok(SPB2.invertPages("range", "9", 6, parse).error, "invert out-of-range error");
eq(SPB2.signPages("all", "", 3, parse).pages, [1, 2, 3], "sign all");
eq(SPB2.signPages("list", "1,3-4", 5, parse).pages, [1, 3, 4], "sign list");
eq(SPB2.signPages("single", "", 4, parse).pages, [4], "sign blank = last");
ok(SPB2.signPages("single", "9", 4, parse).error.includes("isn't in this PDF"), "sign bad page named");
ok(SPB2.signPages("list", "", 4, parse).error.includes("Type the pages"), "sign empty list named");

/* saved signature + field navigation */
ok(SPB2.savedSigValid({ kind: "typed", text: "Alex Morgan" }), "saved typed valid");
ok(SPB2.savedSigValid({ kind: "drawn", dataUrl: "data:image/png;base64,AA" }), "saved drawn valid");
ok(!SPB2.savedSigValid({ kind: "drawn", dataUrl: "https://example.invalid/x.png" }), "saved drawn rejects remote");
ok(!SPB2.savedSigValid(null), "saved null invalid");
eq(SPB2.fieldNav(0, 3, 1), 1, "field next");
eq(SPB2.fieldNav(2, 3, 1), 0, "field next wraps");
eq(SPB2.fieldNav(0, 3, -1), 2, "field prev wraps");
eq(SPB2.fieldNav(-1, 3, 1), 0, "field nav from none");
eq(SPB2.fieldNav(0, 0, 1), -1, "field nav empty");

/* structural: options exist in tool files and are read by engines */
const studio = read("assets/tools/pdf/pdf-studio.js");
const app02 = read("assets/js/app-02.js");
for (const id of ["psRedoAnn", "psDeleteSel", "psThumbs", "psInitials", "psSigSavedUse", "psFieldNext", "psFieldPrev", "psFlattenForm", "psRedactColour"]) {
  ok(studio.includes(id), "studio extras has " + id);
  ok(app02.includes(id), "studio logic wires " + id);
}
ok(studio.includes('data-pstool="select"') && studio.includes('data-pstool="note"'), "select + sticky tools present");
ok(app02.includes("pushHist") && app02.includes("SPB2.hitAnn") && app02.includes("SPB2.parseRedactTerms"), "studio uses SPB2 helpers");
const sign = read("assets/tools/pdf/pdf-sign.js"), invert = read("assets/tools/pdf/pdf-invert.js"),
  form = read("assets/tools/pdf/pdf-formfill.js"), secure = read("assets/tools/pdf/pdf-secure-redact.js"),
  engine = read("assets/js/app-part-12.js");
for (const id of ["fpSignScope", "fpStyle", "fpColor", "fpInitials", "fpRemember", "fpUseSaved"]) {
  ok(sign.includes(id) && engine.includes(id), "sign option wired " + id);
}
for (const id of ["fpScope", "fpRange", "fpDpi", "fpPreserveImages"]) {
  ok(invert.includes(id) && engine.includes(id), "invert option wired " + id);
}
ok(form.includes("fpFlatten") && engine.includes("fpFlatten"), "form flatten toggle wired");
ok(secure.includes("fpRedactColour") && engine.includes("fpRedactColour"), "redact colour wired");
ok(engine.includes("SPB2.invertPages") && engine.includes("SPB2.signPages") && engine.includes("SPB2.parseRedactTerms"), "engines use SPB2 scopes");

/* blog guides exist and link their tools */
const articles = read("assets/js/app-part-13.js");
for (const [slug, tool] of [["sign-pdf-initials-saved-signature", "pdf-sign"], ["fill-pdf-form-flatten-or-keep-fillable", "pdf-formfill"], ["redact-pdf-several-terms-box-colour", "pdf-secure-redact"], ["invert-pdf-colours-pages-dpi-preserve-photos", "pdf-invert"]]) {
  ok(articles.includes(slug) && articles.includes("/tool/" + tool), "blog guide " + slug);
}

/* thumbmark naming: two distinct tools, neither renamed */
ok(read("assets/tools/business-and-finance/thumbmark.js").includes("Thumbmark Maker"), "thumbmark impression tool keeps its name");
ok(read("assets/tools/images/thumbnail-outline.js").includes("Thumbnail Outline Maker"), "thumbnail outline keeps its name");

console.log("pdf-b2 tests: " + n + " assertions passed");
