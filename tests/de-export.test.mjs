import { test } from "node:test";
import assert from "node:assert";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const DeExport = require("../assets/js/de-export.js");
const { buildDbtProject, zipStore, downloadProject, crc32 } = DeExport;

const SPEC = {
  name: "Orders Analytics",
  models: [
    {
      name: "stg_orders",
      sql: "select id as order_id, total from {{ source('raw', 'orders') }}",
      schemaYml: `version: 2
models:
  - name: stg_orders
    columns:
      - name: order_id
        data_tests: [unique, not_null]
`
    },
    {
      name: "fct_orders_daily",
      sql: "select date_trunc('day', placed_at) as day, sum(total) as revenue\nfrom {{ ref('stg_orders') }}\ngroup by 1",
      schemaYml: `- name: fct_orders_daily
  columns:
    - name: day
      data_tests: [unique, not_null]
`
    }
  ],
  sources: [{ name: "raw", database: "ANALYTICS", schema: "RAW", tables: [{ name: "orders" }] }],
  tests: [{ name: "assert_revenue_non_negative", sql: "select * from {{ ref('fct_orders_daily') }} where revenue < 0" }],
  sodaChecks: "checks for fct_orders_daily:\n  - row_count > 0\n  - missing_count(day) = 0\n",
  dag: { name: "orders_daily_dag", code: "from airflow import DAG\n# dag body\n" },
  readme: "Daily orders revenue pipeline."
};

/* Parse a store-method ZIP: walk local headers, then the central
 * directory from the EOCD record, cross-checking both. */
function parseZip(bytes) {
  const buf = Buffer.from(bytes);
  const entries = [];
  let off = 0;
  while (buf.readUInt32LE(off) === 0x04034b50) {
    const method = buf.readUInt16LE(off + 8);
    const crc = buf.readUInt32LE(off + 14);
    const compSize = buf.readUInt32LE(off + 18);
    const size = buf.readUInt32LE(off + 22);
    const nameLen = buf.readUInt16LE(off + 26);
    const extraLen = buf.readUInt16LE(off + 28);
    const name = buf.toString("utf8", off + 30, off + 30 + nameLen);
    const dataStart = off + 30 + nameLen + extraLen;
    const data = buf.subarray(dataStart, dataStart + compSize);
    entries.push({ name, method, crc, size, data, localOffset: off });
    off = dataStart + compSize;
  }
  const centralStart = off;
  const central = [];
  while (buf.readUInt32LE(off) === 0x02014b50) {
    const nameLen = buf.readUInt16LE(off + 28);
    const extraLen = buf.readUInt16LE(off + 30);
    const commentLen = buf.readUInt16LE(off + 32);
    central.push({
      name: buf.toString("utf8", off + 46, off + 46 + nameLen),
      crc: buf.readUInt32LE(off + 16),
      localOffset: buf.readUInt32LE(off + 42)
    });
    off += 46 + nameLen + extraLen + commentLen;
  }
  assert.equal(buf.readUInt32LE(off), 0x06054b50, "EOCD signature");
  assert.equal(buf.readUInt16LE(off + 10), entries.length, "EOCD entry count");
  assert.equal(buf.readUInt32LE(off + 12), off - centralStart, "EOCD central size");
  assert.equal(buf.readUInt32LE(off + 16), centralStart, "EOCD central offset");
  assert.equal(off + 22, buf.length, "no trailing bytes after EOCD");
  assert.deepEqual(central.map((c) => c.name), entries.map((e) => e.name),
    "central directory lists same files in same order");
  central.forEach((c, i) => {
    assert.equal(c.crc, entries[i].crc, `central CRC matches local for ${c.name}`);
    assert.equal(c.localOffset, entries[i].localOffset, `central offset for ${c.name}`);
  });
  return entries;
}

test("crc32 matches the standard check vector", () => {
  assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
  assert.equal(crc32(new Uint8Array(0)), 0);
});

test("buildDbtProject lays out a runnable dbt project", () => {
  const files = buildDbtProject(SPEC);
  for (const p of [
    "dbt_project.yml",
    "models/staging/stg_orders.sql",
    "models/marts/fct_orders_daily.sql",
    "models/schema.yml",
    "tests/assert_revenue_non_negative.sql",
    "soda/checks.yml",
    "dags/orders_daily_dag.py",
    "profiles.yml.example",
    "README.md",
    ".gitignore"
  ]) assert.ok(p in files, `missing ${p}`);

  assert.match(files["dbt_project.yml"], /name: 'orders_analytics'/);
  assert.match(files["dbt_project.yml"], /profile: 'orders_analytics'/);
  assert.match(files["dbt_project.yml"], /staging:\s*\n\s*\+materialized: view/);
  assert.match(files["models/marts/fct_orders_daily.sql"], /ref\('stg_orders'\)/);
  assert.ok(files["models/staging/stg_orders.sql"].endsWith("\n"));

  // Merged schema.yml: sources + both model entries, one version header.
  const schema = files["models/schema.yml"];
  assert.equal(schema.match(/^version: 2$/gm).length, 1);
  assert.match(schema, /^sources:\n {2}- name: raw/m);
  assert.match(schema, /database: ANALYTICS/);
  assert.match(schema, /^models:\n {2}- name: stg_orders/m);
  assert.match(schema, /^ {2}- name: fct_orders_daily/m);
  assert.match(schema, /data_tests: \[unique, not_null\]/);

  assert.match(files["soda/checks.yml"], /checks for fct_orders_daily:/);
  assert.match(files["README.md"], /Daily orders revenue pipeline\./);
  assert.match(files["README.md"], /dbt build/);
  assert.match(files["README.md"], /soda scan/);
  assert.match(files[".gitignore"], /^profiles\.yml$/m);
});

test("profiles.yml.example has env_var placeholders and no secrets", () => {
  const files = buildDbtProject(SPEC);
  const profiles = files["profiles.yml.example"];
  assert.match(profiles, /password: "\{\{ env_var\('DBT_PASSWORD'\) \}\}"/);
  assert.match(profiles, /account: "\{\{ env_var\('DBT_ACCOUNT'\) \}\}"/);
  // Every credential-ish line must be an env_var placeholder, never a literal.
  for (const line of profiles.split("\n")) {
    if (/^\s*(password|account|user|token|secret|private_key):/.test(line)) {
      assert.match(line, /env_var\(/, `literal credential leaked: ${line}`);
    }
  }
  assert.doesNotMatch(profiles, /password:\s*["']?(?!{{)[A-Za-z0-9]/);
});

test("zipStore produces a valid, deterministic store-method ZIP", () => {
  const files = buildDbtProject(SPEC);
  const zip1 = zipStore(files);
  const zip2 = zipStore(buildDbtProject(SPEC));
  assert.ok(zip1 instanceof Uint8Array);
  assert.deepEqual(zip1, zip2, "same input -> byte-identical zip");

  const entries = parseZip(zip1);
  assert.deepEqual(entries.map((e) => e.name), Object.keys(files).sort(),
    "entries sorted by path");
  for (const e of entries) {
    assert.equal(e.method, 0, `${e.name} stored, not compressed`);
    assert.equal(e.size, e.data.length, `${e.name} size`);
    assert.equal(e.crc, crc32(e.data), `${e.name} CRC verifies`);
    assert.equal(e.data.toString("utf8"), files[e.name], `${e.name} content round-trips`);
  }
});

test("zipStore accepts [{path, content}] and binary content", () => {
  const zip = zipStore([
    { path: "b.bin", content: new Uint8Array([0, 1, 2, 255]) },
    { path: "a.txt", content: "hello" }
  ]);
  const entries = parseZip(zip);
  assert.deepEqual(entries.map((e) => e.name), ["a.txt", "b.bin"]);
  assert.deepEqual([...entries[1].data], [0, 1, 2, 255]);
});

test("unsafe paths are rejected loudly", () => {
  for (const bad of ["../evil.sql", "models/../../evil.sql", "/abs/path.sql",
                     "models\\staging\\x.sql", "models//x.sql", "./x.sql", "C:/x.sql", ""]) {
    assert.throws(() => zipStore({ [bad]: "x" }), /unsafe|relative|forward slashes|empty/,
      `path ${JSON.stringify(bad)} must be rejected`);
  }
  assert.throws(
    () => buildDbtProject({ name: "p", models: [{ name: "m", sql: "select 1" }],
                            extraFiles: { "../escape.txt": "x" } }),
    /unsafe/);
  assert.throws(
    () => buildDbtProject({ name: "p", models: [{ name: "../evil", sql: "select 1" }] }),
    /Invalid model name/);
});

test("duplicate paths and model names are rejected", () => {
  assert.throws(() => zipStore([
    { path: "a.txt", content: "1" }, { path: "a.txt", content: "2" }
  ]), /Duplicate export path/);
  assert.throws(() => buildDbtProject({
    name: "p",
    models: [{ name: "fct_x", sql: "select 1" }, { name: "fct_x", sql: "select 2" }]
  }), /Duplicate model name/);
  assert.throws(() => buildDbtProject({
    name: "p",
    models: [{ name: "fct_x", sql: "select 1" }],
    extraFiles: { "models/marts/fct_x.sql": "select 2" }
  }), /Duplicate export path/);
});

test("empty project and empty fragments fail loudly", () => {
  assert.throws(() => buildDbtProject({ name: "p", models: [] }), /Empty project/);
  assert.throws(() => buildDbtProject({}), /Empty project/);
  assert.throws(() => zipStore({}), /Empty project/);
  assert.throws(() => buildDbtProject({
    name: "p", models: [{ name: "fct_x", sql: "  " }]
  }), /has no SQL/);
  assert.throws(() => buildDbtProject({
    name: "p",
    models: [{ name: "fct_x", sql: "select 1", schemaYml: "not: [valid, schema" }]
  }), /not recognisable/);
});

test("layer override, string dag/soda, adapter variants", () => {
  const files = buildDbtProject({
    name: "p",
    adapter: "duckdb",
    models: [{ name: "dim_customer", sql: "select 1 as id", layer: "staging" }],
    sodaChecks: [{ name: "orders_checks", content: "checks for orders:\n  - row_count > 0\n" }],
    dag: "from airflow import DAG\n"
  });
  assert.ok("models/staging/dim_customer.sql" in files);
  assert.ok("soda/orders_checks.yml" in files);
  assert.ok("dags/p_dag.py" in files);
  assert.match(files["profiles.yml.example"], /type: duckdb/);
  assert.throws(() => buildDbtProject({
    name: "p", models: [{ name: "x", sql: "select 1", layer: "raw" }]
  }), /layer must be/);
});

test("downloadProject is browser-guarded in Node", () => {
  assert.throws(() => downloadProject(SPEC), /requires a browser/);
});
