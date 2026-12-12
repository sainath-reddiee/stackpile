/* DELTA 4 — Résumé PDF import tests.
   Pure helpers are loaded from the shipped resume-builder.js, so the
   shipped code is tested, not a copy. Fixtures are fictional résumés:
   each is generated as a real (minimal, hand-built) PDF byte stream
   and, from the same line spec, as synthetic pdf.js text items, so
   line reconstruction + parsing are exercised without pdf.js in
   Node. When pdf-lib is available (DELTA4_PDFLIB or
   /tmp/pdf-lib.min.js, the pattern other suites use) the fixtures
   are also generated with pdf-lib and reloaded.
   Run: node tests/delta4-resume-pdf.test.mjs */
import fs from "node:fs";
import assert from "node:assert";
import vm from "node:vm";

const root = new URL("../", import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, root), "utf8");
let n = 0;
const eq = (got, want, msg) => { assert.deepStrictEqual(got, want, msg); n++; };
const ok = (cond, msg) => { assert.ok(cond, msg); n++; };

const rb = read("assets/tools/business-and-finance/resume-builder.js");
const win = {};
const api = new Function("window", "__lazyFill", "document",
  rb + "; return window.__BIZ5.resume;")(win, () => {}, undefined);
for (const fn of ["parseResumeLines", "reconstructPdfLines", "classifyPdfError",
                  "pdfNoTextError", "importReportHTML", "parseResumeText"])
  eq(typeof api[fn], "function", "helper exported: " + fn);

/* ---- minimal PDF generator (WinAnsi text, correct xref) ---- */
const WINANSI = { "é": "\\351", "—": "\\227", "–": "\\226", "•": "\\225", "·": "\\267" };
function pdfEscape(s) {
  return [...s].map((ch) => WINANSI[ch] ||
    (ch === "(" || ch === ")" || ch === "\\" ? "\\" + ch : ch)).join("");
}
function buildPdf(specs) {
  const content = specs.map((s) =>
    `BT /F1 ${s.size || 11} Tf ${s.x} ${s.y} Td (${pdfEscape(s.text)}) Tj ET`).join("\n")
    || "0.85 g 40 40 515 762 re f"; /* image-only stand-in: a filled page, no text */
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] " +
      "/Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];
  let out = "%PDF-1.4\n";
  const offsets = [];
  objects.forEach((body, i) => {
    offsets.push(out.length);
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n` +
    offsets.map((o) => String(o).padStart(10, "0") + " 00000 n \n").join("") +
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, "latin1");
}
const item = (s) => {
  const size = s.size || 11;
  return { str: s.text, transform: [size, 0, 0, size, s.x, s.y],
           width: s.width || s.text.length * size * 0.5, height: size };
};
const spec = (text, x, y, size) => ({ text, x, y, size });
const sectionOf = (resume, type) => resume.sections.find((s) => s.type === type);

/* ---- single-column fixture, unicode included ---- */
const singleSpec = [
  spec("Renée Okafor", 40, 770, 22), spec("Senior Data Analyst", 40, 744, 13),
  spec("renee.okafor@example.com | +91 98111 22222 | Bengaluru, India", 40, 724),
  spec("Summary", 40, 696),
  spec("Data analyst with 6 years turning raw data into dashboards — café-quality", 40, 678),
  spec("storytelling for business teams.", 40, 660),
  spec("Experience", 40, 632),
  spec("Senior Data Analyst — Example Analytics", 40, 614), spec("2023 — Present", 40, 596),
  spec("• Built weekly dashboards used by 40+ stakeholders", 40, 578),
  spec("• Cut load time by 35% by modelling", 40, 560),
  spec("summary tables for the busiest reports", 40, 542),
  spec("Data Analyst — Sample Technologies | Hyderabad", 40, 514),
  spec("2021 — 2023", 40, 496),
  spec("• Cleaned operational data for 12 monthly reviews", 40, 478),
  spec("Education", 40, 450), spec("B.Sc, Statistics", 40, 432),
  spec("Example University", 40, 414), spec("2021", 40, 396),
  spec("Skills", 40, 368), spec("SQL, Python, Tableau", 40, 350),
  spec("Statistics • Communication", 40, 332),
  spec("Projects", 40, 304), spec("Forecast Notebook — Personal project", 40, 286),
  spec("2024", 40, 268), spec("• Improved forecast accuracy by 12%", 40, 250),
  spec("Certifications", 40, 222),
  spec("Example Cloud Certificate — Example Institute, 2024", 40, 204),
  spec("Data Visualisation Certificate — Sample Academy, 2023", 40, 186),
  spec("Languages", 40, 158), spec("English — Fluent, Hindi — Conversational", 40, 140),
  spec("Awards", 40, 112), spec("Example Star Award — Example Analytics, 2024", 40, 94),
];
{
  const pdf = buildPdf(singleSpec);
  ok(pdf.toString("latin1").startsWith("%PDF-1.4"), "single-column fixture is a PDF");
  ok(pdf.toString("latin1").includes("Ren\\351e Okafor"), "é encoded in fixture PDF");
  ok(pdf.toString("latin1").includes("\\227"), "em dash encoded in fixture PDF");
  const rebuilt = api.reconstructPdfLines([singleSpec.map(item)]);
  eq(rebuilt.columns, 1, "single column detected as one column");
  const { resume, report } = api.parseResumeLines(rebuilt.lines,
    { source: "pdf", pages: 1, columns: rebuilt.columns });
  eq(resume.basics.name, "Renée Okafor", "unicode name parsed");
  eq(resume.basics.title, "Senior Data Analyst", "title parsed");
  eq(resume.basics.email, "renee.okafor@example.com", "email parsed");
  eq(resume.basics.phone, "+91 98111 22222", "phone parsed");
  eq(resume.basics.location, "Bengaluru, India", "location parsed");
  ok(sectionOf(resume, "summary").text.includes("café-quality storytelling"),
     "wrapped summary rejoined, unicode kept");
  const exp = sectionOf(resume, "experience");
  eq(exp.entries.length, 2, "two experience entries");
  eq([exp.entries[0].heading, exp.entries[0].sub, exp.entries[0].dates],
     ["Senior Data Analyst", "Example Analytics", "2023 — Present"], "entry heading/sub/dates");
  ok(exp.entries[0].bullets.includes("modelling summary tables"),
     "wrapped bullet rejoined");
  eq(exp.entries[1].location, "Hyderabad", "entry location segment");
  eq(sectionOf(resume, "education").entries[0].dates, "2021", "bare-year date line");
  eq(sectionOf(resume, "skills").items, "SQL, Python, Tableau, Statistics, Communication",
     "skills list merged and split on •");
  eq(sectionOf(resume, "projects").entries[0].dates, "2024", "project year");
  eq(sectionOf(resume, "certifications").entries.length, 2, "two certifications");
  eq(sectionOf(resume, "languages").items, "English — Fluent, Hindi — Conversational",
     "languages keep proficiency dashes");
  eq(sectionOf(resume, "custom").title, "Awards", "custom section detected");
  eq(report.notDetected, [], "all standard sections detected");
  eq(report.unassignedLines, [], "nothing unassigned");
  eq(report.assignedLines, report.totalLines, "every line assigned");
  ok(report.reviewNote.includes("review every field after import"),
     "report states review after import");
  eq(report.contact, { name: true, title: true, email: true, phone: true,
                       location: true, link: false }, "contact report");
}

/* ---- two-column fixture: left sidebar, then right main ---- */
const leftSpec = [
  ["CONTACT", 700], ["mira.shah@example.com", 682], ["+91 90000 11111", 664],
  ["Pune, India", 646], ["SKILLS", 610], ["SQL", 592], ["Python", 574],
  ["Tableau", 556], ["Excel", 538], ["LANGUAGES", 502],
  ["English — Fluent", 484], ["Marathi — Native", 466], ["EDUCATION", 430],
  ["B.Com", 412], ["Example College", 394], ["2019", 376],
].map(([text, y]) => spec(text, 40, y));
const rightSpec = [
  ["SUMMARY", 700], ["Analyst with 5 years of reporting", 682],
  ["experience for retail teams.", 664], ["EXPERIENCE", 628],
  ["Data Analyst — Example Retail", 610], ["2022 — Present", 592],
  ["• Built sales dashboards for 30 stores", 574],
  ["• Automated weekly reporting, saving", 556], ["6 hours every week", 538],
  ["Junior Analyst — Sample Foods", 502], ["2020 — 2022", 484],
  ["• Checked data quality for 8 feeds", 466], ["PROJECTS", 430],
  ["Stock Tracker — Personal", 412], ["• Flagged low stock for 200 items", 394],
].map(([text, y]) => spec(text, 240, y));
const twoSpec = [spec("Mira Shah", 40, 770, 24), spec("Data Analyst", 40, 742, 13),
                 ...leftSpec, ...rightSpec];
{
  const pdf = buildPdf(twoSpec);
  ok(pdf.toString("latin1").startsWith("%PDF-"), "two-column fixture is a PDF");
  /* Items deliberately shuffled: reconstruction must sort by position. */
  const shuffled = twoSpec.map(item).reverse();
  const rebuilt = api.reconstructPdfLines([shuffled]);
  eq(rebuilt.columns, 2, "two columns detected by x-gap gutter");
  eq(rebuilt.twoColumnPages, [1], "two-column page named");
  const texts = rebuilt.lines.map((l) => l.text).filter(Boolean);
  ok(texts.indexOf("SKILLS") < texts.indexOf("SUMMARY"),
     "left column read before right column");
  ok(texts.indexOf("2019") < texts.indexOf("SUMMARY"),
     "whole left column before right column starts");
  const { resume, report } = api.parseResumeLines(rebuilt.lines,
    { source: "pdf", pages: 1, columns: rebuilt.columns });
  eq(resume.basics.name, "Mira Shah", "two-column name (large type, not a heading)");
  eq(resume.basics.title, "Data Analyst", "two-column title");
  eq(resume.basics.email, "mira.shah@example.com", "sidebar email");
  eq(resume.basics.location, "Pune, India", "sidebar location");
  eq(sectionOf(resume, "skills").items, "SQL, Python, Tableau, Excel",
     "sidebar skills, SQL not misread as a heading");
  eq(sectionOf(resume, "education").entries[0].dates, "2019", "sidebar education");
  ok(sectionOf(resume, "summary").text.includes("reporting experience"),
     "right-column summary");
  eq(sectionOf(resume, "experience").entries.length, 2, "right-column experience");
  eq(report.notDetected, ["Certifications"], "only certifications not detected");
  ok(report.warnings.some((w) => w.includes("two-column")),
     "report warns about column reading order");
  ok(report.detectedSections.some((d) => d.type === "contact"),
     "contact heading reported as detected");
}

/* ---- spanning header over two columns ---- */
{
  const items = [
    { str: "Mira Shah — Data Analyst", x: 40, y: 770, width: 430, height: 20 },
    ...leftSpec.map(item), ...rightSpec.map(item),
  ];
  const rebuilt = api.reconstructPdfLines([items]);
  eq(rebuilt.columns, 2, "spanning header still two columns");
  eq(rebuilt.lines[0].text, "Mira Shah — Data Analyst",
     "full-width header row stays first");
}

/* ---- single column with right-aligned dates must not split ---- */
{
  const sc = [
    spec("Alex Rao", 40, 770, 22), spec("Analyst", 40, 744, 12),
    spec("EXPERIENCE", 40, 710), spec("Data Analyst — Example Co", 40, 690),
    spec("2023 — Present", 450, 690),
    spec("• Built dashboards covering every region and product line in the company", 40, 672),
    spec("• Automated the weekly pack so the team saved six hours every single week", 40, 654),
    spec("SKILLS", 40, 626),
    spec("SQL, Python, Excel, Tableau, Statistics, Communication, Reporting", 40, 608),
  ];
  const rebuilt = api.reconstructPdfLines([sc.map(item)]);
  eq(rebuilt.columns, 1, "right-aligned dates are not a second column");
  ok(rebuilt.text.includes("Data Analyst — Example Co | 2023 — Present"),
     "wide in-row gap becomes a segment separator");
  const { resume } = api.parseResumeLines(rebuilt.lines, { source: "pdf", pages: 1 });
  eq(sectionOf(resume, "experience").entries[0].dates, "2023 — Present",
     "right-aligned dates land in dates field");
}

/* ---- y-grouping, word joining, multi-page ---- */
{
  const words = [
    { str: "Hello", x: 40, y: 700, width: 30, height: 11 },
    { str: "world", x: 76, y: 701, width: 30, height: 11 },
    { str: ",", x: 107, y: 700, width: 4, height: 11 },
    { str: "again", x: 118, y: 700, width: 30, height: 11 },
    { str: "Next line", x: 40, y: 682, width: 50, height: 11 },
  ];
  const rebuilt = api.reconstructPdfLines([words]);
  eq(rebuilt.lines.map((l) => l.text), ["Hello world, again", "Next line"],
     "y-jitter grouped, spaces and punctuation joined");
  const page2 = [spec("EXPERIENCE", 40, 770),
                 spec("Analyst — Earlier Example Co", 40, 750),
                 spec("2019 — 2021", 40, 732),
                 spec("• Filed 40 weekly reports", 40, 714)];
  const two = api.reconstructPdfLines([twoSpec.map(item), page2.map(item)]);
  eq(two.pages, 2, "two pages reconstructed");
  const { resume, report } = api.parseResumeLines(two.lines,
    { source: "pdf", pages: 2, columns: two.columns });
  eq(sectionOf(resume, "experience").entries.length, 3,
     "repeated Experience heading on page 2 merges, not duplicates");
  ok(report.warnings.some((w) => w.includes("merged")),
     "merge is reported, not silent");
}

/* ---- missing sections + unassigned lines: honest partial parse ---- */
{
  const { resume, report } = api.parseResumeLines([
    "Jo D'Souza", "jo@example.com",
    "References available on request from two former managers in the city",
    "Hobbies include chess and long-distance cycling on weekends",
  ], { source: "pdf", pages: 1, columns: 1 });
  eq(resume.basics.name, "Jo D'Souza", "partial parse still gets the name");
  eq(resume.basics.title, "", "sentence lines are not forced into title");
  eq(report.detectedSections, [], "no sections detected");
  eq(report.notDetected,
     ["Summary", "Experience", "Education", "Skills", "Projects",
      "Certifications", "Languages"], "all standard sections not detected");
  eq(report.unassignedLines.length, 2, "unassigned lines counted");
  ok(report.warnings.some((w) => w.includes("No phone")), "missing phone warned");
  const html = api.importReportHTML({ fileName: "jo-<b>.pdf", report });
  ok(html.includes("Sections detected:") && html.includes("Sections not detected:"),
     "report UI shows detected / not detected");
  ok(html.includes("Unassigned lines") && html.includes("Hobbies include chess"),
     "report UI lists unassigned lines");
  ok(html.includes("review every field after import"), "report UI states review");
  ok(!html.includes("jo-<b>.pdf") && html.includes("jo-&lt;b&gt;.pdf"),
     "file name escaped in report UI");
}

/* ---- inline headings, hyphen wrap, date range is not a phone ---- */
{
  const { resume } = api.parseResumeLines([
    "Alex Rao", "Analyst", "alex@example.com",
    "Skills: SQL, Python, Excel",
    "Summary: Analyst who automates report-",
    "ing for retail teams.",
    "Experience", "Analyst — Example Co", "2021 - 2023",
    "• Filed 40 reports",
  ]);
  eq(sectionOf(resume, "skills").items, "SQL, Python, Excel", "inline Skills: heading");
  ok(sectionOf(resume, "summary").text.includes("automates reporting"),
     "hyphenated wrap rejoined");
  eq(resume.basics.phone, "", "year range never taken as phone");
}

/* ---- no-text / scanned and encrypted errors ---- */
{
  const noTextPdf = buildPdf([]);
  ok(noTextPdf.toString("latin1").startsWith("%PDF-"), "no-text fixture is a PDF");
  ok(!noTextPdf.toString("latin1").includes(" Tj"), "no-text fixture has no text operators");
  const err = api.pdfNoTextError();
  ok(/scanned or image-only/.test(err.message), "no-text error says scanned/image-only");
  ok(/OCR/.test(err.message), "no-text error suggests OCR tools");
  ok(/unchanged/.test(err.message), "no-text error says résumé unchanged");
  assert.throws(() => api.parseResumeLines([]), /No résumé text/); n++;
  assert.throws(() => api.parseResumeLines(["  ", ""]), /No résumé text/); n++;
  const enc = api.classifyPdfError({ name: "PasswordException", message: "No password given" });
  ok(/password-protected \(encrypted\)/.test(enc.message), "encrypted PDF named honestly");
  ok(/Unlock PDF/.test(enc.message) && /unchanged/.test(enc.message),
     "encrypted error points at Unlock PDF, state unchanged");
  const bad = api.classifyPdfError({ name: "InvalidPDFException", message: "Invalid PDF structure" });
  ok(/could not be read as a PDF/.test(bad.message), "damaged PDF error honest");
}

/* ---- TXT/DOCX regression (existing import path) ---- */
{
  const r = api.parseResumeText(
    "Asha Verma\nData Analyst\nasha@example.com\n\nSummary\nAnalyst with 4 years.\n\n" +
    "Skills\nSQL, Excel\n\nExperience\nData Analyst 2023\n- Built dashboards\n" +
    "- Cut load time 35%\n\nEducation\nB.Sc Statistics 2021");
  eq(r.basics.name, "Asha Verma", "txt import name still works");
  ok(sectionOf(r, "experience").entries[0].bullets.includes("Built dashboards"),
     "txt import bullets still work");
  eq(api.docxXmlToText("<w:p><w:r><w:t>A &amp; B</w:t></w:r></w:p>"), "A & B\n",
     "docx xml helper unchanged");
}

/* ---- pdf-lib fixtures when available (pattern from other suites) ---- */
const libPath = process.env.DELTA4_PDFLIB || "/tmp/pdf-lib.min.js";
if (fs.existsSync(libPath)) {
  const sandbox = { console, setTimeout, URL, Blob };
  sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(libPath, "utf8"), sandbox);
  ok(!!sandbox.PDFLib, "pdf-lib loaded");
  for (const [label, specs] of [["single", singleSpec], ["two-column", twoSpec]]) {
    const doc = await sandbox.PDFLib.PDFDocument.create();
    const font = await doc.embedFont(sandbox.PDFLib.StandardFonts.Helvetica);
    const page = doc.addPage([595, 842]);
    for (const s of specs)
      page.drawText(s.text, { x: s.x, y: s.y, size: s.size || 11, font });
    const bytes = await doc.save();
    ok(Buffer.from(bytes).toString("latin1").startsWith("%PDF-"),
       label + " pdf-lib fixture is a PDF");
    const loaded = await sandbox.PDFLib.PDFDocument.load(bytes);
    eq(loaded.getPageCount(), 1, label + " pdf-lib fixture reloads");
  }
  const blank = await sandbox.PDFLib.PDFDocument.create();
  blank.addPage([595, 842]);
  eq((await sandbox.PDFLib.PDFDocument.load(await blank.save())).getPageCount(), 1,
     "no-text pdf-lib fixture reloads");
} else {
  console.log("note: pdf-lib not found, pdf-lib fixture generation skipped " +
              "(hand-built PDF fixtures above still ran)");
}

/* ---- structural wiring / docs / constraints ---- */
{
  for (const needle of ["rbImportPdf", 'accept=".pdf,application/pdf"',
      "extractPdfResumeLines", "pdfjsLib.getDocument", "ensurePdfJsWorker",
      "PasswordException", "rbImportReport", "data-rb-dismiss-report",
      "review every field after import", "OCR — Text from Image / PDF",
      "Unlock PDF", "applyImported", "Import PDF"])
    ok(rb.includes(needle), "resume-builder wiring: " + needle);
  ok(rb.includes("rbImportText") && rb.includes("parseResumeText"),
     "TXT/DOCX import preserved");
  ok(!/psainath|sainath-reddiee|stackpile-current/i.test(rb),
     "no personal/repo leakage in resume-builder");
  ok(!/sponsor/i.test(rb), "sponsors untouched by this tool");
  const docs = read("assets/js/docs/more-7.js");
  const i = docs.indexOf('TOOL_DOCS["resume-builder"]');
  const entry = docs.slice(i, docs.indexOf('TOOL_DOCS["column-extract"]', i));
  for (const needle of ["Import PDF", "two-column", "left column first",
      "sections not detected", "unassigned", "scanned", "OCR",
      "password-protected", "Unlock PDF", "30 pages", "25 MB",
      "review every field after import"])
    ok(entry.includes(needle), "TOOL_DOCS resume entry: " + needle);
}

console.log(`delta4-resume-pdf: ${n} assertions passed`);
