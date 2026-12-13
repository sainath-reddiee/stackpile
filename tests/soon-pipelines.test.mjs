import test from "node:test"; import assert from "node:assert/strict";
import { createRequire } from "node:module"; import fs from "node:fs";
const require = createRequire(import.meta.url);
const Soon = require("../assets/js/preset-soon.js");
require("../assets/js/preset-wave1.js"); require("../assets/js/preset-wave2.js");
require("../assets/js/preset-wave3.js"); require("../assets/js/preset-de-wavea.js");
require("../assets/js/preset-cse-ee.js"); require("../assets/js/preset-civil-wave1.js");
require("../assets/js/preset-vlsi.js"); require("../assets/js/preset-it.js");
const P = require("../assets/js/preset-pipelines.js");
const f = (name, text) => ({ name, type: "text/plain", text: async () => text,
  arrayBuffer: async () => new TextEncoder().encode(text).buffer });
async function out(id, files) {
  const r = await P.runPreset(id, files, {});
  const texts = {};
  for (const d of r.output.downloads) texts[d.name] = await d.blob.text();
  return { r, texts };
}
test("52 presets total, soon 8 registered with guides + meta", () => {
  assert.equal(P.PRESETS.length, 52);
  assert.equal(Soon.PRESETS.length, 8);
  const app = fs.readFileSync(new URL("../assets/js/app-part-20.js", import.meta.url), "utf8");
  const src = fs.readFileSync(new URL("../assets/js/preset-pipelines.js", import.meta.url), "utf8");
  for (const p of Soon.PRESETS) {
    assert.ok(app.includes(p.blog), p.id + " guide");
    assert.ok(src.includes('"' + p.id + '":['), p.id + " meta");
    assert.ok(p.steps.length >= 4, p.id + " steps");
  }
});
test("bank statement categorises India narrations + totals", async () => {
  const csv = "Date,Narration,Debit,Credit\n01/12/2026,UPI-SWIGGY-123,450,\n02/12/2026,IRCTC TICKET,1200,\n03/12/2026,SALARY ACME,,85000\n04/12/2026,UNKNOWN XYZ,100,\n";
  const { texts } = await out("bank-statement-spend", [f("stmt.csv", csv)]);
  assert.match(texts["categorised-statement.csv"], /Food & dining/);
  assert.match(texts["categorised-statement.csv"], /Transport/);
  assert.match(texts["spend-summary.md"], /Total debit: 1750\.00/);
  assert.match(texts["spend-summary.md"], /Total credit: 85000\.00/);
});
test("email clean validates, flags role/disposable, dedupes", async () => {
  const { texts } = await out("email-list-clean", [f("list.csv",
    "email\nAsha@Example.com\nasha@example.com\ninfo@acme.in\nbad@@x\nx@mailinator.com\n")]);
  assert.match(texts["clean-emails.csv"], /asha@example\.com/);
  assert.match(texts["clean-emails.csv"], /role address/);
  assert.match(texts["clean-emails.csv"], /disposable/);
  assert.match(texts["rejected-emails.csv"], /invalid/);
  assert.match(texts["clean-report.md"], /Duplicates removed: 1/);
});
test("job pack matches honestly, drafts cover/outreach/tracker", async () => {
  const { texts } = await out("job-pack-jd", [
    f("jd.txt", "Senior Data Engineer\nSnowflake dbt SQL Airflow Kafka required"),
    f("profile.txt", "Data engineer: Snowflake, dbt, SQL, Airflow pipelines")]);
  assert.match(texts["skill-match.md"], /Matched.*snowflake/);
  assert.match(texts["skill-match.md"], /Not in your profile.*kafka/);
  assert.match(texts["cover-letter.txt"], /Do not claim: kafka/);
  assert.ok(texts["outreach-email.txt"] && texts["application-tracker.csv"]);
});
test("nda pack fills parties, printable html, checklist", async () => {
  const { texts } = await out("nda-pack", [f("deal.txt",
    "party_a: Acme Pvt Ltd\nparty_b: Beta LLP\npurpose: evaluating a data platform pilot\nterm: 3 years\ngoverning_law: India, Hyderabad courts\n")]);
  assert.match(texts["nda-draft.md"], /Acme Pvt Ltd/);
  assert.match(texts["nda-draft.md"], /not legal advice/);
  assert.match(texts["nda-draft.html"], /<h1>/);
  assert.match(texts["signing-checklist.md"], /Lawyer review/);
});
test("qr poster parses menu, price sheet, poster html", async () => {
  const { texts } = await out("qr-menu-poster", [f("cafe-menu.csv",
    "item,price\nMasala Dosa,120\nFilter Coffee,40\n")]);
  assert.match(texts["poster.html"], /Masala Dosa/);
  assert.match(texts["price-sheet.csv"], /Filter Coffee,40/);
});
test("citations pack APA/MLA/outline/starter", async () => {
  const { texts } = await out("citations-assignment", [f("sources.txt",
    "Data Pipelines at Scale | Rao, A. | 2024 | https://example.com/pipelines\nStreaming Systems | Akidau, T. | 2018\n")]);
  assert.match(texts["citations-apa.txt"], /\(2024\)\. Data Pipelines/);
  assert.match(texts["citations-mla.txt"], /"Streaming Systems\."/);
  assert.match(texts["outline.md"], /Point 2/);
  assert.ok(texts["assignment-starter.md"]);
});
test("image pipelines: crop maths + honest browser requirement in Node", async () => {
  const c = Soon.coverCrop(2000, 1000, 1080, 1080);
  assert.equal(Math.round(c.sw), 1000); assert.equal(Math.round(c.sx), 500);
  assert.equal(Soon.SOCIAL_SIZES.length, 7);
  await assert.rejects(() => P.runPreset("social-sizes-pack",
    [{ name: "p.png", type: "image/png" }], {}), /browser|Could not|not.*function/i);
});
test("bad inputs fail with named step, nothing partial", async () => {
  await assert.rejects(() => P.runPreset("bank-statement-spend", [f("x.csv", "a,b\n1,2\n")], {}));
  await assert.rejects(() => P.runPreset("email-list-clean", [f("x.txt", "no emails here")], {}));
  await assert.rejects(() => P.runPreset("job-pack-jd", [f("jd.txt", "role")], {}), /two files/);
});
