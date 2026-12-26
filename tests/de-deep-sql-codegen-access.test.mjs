import { test } from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import crypto from "node:crypto";
function load(id, vals = {}) {
  const src = fs.readFileSync(new URL(`../assets/tools/data-engineering/${id}.js`, import.meta.url), "utf8");
  let tool;
  const defaults = { scdDialect: "generic", scdDeletes: "snapshot", scdEff: "date", scdEnd: "sentinel", scdHash: "auto", scdDedupe: "latest", scdStream: "none" };
  new Function("__lazyFill", "$", src)((n, o) => { tool = o; },
    (k) => ({ value: vals[k] ?? defaults[k] ?? "", checked: false }));
  return tool;
}
const run = (id, inp, vals) => load(id, vals).run(inp);
const IDS = "access-matrix-auditor cidr-network-policy-generator csv-delimiter-encoding-detector date-format-code-converter date-spine-generator file-checksum-verifier join-visualiser retention-purge-sql-generator scd2-merge sql-anti-pattern-linter sql-case-when-generator sql-in-list-builder sql-query-explainer".split(" ");

test("samples all run with Detected", () => {
  for (const id of IDS) { const t = load(id); const out = t.run(t.sample); assert.ok(out.length > 50, id); assert.match(out, /Detected:|SCD Type 2 load/, id); }
});
test("access: GRANT SQL audited per-privilege, grant option escalates", () => {
  const out = run("access-matrix-auditor", "GRANT SELECT ON TABLE prod.hr.employees TO ROLE public;\nGRANT SELECT,INSERT ON TABLE t TO USER alice WITH GRANT OPTION;");
  assert.match(out, /Detected: GRANT/); assert.match(out, /Public grant/); assert.match(out, /Privilege-escalation/);
  assert.match(out, /REVOKE SELECT ON t FROM USER alice/);
  assert.match(run("access-matrix-auditor", "carol can read PROD.HR"), /Audited 1 grant/);
});
test("cidr: invalid prefix/port loud, range decomposes exactly, netmask", () => {
  assert.throws(() => run("cidr-network-policy-generator", "10.0.0.0/-1"), /invalid prefix/);
  assert.throws(() => run("cidr-network-policy-generator", "office 1.2.3.4 port abc"), /port.*number/);
  const out = run("cidr-network-policy-generator", "allow 10.0.0.5-10.0.0.10");
  for (const c of ["10.0.0.5/32", "10.0.0.6/31", "10.0.0.8/31", "10.0.0.10/32"]) assert.ok(out.includes(c), c);
  assert.match(run("cidr-network-policy-generator", "10.0.0.0/255.255.255.0"), /10\.0\.0\.0\/24/);
  assert.throws(() => run("cidr-network-policy-generator", "10.0.0.0/255.0.255.0"), /not contiguous/);
  // ground truth: /24 = 256, broadcast .255
  assert.match(run("cidr-network-policy-generator", "198.51.100.0/24"), /256 addresses, network 198\.51\.100\.0, broadcast 198\.51\.100\.255/);
});
test("csv: ragged vs header width, invalid date, unclosed quote, headers", () => {
  const out = run("csv-delimiter-encoding-detector", "a,b,c\n1,2\n3,4,5,6");
  assert.match(out, /× 3 column/); assert.match(out, /line 2: 2 field/);
  const d = run("csv-delimiter-encoding-detector", "a,b\n2024-02-29,1\n2023-02-29,2");
  assert.match(d, /not real calendar dates/); assert.match(d, /a VARCHAR/);
  assert.throws(() => run("csv-delimiter-encoding-detector", 'a,b\n"unclosed,2\n3,4'), /never closes/);
  assert.match(run("csv-delimiter-encoding-detector", "onlyone\n1\n2"), /Header: YES — onlyone/);
  assert.match(run("csv-delimiter-encoding-detector", "x,y\ntrue,false\nyes,no"), /Header: YES — x, y/);
});
test("date-format: FF3, hh:mm AM, %j, quoted literal, unknown warning", () => {
  const out = run("date-format-code-converter", "YYYY-MM-DD HH24:MI:SS.FF3");
  assert.match(out, /strftime: %Y-%m-%d %H:%M:%S\.%f\n/); assert.doesNotMatch(out, /%f3|MS3|SSS3/);
  assert.match(run("date-format-code-converter", "MM/DD/YYYY hh:mm AM"), /strftime: %m\/DD\/YYYY %I:%M %p|snowflake: MM\/DD\/YYYY HH12:MI AM/);
  assert.match(run("date-format-code-converter", "%j %U"), /unrecognised token\(s\) %U/);
  const j = run("date-format-code-converter", "yyyy-MM-dd'T'HH:mm:ss.SSSXXX");
  assert.match(j, /strftime: %Y-%m-%dT%H:%M:%S/);
});
test("date-spine: real dates, exact rows, unsupported loud, hourly dialects", () => {
  assert.throws(() => run("date-spine-generator", "2026-02-29 to 2026-03-01 daily"), /not a real calendar date/);
  assert.match(run("date-spine-generator", "2024-02-28 to 2024-03-01 daily postgres"), /\(3 rows\)/);
  assert.match(run("date-spine-generator", "2026-01-01 to 2026-12-31 monthly bigquery"), /\(12 rows\)/);
  assert.throws(() => run("date-spine-generator", "2026-01-01 to 2026-12-31 quarterly postgres"), /Grain not supported/);
  assert.throws(() => run("date-spine-generator", "2024-02-29 to 2024-03-01 daily spark"), /Dialect.*not supported/);
  assert.match(run("date-spine-generator", "2026-01-01 to 2026-01-02 hourly postgres"), /generate_series\(TIMESTAMP/);
  assert.match(run("date-spine-generator", "2026-01-01 to 2026-01-02 hourly bigquery"), /GENERATE_TIMESTAMP_ARRAY/);
});
test("checksum: known vectors, BSD, MD5/SHA1 loud", () => {
  const sha = crypto.createHash("sha256").update("abc").digest("hex");
  assert.match(run("file-checksum-verifier", "abc"), new RegExp(sha));
  assert.match(run("file-checksum-verifier", `SHA256 (a.txt) = ${sha}`), /UNVERIFIED\s+a\.txt/);
  assert.throws(() => run("file-checksum-verifier", crypto.createHash("md5").update("abc").digest("hex") + "  a.txt"), /MD5/);
  assert.throws(() => run("file-checksum-verifier", crypto.createHash("sha1").update("abc").digest("hex") + " *a.txt"), /SHA-1/);
});
test("join: single-column NULL keys, SQL-only loud example", () => {
  const out = run("join-visualiser", "left:\nid\n1\nNULL\n\nright:\nid\n1\nNULL\nkey: id");
  assert.match(out, /inner\s+1/); assert.match(out, /NULL\/empty keys: left 1, right 1/);
  assert.throws(() => run("join-visualiser", "SELECT * FROM orders o LEFT JOIN customers c ON c.id=o.customer_id"), /SQL join with no data/);
});
test("retention: snowflake valid delete, dialects, negatives loud, quoted", () => {
  const out = run("retention-purge-sql-generator", "purge orders older than 730 days on placed_at, batch 10000, snowflake");
  assert.doesNotMatch(out, /ROWID IN/); assert.match(out, /date windows/);
  assert.match(run("retention-purge-sql-generator", "purge events older than 24 months on ts mysql"), /DELETE FROM events.*LIMIT 10000/);
  assert.throws(() => run("retention-purge-sql-generator", "purge orders older than -5 days on placed_at"), /cannot be negative/);
  assert.throws(() => run("retention-purge-sql-generator", "purge orders older than 5 days on placed_at batch abc"), /batch.*number/);
  assert.match(run("retention-purge-sql-generator", 'purge "my table" older than 30 days on "created at" snowflake'), /"my table"/);
  assert.match(run("retention-purge-sql-generator", "delete from orders where placed_at older than 90 days"), /where placed_at </);
});
test("scd2: key:value route, variants, injection loud", () => {
  assert.match(run("scd2-merge", "table: dim_customer\nkey: customer_id\ntracked: name, city\nsource: src_customer"), /Detected: key:value/);
  assert.match(run("scd2-merge", "dim | id | name | src", { scdHash: "none", scdDeletes: "incremental", scdEff: "timestamp", scdEnd: "null" }), /column-compare|No hash/);
  assert.throws(() => run("scd2-merge", "dim; DROP TABLE x | id | name | src"), /refusing to interpolate/);
});
test("anti-pattern: strings/comments masked, cartesian, update-no-where", () => {
  const out = run("sql-anti-pattern-linter", "SELECT * FROM t WHERE x='a; SELECT * FROM y' -- NOT IN (SELECT 1)");
  assert.doesNotMatch(out, /not-in-subquery/); assert.match(out, /Findings: 1/);
  assert.match(run("sql-anti-pattern-linter", "SELECT a FROM t JOIN u ON 1=1"), /cartesian-on/);
  assert.match(run("sql-anti-pattern-linter", "UPDATE t SET x=1"), /dml-no-where/);
});
test("case-when: thresholds+else, equality, alias injection, ELSE NULL", () => {
  assert.match(run("sql-case-when-generator", "tier >= 100 -> Gold, >= 50 -> Silver, else Bronze"), /WHEN tier >= 100 THEN 'Gold'[\s\S]*ELSE 'Bronze'/);
  assert.match(run("sql-case-when-generator", "country = 'IN' -> India, 'US' -> USA"), /WHEN country = 'IN'/);
  assert.throws(() => run("sql-case-when-generator", "status: paid -> Revenue", { cwAlias: "my alias; drop" }), /not a plain identifier/);
  assert.match(run("sql-case-when-generator", "status: paid -> Revenue", { cwElse: "NULL" }), /ELSE NULL/);
  assert.throws(() => run("sql-case-when-generator", "score: 100-90 -> A"), /reversed/);
});
test("in-list: injection, exponent, leading zero, quoted, JSON objects", () => {
  assert.throws(() => run("sql-in-list-builder", "1,2", { inCol: "id; DROP TABLE t" }), /refusing to interpolate/);
  assert.match(run("sql-in-list-builder", "1.0\n3e2"), /IN \(1\.0, 3e2\)/);
  assert.match(run("sql-in-list-builder", "001\n002"), /IN \('001', '002'\)/);
  assert.match(run("sql-in-list-builder", '"a,b"\nc'), /IN \('a,b', 'c'\)/);
  assert.throws(() => run("sql-in-list-builder", '[{"a":1}]'), /flat array/);
  assert.match(run("sql-in-list-builder", "O'Brien\nx"), /O''Brien/);
});
test("explainer: masked strings, USING join, CTE sources, DML", () => {
  assert.match(run("sql-query-explainer", "SELECT 'FROM fake JOIN x' FROM real_table WHERE a=1"), /Sources \(1\): real_table/);
  assert.match(run("sql-query-explainer", "SELECT a FROM t LEFT JOIN u USING (id) CROSS JOIN v"), /left join u using \(id\)/);
  assert.match(run("sql-query-explainer", "WITH a AS (SELECT * FROM t), b AS (SELECT * FROM a JOIN u ON u.id=a.id) SELECT * FROM b"), /Sources \(2\): t, u/);
  assert.match(run("sql-query-explainer", "DELETE FROM t WHERE id IN (SELECT id FROM u)"), /Statement: delete from t/);
});
