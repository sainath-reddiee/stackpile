/* Slice A: medical standalone tools — audit regression tests.
   Loads the real shell med block (stamps/medDot/medCmIndex/MED_CPT_MODS/
   MED_CHECKLISTS…) from app-part-13.js and the real bundled datasets,
   stubbing only $ / __lazyFill / medLoad (file-backed). */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");

globalThis.window = globalThis;
const fields = {};
globalThis.$ = (id) => fields[id] ?? null;
const setField = (id, value, extra = {}) => { fields[id] = { value, ...extra }; };
const clearFields = () => { for (const k of Object.keys(fields)) delete fields[k]; };
globalThis.WIDGET = { data: {} };

/* Real shared med block from the shell (read-only extraction). */
const shell = read("assets/js/app-part-13.js");
const block = shell.slice(shell.indexOf("var MED_CM_STAMP"), shell.indexOf("/* Report-a-bug"));
assert.ok(block.includes("function medCmIndex") && block.includes("MED_CHECKLISTS"), "med block extraction");
eval(block.replace(/^var /gm, "globalThis.").replace(/^function (med\w+|medLoad)/gm, "globalThis.$1 = function $1"));

/* Dataset globals exactly as index.html declares them. */
globalThis.__MEDDATA_1 = "/assets/data/med-cm27.js";
globalThis.__MEDDATA_2 = "/assets/data/med-cm27.js";
globalThis.__MEDDATA_3 = "/assets/data/med-pcs27.js";
globalThis.__MEDDATA_4 = "/assets/data/med-cm27.js";
globalThis.__MEDDATA_5 = "/assets/data/med-poa27.js";
globalThis.__MEDDATA_6 = "/assets/data/med-hcpcs27.js";
globalThis.medLoad = (src, gn) => {
  if (!globalThis[gn]) eval(read(src.replace(/^\//, "")));
  return Promise.resolve(globalThis[gn]);
};

const tools = {};
globalThis.__lazyFill = (id, def) => { tools[id] = def; };
const toolDir = "assets/tools/medical-coding";
const toolFiles = fs.readdirSync(path.join(ROOT, toolDir)).filter((f) => f.endsWith(".js")).sort();
for (const f of toolFiles) eval(read(path.join(toolDir, f)));
const run = async (id, inp) => tools[id].run(inp);

/* ---------- datasets: dedupe integrity ---------- */
test("POA dataset externalised byte-identical, 38,399 codes", async () => {
  const raw = fs.readFileSync(path.join(ROOT, "assets/data/med-poa27.js"));
  assert.equal(crypto.createHash("sha256").update(raw).digest("hex"),
    "a67d19ffc9370dff740d50cab11a32fdbdc3028910914f5ff760188f214837b4");
  await medLoad(__MEDDATA_5, "MED_POA27");
  const codes = window.MED_POA27.split(",");
  assert.equal(codes.length, 38399);
  assert.equal(new Set(codes).size, 38399);
});
test("HCPCS dataset externalised byte-identical, 8,929 codes + 389 mods", async () => {
  const raw = fs.readFileSync(path.join(ROOT, "assets/data/med-hcpcs27.js"));
  assert.equal(crypto.createHash("sha256").update(raw).digest("hex"),
    "2c7dd8a9696c81f13380cc11ceac2c815e87a9e4147ba683fa6a7c01c1e83a85");
  await medLoad(__MEDDATA_6, "MED_HCPCS27");
  assert.equal(window.MED_HCPCS27.codes.length, 8929);
  assert.equal(window.MED_HCPCS27.mods.length, 389);
});
test("no embedded base64 datasets remain; every standalone tool < 20 KB", () => {
  assert.equal(toolFiles.length, 15);
  for (const f of toolFiles) {
    const p = path.join(ROOT, toolDir, f);
    assert.ok(fs.statSync(p).size < 20480, `${f} over 20 KB budget`);
    assert.ok(!read(path.join(toolDir, f)).includes("data:application/javascript;base64"), `${f} still embeds a dataset`);
  }
});
test("tools load POA/HCPCS via the shared globals", () => {
  for (const f of ["med-cm-lookup.js", "med-code-compare.js", "med-validator.js"])
    assert.ok(read(path.join(toolDir, f)).includes('medLoad(__MEDDATA_5,"MED_POA27")'), f);
  for (const f of ["med-hcpcs-lookup.js", "med-modifier-guide.js"])
    assert.ok(read(path.join(toolDir, f)).includes('medLoad(__MEDDATA_6,"MED_HCPCS27")'), f);
});

/* ---------- med-7th-char ---------- */
test("7th: concussion is NOT called a closed fracture", async () => {
  const out = await run("med-7th-char", "S06.0X0A");
  assert.match(out, /general A\/D\/S set only/);
  assert.doesNotMatch(out, /closed fracture/);
  assert.match(out, /FY2027/);
});
test("7th: full fracture set incl E, derived from dataset", async () => {
  const out = await run("med-7th-char", "S72.001E");
  assert.match(out, /open fracture type I or II, routine healing/);
  for (const ch of "ABCDEFGHJKMNPQRS") assert.ok(out.includes(ch + " —"), `missing ${ch}`);
});
test("7th: M80 pathological fracture routing", async () => {
  const out = await run("med-7th-char", "M80.08XA");
  assert.match(out, /fracture category/);
  assert.match(out, /A, D, G, K, P, S/);
});
test("7th: complete billable code — no 7th applies", async () => {
  for (const c of ["E11.9", "O09.511"]) {
    const out = await run("med-7th-char", c);
    assert.match(out, /No 7th character applies/, c);
  }
});
test("7th: invalid codes fail loudly, valid set shown", async () => {
  const out = await run("med-7th-char", "S72.001Z");
  assert.match(out, /⚠ .*NOT a valid FY2027/);
  assert.match(out, /valid 7th characters .*A, B, C/);
  await assert.rejects(() => run("med-7th-char", "<script>alert(1)</script>"), /not an ICD-10-CM code shape/);
  await assert.rejects(() => run("med-7th-char", "XYZ1234"), /not an ICD-10-CM code shape/);
});
test("7th: header requiring 7th + sample still works", async () => {
  assert.match(await run("med-7th-char", "S72.001"), /7th character: REQUIRED/);
  assert.match(await run("med-7th-char", "S52.502A"), /closed fracture/);
  assert.match(await run("med-7th-char", "fracture"), /E — Subsequent encounter, open fracture type I or II, routine healing/);
});

/* ---------- med-drug-units ---------- */
test("drug: sign/exponent/garbage rejected loudly, never reinterpreted", async () => {
  clearFields(); setField("medDuDesc", "10"); setField("medDuVial", "100");
  await assert.rejects(() => run("med-drug-units", "-25"), /not a plain positive number/);
  await assert.rejects(() => run("med-drug-units", "1e3"), /not a plain positive number/);
  await assert.rejects(() => run("med-drug-units", "25 mg"), /not a plain positive number/);
});
test("drug: JW units computed, not just discarded amount", async () => {
  clearFields(); setField("medDuDesc", "10"); setField("medDuVial", "100");
  const out = await run("med-drug-units", "25");
  assert.match(out, /Units to bill \(administered\): 3/);
  assert.match(out, /Discarded amount: 75/);
  assert.match(out, /JW units to bill: 8/);
  assert.match(out, /Reconciliation: 3 administered units \+ 8 JW units = 11 units, against 10 units of vial content/);
});
test("drug: vial < dose loud; vial = dose is JZ; multi-dose excludes JW/JZ", async () => {
  clearFields(); setField("medDuDesc", "10"); setField("medDuVial", "20");
  await assert.rejects(() => run("med-drug-units", "25"), /smaller than the dose/);
  setField("medDuVial", "25");
  assert.match(await run("med-drug-units", "25"), /modifier JZ/);
  setField("medDuMulti", "", { checked: true });
  assert.match(await run("med-drug-units", "25"), /multi-dose vial/i);
});

/* ---------- med-em-calc ---------- */
function emFields(over = {}) {
  clearFields();
  const d = { medEmSetting: "office", medEmPatient: "est", medEmVisit: "initial",
    medEmProb: "2", medEmData: "2", medEmRisk: "2", medEmTime: "", ...over };
  for (const [k, v] of Object.entries(d)) setField(k, v);
}
test("em: established 55 min is G2212 territory, NOT 99417", async () => {
  emFields({ medEmTime: "55" });
  const out = await run("med-em-calc", "");
  assert.match(out, /99215/);
  assert.match(out, /CPT basis — 99417 × 0/);
  assert.match(out, /Medicare basis — G2212 × 1/);
});
test("em: established 69/70 min — 99417 ×1, G2212 ×2 at 70", async () => {
  emFields({ medEmTime: "69" });
  assert.match(await run("med-em-calc", ""), /CPT basis — 99417 × 1/);
  emFields({ medEmTime: "70" });
  const out = await run("med-em-calc", "");
  assert.match(out, /CPT basis — 99417 × 1/);
  assert.match(out, /Medicare basis — G2212 × 2/);
});
test("em: new patient prolonged thresholds 75 (G2212) vs 89 (99417)", async () => {
  emFields({ medEmPatient: "new", medEmTime: "75" });
  const out = await run("med-em-calc", "");
  assert.match(out, /99205/);
  assert.match(out, /99417 × 0/);
  assert.match(out, /G2212 × 1/);
  emFields({ medEmPatient: "new", medEmTime: "89" });
  assert.match(await run("med-em-calc", ""), /99417 × 1/);
});
test("em: implausible/negative time loud; blank time noted; excluded families stated", async () => {
  emFields({ medEmTime: "10000" });
  await assert.rejects(() => run("med-em-calc", ""), /sanity cap/);
  emFields({ medEmTime: "-5" });
  await assert.rejects(() => run("med-em-calc", ""), /not a whole number/);
  emFields();
  const out = await run("med-em-calc", "");
  assert.match(out, /levelled by MDM only/);
  assert.match(out, /Not levelled here: discharge-day/);
});

/* ---------- med-global-days ---------- */
function gdFields(over = {}) {
  clearFields();
  const d = { gpDos: "2026-12-01", gpInd: "090", gpSecond: "2026-12-20", ...over };
  for (const [k, v] of Object.entries(d)) setField(k, v);
}
test("global: $1,200 paste parses as currency — reduced total 1725", async () => {
  gdFields();
  const out = await run("global-days".replace("global", "med-global"), "$1,200\n800\n500");
  assert.match(out, /Procedure 1: 1200\.00/);
  assert.match(out, /Reduced total: 1725\.00/);
  assert.match(out, /ESTIMATE ONLY/);
});
test("global: negative/garbage amount lines loud, never dropped", async () => {
  gdFields();
  await assert.rejects(() => run("med-global-days", "-500\n800"), /not a readable allowed amount/);
  await assert.rejects(() => run("med-global-days", "abc\n800"), /not a readable allowed amount/);
});
test("global: modifier list tailored to window position + indicator", async () => {
  gdFields({ gpSecond: "2026-11-30" }); // pre-op day, 090
  let out = await run("med-global-days", "");
  assert.match(out, /pre-operative day/);
  assert.match(out, /Post-op modifiers \(24\/58\/78\/79\) do not apply/);
  gdFields({ gpInd: "000", gpSecond: "2026-12-01" }); // day of minor procedure
  out = await run("med-global-days", "");
  assert.match(out, /· 25 —/);
  assert.match(out, /57 is for the decision for MAJOR/);
  assert.doesNotMatch(out, /· 58 —/);
});

/* ---------- med-pos-lookup ---------- */
test("pos: audit-missing codes now present, POS 22 correct", async () => {
  for (const [code, name] of [["01", "Pharmacy"], ["03", "School"], ["04", "Homeless Shelter"],
    ["05", "Indian Health Service"], ["06", "Indian Health Service"], ["07", "Tribal 638"],
    ["08", "Tribal 638"], ["09", "Prison"], ["16", "Temporary Lodging"],
    ["17", "Walk-in Retail"], ["18", "Place of Employment"], ["22", "On Campus-Outpatient Hospital"]]) {
    assert.match(await run("med-pos-lookup", code), new RegExp(code + " — .*" + name), code);
  }
});
test("pos: 'POS 22' is 22 not hospice; AND search; stamp+disclaimer+pricing", async () => {
  const out = await run("med-pos-lookup", "POS 22");
  assert.match(out, /22 — On Campus-Outpatient Hospital/);
  assert.doesNotMatch(out, /34 — Hospice/);
  assert.match(out, /bundled 9 Dec 2026/);
  assert.match(out, /non-facility rate/);
  assert.match(out, /Reference only/);
  const and = await run("med-pos-lookup", "office hospital");
  assert.doesNotMatch(and, /11 — Office\n22 —/); // not an OR-union dump
  assert.match(await run("med-pos-lookup", "telehealth"), /02 — Telehealth/);
  assert.match(await run("med-pos-lookup", "28"), /⚠ POS 28 is not in the bundled CMS set/);
});

/* ---------- med-validator ---------- */
test("validator: 2,000 duplicate headers de-duplicated, no freeze, O(n) index", async () => {
  clearFields(); setField("medDos", "");
  const t0 = Date.now();
  const out = await run("med-validator", Array(2000).fill("A00").join("\n"));
  assert.ok(Date.now() - t0 < 5000, "validator too slow");
  assert.match(out, /De-duplicated: 1999/);
  assert.match(out, /Checked 1 distinct codes/);
});
test("validator: HCPCS A4253 not dotted; header row skipped; mixed 7th noted", async () => {
  clearFields(); setField("medDos", "");
  const out = await run("med-validator", "code\nE11.9\nA4253\nC44");
  assert.match(out, /Header row skipped/);
  assert.match(out, /A4253 — ⚠ AMBIGUOUS/);
  assert.match(out, /no ICD-10-CM code A42\.53/); /* dotted reading shown, labelled ambiguous, never silently checked */
  assert.match(out, /some branches under here require a 7th character/);
  assert.doesNotMatch(out, /COD\.E/);
});
test("validator: cap is loud", async () => {
  clearFields(); setField("medDos", "");
  const codes = Array.from({ length: 600 }, (_, i) => "Z" + String(1000 + i));
  const out = await run("med-validator", codes.join("\n"));
  assert.match(out, /⚠ List capped at 500/);
  assert.match(out, /100 further code\(s\) were NOT checked/);
});

/* ---------- med-code-compare ---------- */
test("compare: third code named as not compared, never silently dropped", async () => {
  const out = await run("med-code-compare", "E11.9 I10 J45.909");
  assert.match(out, /⚠ You pasted 3 codes/);
  assert.match(out, /NOT compared: J45\.909/);
});
test("compare: spreadsheet header row skipped, POA + 7th side-by-side", async () => {
  const out = await run("med-code-compare", "Code\tDesc\nE11.9\tDM\nS72.001\tFx");
  assert.match(out, /Header row skipped/);
  assert.doesNotMatch(out, /COD\.E/);
  assert.match(out, /POA: indicator required {2}vs {2}POA: n\/a \(header\)/);
  assert.match(out, /7th character: REQUIRED under this header/);
});

/* ---------- med-pcs-builder ---------- */
test("pcs: >7 chars loud, never truncated; multi-token loud; valid still works", async () => {
  await assert.rejects(() => run("med-pcs-builder", "00160709"), /NOT truncated/);
  await assert.rejects(() => run("med-pcs-builder", "0016070 0016071"), /ONE PCS code/);
  assert.match(await run("med-pcs-builder", "0016070"), /Bypass Cerebral Ventricle/);
  assert.match(await run("med-pcs-builder", "0"), /Position 2 of 7/);
});

/* ---------- med-cm-lookup ---------- */
test("cm: 'type 2 diabetes' ranks E11 first, not type 1", async () => {
  const out = await run("med-cm-lookup", "type 2 diabetes");
  const first = out.split("\n").find((l) => /^[A-Z]\d/.test(l));
  assert.match(first, /^E11 — Type 2 diabetes mellitus/);
});
test("cm: multi-word AND + CKD synonym expansion", async () => {
  const out = await run("med-cm-lookup", "diabetes ckd");
  assert.match(out, /Abbreviation expanded: CKD → chronic kidney/);
  assert.match(out, /E11\.22/);
  const out2 = await run("med-cm-lookup", "type 2 diabetes with CKD");
  assert.match(out2, /E11\.22/);
});
test("cm: POA suppressed for headers; multi-code and non-code loud", async () => {
  const out = await run("med-cm-lookup", "E11");
  assert.match(out, /POA: not applicable to a header/);
  assert.doesNotMatch(out, /an indicator is required on inpatient/);
  await assert.rejects(() => run("med-cm-lookup", "E11.9, I10"), /Code Validator/);
  assert.match(await run("med-cm-lookup", "ZZZZ9"), /NOT an ICD-10-CM FY2027 code/);
  assert.match(await run("med-cm-lookup", "E11.9"), /Billable/);
});

/* ---------- med-denial-decoder ---------- */
test("denial: RARC N30/N39 decode; multi-code paste; stamp+disclaimer", async () => {
  assert.match(await run("med-denial-decoder", "N30"), /N30 — RARC/);
  assert.match(await run("med-denial-decoder", "N39"), /place of service/);
  const out = await run("med-denial-decoder", "CO-97, PR-1");
  assert.match(out, /CO-97/); assert.match(out, /PR-1/);
  assert.match(out, /bundled 9 Dec 2026/);
  assert.match(out, /Reference only/);
});
test("denial: unknown reason — subset warning BEFORE group advice", async () => {
  const out = await run("med-denial-decoder", "CO-999");
  assert.ok(out.indexOf("NOT in this curated subset") < out.indexOf("Write it off"),
    "warning must precede group advice");
  assert.match(await run("med-denial-decoder", "CO-97"), /bundling/);
});

/* ---------- med-checklists / med-modifier-guide ---------- */
test("checklists: search across conditions; fracture full 7th set noted", async () => {
  clearFields(); setField("medCheck", "diabetes"); setField("medCheckQ", "insulin");
  assert.match(await run("med-checklists", ""), /Diabetes mellitus/);
  setField("medCheckQ", "zzzzqq");
  assert.match(await run("med-checklists", ""), /⚠ No checklist matches/);
  setField("medCheckQ", ""); setField("medCheck", "fracture");
  assert.match(await run("med-checklists", ""), /E\/F\/H open I-II subsequent/);
});
test("modifier: telehealth 93/95 + audit-missing set; X = HCPCS; list paste", async () => {
  for (const m of ["33", "93", "95", "32", "47", "62", "66", "73", "74", "80"])
    assert.match(await run("med-modifier-guide", m), new RegExp(m + " — CPT modifier"), m);
  const xe = await run("med-modifier-guide", "XE");
  assert.match(xe, /XE — HCPCS Level II modifier/);
  assert.doesNotMatch(xe, /XE — CPT modifier/);
  const list = await run("med-modifier-guide", "25,59");
  assert.match(list, /25 — CPT modifier/); assert.match(list, /59 — CPT modifier/);
  assert.match(await run("med-modifier-guide", "ZZ"), /⚠ No entry/);
});

/* ---------- med-hcpcs-lookup / med-cpt / med-productivity ---------- */
test("hcpcs: 99213 redirects to CPT, never term-searches descriptions", async () => {
  clearFields(); setField("medHcpcsDos", "");
  const out = await run("med-hcpcs-lookup", "99213");
  assert.match(out, /CPT \(Level I\)/);
  assert.doesNotMatch(out, /G0576/);
  assert.match(await run("med-hcpcs-lookup", "A4253"), /A4253 —/);
  await assert.rejects(() => run("med-hcpcs-lookup", "A4253, J3490"), /ONE HCPCS code/);
});
test("cpt: no silent 99213 default; quoted CSV; skipped/dupes reported; no re-import trap", async () => {
  clearFields(); delete window._medCptByo;
  const out = await run("med-cpt", "");
  assert.match(out, /no code was typed/);
  assert.doesNotMatch(out, /“99213” cannot be looked up/);
  const csv = 'code,description\n99213,"Office visit; established"\n99213,Duplicate row\nA4253,HCPCS row\n1234,Too short\nABCDE,Alpha row\n';
  setField("medCptFile", "", { files: [{ name: "mine.csv", size: csv.length, lastModified: 1, text: async () => csv }] });
  const imp = await run("med-cpt", "");
  assert.match(imp, /Imported 1 codes/);
  assert.match(imp, /1 duplicate code row/);
  assert.match(imp, /looked like HCPCS/);
  const search = await run("med-cpt", "99213"); // same file still selected → search
  assert.match(search, /99213 — Office visit; established/);
  delete window._medCptByo;
});
test("productivity: wall-clock vs active rate labelled; log exportable", async () => {
  window.WIDGET.data.mp = { first: Date.now() - 3600000, charts: [{ secs: 600, ok: true }, { secs: 600, ok: false }] };
  delete window._medProdBackup;
  const out = await run("med-productivity", "");
  assert.match(out, /wall-clock since first chart/);
  assert.match(out, /active chart time only/);
  assert.match(out, /Chart 1: 10\.0 min/);
  window.WIDGET.data.mp = null; // reopen reset → backup restores
  assert.match(await run("med-productivity", ""), /Charts logged: 2/);
});
