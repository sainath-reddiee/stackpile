/* DELTA 1: Merge PDF per-side crop drag-box.
   Pure geometry helpers sliced from the shipped SPB2 block (same
   pattern as gap-batch), plus pdf-lib output verification using the
   pdf-lib copy bundled in index.html. Fixtures are fictional pages
   built here. Run: node tests/delta1-merge-crop.test.mjs */
import fs from "node:fs";
import assert from "node:assert";
const root = new URL("../", import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, root), "utf8");
let n = 0;
const eq = (got, want, msg) => { assert.deepStrictEqual(got, want, msg); n++; };
const ok = (cond, msg) => { assert.ok(cond, msg); n++; };
const near = (got, want, msg) => { assert.ok(Math.abs(got - want) < 0.01, msg + " got " + got + " want " + want); n++; };

const src10 = read("assets/js/app-part-10.js");
const src12 = read("assets/js/app-part-12.js");
const a = src10.indexOf("/*SPB2-PURE-START*/"), b = src10.indexOf("/*SPB2-PURE-END*/");
const SPB2 = new Function(src10.slice(a, b) + "; return SPB2;")();

/* ---- pure geometry ---- */
const CROP = { left: 10, right: 20, top: 5, bottom: 15, allPages: true };
eq(SPB2.mergeCropNormalize(CROP), CROP, "normalize keeps valid crop");
eq(SPB2.mergeCropNormalize(null), { left: 0, right: 0, top: 0, bottom: 0, allPages: true }, "null = no crop, all-pages default");
eq(SPB2.mergeCropNormalize({ left: -5, right: "x", top: 200 }).left, 0, "negative side clamped");
{
  const squeezed = SPB2.mergeCropNormalize({ left: 80, right: 80, top: 0, bottom: 0 });
  near(squeezed.left + squeezed.right, 95, "opposing pair scaled to keep 5% width");
  near(squeezed.left, squeezed.right, "pair scaled proportionally");
}
eq(SPB2.mergeCropForFile({ __spCrop: 12 }),
   { left: 12, right: 12, top: 12, bottom: 12, allPages: true }, "legacy uniform inset still counts");
eq(SPB2.mergeCropForFile({ __spCrop: 12, __spCropSides: CROP }), CROP, "per-side value wins over uniform");
eq(SPB2.mergeCropForFile({ __spCrop: 99 }).left, 40, "legacy uniform clamped to 40");
ok(SPB2.mergeCropActive(CROP) && !SPB2.mergeCropActive({ left: 0, right: 0, top: 0, bottom: 0 }), "active detection");
ok(SPB2.mergeCropApplies(CROP, 2), "all-pages crop applies to page 3");
ok(SPB2.mergeCropApplies({ ...CROP, allPages: false }, 0), "page-1-only applies to page 1");
ok(!SPB2.mergeCropApplies({ ...CROP, allPages: false }, 1), "page-1-only skips page 2");
eq(SPB2.mergeCropSummary(CROP), "Crop L10% · R20% · T5% · B15% · all pages", "summary all pages");
eq(SPB2.mergeCropSummary({ ...CROP, allPages: false }), "Crop L10% · R20% · T5% · B15% · page 1 only", "summary page 1 only");
eq(SPB2.mergeCropSummary(null), "No crop", "summary none");

/* Viewer sides -> page-coordinate sides per total rotation. */
eq(SPB2.mergeCropToPageSides(CROP, 0), CROP, "rot 0 identity");
{
  const p90 = SPB2.mergeCropToPageSides(CROP, 90);
  eq([p90.left, p90.right, p90.top, p90.bottom], [5, 15, 20, 10], "rot 90: page L=viewer T, R=B, T=R, B=L");
  const p180 = SPB2.mergeCropToPageSides(CROP, 180);
  eq([p180.left, p180.right, p180.top, p180.bottom], [20, 10, 15, 5], "rot 180 flips both axes");
  const p270 = SPB2.mergeCropToPageSides(CROP, 270);
  eq([p270.left, p270.right, p270.top, p270.bottom], [15, 5, 10, 20], "rot 270 inverse of 90");
  eq(SPB2.mergeCropToPageSides(CROP, -90), p270, "negative rotation normalised");
}

/* Rect inside a base box: L10/R20 of 400 wide, T5/B15 of 600 tall. */
{
  const r = SPB2.mergeCropRect({ x: 0, y: 0, width: 400, height: 600 }, CROP);
  eq([r.x, r.y, r.width, r.height], [40, 90, 280, 480], "crop rect points (y from bottom)");
  const off = SPB2.mergeCropRect({ x: 50, y: 50, width: 400, height: 600 },
    { left: 10, right: 10, top: 10, bottom: 10 });
  eq([off.x, off.y, off.width, off.height], [90, 110, 320, 480], "crop rect respects base offset");
}

/* Drag box fractions round-trip + drag steps. */
{
  const fr = SPB2.mergeCropFractions(CROP);
  eq([fr.x, fr.y, fr.w, fr.h], [0.1, 0.05, 0.7, 0.8], "fractions from sides");
  eq(SPB2.mergeCropFromFractions(fr, true), CROP, "fractions round-trip");
  const moved = SPB2.mergeCropDrag(CROP, "move", 5, 5);
  eq([moved.left, moved.right, moved.top, moved.bottom], [15, 15, 10, 10], "drag move shifts box");
  const clampedMove = SPB2.mergeCropDrag(CROP, "move", -50, 0);
  eq([clampedMove.left, clampedMove.right], [0, 30], "drag move clamps at page edge");
  const east = SPB2.mergeCropDrag(CROP, "e", -10, 0); /* pull right edge left */
  eq(east.right, 30, "drag east handle grows right crop");
  const nw = SPB2.mergeCropDrag(CROP, "nw", 5, 5);
  eq([nw.left, nw.top, nw.right, nw.bottom], [15, 10, 20, 15], "drag NW corner moves left+top only");
  const tiny = SPB2.mergeCropDrag(CROP, "e", -500, 0);
  near(100 - tiny.left - tiny.right, 5, "drag keeps at least 5% width");
}

/* Unify placement: crop first, cropped dimensions drive fit/fill/stretch. */
{
  const base = { x: 0, y: 0, width: 400, height: 600 };
  const a4 = SPB2.pageSizePt("a4");
  const fit = SPB2.mergeUnifyPlacement({ base, crop: CROP, fileRot: 0, pageRot: 0,
    sourceIndex: 0, unifyPt: a4, fit: "fit", margin: 0, keepOrient: true });
  eq([fit.ew, fit.eh, fit.dispW, fit.dispH], [280, 480, 280, 480], "fit uses cropped dims");
  near(fit.rect.h, a4[1], "fit fills height (cropped page is taller ratio)");
  near(fit.tx, fit.rect.x - 40 * fit.sx, "fit shifts content by left crop");
  near(fit.ty, fit.rect.y - 90 * fit.sy, "fit shifts content by bottom crop");
  const fill = SPB2.mergeUnifyPlacement({ base, crop: CROP, fileRot: 0, pageRot: 0,
    sourceIndex: 0, unifyPt: a4, fit: "fill", margin: 0, keepOrient: true });
  ok(fill.rect.w >= a4[0] - 0.01 && fill.rect.h >= a4[1] - 0.01, "fill covers from cropped dims");
  near(fill.rect.w / fill.rect.h, 280 / 480, "fill keeps cropped aspect");
  const stretch = SPB2.mergeUnifyPlacement({ base, crop: CROP, fileRot: 0, pageRot: 0,
    sourceIndex: 0, unifyPt: a4, fit: "stretch", margin: 10, keepOrient: true });
  eq([stretch.rect.w, stretch.rect.h], [a4[0] - 20, a4[1] - 20], "stretch exact with margin");
  near(stretch.sx, stretch.rect.w / 280, "stretch x-scale from cropped width");
  const page2 = SPB2.mergeUnifyPlacement({ base, crop: { ...CROP, allPages: false },
    fileRot: 0, pageRot: 0, sourceIndex: 1, unifyPt: a4, fit: "fit", margin: 0, keepOrient: true });
  eq([page2.ew, page2.eh, page2.cropped], [400, 600, false], "page-1-only: page 2 unifies uncropped");
  const rot = SPB2.mergeUnifyPlacement({ base, crop: CROP, fileRot: 90, pageRot: 0,
    sourceIndex: 0, unifyPt: a4, fit: "fit", margin: 0, keepOrient: true });
  eq([rot.ew, rot.eh], [320, 420], "rotate 90: page-coord cropped dims");
  eq([rot.dispW, rot.dispH], [420, 320], "rotate 90: displayed cropped dims swap");
  ok(rot.swap && rot.boxW < rot.boxH, "rotate 90: portrait page box, displayed landscape");
  eq([Math.round(rot.boxH), Math.round(rot.boxW)], [842, 595], "displayed size is landscape A4");
  near(rot.sx, rot.rect.h / 320, "rotate 90 x-scale maps to rect height");
}

/* ---- pdf-lib output verification (bundled engine from index.html) ---- */
const idx = read("index.html");
const m = idx.match(/data:application\/javascript;base64,([A-Za-z0-9+/=]+)/);
ok(m, "bundled pdf-lib found in index.html");
/* Evaluate in this realm: a vm realm's Array breaks pdf-lib's
   addPage([w,h]) instanceof check. */
new Function(Buffer.from(m[1], "base64").toString("utf8"))();
const PDFLib = globalThis.PDFLib;
ok(PDFLib && PDFLib.PDFDocument, "pdf-lib loaded");

async function fixture(pages, w = 400, h = 600) {
  const doc = await PDFLib.PDFDocument.create();
  for (let i = 0; i < pages; i++) {
    const p = doc.addPage([w, h]);
    p.drawRectangle({ x: 10, y: 10, width: w - 20, height: h - 20,
      color: PDFLib.rgb(0.9, 0.9, 0.9) });
  }
  return doc;
}
async function mergedCopy(src, crop, fileRot, idxs) {
  const out = await PDFLib.PDFDocument.create();
  const copied = await out.copyPages(src, idxs);
  copied.forEach((p, k) => {
    SPB2.mergeCropApply(p, crop, fileRot, idxs[k]);
    if (fileRot) p.setRotation(PDFLib.degrees(((p.getRotation().angle + fileRot) % 360 + 360) % 360));
    out.addPage(p);
  });
  return PDFLib.PDFDocument.load(await out.save());
}
function boxOf(page, which) {
  const bx = which === "media" ? page.getMediaBox() : page.getCropBox();
  return [bx.x, bx.y, bx.width, bx.height].map((v) => Math.round(v * 100) / 100);
}

{ /* L10/R20/T5/B15 on every page */
  const out = await mergedCopy(await fixture(3), CROP, 0, [0, 1, 2]);
  for (let i = 0; i < 3; i++) {
    eq(boxOf(out.getPage(i), "crop"), [40, 90, 280, 480], "all-pages CropBox page " + (i + 1));
    eq(boxOf(out.getPage(i), "media"), [40, 90, 280, 480], "all-pages MediaBox intersect page " + (i + 1));
  }
}
{ /* page 1 only */
  const out = await mergedCopy(await fixture(3), { ...CROP, allPages: false }, 0, [0, 1, 2]);
  eq(boxOf(out.getPage(0), "crop"), [40, 90, 280, 480], "page-1-only crops page 1");
  eq(boxOf(out.getPage(1), "crop"), [0, 0, 400, 600], "page-1-only leaves page 2");
  eq(boxOf(out.getPage(2), "media"), [0, 0, 400, 600], "page-1-only leaves page 3 media");
  const ranged = await mergedCopy(await fixture(3), { ...CROP, allPages: false }, 0, [1, 2]);
  eq(boxOf(ranged.getPage(0), "crop"), [0, 0, 400, 600], "range excluding page 1 crops nothing");
}
{ /* rotate composition: viewer L10 stays viewer-left after +90 CW.
     Page-coord sides become L5/R15/T20/B10 of 400x600. */
  const out = await mergedCopy(await fixture(1), CROP, 90, [0]);
  eq(boxOf(out.getPage(0), "crop"), [20, 60, 320, 420], "rotate 90 crop rect in page coords");
  eq(boxOf(out.getPage(0), "media"), [20, 60, 320, 420], "rotate 90 media intersect");
  eq(out.getPage(0).getRotation().angle, 90, "rotate 90 rotation kept");
  /* Displayed page is 600x400; viewer-left trim = page bottom 60 = 10% of 600. */
  near(60 / 600 * 100, CROP.left, "viewer-left percent preserved under rotation");
  const src = await fixture(1);
  src.getPage(0).setRotation(PDFLib.degrees(90));
  const inherent = await mergedCopy(src, CROP, 0, [0]);
  eq(boxOf(inherent.getPage(0), "crop"), [20, 60, 320, 420], "inherent /Rotate 90 maps the same way");
}
{ /* pre-existing offset CropBox inside a larger MediaBox */
  const src = await fixture(1, 500, 700);
  src.getPage(0).setCropBox(50, 50, 400, 600);
  const out = await mergedCopy(src, { left: 10, right: 10, top: 10, bottom: 10, allPages: true }, 0, [0]);
  eq(boxOf(out.getPage(0), "crop"), [90, 110, 320, 480], "crop measured from visible area");
  eq(boxOf(out.getPage(0), "media"), [90, 110, 320, 480], "media intersected to visible crop");
}
{ /* unify output through the shipped placement helper, as app-part-12 drives it */
  const src = await fixture(2);
  const out = await PDFLib.PDFDocument.create();
  const copied = await out.copyPages(src, [0, 1]);
  copied.forEach((p, k) => {
    const place = SPB2.mergeUnifyPlacement({ base: SPB2.mergeCropBase(p), crop: CROP,
      fileRot: 90, pageRot: p.getRotation().angle, sourceIndex: k,
      unifyPt: SPB2.pageSizePt("a4"), fit: "fill", margin: 0, keepOrient: true });
    p.setSize(place.boxW, place.boxH);
    p.setCropBox(0, 0, place.boxW, place.boxH);
    p.setMediaBox(0, 0, place.boxW, place.boxH);
    p.scaleContent(place.sx, place.sy);
    p.translateContent(place.tx, place.ty);
    p.setRotation(PDFLib.degrees(90));
    out.addPage(p);
  });
  const reloaded = await PDFLib.PDFDocument.load(await out.save());
  const pg = reloaded.getPage(0);
  eq(boxOf(pg, "crop"), [0, 0, 595.28, 841.89], "unify+rotate portrait box (displayed landscape A4)");
  eq(boxOf(pg, "media"), [0, 0, 595.28, 841.89], "unify+rotate media matches crop");
  eq(pg.getRotation().angle, 90, "unify+rotate rotation");
  eq(reloaded.getPageCount(), 2, "unify keeps both pages");
}

/* ---- wiring ---- */
ok(src10.includes("function spMergeCropEditor") && src10.includes("fq-crop"), "crop editor + card button wired");
ok(src10.includes("Apply to all pages of this file") && src10.includes("Only page 1 of this file"),
   "scope toggle labelled both ways");
ok(src10.includes("Uniform inset preset") && src10.includes("Apply to all sides"), "uniform preset kept");
ok(src10.includes("fq-crop-cancel") && src10.includes("fq-crop-apply"), "Cancel/Apply buttons");
ok(src10.includes("pointerdown") && src10.includes("touch-action:none"), "pointer/touch drag");
ok(src10.includes("spThumbUrl(doc,1,720)"), "first-page preview via pdf.js helper");
ok(src10.includes("var(--panel)") && src10.includes("var(--accent)"), "theme vars (dark mode) in editor");
ok(src12.includes("SPB2.mergeCropApply(p,fileCrop,fileRot,idxs[k])"), "merge applies per-side crop");
ok(src12.includes("SPB2.mergeUnifyPlacement"), "merge unify uses cropped placement");
ok(read("assets/tools/pdf/pdf-merge.js").includes("per-side crop editor"), "tool desc mentions crop editor");
const docs = read("assets/js/docs/more-4.js");
ok(docs.includes("Crop sides on a card") && docs.includes("Can I crop a file while merging it?"),
   "TOOL_DOCS steps/FAQ updated");
ok(read("assets/js/app-part-13.js").includes("Can I crop one file as it merges?"),
   "hand-written merge blog article updated");

console.log("delta1-merge-crop: " + n + " assertions passed");
