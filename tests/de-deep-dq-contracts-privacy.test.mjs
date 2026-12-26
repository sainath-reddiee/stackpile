/* DE deep audit 2026-12-26: dq-contracts-privacy (11 tools).
   Regression tests for audit defects + naive-paste routes.
   Run: node --test tests/de-deep-dq-contracts-privacy.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const IDS = ["anomaly-threshold-calculator","data-contract","data-mask","dq-rule-gen",
  "dq-sql-gen","ge-generator","odcs-contract","pii-classifier","pii-scan-mask",
  "referential-integrity-checker","seeded-test-data"];
const els = {};
const el = (id) => (els[id] ??= { id, value: "", checked: false });
const tools = {};
const ctx = { console, __lazyFill: (id, obj) => { tools[id] = obj; }, atob, btoa,
  TextEncoder, TextDecoder, URL, setTimeout, clearTimeout };
ctx.window = ctx; ctx.globalThis = ctx; ctx.$ = el;
ctx.document = { getElementById: el, querySelector: () => null, querySelectorAll: () => [] };
vm.createContext(ctx);
for (const id of IDS)
  vm.runInContext(fs.readFileSync(path.join(ROOT, "assets/tools/data-engineering/" + id + ".js"), "utf8"), ctx, { filename: id });
const DEFAULTS = { dmStrategy: "generalize", dmDialect: "none", dmColumn: "email",
  dqRuleDialect: "snowflake", dqTable: "orders", dqDialect: "snowflake",
  dqFreshHours: "26", dqMinRows: "1", geDialect: "snowflake", piiStyle: "partial",
  tdRows: "10", tdSeed: "stackpile-42", tdOut: "insert", tdDialect: "ansi" };
const run = (id, inp, vals = {}) => {
  for (const k in els) delete els[k];
  for (const [k, v] of Object.entries({ ...DEFAULTS, ...vals })) {
    el(k).value = v === true ? el(k).value : String(v);
    el(k).checked = v === true;
  }
  if (!("tdEdge" in vals)) el("tdEdge").checked = true;
  return tools[id].run(inp);
};
function yaml(text) {
  const code = "import sys,yaml,json; print(json.dumps(yaml.safe_load(sys.stdin.read())))";
  return JSON.parse(execFileSync("python3", ["-c", code], { input: text, encoding: "utf8" }));
}
const DDL = "CREATE TABLE orders (order_id BIGINT PRIMARY KEY, customer_id BIGINT REFERENCES customers(id), email VARCHAR NOT NULL UNIQUE, total DECIMAL(10,2) CHECK (total BETWEEN 0 AND 100000), status VARCHAR CHECK (status IN ('paid','pending')), created_at TIMESTAMP);";
const YML = "version: 2\nmodels:\n  - name: orders\n    columns:\n      - name: order_id\n        data_type: bigint\n        data_tests: [unique, not_null]\n      - name: status\n        data_type: varchar\n        data_tests:\n          - accepted_values: {values: [paid, pending]}";

/* anomaly: MAD/IQR=0 must not recommend a collapsed point band */
test("anomaly: MAD=0/IQR=0 recommends ±3σ, not [median,median]", () => {
  const out = run("anomaly-threshold-calculator", "100\n100\n100\n100\n101");
  assert.match(out, /Recommended alert band: \[98\.8584, 101\.5416\]/);
  assert.match(out, /MAD and IQR are both 0/);
});
test("anomaly: JSON array / object / row-objects, quoted CSV, percent", () => {
  assert.match(run("anomaly-threshold-calculator", "[100,110,90,105,95]"), /Detected: JSON/);
  assert.match(run("anomaly-threshold-calculator", '{"row_count":[100,110,90,105]}'), /Column 'row_count'/);
  assert.match(run("anomaly-threshold-calculator",
    '[{"day":"2026-01-01","row_count":100},{"day":"2026-01-02","row_count":110},{"day":"2026-01-03","row_count":90},{"day":"2026-01-04","row_count":105}]'),
    /Column 'row_count'/);
  const csv = run("anomaly-threshold-calculator",
    'day,count\n2026-01-01,"1,024"\n2026-01-02,"1,100"\n2026-01-03,990\n2026-01-04,1010');
  assert.match(csv, /max 1100/);
  assert.match(run("anomaly-threshold-calculator", "100%\n110%\n90%\n105%"), /mean 101\.25/);
  assert.throws(() => run("anomaly-threshold-calculator", "[100,110"), /starts like JSON but does not parse/);
});

/* data-contract: inline dbt tests carried; sample pk not assumed */
test("data-contract: schema.yml inline [unique, not_null] carried over", () => {
  const out = run("data-contract", YML);
  const y = yaml(out.split("\n").filter((l) => !l.startsWith("#")).join("\n"));
  const col = y.schema.find((c) => c.name === "order_id");
  assert.equal(col.required, true);
  assert.equal(col.unique, true);
});
test("data-contract: CSV sample-unique id is unique, not primary_key", () => {
  const out = run("data-contract", "order_id,email\n1,a@example.com\n2,b@example.com");
  assert.match(out, /NOT assumed primary key/);
  assert.doesNotMatch(out, /primary_key: true/);
});

/* masking leaks: URL creds, labelled secrets, bearer, UPI, passport, phones */
const LEAK = "url https://user:pass123@example.com/x password=hunter2secret " +
  "api_key: sk-live-1234567890abcdef bearer abcdefghijklmnopqrstuvwxyz012345 " +
  "upi user@okhdfcbank passport A1234567 phone 09876543210 landline 080-4115-1234";
for (const id of ["data-mask", "pii-scan-mask"]) {
  test(id + ": no URL-cred/secret/UPI/passport/phone leak", () => {
    const out = run(id, LEAK);
    for (const secret of ["pass123", "hunter2secret", "sk-live-1234567890abcdef",
      "abcdefghijklmnopqrstuvwxyz012345", "user@okhdfcbank", "A1234567",
      "09876543210", "080-4115-1234", "https://user:"])
      assert.ok(!out.includes(secret), id + " leaked " + secret);
  });
}
test("pii-scan-mask: Luhn-fail card stays unmasked with note (FP guard)", () => {
  const out = run("pii-scan-mask", "card 4111111111111112 order 123456789012");
  assert.match(out, /fails Luhn/);
});

/* dq-rule-gen / dq-sql-gen / ge-generator / odcs: naive artifact routes */
for (const id of ["dq-rule-gen", "dq-sql-gen", "ge-generator"]) {
  test(id + ": DDL paste carries pk/FK/range/values", () => {
    const out = run(id, DDL);
    assert.match(out, /Detected: CREATE TABLE DDL/);
    assert.match(out, /customers/);
    assert.match(out, /paid/);
  });
  test(id + ": schema.yml + JSON + CSV pastes", () => {
    assert.match(run(id, YML), /Detected: dbt schema\.yml/);
    assert.match(run(id, '{"order_id":1,"email":"a@b.com"}'), /Detected: JSON sample/);
    assert.match(run(id, "order_id,email\n1,a@b.com\n2,c@d.com"), /Detected: CSV sample/);
  });
}
test("dq-rule-gen: English rules one per line", () => {
  const out = run("dq-rule-gen",
    "table orders\norder_id must be unique and not null\ntotal must be between 0 and 100\nstatus must be one of paid, pending");
  assert.match(out, /Detected: English rules/);
  assert.match(out, /duplicate_count\(order_id\)/);
});
test("dq-sql-gen: comma column list + DDL table overrides extras", () => {
  assert.match(run("dq-sql-gen", "order_id, email, total"), /Detected: comma-separated/);
  assert.match(run("dq-sql-gen", DDL.replace("orders", "payments")), /FROM payments/);
});
test("ge-generator: DDL output is compilable Python", () => {
  const out = run("ge-generator", DDL).split("\n").filter((l) => !l.startsWith("# Detected")).join("\n");
  execFileSync("python3", ["-c", "import sys; compile(sys.stdin.read(),'gen','exec')"],
    { input: out, encoding: "utf8" });
});
test("odcs-contract: schema.yml/JSON/CSV routes produce parseable YAML", () => {
  for (const inp of [YML, '{"order_id":1,"email":"a@b.com"}', "order_id,email\n1,a@b.com\n2,c@d.com"]) {
    const out = run("odcs-contract", inp);
    assert.match(out, /Detected:/);
    const y = yaml(out.split("\n").filter((l) => !l.startsWith("#")).join("\n"));
    assert.equal(y.kind, "DataContract");
  }
});

/* pii-classifier false negatives */
test("pii-classifier: previously-INTERNAL PII names now classified", () => {
  const out = run("pii-classifier",
    "upi_id,cookie_id,contact_no,emergency_contact,next_of_kin,hiv_status,fingerprint," +
    "voice_print,iris_scan,biometric_template,face_embedding,ration_card,session_id," +
    "political_affiliation,sexual_orientation");
  assert.doesNotMatch(out, /: INTERNAL/);
  assert.match(out, /fingerprint: RESTRICTED/);
  assert.match(out, /upi_id: CONFIDENTIAL/);
});
test("pii-classifier: pin_code is postal, order_id/company_name stay INTERNAL", () => {
  const out = run("pii-classifier", "pin_code, order_id, company_name");
  assert.match(out, /pin_code: CONFIDENTIAL/);
  assert.match(out, /order_id: INTERNAL/);
  assert.match(out, /company_name: INTERNAL/);
});
test("pii-classifier: JSON/CSV sample routes", () => {
  assert.match(run("pii-classifier", '{"email":"a@b.com","age":30}'), /Detected: JSON sample/);
  assert.match(run("pii-classifier", "email,age\na@b.com,30"), /Detected: CSV sample/);
});

/* referential integrity: bogus FOREIGN/CONSTRAINT, dedupe, ALTER, composite */
test("referential-integrity: FOREIGN KEY clause emits no bogus column", () => {
  const out = run("referential-integrity-checker",
    "CREATE TABLE items (order_id BIGINT, FOREIGN KEY (order_id) REFERENCES orders(id));");
  assert.match(out, /\(1 relationship\(s\)\)/);
  assert.doesNotMatch(out, /FOREIGN ->|c\.FOREIGN/);
  const out2 = run("referential-integrity-checker",
    "CREATE TABLE orders (customer_id BIGINT, CONSTRAINT fk_c FOREIGN KEY (customer_id) REFERENCES customers (id));");
  assert.match(out2, /\(1 relationship\(s\)\)/);
  assert.doesNotMatch(out2, /CONSTRAINT ->/);
});
test("referential-integrity: dedupe, ALTER TABLE, composite FK", () => {
  assert.match(run("referential-integrity-checker",
    "orders.customer_id -> customers.id\norders.customer_id -> customers.id"),
    /\(1 relationship\(s\)\)/);
  assert.match(run("referential-integrity-checker",
    "ALTER TABLE orders ADD CONSTRAINT fk FOREIGN KEY (customer_id) REFERENCES customers(id);"),
    /orders\.customer_id -> customers\.id/);
  const comp = run("referential-integrity-checker",
    "order_items.(order_id,line_no) -> orders.(id,line_no)");
  assert.match(comp, /p\.id = c\.order_id AND p\.line_no = c\.line_no/);
  assert.throws(() => run("referential-integrity-checker",
    "order_items.(order_id,line_no) -> orders.(id)"), /arity mismatch/);
});

/* seeded: types, routes, determinism */
test("seeded-test-data: TIMESTAMPTZ/INET/MACADDR types generate", () => {
  const out = run("seeded-test-data",
    "CREATE TABLE t (id UUID PRIMARY KEY, payload JSONB, tags TEXT[], created TIMESTAMPTZ, ip INET, mac MACADDR);",
    { tdRows: "3", tdEdge: false });
  assert.match(out, /192\.0\.2\./);
  assert.match(out, /00:00:5e:/);
});
test("seeded-test-data: CSV/JSON/native-schema routes + determinism", () => {
  assert.match(run("seeded-test-data", "id,name,total\n1,asha,10.5\n2,ravi,20", { tdRows: "3" }),
    /Detected: CSV sample/);
  assert.match(run("seeded-test-data", '{"id":1,"name":"asha"}', { tdRows: "3" }),
    /Detected: JSON sample/);
  assert.match(run("seeded-test-data", "orders: order_id bigint pk, email varchar", { tdRows: "3" }),
    /Detected: native/);
  const a = run("seeded-test-data", tools["seeded-test-data"].sample);
  const b = run("seeded-test-data", tools["seeded-test-data"].sample);
  assert.equal(a, b);
  assert.notEqual(a, run("seeded-test-data", tools["seeded-test-data"].sample, { tdSeed: "other" }));
});

test("schema.yml route: RI relationships, classifier names, seeded DDL", () => {
  const yml = "version: 2\nmodels:\n  - name: orders\n    columns:\n      - name: customer_id\n        data_type: bigint\n        data_tests:\n          - relationships: {to: ref('customers'), field: id}\n      - name: email\n        data_type: varchar\n        data_tests: [unique, not_null]";
  assert.match(run("referential-integrity-checker", yml), /orders\.customer_id -> customers\.id/);
  assert.match(run("pii-classifier", yml), /Detected: dbt schema\.yml/);
  assert.match(run("seeded-test-data", yml, { tdRows: "2" }), /Detected: dbt schema\.yml/);
});
