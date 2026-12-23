/* Regression tests for med bundles A+B (audit slice B).
   Pure logic is executed in a vm with stubs, the way the audit did:
   bundle A needs no DOM; bundle B needs TOOLS/document stubs and the real
   bundled FY2027 ICD-10-CM data for note-reader ranking. */
import test from "node:test";
import assert from "node:assert/strict";
import loose from "node:assert"; /* deepEqual across vm realms (prototypes differ) */
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

/* ---- bundle A ---- */
const sbA = { console };
sbA.window = sbA;
vm.createContext(sbA);
vm.runInContext(read("assets/js/med-ri-a.js"), sbA);
const MR = sbA.OFFICE.medria;

/* ---- bundle B (real FY2027 data; index build is the slow part, done once) ---- */
const sbB = { console, TOOLS: [], document: {} };
sbB.window = sbB;
vm.createContext(sbB);
vm.runInContext(read("assets/data/med-cm27.js"), sbB);
vm.runInContext(read("assets/js/med-ri-b.js"), sbB);
const M = sbB.MEDRIB;
M.buildNoteIndex();

/* ================= med-835-reader ================= */
test("835: DTM*472*RD8 range parses to from/to, not the literal qualifier", () => {
  const txt = MR.sample835().replace("DTM*472*20261105", "DTM*472*RD8*20261105-20261106");
  const r = MR.parse835(txt);
  assert.equal(r.lines[0].dos, "20261105");
  assert.equal(r.lines[0].dosTo, "20261106");
  const rows = MR.lineRows835(r);
  assert.equal(rows[1][12], "2026-11-05");
  assert.equal(rows[1][13], "2026-11-06");
  const d8 = MR.parse835(MR.sample835().replace("DTM*472*20261105", "DTM*472*D8*20261105"));
  assert.equal(d8.lines[0].dos, "20261105");
});

test("835: claim-level CAS handoff is labelled (claim level) with statement DOS", () => {
  const txt = MR.sample835().replace("CLP*ACCT-SMP-0003", "DTM*232*20261107~\nCLP*ACCT-SMP-0003");
  /* statement date belongs after CLP; build a direct case instead */
  const direct = [
    "ST*835*0001", "BPR*I*90*C*ACH", "N1*PR*SAMPLE PLAN",
    "CLP*ACCT-9*2*120*90*0*12*PCN-9", "DTM*232*20261107", "DTM*233*20261108",
    "CAS*CO*45*30", "SE*7*0001",
  ].join("~\n") + "~";
  const d = MR.adjustmentRows835(MR.parse835(direct));
  assert.equal(d.claimLevelRows, 1);
  assert.equal(d.rows[0][2], "(claim level)");
  assert.equal(d.rows[0][9], "2026-11-07");
  assert.equal(d.rows[0][12], "claim");
  const sample = MR.adjustmentRows835(MR.parse835(MR.sample835()));
  assert.ok(sample.rows.every((row) => row[2] !== ""));
  void txt;
});

test("835: AMT interest surfaced and PR vs CLP05 cross-checked; LIN/CTP warned", () => {
  const direct = [
    "ST*835*0001", "BPR*I*90*C*ACH", "N1*PR*SAMPLE PLAN",
    "CLP*ACCT-9*1*200*90*80*12*PCN-9", "DTM*232*20261107",
    "SVC*HC:99213*200*90**1", "DTM*472*20261107",
    "CAS*CO*45*60", "CAS*PR*1*50", "AMT*I*12.50",
    "LIN**N4*12345678901", "CTP**HC:99213*10",
    "SE*11*0001",
  ].join("~\n") + "~";
  const r = MR.parse835(direct);
  assert.equal(r.claims[0].interest, 12.5);
  assert.equal(r.totals.interest, 12.5);
  assert.equal(r.claims[0].prMismatch, true); /* CLP05 80 vs PR CAS 50 */
  assert.equal(r.totals.prMismatch, 1);
  assert.ok(r.warnings.some((w) => /LIN\/CTP/.test(w)));
  assert.ok(r.warnings.some((w) => /Interest of \$12\.50/.test(w)));
  assert.ok(r.warnings.some((w) => /CLP05/.test(w)));
  const rows = MR.claimRows835(r);
  assert.equal(rows[1][14], 12.5);
});

/* ================= med-denial-analyzer ================= */
test("denial: CO-97, N20 yields one CARC and a RARC, no phantom N20 CARC", () => {
  const p = MR.parseReasonCell("CO-97, N20", "");
  loose.deepEqual(p.carcs, [{ group: "CO", code: "97" }]);
  loose.deepEqual(p.rarcs, ["N20"]);
  loose.deepEqual(MR.parseReasonCell("MA130", "").rarcs, ["MA130"]);
  const map = { carc: 0, group: -1, adjustment: 1, billed: -1, paid: -1, payer: -1, cpt: -1, claim: -1, rarc: -1, dos: -1, date: -1 };
  const out = MR.analyzeRows([["CO-97, N20", "200"]], map, {});
  loose.deepEqual(out.views.carc.dollars.map((o) => o.key), ["97"]);
  assert.equal(out.rarcExtracted, 1);
});

test("denial: free-text numbers are not CARCs; bare code cells still parse", () => {
  loose.deepEqual(MR.parseCarcCell("claim 123 denied", ""), []);
  loose.deepEqual(MR.parseCarcCell("97", "CO"), [{ group: "CO", code: "97" }]);
  loose.deepEqual(MR.parseCarcCell("45, 97", "CO").map((c) => c.code), ["45", "97"]);
  loose.deepEqual(MR.parseCarcCell("denied CO-50 non-covered", ""), [{ group: "CO", code: "50" }]);
  loose.deepEqual(MR.parseCarcCell("co-50", ""), [{ group: "CO", code: "50" }]);
});

test("denial: decoder failure is distinct and not cached", () => {
  delete sbA.toolById;
  const fail = MR.decode("50");
  assert.equal(fail.unavailable, true);
  assert.equal(MR.decodeLabel("50"), "decoder list could not load");
  sbA.toolById = () => ({
    run: (q) => (/^(CO|PR)-/.test(q)
      ? "Reason: Non-covered service\nNext step: Check coverage"
      : q + " RARC Missing information"),
  });
  const ok = MR.decode("50"); /* retry succeeds: failure was not cached */
  assert.equal(ok.known, true);
  assert.equal(ok.meaning, "Non-covered service");
  assert.equal(MR.decodeLabel("999"), "Non-covered service"); /* stub answers everything */
  delete sbA.toolById;
});

test("denial: billed-paid fallback is labelled as amount basis", () => {
  const map = { carc: 0, group: 1, adjustment: -1, billed: 2, paid: 3, payer: -1, cpt: -1, claim: -1, rarc: -1, dos: -1, date: -1 };
  const out = MR.analyzeRows([["45", "CO", "120", "80"]], map, {});
  assert.equal(out.amountBasis, "billed-paid");
  assert.equal(out.totalDollars, 40);
  const map2 = { ...map, adjustment: 4 };
  assert.equal(MR.analyzeRows([["45", "CO", "120", "80", "40"]], map2, {}).amountBasis, "adjustment");
});

/* ================= med-appeal-deadlines ================= */
test("deadlines: Medicare timely filing is the calendar-year rule", () => {
  const rule = MR.DEFAULT_RULES[0];
  assert.equal(rule.name, "Medicare Part B");
  const asOf = MR.parseDate("2026-06-01");
  const jan = MR.deadline(rule, MR.parseDate("2026-01-15"), null, asOf);
  assert.equal(MR.fmtDate(jan.filing.date), "2027-12-31"); /* not 2027-01-15 */
  const sep = MR.deadline(rule, MR.parseDate("2026-09-30"), null, asOf);
  assert.equal(MR.fmtDate(sep.filing.date), "2027-12-31");
  const oct = MR.deadline(rule, MR.parseDate("2026-10-01"), null, asOf);
  assert.equal(MR.fmtDate(oct.filing.date), "2028-12-31"); /* second following year */
  const dec = MR.deadline(MR.DEFAULT_RULES[1], MR.parseDate("2026-12-15"), null, asOf);
  assert.equal(MR.fmtDate(dec.filing.date), "2028-12-31");
  assert.match(rule.note, /calendar-year/);
  assert.match(MR.RULES_STAMP, /stamped Dec 2026/);
  for (const r of MR.DEFAULT_RULES) assert.match(r.note, /stamped Dec 2026|Example|verify|Confirm|Replace/i);
});

test("deadlines: exact payer match only, with suggestions", () => {
  assert.equal(MR.findRule(MR.DEFAULT_RULES, "Medicare"), null);
  assert.equal(MR.findRule(MR.DEFAULT_RULES, "Commercial"), null);
  assert.equal(MR.findRule(MR.DEFAULT_RULES, " medicare  part b ").name, "Medicare Part B");
  loose.deepEqual(MR.ruleSuggestions(MR.DEFAULT_RULES, "Medicare"), ["Medicare Part B", "Medicare Part A"]);
});

test("deadlines: invalid batch DOS is loud; 4-column Excel paste handled", () => {
  const asOf = MR.parseDate("2026-06-01");
  const bad = MR.batchDeadlines("2026-02-29,2026-03-01,Commercial (90 day filing)", MR.DEFAULT_RULES, "dos", asOf);
  assert.equal(bad.rows[0].filing, null);
  assert.ok(bad.rows[0].appeal); /* valid remit still calculates */
  assert.ok(bad.problems.some((p) => /2026-02-29/.test(p)));
  assert.match(bad.rows[0].note, /not a recognised date/);
  const xl = MR.batchDeadlines("A123,2026-01-15,2026-03-01,Medicare Part B", MR.DEFAULT_RULES, "dos", asOf);
  assert.equal(xl.rows[0].rule, "Medicare Part B");
  assert.equal(MR.fmtDate(xl.rows[0].dos), "2026-01-15");
  assert.equal(MR.fmtDate(xl.rows[0].filing.date), "2027-12-31");
  const partial = MR.batchDeadlines("2026-01-15,Medicare", MR.DEFAULT_RULES, "dos", asOf);
  assert.equal(partial.rows[0].rule, "");
  assert.match(partial.rows[0].note, /Did you mean: Medicare Part B, Medicare Part A/);
  const header = MR.batchDeadlines("DOS,Remit,Payer\n2026-01-15,2026-03-01,Medicare Part B", MR.DEFAULT_RULES, "dos", asOf);
  assert.equal(header.rows.length, 1);
});

test("deadlines: stored rules validated field by field, old Medicare default migrated", () => {
  assert.equal(MR.sanitizeRules([{ name: "X" }]), null);
  assert.equal(MR.sanitizeRules([{ name: "X", filingN: -5, appealN: 30 }]), null);
  const migrated = MR.sanitizeRules([{ name: "Medicare Part B", filingN: 12, filingUnit: "months", appealN: 120, appealUnit: "days", rcvDays: 5, note: "" }]);
  assert.equal(migrated[0].filingRule, "medicare-timely");
});

/* ================= med-ri-kpis ================= */
test("kpis: impossible inputs are flagged, not rendered as fact", () => {
  const clean = MR.kpis({ totalClaims: 100, cleanClaims: 150 }).clean;
  assert.equal(clean.value, 150);
  assert.ok(clean.flags.some((f) => /Over 100%/.test(f)));
  assert.ok(MR.kpis({ totalClaims: 100, deniedClaims: 120 }).denialCount.flags.length);
  assert.ok(MR.kpis({ totalClaims: 100, firstPass: -5 }).fpr.flags.some((f) => /Negative/.test(f)));
  const ncr = MR.kpis({ payments: 200, grossCharges: 100, contractAdj: 150 }).ncr;
  assert.equal(ncr.value, -400);
  assert.ok(ncr.flags.length >= 2);
  const good = MR.kpis({ netAR: 1200000, netRev: 900000, days: 30, totalClaims: 4000, cleanClaims: 3700 });
  assert.equal(good.daysAR.value, 40);
  loose.deepEqual(good.clean.flags, []);
});

test("kpis: what-if labels flip sign-aware; benchmarks labelled unsourced", () => {
  const raw = { netAR: 1200000, netRev: 900000, days: 30, totalClaims: 1000, deniedClaims: 100 };
  const worse = MR.whatIf("daysAR", raw, 50);
  assert.equal(worse.impact.label, "Additional cash tied up in A/R");
  assert.equal(worse.impact.value, 300000);
  const better = MR.whatIf("daysAR", raw, 30);
  assert.equal(better.impact.label, "Cash released from A/R");
  const denial = MR.whatIf("denialCount", raw, 20);
  assert.equal(denial.impact.label, "More denied claims");
  assert.equal(denial.impact.value, 100);
  for (const k of MR.KPIS) assert.match(k.bench, /no source, year or setting/);
});

/* ================= med-underpayment-check ================= */
test("underpayment: Expected Paid / Paid Amount header order maps correctly", () => {
  const map = MR.autoMap(["CPT", "Expected Paid", "Paid Amount"], MR.UP_SPECS);
  assert.equal(map.expected, 1);
  assert.equal(map.paid, 2);
  const fee = MR.autoMap(["CPT", "Fee Schedule", "Paid"], MR.UP_SPECS);
  assert.equal(fee.expected, 1);
  assert.equal(fee.medicare, -1); /* fee schedule must not flip into Medicare mode */
  const med = MR.autoMap(["CPT", "Units", "Billed", "Paid", "Medicare rate"], MR.UP_SPECS);
  assert.equal(med.medicare, 4);
  assert.equal(med.expected, -1);
});

test("underpayment: negative/zero units and negative amounts rejected as invalid", () => {
  const map = { cpt: 0, units: 1, billed: 2, paid: 3, expected: 4, medicare: -1, payer: -1, claim: -1 };
  const out = MR.underpay(
    [["99213", "-1", "150", "80", "130"], ["99214", "0", "150", "80", "130"], ["85025", "1", "40", "-5", "12"], ["93000", "1", "60", "50", "55"]],
    map, { mode: "expected", perUnit: true });
  assert.equal(out.totals.invalid, 3);
  assert.equal(out.totals.evaluated, 1);
  assert.equal(out.totals.expected, 55); /* totals not poisoned */
  assert.ok(out.lines.slice(0, 3).every((l) => l.status === "INVALID" && l.reason));
  const zeroExp = MR.underpay([["99213", "1", "150", "80", "0"]], map, { mode: "expected" });
  assert.equal(zeroExp.lines[0].status, "INVALID");
});

test("underpayment: modifiers grouped by default; swapped-column warning", () => {
  const map = { cpt: 0, units: 1, billed: 2, paid: 3, expected: 4, medicare: -1, payer: -1, claim: -1 };
  const out = MR.underpay(
    [["99213-25", "1", "150", "80", "100"], ["99213-59", "1", "150", "80", "100"], ["99213", "1", "150", "80", "100"]],
    map, { mode: "expected" });
  loose.deepEqual(out.byCpt, [{ cpt: "99213", lines: 3, shortfall: 60 }]);
  const swapped = MR.underpay(
    [["99213", "1", "150", "130", "80"], ["99214", "1", "150", "130", "80"], ["85025", "1", "40", "30", "10"]],
    map, { mode: "expected" });
  assert.ok(swapped.warnings.some((w) => /not swapped/.test(w)));
});

/* ================= CSV guards (both bundles) ================= */
test("csv: formula guard covers +2+2 / -2+2 / leading space; A exports carry a BOM", () => {
  const a = MR.toCSV([["+2+2", "-2+2", " =2+2", "-5", "Payer, Inc"]]);
  assert.equal(a.charCodeAt(0), 0xfeff);
  assert.ok(a.includes("'+2+2") && a.includes("'-2+2") && a.includes("' =2+2"));
  assert.ok(a.includes(",-5,"));
  const b = M.toCSV([["+2+2", "-2+2", " =2+2", "-5", "@SUM(A1)"]]);
  assert.ok(b.includes("'+2+2") && b.includes("'-2+2") && b.includes("' =2+2") && b.includes("'@SUM"));
  assert.ok(b.includes(",-5,"));
});

/* ================= med-note-reader ================= */
test("note: chronic kidney disease and CKD stage 3 are hits", () => {
  const r = M.analyze("Chronic kidney disease noted. CKD stage 3.");
  assert.ok(r.hits.some((h) => /chronic kidney disease/i.test(h.text)));
  assert.ok(r.hits.some((h) => h.text === "CKD stage 3"));
  const cands = M.candidates("chronic kidney disease stage 3", { limit: 3 });
  assert.match(cands[0].code, /^N183/);
});

test("note: bare-term ranking puts I10 / E11.9 / J18.9 first, family history demoted", () => {
  assert.equal(M.candidates("hypertension", { limit: 5 })[0].code, "I10");
  assert.equal(M.candidates("diabetes", { limit: 5 })[0].code, "E119");
  assert.equal(M.candidates("pneumonia", { limit: 5 })[0].code, "J189");
  const cancer = M.candidates("cancer", { limit: 5 });
  assert.notEqual(cancer[0].code, "Z809");
  assert.ok(!/family history/i.test(cancer[0].desc));
  const t2 = M.candidates("type 2 diabetes mellitus", { limit: 3 }).map((c) => c.code);
  assert.ok(t2.includes("E119"));
  /* previously-good cases stay good */
  assert.equal(M.candidates("pain in left knee", { limit: 3 })[0].code, "M25562");
  assert.equal(M.candidates("chest pain", { limit: 3 })[0].code, "R079");
});

test("note: negation scope covers comma lists; history stops at now", () => {
  const neg = M.analyze("Denies any chest pain, shortness of breath, nausea, vomiting, fever, or cough");
  for (const term of ["fever", "cough"]) {
    const hit = neg.hits.find((h) => h.text.toLowerCase() === term);
    assert.ok(hit && hit.neg, term + " should be negated");
  }
  const hist = M.analyze("History of diabetes, now with hyperglycemia and dehydration");
  assert.equal(hist.hits.find((h) => h.text === "diabetes").hist, true);
  assert.equal(hist.hits.find((h) => h.text === "hyperglycemia").hist, false);
  assert.equal(hist.hits.find((h) => h.text === "dehydration").hist, false);
  const but = M.analyze("Denies fever but reports chest pain");
  assert.ok(!but.hits.some((h) => h.text.toLowerCase() === "but"));
  assert.equal(but.hits.find((h) => h.text === "chest pain").neg, false);
});

test("note: ambiguous PE/MI/DM get pick-meaning hits with context", () => {
  const r = M.analyze("Rule out PE. Possible MI. DM and HTN.");
  const pe = r.hits.find((h) => h.text === "PE");
  const mi = r.hits.find((h) => h.text === "MI");
  const dm = r.hits.find((h) => h.text === "DM");
  assert.ok(pe && pe.ambiguous && pe.unc && pe.meanings.length > 1);
  assert.ok(mi && mi.ambiguous && mi.unc);
  assert.ok(dm && dm.ambiguous && !dm.unc);
  assert.ok(r.hits.some((h) => h.text === "HTN" && !h.ambiguous));
});

test("note: sample has no insulin/scheduled/lower-lobe false positives; Clear wipes panels", () => {
  const sample = "Assessment: probable pneumonia of the right lower lobe. Chronic kidney disease noted. Plan: insulin 10 U, appendectomy scheduled.";
  const r = M.analyze(sample);
  const texts = r.hits.map((h) => h.text.toLowerCase());
  assert.ok(!texts.includes("insulin") && !texts.includes("scheduled") && !texts.includes("lower lobe"));
  assert.ok(texts.some((t) => t.includes("chronic kidney disease")));
  /* Clear handler is DOM code; assert it resets every extracted-terms panel */
  const src = read("assets/js/med-ri-b.js");
  const clear = src.slice(src.indexOf('$("nrClear")'), src.indexOf('$("nrClear")') + 500);
  assert.match(clear, /nrAbb/);
  assert.match(clear, /nrDnu/);
  assert.match(clear, /nrCand/);
});

/* ================= med-audit-sampler ================= */
test("sampler: tiny-strata allocation disclosed with proportional shares", () => {
  const info = M.audit.allocationInfo([100, 1, 1], ["A", "B", "C"], 3);
  loose.deepEqual(info.alloc, [1, 1, 1]);
  assert.equal(info.minApplied, true);
  assert.match(info.note, /Minimum one per stratum/);
  assert.equal(info.rows[0].proportional, 2.9);
});

test("sampler: record accuracy only over fully scored records", () => {
  const marks = [M.audit.blankMark(), M.audit.blankMark()];
  marks[0].f[0].o = "c"; /* one correct field: not 100% record accuracy */
  let res = M.audit.score(marks);
  assert.equal(res.record.n, 0);
  assert.equal(res.record.acc, null);
  assert.equal(res.record.partial, 1);
  marks[1].f.forEach((x) => { x.o = "c"; });
  res = M.audit.score(marks);
  assert.equal(res.record.n, 1);
  assert.equal(res.record.acc, 1);
});

test("sampler: category rename remaps marks; margin 0 rejected", () => {
  const marks = [M.audit.blankMark()];
  marks[0].f[0] = { o: "x", c: "Old label" };
  M.audit.remapCats(marks, ["Old label", "Other"], ["New label", "Other"]);
  assert.equal(marks[0].f[0].c, "New label");
  assert.throws(() => M.audit.sampleSize(95, 0, 100), /Margin/);
  assert.equal(M.audit.sampleSize(95, 5, null), 385);
});

/* ================= med-codeset-diff ================= */
test("diff: ICD10,Description header is not ingested as a code", () => {
  const p = M.diff.parse("ICD10,Description\nE11.9,Type 2 diabetes mellitus\nI10,Essential hypertension\n");
  assert.equal(p.n, 2);
  assert.ok(!p.map.ICD10);
  const dx = M.diff.parse("Dx,Description\nE11.9,Type 2 diabetes mellitus\n");
  assert.equal(dx.n, 1);
});

test("diff: duplicate codes reported; punctuation-only changes are not revised", () => {
  const p = M.diff.parse("Code,Description\nE119,Old description\nE119,New description\n");
  assert.equal(p.n, 1);
  assert.equal(p.dupes, 1);
  assert.equal(p.dupeDiff, 1);
  const a = M.diff.parse("E119 Type 2 diabetes mellitus w/o complications").map;
  const b = M.diff.parse("E119 Type 2 diabetes mellitus, without complications").map;
  assert.equal(M.diff.compare(a, b).changed.length, 0);
  const chk = M.diff.check("E11.9 some words", a, b, M.diff.compare(a, b));
  assert.equal(chk.length, 1);
  loose.deepEqual(chk.ignored, ["some", "words"]);
});

test("diff: billable filter separates category headers for bundled-year comparison", () => {
  const old = M.diff.parse("Code,Description\nE11,Type 2 diabetes mellitus\nE11.9,Type 2 diabetes mellitus without complications\n").map;
  const cx = M.cmIndex();
  const bf = M.diff.billableFilter(old, cx.map);
  loose.deepEqual(bf.excluded, ["E11"]);
  loose.deepEqual(Object.keys(bf.map), ["E119"]);
});

/* ================= med-cc-mcc-lookup ================= */
test("cc: collection 001 vs 1 normalises; exclusion actually applies", () => {
  const cc = M.cc.buildCcSet([["E11.65", "CC", "001"]], { code: 0, sev: 1, coll: 2 }, "cc.csv", "FY2027");
  const pdx = M.cc.buildPdxSet([["1", "E11.9"]], { coll: 0, code: 1 }, "pdx.csv", "FY2027");
  const lk = M.cc.lookup("E11.65", [cc, pdx], { pdx: "E11.9" });
  assert.equal(lk.rows[0].excluded, true);
  assert.equal(lk.counts.excluded, 1);
});

test("cc: missing collection is unverified, never 'not excluded'", () => {
  const cc = M.cc.buildCcSet([["E11.65", "CC", "001"]], { code: 0, sev: 1, coll: 2 }, "cc.csv", "FY2027");
  const pdx = M.cc.buildPdxSet([["7", "E11.9"]], { coll: 0, code: 1 }, "pdx.csv", "FY2027");
  const lk = M.cc.lookup("E11.65", [cc, pdx], { pdx: "E11.9" });
  assert.equal(lk.rows[0].excluded, null);
  assert.equal(lk.counts.unverified, 1);
  assert.match(lk.rows[0].notes.join(" "), /unverified/);
  assert.ok(!/Not excluded/.test(lk.rows[0].notes.join(" ")));
});

test("cc: long-form severity classified; unrecognised values reported; distinct stats", () => {
  assert.equal(M.cc.classify("Complication or comorbidity"), "CC");
  assert.equal(M.cc.classify("Major complication or comorbidity"), "MCC");
  assert.equal(M.cc.classify("cc/mcc"), "");
  const cc = M.cc.buildCcSet(
    [["E11.65", "Complication or comorbidity", ""], ["N18.4", "CC", ""], ["N18.4", "CC", ""], ["J18.9", "Y", ""]],
    { code: 0, sev: 1, coll: 2 }, "cc.csv", "FY2027");
  assert.equal(cc.stats.CC, 2); /* distinct codes, duplicate row not double counted */
  loose.deepEqual(cc.stats.unrecognised, { Y: 1 });
});

test("cc: fiscal year captured and mixed years warned; remembered sets validated", () => {
  const cc = M.cc.buildCcSet([["N18.4", "CC", ""]], { code: 0, sev: 1, coll: 2 }, "cc.csv", "FY2026");
  const pdx = M.cc.buildPdxSet([["1", "E11.9"]], { coll: 0, code: 1 }, "pdx.csv", "FY2027");
  const lk = M.cc.lookup("N18.4", [cc, pdx], { pdx: "E11.9" });
  assert.ok(lk.explanation.some((x) => /Mixed fiscal years/.test(x)));
  const thin = M.cc.validateSets([{ kind: "cc", name: "x", map: {} }]);
  loose.deepEqual(thin, { sets: [], dropped: 1 });
  const roundTrip = M.cc.validateSets(JSON.parse(JSON.stringify([cc, pdx])));
  assert.equal(roundTrip.sets.length, 2);
  assert.equal(roundTrip.dropped, 0);
});
