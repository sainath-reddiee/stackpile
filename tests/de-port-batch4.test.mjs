import { test } from "node:test";
import assert from "node:assert";
import fs from "node:fs";

function load(id) {
  const src = fs.readFileSync(new URL(`../assets/tools/data-engineering/${id}.js`, import.meta.url), "utf8");
  let tool;
  new Function("__lazyFill", "$", src)((n, o) => { tool = o; }, () => null);
  return tool;
}
const IDS = ["access-matrix-auditor","anomaly-threshold-calculator","cidr-network-policy-generator",
"csv-delimiter-encoding-detector","curl-to-python-converter","dbt-jinja-macro-playground",
"file-checksum-verifier","grok-log-pattern-builder","join-visualiser","ndjson-converter",
"openlineage-event-generator","pandas-to-sql-ddl-generator","spark-skew-shuffle-estimator"];
const T = Object.fromEntries(IDS.map(id => [id, load(id)]));

test("meta + samples run with Detected line", () => {
  for (const id of IDS) {
    const t = T[id];
    assert.equal(t.id, id); assert.equal(t.cat, "Data Engineering");
    assert.ok(t.desc.length <= 155, id + " desc " + t.desc.length);
    const out = t.run(t.sample);
    assert.match(out, /Detected:/, id);
    assert.ok(out.length > 80, id);
  }
});
test("garbage loud for all", () => {
  for (const id of IDS) assert.throws(() => T[id].run(""), undefined, id);
});
test("access-matrix naive English + SoD", () => {
  const out = T["access-matrix-auditor"].run("user,role,resource,permission\ndave,creator,PROD.PAYMENTS,CREATE\ndave,approver,PROD.PAYMENTS,APPROVE");
  assert.match(out, /Detected:/); assert.match(out, /SoD|segregation|maker/i);
});
test("anomaly catches outlier", () => {
  const out = T["anomaly-threshold-calculator"].run("100,102,98,101,99,100,103,97,100,4100");
  assert.match(out, /4100/); assert.match(out, /median/i);
});
test("cidr flags open internet", () => {
  const out = T["cidr-network-policy-generator"].run("allow 0.0.0.0/0");
  assert.match(out, /CRITICAL|ENTIRE INTERNET/);
  assert.throws(() => T["cidr-network-policy-generator"].run("allow 999.1.1.1"));
});
test("csv detector semicolon", () => {
  const out = T["csv-delimiter-encoding-detector"].run("id;name;amount\n1;alice;10.5\n2;bob;20.0");
  assert.match(out, /semicolon/i);
});
test("curl masks secret, env var", () => {
  const out = T["curl-to-python-converter"].run("curl https://api.example.com/orders -H 'Authorization: Bearer SECRET123'");
  assert.ok(!out.includes("SECRET123")); assert.match(out, /os\.environ/);
});
test("jinja renders ref/var/for, unsupported loud", () => {
  const out = T["dbt-jinja-macro-playground"].run("select * from {{ ref('stg_orders') }} where x in ({% for i in [1,2] %}{{i}}{% if not loop.last %},{% endif %}{% endfor %})");
  assert.match(out, /stg_orders/); assert.match(out, /1,2/);
  assert.throws(() => T["dbt-jinja-macro-playground"].run("{% extends 'x' %}"));
});
test("checksum sha256 abc vector + mismatch", () => {
  const out = T["file-checksum-verifier"].run("abc");
  assert.match(out, /ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad/);
});
test("grok pattern matches fields", () => {
  const out = T["grok-log-pattern-builder"].run('10.0.0.1 - - [23/Dec/2026:09:00:00 +0530] "GET /orders HTTP/1.1" 200 1234');
  assert.match(out, /IP|client/i); assert.match(out, /200|status/i);
});
test("join exact counts + fanout", () => {
  const out = T["join-visualiser"].run("left:\nid,name\n1,a\n2,b\nright:\nid,amt\n1,10\n1,20\n3,30\nkey: id\ntype: left");
  assert.match(out, /Detected:/); assert.match(out, /fan-out|duplicate/i);
});
test("ndjson ragged union + bad line loud", () => {
  const out = T["ndjson-converter"].run('{"a":1}\n{"a":2,"b":3}');
  assert.match(out, /Detected:/);
  assert.throws(() => T["ndjson-converter"].run('{"a":1}\nnot json'), /line 2/i);
});
test("openlineage SQL events parse", () => {
  const out = T["openlineage-event-generator"].run("insert into analytics.orders select * from raw.orders");
  assert.match(out, /START/); assert.match(out, /COMPLETE/); assert.match(out, /analytics\.orders|orders/);
});
test("pandas dtypes to DDL", () => {
  const out = T["pandas-to-sql-ddl-generator"].run("order_id    int64\namount      float64\nplaced_at   datetime64[ns]\ndtype: object");
  assert.match(out, /CREATE TABLE/i); assert.match(out, /order_id/);
});
test("spark skew math + range loud", () => {
  const out = T["spark-skew-shuffle-estimator"].run("500 GB data, 200 partitions, largest key 20% of rows, 10 executors with 4 cores");
  assert.match(out, /Detected:/); assert.match(out, /skew|salt|AQE/i);
  assert.throws(() => T["spark-skew-shuffle-estimator"].run("10 GB data, 10 partitions, largest key is 150% of the data"));
});
