/* Pipeline P0 launch UX (15 Dec 2026): featured re-pick, input hints,
   Try-a-sample, deep link/share, error recovery, multi-file confirm.
   Run: node --test tests/pipeline-p0-ux.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
for (const w of ["wave1", "wave2", "wave3", "de-wavea", "cse-ee", "civil-wave1", "vlsi", "it", "med", "soon"])
  require(`../assets/js/preset-${w}.js`);
const P = require("../assets/js/preset-pipelines.js");
const src = fs.readFileSync(new URL("../assets/js/preset-pipelines.js", import.meta.url), "utf8");

test("featured are the fast visual wins, not the hardest six", () => {
  assert.deepEqual(P.SPP_FEATURED, ["screenshot-share-pack", "image-pdf", "csv-report",
    "logo-brand-kit-zip", "social-sizes-pack", "email-list-clean"]);
  assert.equal(P.featuredPresets().length, 6);
  assert.ok(!P.SPP_FEATURED.includes("resume-jd"));
  assert.doesNotMatch(src, /PRESETS\.slice\(0, 6\)\.map\(cardHtml\)/);
  /* Pipelines page still renders the featured cards; the home strip reaches the
     same featured list through homePool("All") with the lighter home card. */
  assert.equal((src.match(/featuredPresets\(\)\.map\(cardHtml\)/g) || []).length, 1);
  assert.match(src, /if \(!cat \|\| cat === "All"\) return featuredPresets\(\);/);
  assert.match(src, /homePool\("All"\)\.map\(homeCardHtml\)/);
});

test("input hints cover format-sensitive pipelines and render in sheet", () => {
  for (const id of ["civil-boq-estimate", "vlsm-network-plan", "load-cable-sizing-report",
    "vlsi-spec-rtl-pack", "vlsi-timing-fix-pack", "citations-assignment",
    "lecture-flashcards-quiz", "job-pack-jd", "nda-pack", "qr-menu-poster",
    "dbt-manifest-impact", "snowflake-cost-savings", "medallion-pack",
    "airflow-dag-hardening", "it-openapi-breaking-migration", "it-env-diff-deploy",
    "scan-ocr-csv", "camera-scan-pdf", "gst-gstr1-summary", "bank-statement-spend"])
    assert.ok(P.SPP_HINTS[id], id);
  for (const id of Object.keys(P.SPP_HINTS)) assert.ok(P.presetById(id), id);
  assert.match(src, /What to give it/);
  assert.match(P.SPP_HINTS["scan-ocr-csv"], /20 pages/);
});

test("samples exist for launch pipelines and text samples run end-to-end", async () => {
  for (const id of ["screenshot-share-pack", "csv-report", "email-list-clean",
    "image-pdf", "logo-brand-kit-zip", "social-sizes-pack", "gst-gstr1-summary",
    "bank-statement-spend", "it-logs-incident-postmortem", "it-har-redact-ticket",
    "json-schema-mock-ddl", "sql-dbt-tests", "qr-menu-poster"])
    assert.match(src, new RegExp(`case "${id}"`), id);
  assert.equal(P.sampleFiles("camera-scan-pdf"), null);
  for (const id of ["email-list-clean", "bank-statement-spend", "gst-gstr1-summary",
    "it-logs-incident-postmortem", "it-har-redact-ticket", "json-schema-mock-ddl",
    "sql-dbt-tests", "qr-menu-poster"]) {
    const files = await P.sampleFiles(id);
    assert.equal(files.length, 1, id);
    const r = await P.runPreset(id, files, {});
    assert.ok(r.output.downloads.length >= 1, id + " downloads");
  }
  assert.match(src, /Try a sample/);
});

test("deep link + share never share the user file", () => {
  assert.equal(P.pipelineLink("gst-gstr1-summary"),
    "https://stackpile.dev/page/pipelines#gst-gstr1-summary");
  assert.match(src, /location\.hash/);
  assert.match(src, /data-spp-deeplink/);
  assert.match(src, /navigator\.share/);
  assert.match(src, /Share this pipeline/);
  assert.match(src, /data-spp-copy/);
  assert.doesNotMatch(src, /navigator\.share\(\{[^}]*files/);
});

test("error state offers choose-different-file; camera pages preserved", () => {
  assert.match(src, /Choose a different file/);
  assert.match(src, /restoreScan\(keepPages, keepFilter\)/);
  assert.match(src, /state\.restoreScan = function/);
});

test("multi-file runs confirm order with labelled slots", () => {
  assert.deepEqual(P.SPP_ORDER_LABELS["it-openapi-breaking-migration"],
    ["v1 spec (old)", "v2 spec (new)"]);
  assert.ok(P.SPP_ORDER_LABELS["it-env-diff-deploy"]);
  assert.ok(P.SPP_ORDER_LABELS["job-pack-jd"]);
  assert.match(src, /preset\.multiple && state\.files\.length > 1 && !state\.confirmedFiles/);
  assert.match(src, /Run with these/);
  assert.match(src, /Choose different files/);
});

test("résumé card is honest about leaving to the builder", () => {
  assert.match(src, /Open Résumé Builder →/);
  assert.match(P.SPP_HINTS["resume-jd"], /Résumé Builder/);
});
