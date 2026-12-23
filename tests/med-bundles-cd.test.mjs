// Audit slice C regression tests: bundles med-ri-c.js + med-ri-d.js.
// Exact failing inputs from ~/workspace/stackpile-med-audit/audit-c-bundles-cd.md.
import { test } from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import vm from "node:vm";

const C_SRC = fs.readFileSync(new URL("../assets/js/med-ri-c.js", import.meta.url), "utf8");
const D_SRC = fs.readFileSync(new URL("../assets/js/med-ri-d.js", import.meta.url), "utf8");

function loadC() {
  const sandbox = { console };
  vm.createContext(sandbox);
  vm.runInContext(C_SRC, sandbox);
  return sandbox.OFFICE.medric;
}
const MS = loadC();

function fakeStorage(initial = {}, opts = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { if (opts.throwOnSet) throw new Error("QuotaExceededError"); map.set(k, String(v)); },
    removeItem: (k) => map.delete(k),
  };
}
function loadD(extra = {}) {
  const sandbox = { console, localStorage: fakeStorage(), ...extra };
  vm.createContext(sandbox);
  vm.runInContext(D_SRC, sandbox);
  return sandbox;
}

/* ---------------------------------------------------------- med-em-level-helper */
test("E/M: independent historian alone is not Limited data", () => {
  assert.equal(MS.dataLevel({ historian: true }), 0);
  // Problems Low + Risk Low + historian-only data must not lift MDM to Low.
  assert.equal(MS.mdmLevel(1, MS.dataLevel({ historian: true }), 1), 1); // median of 1,0,1
  assert.equal(MS.mdmLevel(1, MS.dataLevel({ historian: true }), 0), 0);
});
test("E/M: Limited needs a combination of 2 Category 1 items", () => {
  assert.equal(MS.dataLevel({ historian: true, notes: 1 }), 1);
  assert.equal(MS.dataLevel({ notes: 1 }), 0);
  assert.equal(MS.dataLevel({ notes: 1, results: 1 }), 1);
  assert.equal(MS.dataLevel({ orders: 2 }), 1);
  assert.equal(MS.dataLevel({ notes: 1, results: 1, historian: true }), 2); // 3 = moderate Cat 1
});
test("E/M: fractional counts are not half-items", () => {
  assert.equal(MS.dataLevel({ notes: 1.5, results: 1.5 }), 1); // floors to 1+1, not moderate
  assert.equal(MS.dataLevel({ notes: -2, results: 1 }), 0);
});
test("E/M: edited time table is validated", () => {
  const bad = { ...MS.EM_TIME_DEFAULT, "99215": 5 };
  assert.ok(MS.timeTableErrors("est", bad).length > 0);
  assert.equal(MS.timeCode("est", 25, bad), null); // was silently 99215
  assert.equal(MS.timeCode("est", 25, { ...MS.EM_TIME_DEFAULT, "99213": "" }), null);
  assert.deepEqual(MS.timeTableErrors("est", MS.EM_TIME_DEFAULT), []);
  assert.equal(MS.timeCode("est", 40, MS.EM_TIME_DEFAULT).code, "99215");
  assert.equal(MS.timeCode("new", 14, MS.EM_TIME_DEFAULT), null);
});

/* ---------------------------------------------------------- med-code-list-cleaner */
test("cleaner: no-decimal ICD codes are dotted, not HCPCS II", () => {
  for (const [raw, dotted] of [["E1165", "E11.65"], ["E1190", "E11.90"], ["I2590", "I25.90"], ["J4490", "J44.90"], ["A0090", "A00.90"], ["G4733", "G47.33"]]) {
    const r = MS.cleanCodes(raw);
    assert.equal(r.out[0], dotted, raw);
    assert.notEqual(r.items[0].type, "HCPCS II", raw);
  }
  // Ambiguous letter+4digit is flagged, and an HCPCS list can say so.
  assert.deepEqual(MS.cleanCodes("E1165").ambiguous, ["E1165"]);
  assert.deepEqual(MS.cleanCodes("I2590").ambiguous, []); // I is not an HCPCS letter
  const hc = MS.cleanCodes("J1100 J3490", { letterDigit: "hcpcs" });
  assert.deepEqual(hc.out, ["J1100", "J3490"]);
  assert.equal(hc.items[0].type, "HCPCS II");
  assert.equal(MS.codeType("E1165"), "ICD/HCPCS");
  assert.equal(MS.codeType("I2590"), "ICD10");
});
test("cleaner: all-numeric PCS is valid format", () => {
  const r = MS.cleanCodes("0016070 0DTJ0ZZ");
  assert.deepEqual(r.invalid, []);
  assert.equal(r.items.find((x) => x.raw === "0016070").type, "ICD-10-PCS");
});
test("cleaner: 0450 and 450 dedupe, first padding kept", () => {
  const r = MS.cleanCodes("0450 450");
  assert.deepEqual(r.out, ["0450"]);
  assert.equal(r.dups, 1);
  assert.deepEqual(MS.cleanCodes("450 0450").out, ["450"]);
  assert.deepEqual(MS.cleanCodes("e11.9 E119").out, ["E11.9"]);
});

/* ---------------------------------------------------------- med-charge-capture-audit */
test("charge: modifier CDM row does not claim the base key, either order", () => {
  const line = [{ row: 2, enc: "E1", code: "99213", mod: "", units: 1, charge: 95.5, rev: "0510", date: "2026-01-05" }];
  const modFirst = [{ code: "99213", mod: "25", price: 99 }, { code: "99213", mod: "", price: 95.5 }];
  const baseFirst = [...modFirst].reverse();
  for (const cdm of [modFirst, baseFirst]) {
    const r = MS.chargeAudit(line, cdm, {});
    assert.equal(r.findings.filter((f) => f.type === "PRICE_MISMATCH").length, 0);
  }
  // And the modifier line still prices from the modifier row.
  const r2 = MS.chargeAudit([{ ...line[0], mod: "25", charge: 99 }], modFirst, {});
  assert.equal(r2.findings.filter((f) => f.type === "PRICE_MISMATCH").length, 0);
});
test("charge: negative/zero units and negative charges are invalid, excluded from totals", () => {
  const cdm = [{ code: "99213", price: 150 }];
  const r = MS.chargeAudit([
    { row: 2, enc: "E1", code: "99213", units: -2, charge: -150, date: "2026-01-05" },
    { row: 3, enc: "E2", code: "99213", units: 0, charge: 150, date: "2026-01-05" },
    { row: 4, enc: "E3", code: "99213", units: 1, charge: 150, date: "2026-01-05" },
  ], cdm, {});
  assert.equal(r.byType.INVALID_LINE.count, 2);
  assert.equal(r.summary.overExposure, 0);
  assert.equal(r.summary.underRecovery, 0);
  assert.equal(r.summary.totalCharges, 150);
});
test("charge: percentile mode flags the outlier (19x2 + 1x50, p99)", () => {
  const lines = Array.from({ length: 19 }, (_, i) => ({ row: i + 2, enc: "E" + i, code: "J1100", units: 2, charge: 40, date: "2026-01-05" }));
  lines.push({ row: 99, enc: "EX", code: "J1100", units: 50, charge: 1000, date: "2026-01-05" });
  const r = MS.chargeAudit(lines, [{ code: "J1100", price: 20 }], { unitsMode: "pct", pct: 99, minSample: 10 });
  const out = r.findings.filter((f) => f.type === "UNITS_OUTLIER");
  assert.equal(out.length, 1);
  assert.equal(out[0].row, 99);
});
test("charge: orphan companion wording says 'in this file'", () => {
  const r = MS.chargeAudit([{ row: 2, enc: "E1", code: "99214", mod: "25", units: 1, charge: 210, date: "2026-01-05" }], [], {});
  const f = r.findings.find((x) => x.type === "ORPHAN_MODIFIER");
  assert.match(f.detail, /no companion line in this file/);
});

/* ---------------------------------------------------------- med-modifier-check */
const PTP = () => MS.parsePTP(MS.parseCSV("Column 1,Column 2,Modifier Indicator,Effective,Deletion\n99214,93000,1,20200101,*\n93000,36415,0,20200101,*\n"));
const MUE = () => MS.parseMUE(MS.parseCSV("Code,MUE,MAI\nJ1100,8,1\n99213,1,3\n"));
test("modifier: J1100 12 is 12 units, not modifier 12, and MUE sees it", () => {
  const enc = MS.parseEncounter("J1100 12");
  assert.equal(enc.lines[0].units, 12);
  assert.deepEqual(enc.lines[0].mods, []);
  assert.ok(enc.warn.some((w) => /read as 12 units, not as modifier 12/.test(w)));
  const r = MS.checkEncounter(enc.lines, null, MUE(), { dos: "2026-01-15" });
  assert.equal(r.mue.length, 1);
  assert.equal(r.mue[0].units, 12);
});
test("modifier: hyphenated and alphanumeric modifiers still parse; (2 units) kept", () => {
  assert.deepEqual(MS.parseEncounter("99214-25").lines[0].mods, ["25"]);
  assert.deepEqual(MS.parseEncounter("J1100 JW").lines[0].mods, ["JW"]);
  assert.equal(MS.parseEncounter("99213 (2 units)").lines[0].units, 2);
  assert.ok(MS.parseEncounter("e11.9").warn.some((w) => /diagnosis/.test(w)));
});
test("modifier: bypass only on column 1 is review, not info", () => {
  const enc = MS.parseEncounter("99214-25\n93000");
  const r = MS.checkEncounter(enc.lines, PTP(), null, { dos: "2026-01-15" });
  const c = r.conflicts.find((x) => x.col1 === "99214" && x.col2 === "93000");
  assert.equal(c.sev, "review");
  assert.match(c.text, /only on the column 1 line/);
  const enc2 = MS.parseEncounter("99214\n93000-59");
  const r2 = MS.checkEncounter(enc2.lines, PTP(), null, { dos: "2026-01-15" });
  assert.equal(r2.conflicts.find((x) => x.col1 === "99214").sev, "info");
});
test("modifier: garbage DOS is loud, never silently today; blank DOS says today", () => {
  const enc = MS.parseEncounter("99214\n93000");
  const bad = MS.checkEncounter(enc.lines, PTP(), null, { dos: "not-a-date" });
  assert.match(bad.error, /could not be read/);
  assert.equal(bad.conflicts.length, 0);
  const blank = MS.checkEncounter(enc.lines, PTP(), null, { dos: "" });
  assert.match(blank.dosNote, /checked as of today/);
  assert.ok(blank.conflicts.length > 0);
});
test("modifier: 3000 alternating lines dedupe to one pair, fast", () => {
  const text = Array.from({ length: 3000 }, (_, i) => (i % 2 ? "93000" : "99214-25")).join("\n");
  const enc = MS.parseEncounter(text);
  const t0 = Date.now();
  const r = MS.checkEncounter(enc.lines, PTP(), MUE(), { dos: "2026-01-15" });
  assert.ok(Date.now() - t0 < 2000, "took " + (Date.now() - t0) + "ms");
  assert.equal(r.conflicts.length, 1);
  assert.equal(r.conflicts[0].occurrences, 1500 * 1500);
  assert.equal(r.dups.length, 2); // one grouped finding per repeated signature
});
test("modifier: PTP columns mapped by header, leading extra column ok", () => {
  const ptp = MS.parsePTP(MS.parseCSV("Edit ID,Column 1,Column 2,Modifier Indicator\nX1,99214,93000,1\n"));
  assert.equal(ptp.count, 1);
  const r = MS.checkEncounter(MS.parseEncounter("99214\n93000").lines, ptp, null, { dos: "2026-01-15" });
  assert.equal(r.conflicts.length, 1);
});

/* ---------------------------------------------------------- multisheet / drg / worklist */
test("multisheet: rev-code column auto-indexed at 0.7 frac with code header", () => {
  const rows = [["Rev Code", "CPT", "Desc"], ["0450", "99213", "ER"], ["0510", "99214", "Clinic"], ["0300", "36415", "Lab"]];
  const d = MS.detectSheet(rows);
  assert.ok(d.codeCols.includes(0), "codeCols=" + d.codeCols);
  const store = MS.newStore();
  store.addSheet({ file: "x.csv", name: "", rows, firstRowNo: 1 });
  store.reindex();
  assert.equal(store.lookup("0450").items[0].found, true);
});
test("multisheet: reversed range is named, not silently not-found", () => {
  const q = MS.parseQuery("93000-71046");
  assert.equal(q[0].kind, "bad");
  assert.match(q[0].note, /Reversed range/);
});
test("drg: MS-DRG prefix matches, duplicate table loud, avg LOS 0 at zero", () => {
  const r = MS.drgCalc(
    [{ row: 2, id: "A1", drg: "MS-DRG 001", los: 0, charges: 1000 }],
    [{ drg: "001", weight: 5, gmlos: 10 }, { drg: "DRG 001", weight: 9, gmlos: 10 }],
    { baseRate: 10000 });
  assert.equal(r.summary.matched, 1);
  assert.equal(r.rows[0].weight, 5);
  assert.equal(r.summary.avgLos, 0);
  assert.equal(r.summary.dupDrgs.length, 1);
  assert.match(r.summary.warnings[0], /more than once.*different weights \(5, 9\)/);
});
test("drg: no base rate leaves expected blank, not $0", () => {
  const r = MS.drgCalc([{ drg: "001", los: 3, charges: 100 }], [{ drg: "001", weight: 2, gmlos: 3 }], {});
  assert.equal(r.rows[0].expected, null);
  assert.equal(r.summary.expectedTotal, null);
  assert.equal(r.byDrg[0].expected, null);
});
test("worklist: future service date is flagged, not green", () => {
  const S = MS.wlNew();
  const now = MS.parseDate("2026-01-31");
  MS.wlAdd(S, ["Account", "Service Date"], [["A1", "2027-01-01"]], now, {});
  assert.equal(MS.wlAge(S, S.rows[0], now), -335);
  assert.equal(MS.wlBand(S, S.rows[0], now), "future");
  assert.equal(MS.wlCounts(S, now).bands.future, 1);
  assert.equal(MS.wlCounts(S, now).bands.green, 0);
});
test("worklist: second file with extra column dedupes on shared columns", () => {
  const S = MS.wlNew(); const now = MS.parseDate("2026-01-31");
  MS.wlAdd(S, ["Account", "Balance"], [["A1", "100"]], now, {});
  const r = MS.wlAdd(S, ["Balance", "Account", "Payer"], [["100", "A1", "X"]], now, {});
  assert.equal(r.added, 0); assert.equal(r.skipped, 1); assert.equal(S.rows.length, 1);
});
test("worklist: restore validates dateCol, ids, thresholds loudly", () => {
  const S = MS.wlNew();
  const backup = JSON.stringify({ v: 1, app: "stackpile-med-rev-worklist", cols: ["Account"], dateCol: 99, amber: 0, red: 0,
    rows: [{ id: 0, cells: ["A1"], status: "Open" }, { id: 0, cells: ["A2"], status: "Open" }] });
  const r = MS.wlRestore(S, backup);
  assert.equal(r.ok, true);
  assert.equal(S.dateCol, -1);
  assert.notEqual(S.rows[0].id, S.rows[1].id);
  assert.ok(r.warnings.length >= 2);
});

/* ---------------------------------------------------------- med-query-templates */
test("query: single leading option and missing indicators block compliance", () => {
  const t = MS.QUERY_TEMPLATES.find((x) => x.id === "sepsis");
  const one = MS.queryCheck(t, { indicators: "Temp 39.1 on 2026-01-02, lactate 3.2", options: ["Sepsis"] });
  assert.equal(one.ok, false);
  assert.ok(one.errors.some((e) => /at least two/.test(e)));
  const none = MS.queryCheck(t, { indicators: "", options: t.options });
  assert.ok(none.errors.some((e) => /clinical indicators/.test(e)));
  const good = MS.queryCheck(t, { indicators: "Temp 39.1 on 2026-01-02, lactate 3.2, cultures drawn", options: t.options });
  assert.equal(good.ok, true);
});
test("query: banned wording scanned in all fields; CC:/paid attention not false positives", () => {
  const t = MS.QUERY_TEMPLATES[0];
  const base = { indicators: "EF 30% on echo", options: t.options };
  assert.equal(MS.queryCheck(t, { ...base, to: "Dr A, CC: patient copied" }).ok, true);
  assert.equal(MS.queryCheck(t, { ...base, indicators: "Paid attention to wound drainage" }).ok, true);
  assert.equal(MS.queryCheck(t, { ...base, from: "billing, re: DRG impact" }).ok, false);
  assert.equal(MS.queryCheck(t, { ...base, indicators: "MRN 1234567, EF 30%" }).ok, false);
  assert.equal(MS.queryCheck(t, { ...base, indicators: "acct 123456, EF 30%" }).ok, false);
});

/* ---------------------------------------------------------- bundle D: ensureHC */
test("D ensureHC: medLoad(__MEDDATA_6, MED_HCPCS27) first", async () => {
  const calls = [];
  const sb = loadD({
    __MEDDATA_6: "/assets/data/med-hcpcs27.js",
    medLoad: (url, name) => { calls.push([url, name]); sb.MED_HCPCS27 = { codes: ["J1100|Dex|Dex|20200101||N"] }; return Promise.resolve(sb.MED_HCPCS27); },
  });
  const v = await sb.MEDRID.ensureHC();
  assert.deepEqual(calls, [["/assets/data/med-hcpcs27.js", "MED_HCPCS27"]]);
  assert.ok(v.codes.length);
});
test("D ensureHC: falls back to hcpcs-lookup run path when file/global missing", async () => {
  let ran = null;
  const sb = loadD({
    __MEDDATA_6: "/assets/data/med-hcpcs27.js",
    medLoad: () => Promise.reject(new Error("404")),
    toolById: (id) => id === "med-hcpcs-lookup" ? { run: (q) => { ran = q; sb.MED_HCPCS27 = { codes: [] }; return ""; } } : null,
  });
  const v = await sb.MEDRID.ensureHC();
  assert.equal(ran, "A4253");
  assert.ok(v);
  const sb2 = loadD({ toolById: () => null }); // no medLoad, no tool: null, no throw
  assert.equal(await sb2.MEDRID.ensureHC(), null);
});

/* ---------------------------------------------------------- bundle D: booklet search */
const CM = [
  "E11|0|Type 2 diabetes mellitus", "E119|1|Type 2 diabetes mellitus without complications",
  "E1165|1|Type 2 diabetes mellitus with hyperglycemia", "E232|1|Diabetes insipidus",
  "I10|1|Essential hypertension", "I502|0|Heart failure", "I5020|1|Unspecified systolic heart failure",
];
test("D booklet search: long pasted phrase capped at 8 words, named in label", () => {
  const sb = loadD(); sb.MED_CM27 = CM;
  const phrase = Array.from({ length: 500 }, (_, i) => "word" + i).join(" ") + " diabetes";
  const t0 = Date.now();
  const r = sb.MEDRID.searchCM(phrase);
  assert.ok(Date.now() - t0 < 1000);
  assert.ok(r.truncatedWords > 0);
  assert.match(r.label, /Only the first 8 search words were used/);
  const d = sb.MEDRID.searchCM("diabetes");
  assert.match(d.label, /billable codes first/);
  assert.ok(d.list.every((e) => /diabetes/i.test(e.d)));
});

/* ---------------------------------------------------------- bundle D: codebook / denial storage */
test("D codebook: quota failure is loud via error(), not silent success", () => {
  const sb = loadD({ localStorage: fakeStorage({}, { throwOnSet: true }) });
  assert.equal(sb.MEDRID.codebook.add("E119", { sys: "CM" }), true); // in memory
  assert.match(sb.MEDRID.codebook.error(), /would not save.*lost when this tab closes/);
});
test("D codebook: corrupt storage is loud, shown empty with explanation", () => {
  const sb = loadD({ localStorage: fakeStorage({ stackpile_my_codebook_v1: "{not json" }) });
  assert.equal(sb.MEDRID.codebook.count(), 0);
  assert.match(sb.MEDRID.codebook.error(), /could not be read \(the stored data is corrupt\)/);
});
test("D codebook: import PHI check skips identifier notes", () => {
  const sb = loadD();
  const r = sb.MEDRID.codebook.importJSON(JSON.stringify({ items: [
    { code: "E119", sys: "CM", note: "MRN 1234567 check" },
    { code: "I10", sys: "CM", note: "check POA" },
  ] }), "merge");
  assert.equal(r.added, 1);
  assert.equal(r.phiSkipped, 1);
  assert.equal(sb.MEDRID.codebook.has("E119"), false);
  const csv = sb.MEDRID.codebook.importCSV("code,system,tags,note\nJ1100,HCPCS,,DOB 01/02/1980\n", "merge");
  assert.equal(csv.phiSkipped, 1);
});
test("D denial: quota + corruption loud; re-import dedupes; import PHI skipped", () => {
  const sb = loadD({ localStorage: fakeStorage({}, { throwOnSet: true }) });
  sb.MEDRID.denialMap.add({ reason: "CO-50", dx: "E119", note: "check LCD" });
  assert.match(sb.MEDRID.denialMap.error(), /would not save/);

  const sb2 = loadD({ localStorage: fakeStorage({ stackpile_denial_map_v1: "garbage{" }) });
  assert.equal(sb2.MEDRID.denialMap.count(), 0);
  assert.match(sb2.MEDRID.denialMap.error(), /could not be read/);

  const sb3 = loadD();
  const csv = "denial reason,diagnosis codes,procedure codes,modifiers,checks and notes\nCO-50,E11.9,99213,25,check LCD\nCO-97,I10,,,duplicate row check\n";
  assert.equal(sb3.MEDRID.denialMap.importCSV(csv, "merge").added, 2);
  const again = sb3.MEDRID.denialMap.importCSV(csv, "merge");
  assert.equal(again.added, 0);
  assert.equal(again.duplicates, 2);
  assert.equal(sb3.MEDRID.denialMap.count(), 2);
  const phi = sb3.MEDRID.denialMap.importJSON(JSON.stringify({ rows: [{ reason: "CO-11", note: "claim 123456789" }] }), "merge");
  assert.equal(phi.phiSkipped, 1);
});

/* ---------------------------------------------------------- bundle D: booklet print */
test("D print: cover title cannot break out of <style>", () => {
  const sb = loadD(); sb.MED_CM27 = CM;
  const sel = { entries: [{ code: "E119", disp: "E11.9", desc: "Diabetes", billable: true, level: 0 }], label: "x" };
  const html = sb.MEDRID.printHtml({ title: "</style><script>alert(1)</script>", size: "A4", cols: 1, font: 8, desc: true, notes: false, cover: true, stamp: "s" }, sel);
  assert.ok(!html.includes("</style><script>"));
  assert.equal((html.match(/<style>/g) || []).length, 1);
  assert.equal((html.match(/<\/style>/g) || []).length, 1);
});
test("D print: stamp has addendum caveat and Printed date label", () => {
  const sb = loadD();
  const st = sb.MEDRID.stampText();
  assert.match(st, /April 2027 addendum \(2 codes\) is not included/);
  assert.match(st, /Printed \d{4}-\d{2}-\d{2}\./);
  assert.ok(!/Generated/.test(st));
  sb.MED_CM_STAMP = "ICD-10-CM FY2027 stamp verbatim";
  assert.match(sb.MEDRID.stampText(), /^ICD-10-CM FY2027 stamp verbatim.*addendum.*Printed /);
});
test("D print: PDFLib lazy-loads via __ensureVendor; failure is loud with fallback", async () => {
  const calls = [];
  const sb = loadD({ __ensureVendor: (n) => { calls.push(n); sb.PDFLib = { PDFDocument: {} }; return Promise.resolve(sb.PDFLib); } });
  await sb.MEDRID.ensurePDFLib();
  assert.deepEqual(calls, ["PDFLib"]);
  const sb2 = loadD({ __ensureVendor: () => Promise.reject(new Error("nope")) });
  await assert.rejects(() => sb2.MEDRID.buildPdf({ title: "x" }, { entries: [], label: "x" }), /could not be loaded\. Use Print, then choose Save as PDF/);
  const sb3 = loadD(); // no vendor loader, no document
  await assert.rejects(() => sb3.MEDRID.buildPdf({ title: "x" }, { entries: [], label: "x" }), /Use Print/);
});
test("D print: billable-only keeps only known-billable, counts unknown excluded", () => {
  const sb = loadD(); sb.MED_CM27 = CM;
  sb.MEDRID.codebook.add("E119", { sys: "CM" });
  sb.MEDRID.codebook.add("ZZZZ", { sys: "OTHER" });
  sb.MEDRID.codebook.add("99213", { sys: "CPT" });
  const sel = sb.MEDRID.selectEntries({ src: "pinned", billableOnly: true });
  assert.deepEqual(sel.entries.map((e) => e.code), ["E119"]);
  assert.equal(sel.excludedUnknown, 2);
  const all = sb.MEDRID.selectEntries({ src: "pinned", billableOnly: false });
  assert.equal(all.entries.length, 3);
});
