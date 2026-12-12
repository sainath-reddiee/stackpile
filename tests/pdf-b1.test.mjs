/* Batch B1 PDF core depth: pure-helper tests. Slices the SPB1 block out
   of app-part-10.js between its markers so the shipped code is tested,
   not a copy. Run: node tests/pdf-b1.test.mjs */
import fs from "node:fs";
import assert from "node:assert";

const src = fs.readFileSync(new URL("../assets/js/app-part-10.js", import.meta.url), "utf8");
const a = src.indexOf("/*SPB1-PURE-START*/"), b = src.indexOf("/*SPB1-PURE-END*/");
assert(a >= 0 && b > a, "SPB1 pure markers present");
const SPB1 = new Function(src.slice(a, b) + "; return SPB1;")();
let n = 0;
const eq = (got, want, msg) => { assert.deepStrictEqual(got, want, msg); n++; };

eq(SPB1.paperName(595.28, 841.89), "A4", "A4 name");
eq(SPB1.paperName(841.89, 595.28), "A4 landscape", "A4 landscape");
eq(SPB1.paperName(612, 792), "US Letter", "Letter");
eq(SPB1.paperName(500, 500), "", "unknown size unnamed");
assert(SPB1.pageSizeText(595.28, 841.89).includes("210 × 297 mm (A4)"), "page size text"); n++;

eq(SPB1.parseTerms("invoice, receipt\ntotal;  "), ["invoice", "receipt", "total"], "terms split");
eq(SPB1.parseTerms(""), [], "empty terms");

const texts = ["Invoice 42 total", "packing list", "RECEIPT and invoice", "notes"];
let m = SPB1.matchPages(texts, ["invoice", "receipt"], {});
eq(m.hits, [1, 3], "multi-term hits case-insensitive");
m = SPB1.matchPages(texts, ["invoice"], { caseSensitive: true });
eq(m.hits, [3], "case-sensitive hits");
m = SPB1.matchPages(texts, ["inv\\w+"], { regex: true });
eq(m.hits, [1, 3], "regex hits");
m = SPB1.matchPages(texts, ["("], { regex: true });
assert(m.error && m.error.includes("not a valid regular expression"), "bad regex named"); n++;

eq(SPB1.textSections([2, 4], 5, "keep").map(s => s.pages), [[1], [2, 3], [4, 5]], "at-match keep pre");
eq(SPB1.textSections([2, 4], 5, "attach").map(s => s.pages), [[1, 2, 3], [4, 5]], "at-match attach pre");
eq(SPB1.textSections([2, 4], 5, "drop").map(s => s.pages), [[2, 3], [4, 5]], "at-match drop pre");
eq(SPB1.textSections([1, 3], 3, "keep").map(s => s.pages), [[1, 2], [3]], "at-match first page");
eq(SPB1.textSections([], 3, "keep"), [], "at-match no hits");

const tree = [
  { title: "Ch 1", page: 0, children: [{ title: "1.1", page: 1, children: [{ title: "1.1.1", page: 2, children: [] }] }] },
  { title: "Ch 2", page: 4, children: [] },
];
eq(SPB1.flattenOutline(tree, 1).map(x => x.title), ["Ch 1", "Ch 2"], "outline level 1");
eq(SPB1.flattenOutline(tree, 2).map(x => x.title), ["Ch 1", "1.1", "Ch 2"], "outline level 2");
eq(SPB1.flattenOutline(tree, 99).map(x => x.title), ["Ch 1", "1.1", "1.1.1", "Ch 2"], "outline all levels");

eq(SPB1.bookmarkParts([{ title: "B", page: 3 }, { title: "A", page: 1 }, { title: "A2", page: 1 }], 6, "keep")
  .map(s => [s.title, s.pages]),
  [["Before first bookmark", [1]], ["A", [2, 3]], ["B", [4, 5, 6]]], "bookmark parts keep+dedupe+sort");
eq(SPB1.bookmarkParts([{ title: "A", page: 1 }], 3, "attach")[0].pages, [1, 2, 3], "bookmark attach");
eq(SPB1.bookmarkParts([{ title: "A", page: 1 }], 3, "drop")[0].pages, [2, 3], "bookmark drop");

eq(SPB1.sizeTargetBytes("2", "MB", "custom"), 2097152, "2 MB target");
eq(SPB1.sizeTargetBytes("500", "KB", "custom"), 512000, "500 KB target");
eq(SPB1.sizeTargetBytes("9", "MB", "1048576"), 1048576, "preset wins");
eq(SPB1.sizeTargetBytes("", "MB", "custom"), 0, "empty target");
eq(SPB1.sizeTargetBytes("-3", "MB", "custom"), 0, "negative target");
eq(SPB1.sizeLabel(2097152), "2 MB", "size label MB");
eq(SPB1.sizeLabel(512000), "500 KB", "size label KB");

const ladder = SPB1.compressLadder();
assert(ladder[0][0] === 220 && ladder[ladder.length - 1][0] === 40, "ladder range"); n++;
assert(ladder.every((s, i) => i === 0 || s[0] < ladder[i - 1][0]), "ladder descending dpi"); n++;

/* JPEG DPI: patch existing JFIF and insert when absent */
const jfif = new Uint8Array([0xFF, 0xD8, 0xFF, 0xE0, 0, 16, 0x4A, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xFF, 0xD9]);
let tagged = SPB1.jpegSetDpi(jfif, 300);
eq([tagged[13], tagged[14], tagged[15], tagged[16], tagged[17]], [1, 1, 44, 1, 44], "jpeg dpi patched");
const bare = new Uint8Array([0xFF, 0xD8, 0xFF, 0xDB, 0, 4, 0, 0]);
tagged = SPB1.jpegSetDpi(bare, 150);
eq([tagged[2], tagged[3], tagged[13], tagged[14], tagged[15]], [0xFF, 0xE0, 1, 0, 150], "jpeg dpi inserted");

/* PNG pHYs: build a minimal PNG (signature + IHDR + IEND) */
function chunk(type, data) {
  const out = new Uint8Array(12 + data.length), dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  out.set([...type].map(c => c.charCodeAt(0)), 4);
  out.set(data, 8);
  dv.setUint32(8 + data.length, SPB1.crc32(out.subarray(4, 8 + data.length)));
  return out;
}
const ihdr = chunk("IHDR", new Uint8Array(13)), iend = chunk("IEND", new Uint8Array(0));
const png = new Uint8Array(8 + ihdr.length + iend.length);
png.set([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A], 0);
png.set(ihdr, 8); png.set(iend, 8 + ihdr.length);
const pngTagged = SPB1.pngSetDpi(png, 300);
const physAt = 8 + ihdr.length;
eq(String.fromCharCode(...pngTagged.subarray(physAt + 4, physAt + 8)), "pHYs", "png pHYs inserted");
eq(new DataView(pngTagged.buffer, physAt + 8, 4).getUint32(0), Math.round(300 / 0.0254), "png ppm value");
eq(SPB1.pngSetDpi(pngTagged, 150).length, pngTagged.length, "png pHYs replaced not duplicated");

/* TIFF structure + resolution tags */
const rgba = new Uint8Array([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 9, 9, 9, 255]);
const tif = SPB1.tiffBytes(rgba, 2, 2, 300);
eq([tif[0], tif[1]], [0x49, 0x49], "tiff little endian");
const tdv = new DataView(tif.buffer, tif.byteOffset, tif.byteLength);
eq(tdv.getUint16(2, true), 42, "tiff magic");
const ifd = tdv.getUint32(4, true), count = tdv.getUint16(ifd, true);
const tags = {};
for (let i = 0; i < count; i++) {
  const e = ifd + 2 + i * 12;
  tags[tdv.getUint16(e, true)] = tdv.getUint32(e + 8, true);
}
eq(tags[256], 2, "tiff width"); eq(tags[257], 2, "tiff height");
eq(tdv.getUint32(tags[282], true), 300, "tiff XResolution dpi");
eq(tags[296], 2, "tiff resolution unit inch");
eq(tif.length, tags[273] + 12, "tiff strip size");

eq(SPB1.parsePagesOrdered("5,2-3",6).pages,[5,2,3],"merge range keeps typed order");
eq(SPB1.parsePagesOrdered("2,2,3-4",6).pages,[2,3,4],"merge range dedupes first occurrence");
assert(SPB1.parsePagesOrdered("9",6).error.includes("Page 9"),"merge range out-of-range named"); n++;
assert(SPB1.parsePagesOrdered("4-2",6).error.includes("backwards"),"merge range backwards named"); n++;
assert(SPB1.parsePagesOrdered("x",6).error.includes("isn't a page number"),"merge range bad token named"); n++;
console.log("pdf-b1 pure tests: " + n + " assertions passed");
