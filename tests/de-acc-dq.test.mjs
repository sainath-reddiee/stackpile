/* DE accelerator wave 1: DQ / contracts / privacy — scenario-executed.
   Run: node --test tests/de-acc-dq.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const IDS = ["dq-rule-gen","dq-sql-gen","ge-generator","data-contract","odcs-contract","data-mask","pii-scan-mask","pii-classifier","freshness-sla"];
const els = {};
const el = (id) => (els[id] ??= { id, value: "" });
const tools = {};
const ctx = { console, __lazyFill: (id, obj) => { tools[id] = obj; } };
ctx.window = ctx; ctx.globalThis = ctx; ctx.$ = el;
vm.createContext(ctx);
for (const id of IDS)
  vm.runInContext(fs.readFileSync(path.join(ROOT, "assets/tools/data-engineering/" + id + ".js"), "utf8"), ctx, { filename: id });
const run = (id, inp, vals = {}) => {
  for (const k in els) delete els[k];
  for (const [k, v] of Object.entries(vals)) el(k).value = String(v);
  return tools[id].run(inp);
};
function yaml(text) {
  const code = "import sys,yaml,json; print(json.dumps(yaml.safe_load(sys.stdin.read())))";
  return JSON.parse(execFileSync("python3", ["-c", code], { input: text, encoding: "utf8" }));
}
function pyCompiles(code) {
  execFileSync("python3", ["-c", "import sys; compile(sys.stdin.read(),'gen','exec')"], { input: code, encoding: "utf8" });
}

test("dq-rule-gen: all six dimensions, four consistent artefacts", () => {
  const out = run("dq-rule-gen",
    "analytics.orders[rowcount=1..1000000] | order_id: unique, notnull | customer_id: notnull, references=customers.id | total: notnull, range=0..100000, severity=warn, threshold=5 | status: values[placed|paid|shipped], severity=warn | placed_on: notnull | shipped_on: nullable, gte=placed_on | placed_at: fresh<=26h | line_no: nullable, unique_with=order_id");
  assert.match(out, /values in \(customer_id\) must exist in customers \(id\)/); // referential (Soda)
  assert.match(out, /relationships/); // dbt
  assert.match(out, /unique_combination_of_columns/); // composite uniqueness (dbt)
  assert.match(out, /severity: warn/);
  assert.match(out, /freshness\(placed_at\) < 26h/); // timeliness
  assert.match(out, /expression_is_true/); // consistency/range (dbt_utils)
  const soda = out.split("GREAT EXPECTATIONS")[0].split("\n").filter(l => !l.startsWith("═")).join("\n");
  assert.ok(yaml(soda)["checks for analytics.orders"], "SodaCL artefact parses");
});

test("dq-rule-gen/ge/dq-sql: loud on duplicate, contradiction, inverted range, unknown tag", () => {
  assert.throws(() => run("dq-rule-gen", "orders | ORDER_ID: unique | order_id: notnull"), /twice|duplicate/i);
  assert.throws(() => run("ge-generator", "orders: a[range=0..5,range=6..9]"), /range|twice|duplicate/i);
  assert.throws(() => run("ge-generator", "orders: a[nullable,notnull]"), /nullable|notnull|contradict/i);
  assert.throws(() => run("dq-sql-gen", "total; range=5..1", { dqTable: "orders" }), /range/i);
  assert.throws(() => run("dq-sql-gen", "total; bogus=1", { dqTable: "orders" }), /unknown/i);
  assert.throws(() => run("dq-sql-gen", "customer_id; references=customers", { dqTable: "orders" }), /references/i);
});

test("dq-sql-gen: severity/threshold/status columns, referential + consistency, dialects", () => {
  const inp = "order_id; unique, notnull\ncustomer_id; references=customers.id, notnull\ntotal; range=0..100000, severity=warn, threshold=5\nplaced_on; notnull\nshipped_on; nullable, gte=placed_on";
  for (const d of ["snowflake","postgres","bigquery","sqlserver","duckdb"]) {
    const out = run("dq-sql-gen", inp, { dqTable: "orders", dqDialect: d });
    assert.match(out, /check_name.*dimension.*severity.*threshold.*failures.*status/s, d);
    assert.match(out, /referential_customer_id/, d);
    assert.match(out, /LEFT JOIN customers/, d);
    assert.match(out, /'warn' AS severity, 5 AS threshold/, d);
  }
  const ss = run("dq-sql-gen", "placed_at; fresh<=1.5h", { dqTable: "orders", dqDialect: "sqlserver" });
  assert.ok(!ss.includes("CURRENT_TIMESTAMP()"), "no invalid SQLServer freshness");
  assert.throws(() => run("dq-sql-gen", inp, { dqTable: "orders", dqDialect: "mysql" }), /dialect/i);
});

test("ge-generator: native expectations, CHECK_META severity, python compiles", () => {
  const out = run("ge-generator",
    "orders[rowcount=1..1000000]: order_id[unique,notnull], customer_id[notnull,references=customers.id], total[range=0..100000,severity=warn,threshold=5], placed_on[notnull], shipped_on[nullable,gte=placed_on]");
  pyCompiles(out);
  assert.match(out, /expect_table_row_count_to_be_between\(min_value=1, max_value=1000000\)/);
  assert.match(out, /CHECK_META/);
  assert.match(out, /"severity": "warn", "threshold": 5/);
  assert.match(out, /CUSTOM_SQL_CHECKS/); // referential honest custom SQL
});

test("odcs-contract: ODCS v3.1 structure, declared-only semantics, backcompat verdict", () => {
  const out = run("odcs-contract",
    "analytics.orders: order_id bigint pk, email varchar(255) pii, total decimal(12,2) not null check (total >= 0) | owner=Data Team | version=2.1.0 | status=active | domain=finance | freshness_hours=2.5 | prev=order_id int pk, email varchar(100), total decimal(10,2), legacy_flag boolean");
  const body = out.split("\n").filter(l => !l.startsWith("#")).join("\n");
  const doc = yaml(body);
  assert.equal(doc.apiVersion, "v3.1.0");
  assert.equal(doc.kind, "DataContract");
  assert.equal(doc.version, "2.1.0");
  const props = doc.schema[0].properties;
  assert.equal(props[0].primaryKey, true);
  assert.equal(props[1].required, false, "email not declared not-null stays optional");
  assert.equal(props[1].classification, "pii");
  assert.equal(props[1].logicalTypeOptions.maxLength, 255);
  assert.match(out, /BREAKING/);
  assert.match(out, /legacy_flag/);
  assert.match(out, /3\.0\.0/); // suggested major bump
  assert.throws(() => run("odcs-contract", "orders: id"), /no type|refusing/i);
  assert.throws(() => run("odcs-contract", "orders: id bigint, id text"), /duplicate|twice/i);
});

test("data-contract: SLA numeric, quality rules, backcompat", () => {
  const out = run("data-contract",
    "orders: order_id bigint pk, email varchar(255) unique pii, total decimal(10,2) not null default 0 | owner=Data Team | availability=99.5 | freshness_hours=8 | retention_days=365 | prev=order_id int pk, email varchar(100) unique, total decimal(10,2) not null, old_col text");
  const body = out.split("\n").filter(l => !l.startsWith("#")).join("\n");
  const doc = yaml(body);
  assert.equal(doc.sla.availability_percent, 99.5);
  assert.equal(doc.sla.freshness_hours, 8);
  assert.match(out, /BREAKING/);
  assert.match(out, /old_col/);
});

test("freshness-sla: timezone-aware, history breach probability, loud ambiguity/DST", () => {
  const out = run("freshness-sla",
    "2026-12-08T06:30:00 | 8 | tz=Asia/Kolkata | now=2026-12-08T12:00:00 | history=6.5,7,9.2");
  assert.match(out, /Age now:\s+5\.5 clock hours/);
  assert.match(out, /WITHIN SLA/);
  assert.match(out, /Breached the 8h SLA in 1\/3 cases \(33\.33%\)/);
  assert.match(out, /p95 9\.2h/);
  assert.throws(() => run("freshness-sla", "08/12/2026 | 8"), /ambiguous|format|ISO/i);
  assert.throws(() => run("freshness-sla", "2026-03-08T02:30:00 | 8 | tz=America/New_York"), /DST|gap|does not exist/i);
  assert.throws(() => run("freshness-sla", "2026-12-08T06:30:00 | 8abc"), /SLA|number/i);
});

test("freshness-sla: business-hours SLA skips weekend", () => {
  // Fri 2026-12-11 16:00 + 8 business hours (09-17, weekdays) = Mon 16:00
  const out = run("freshness-sla",
    "2026-12-11T16:00:00 | 8 | tz=UTC | now=2026-12-11T17:00:00 | biz=09:00-17:00 | weekdays=yes | clock=business");
  assert.match(out, /2026-12-14 16:00/);
});

test("privacy: labelled PII precision/recall — positives masked, negatives untouched", () => {
  const positives = [
    "asha@example.com", "4111111111111111", "378282246310005",
    "GB29NWBK60161331926819", "078-05-1120", "234567890124",
    "AAAPL1234C", "+91 98765 43210", "103.27.9.14",
    "AKIAIOSFODNN7EXAMPLE",
  ];
  const negatives = ["order 123456789012", "version 1.2.3.4", "sku ABC-12345", "4111111111111112"];
  let tp = 0, fp = 0;
  for (const p of positives) {
    const out = run("pii-scan-mask", "value: " + p, { piiStyle: "redact" });
    const masked = out.split("MASKED TEXT")[1] || "";
    if (!masked.includes(p)) tp++;
  }
  for (const n of negatives) {
    const out = run("pii-scan-mask", n, { piiStyle: "redact" });
    const masked = out.split("MASKED TEXT")[1] || "";
    const core = n.replace(/^(order|version|sku) /, "");
    if (!masked.includes(core)) fp++;
  }
  assert.equal(tp, positives.length, "recall " + tp + "/" + positives.length);
  assert.equal(fp, 0, "false positives " + fp + "/" + negatives.length);
});

test("data-mask: strategies + dialect SQL, deterministic tokenize, loud unknown", () => {
  const inp = "card 4111111111111111 mail asha@example.com ssn 078-05-1120";
  const t1 = run("data-mask", inp, { dmStrategy: "tokenize", dmSalt: "s1" });
  const t2 = run("data-mask", inp, { dmStrategy: "tokenize", dmSalt: "s1" });
  assert.equal(t1, t2, "deterministic");
  assert.ok(!t1.includes("4111111111111111") && !t1.includes("asha@example.com"));
  assert.match(t1, /@masked\.invalid/);
  assert.match(t1, /900-\d\d-\d{4}/); // SSN safe range
  const g = run("data-mask", "mail asha@example.com", { dmStrategy: "generalize" });
  assert.match(g, /\*@example\.com/);
  const sql = run("data-mask", "email", { dmStrategy: "hash", dmDialect: "snowflake", dmColumn: "email", dmSalt: "pepper" });
  assert.match(sql, /CREATE OR REPLACE MASKING POLICY mask_email/);
  assert.match(sql, /SHA2\('pepper'/);
  assert.throws(() => run("data-mask", "x", { dmStrategy: "bogus" }), /strategy/i);
  assert.throws(() => run("data-mask", "email", { dmStrategy: "hash", dmDialect: "mysql", dmColumn: "email" }), /dialect/i);
});

test("pii-classifier: categories, regime mapping, masking recommendation, metadata guard", () => {
  const out = run("pii-classifier", "ref_code = AAAPL1234C\nmob_no\nfile_name\nphone_verified_flag\nemail_sent_at");
  assert.match(out, /ref_code: RESTRICTED/);
  assert.match(out, /government ID/);
  assert.match(out, /GDPR/); assert.match(out, /DPDP/); assert.match(out, /HIPAA/);
  assert.match(out, /mob_no: CONFIDENTIAL/);
  assert.match(out, /file_name: INTERNAL/);
  assert.match(out, /phone_verified_flag: INTERNAL/);
  assert.match(out, /masking:/);
});

test("boot stubs: extras registered for tools defining controls", () => {
  const reg = fs.readFileSync(path.join(ROOT, "assets/js/boot-registry.js"), "utf8");
  for (const id of IDS) {
    const src = fs.readFileSync(path.join(ROOT, "assets/tools/data-engineering/" + id + ".js"), "utf8");
    if (!/extras\s*:/.test(src)) continue;
    const m = reg.match(new RegExp('__lt\\("data-engineering/' + id + '",\\{.*?\\},\\[([^\\]]*)\\]\\)'));
    if (m) assert.ok(m[1].includes('"extras"'), id + " stub keys " + m[1]);
  }
});
