/* DE accelerator wave 2: platform/cost — scenario-executed.
   Run: node --test tests/de-acc-platform.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const els = {};
const el = (id) => (els[id] ??= { id, value: "", checked: false });
const tools = {};
const ctx = { console, __lazyFill: (id, o) => (tools[id] = o) };
ctx.window = ctx; ctx.globalThis = ctx; ctx.$ = el;
vm.createContext(ctx);
for (const f of ["docker-stack", "terraform-gen", "precommit-data", "cost-per-query", "file-cost-analysis"])
  vm.runInContext(fs.readFileSync(path.join(ROOT, "assets/tools/data-engineering", f + ".js"), "utf8"), ctx, { filename: f });
function run(id, inp, vals = {}) {
  for (const k in els) delete els[k];
  for (const [k, v] of Object.entries(vals)) { el(k).value = String(v); el(k).checked = v === true; }
  return tools[id].run(inp);
}
const yaml = (s) => JSON.parse(execFileSync("python3",
  ["-c", "import sys,yaml,json;print(json.dumps(yaml.safe_load(sys.stdin.read())))"], { input: s, encoding: "utf8" }));
const braces = (s) => (s.match(/\{/g) || []).length === (s.match(/\}/g) || []).length;

/* ---------- docker-stack ---------- */
test("docker: full DE stack incl dbt parses as YAML, wired + healthy", () => {
  const out = run("docker-stack", "kafka, postgres, minio, airflow, spark, spark-worker, jupyter, dbt");
  const doc = yaml(out);
  assert.deepEqual(Object.keys(doc.services).sort(),
    ["airflow", "dbt", "jupyter", "kafka", "minio", "postgres", "spark", "spark-worker"]);
  for (const [n, s] of Object.entries(doc.services)) {
    assert.ok(s.healthcheck, n + " healthcheck");
    assert.equal(s.restart, "unless-stopped", n);
    assert.deepEqual(s.networks, ["datastack"], n);
  }
  assert.equal(doc.services.airflow.depends_on.postgres.condition, "service_healthy");
  assert.equal(doc.services.dbt.depends_on.postgres.condition, "service_healthy");
  assert.equal(doc.services["spark-worker"].depends_on.spark.condition, "service_healthy");
  assert.deepEqual(Object.keys(doc.volumes).sort(), ["kafkadata", "miniodata", "pgdata"]);
  assert.match(out, /DBT_PROFILES_DIR/);
});
test("docker: dbt auto-adds postgres; limits sum exact; lean profile gates tools", () => {
  const out = run("docker-stack", "dbt, kafka, limits=small, profile=lean");
  const doc = yaml(out);
  assert.deepEqual(Object.keys(doc.services).sort(), ["dbt", "kafka", "postgres"]);
  assert.deepEqual(doc.services.dbt.profiles, ["tools"]);
  assert.equal(doc.services.kafka.deploy.resources.limits.memory, "1G");
  // kafka 1.0/1G + dbt 0.5/512M + postgres 0.5/512M = 2.0 CPUs / 2.0 GiB
  assert.match(out, /caps sum to 2\.0 CPUs \/ 2\.0 GiB across 3 services/);
  assert.match(out, /--profile tools/);
  const viaExtras = run("docker-stack", "jupyter", { dsProfile: "lean", dsLimits: "medium", dsRestart: "no" });
  assert.deepEqual(yaml(viaExtras).services.jupyter.profiles, ["tools"]);
  assert.doesNotMatch(viaExtras, /restart:/);
});
test("docker: password URL-encoded; minio console overflow + bad options loud", () => {
  const out = run("docker-stack", "postgres:5432:p@ss:word/x, airflow");
  assert.match(out, /dev:p%40ss%3Aword%2Fx@postgres/);
  yaml(out);
  assert.throws(() => run("docker-stack", "minio:65535"), /console on port\+1/);
  assert.throws(() => run("docker-stack", "kafka, limits=huge"), /limits must be/);
  assert.throws(() => run("docker-stack", "kafka, profile=prod"), /profile must be/);
  assert.throws(() => run("docker-stack", "dbt:8080"), /publishes no host port/);
  assert.throws(() => run("docker-stack", "limits=small"), /options alone/);
});

/* ---------- terraform-gen ---------- */
test("tf snowflake: variables/outputs/backend/module layout", () => {
  const out = run("terraform-gen", tools["terraform-gen"].sample);
  assert.match(out, /variable "database_name"/);
  assert.match(out, /output "warehouse_name"/);
  assert.match(out, /future_views/);
  assert.match(out, /local terraform\.tfstate/);
  assert.ok(braces(out));
  const mod = run("terraform-gen", "ANALYTICS | COMPUTE_WH | MEDIUM | DATA_ENGINEER | MART | backend=s3, layout=module");
  assert.match(mod, /backend "s3"/);
  assert.match(mod, /use_lockfile = true/);
  assert.match(mod, /module "snowflake_platform"/);
  assert.match(mod, /source = "\.\/modules\/snowflake-platform"/);
  assert.ok(braces(mod));
});
test("tf bigquery: dataset + SA + jobUser, validation loud", () => {
  const out = run("terraform-gen", "bigquery | my-project-1 | analytics | asia-south1 | backend=gcs, partition_expiration_days=365");
  assert.match(out, /google_bigquery_dataset/);
  assert.match(out, /dataset_id {17}= "analytics"/);
  assert.match(out, /default_partition_expiration_ms = 31536000000/); // 365d exact
  assert.match(out, /roles\/bigquery\.dataEditor/);
  assert.match(out, /roles\/bigquery\.jobUser/);
  assert.match(out, /backend "gcs"/);
  assert.ok(braces(out));
  assert.throws(() => run("terraform-gen", "bigquery | My_Project | analytics | US"), /not a GCP project id/);
  assert.throws(() => run("terraform-gen", "bigquery | my-project-1 | my-dataset | US"), /no hyphens/);
  assert.throws(() => run("terraform-gen", "bigquery | my-project-1 | analytics | nowhere"), /Location/);
  assert.throws(() => run("terraform-gen", "bigquery | my-project-1 | analytics | US | auto_suspend=60"), /Unknown option 'auto_suspend' for bigquery/);
});
test("tf aws: bucket hardening + glue + scoped IAM + athena, naming loud", () => {
  const out = run("terraform-gen", "aws | acme-data-lake | analytics | ap-south-1 | athena=true, lifecycle_days=90");
  for (const r of ["aws_s3_bucket_versioning", "aws_s3_bucket_public_access_block",
    "aws_s3_bucket_lifecycle_configuration", "aws_glue_catalog_database", "aws_athena_workgroup"])
    assert.match(out, new RegExp(r), r);
  assert.match(out, /storage_class = "STANDARD_IA"/);
  assert.match(out, /days {10}= 90/);
  assert.match(out, /s3:PutObject/);
  assert.ok(braces(out));
  assert.throws(() => run("terraform-gen", "aws | My_Bucket | analytics | ap-south-1"), /S3 naming/);
  assert.throws(() => run("terraform-gen", "aws | acme..lake | analytics | ap-south-1"), /S3 naming/);
  assert.throws(() => run("terraform-gen", "aws | acme-lake | Analytics | ap-south-1"), /Glue database/);
  assert.throws(() => run("terraform-gen", "aws | acme-lake | analytics | ap-south-1 | lifecycle_days=7"), /30-day minimum/);
  const read = run("terraform-gen", "aws | acme-lake | analytics | us-east-1 | grants=read");
  assert.doesNotMatch(read, /s3:PutObject/);
});

/* ---------- precommit-data ---------- */
test("precommit: dialect + dbt templater + terraform + CI workflow, YAML parses", () => {
  const out = run("precommit-data", "sqlfluff:postgres:dbt, dbt, yaml, terraform, ci=github");
  const doc = yaml(out.split("# --- .github")[0]);
  const repos = doc.repos.map((r) => r.repo);
  assert.ok(repos.some((r) => r.includes("sqlfluff")));
  assert.ok(repos.some((r) => r.includes("dbt-checkpoint")));
  assert.ok(repos.some((r) => r.includes("pre-commit-terraform")));
  const lint = doc.repos[0].hooks.find((h) => h.id === "sqlfluff-lint");
  assert.deepEqual(lint.args, ["--dialect", "postgres", "--templater", "dbt"]);
  assert.match(out, /actions\/checkout@v4/);
  assert.match(out, /pre-commit\/action@v3\.0\.1/);
  assert.match(out, /check-script-has-no-table-name/);
});
test("precommit: dedupe, extras dialect, garbage loud", () => {
  const out = run("precommit-data", "yaml, yaml, json", { pcDialect: "bigquery" });
  assert.equal((out.match(/check-yaml/g) || []).length, 1);
  yaml(out.split("\n# CI:")[0]);
  assert.match(run("precommit-data", "sqlfluff", { pcDialect: "duckdb", pcCi: "github" }), /--dialect, duckdb/);
  assert.throws(() => run("precommit-data", "sqlfluff:oracle"), /Unknown sqlfluff option/);
  assert.throws(() => run("precommit-data", "dbt:postgres"), /takes no :option/);
  assert.throws(() => run("precommit-data", "eslint"), /Unknown pick/);
  assert.throws(() => run("precommit-data", ""), /Pick at least one/);
});

/* ---------- cost-per-query ---------- */
const CPQ = { cpqCredits: 1200, cpqQueries: 45000, cpqPrice: 2.5 };
test("cpq: base math exact + idle/cache/prune combined multiplicatively", () => {
  const out = run("cost-per-query", "", CPQ);
  assert.match(out, /Period cost: \$3,000\.00/);
  assert.match(out, /Cost per query: \$0\.0667/);
  assert.match(out, /Queries per \$1: 15/);
  const scen = run("cost-per-query", "", { ...CPQ, cpqIdle: 20, cpqCache: 10, cpqPrune: 50 });
  // 3000 * 0.8 * 0.9 * 0.5 = 1080; save 1920 = 64%
  assert.match(scen, /Combined: \$1,080\.00 \(save \$1,920\.00, 64\.0%\)/);
  assert.match(scen, /Productive cost per query \(idle removed\): \$0\.0533/);
});
test("cpq: attribution sorted, concentration + rollup exact, reconcile note", () => {
  const inp = "name,queries,units\nanalytics/fct_orders,1000,400\nanalytics/dim_customer,500,100\nmarketing/campaign,2000,100";
  const out = run("cost-per-query", inp, CPQ);
  // costs 1000/250/250 of 1500; top3 = 100%; analytics rollup 1250 = 83.3%
  assert.match(out, /analytics\/fct_orders: \$1,000\.00 \(66\.7%\), 1,000 queries, \$1\.0000\/query/);
  assert.match(out, /Concentration: top 3 = 100\.0%/);
  assert.match(out, /analytics: \$1,250\.00 \(83\.3%\)/);
  assert.match(out, /differ from period units/); // 600 vs 1200
  assert.throws(() => run("cost-per-query", "a,10,5\na,10,5", CPQ), /listed twice/);
  assert.throws(() => run("cost-per-query", "a,10", CPQ), /name,queries,units/);
  assert.throws(() => run("cost-per-query", "a,1.5,5", CPQ), /positive whole number/);
});
test("cpq: garbage/fractional/engine loud; bigquery units labelled", () => {
  assert.throws(() => run("cost-per-query", "", { ...CPQ, cpqCredits: "12abc" }), /plain number/);
  assert.throws(() => run("cost-per-query", "", { ...CPQ, cpqQueries: "45000.5" }), /whole number/);
  assert.throws(() => run("cost-per-query", "", { ...CPQ, cpqCredits: -10 }), /above zero/);
  assert.throws(() => run("cost-per-query", "", { ...CPQ, cpqIdle: 99 }), /between 0 and 95/);
  const bq = run("cost-per-query", "", { cpqEngine: "bigquery", cpqCredits: 100, cpqQueries: 1000, cpqPrice: 6.25 });
  assert.match(bq, /100 TB billed x \$6\.25/);
  assert.match(bq, /Period cost: \$625\.00/);
});

/* ---------- file-cost-analysis (storage model run) ---------- */
test("filecost model: parquet/zstd + BQ scan math exact", () => {
  const out = run("file-cost-analysis",
    "size_tb=10, format=parquet, compression=zstd, engine=bigquery, queries_per_day=200, scan_pct=5");
  // stored 10*0.32*0.78=2.496TB; storage 2.496*20=49.92; scan 200*30*0.1248*6.25=4680
  assert.match(out, /2\.496 TB stored/);
  assert.match(out, /Storage: \$49\.92\/month/);
  assert.match(out, /\$4,680\.00\/month at \$6\.25\/TB/);
  assert.match(out, /Total: \$4,729\.92\/month/);
  assert.match(out, /csv \(gzip\): 8\.200 TB/);
});
test("filecost model: snowflake compute + growth + csv warning", () => {
  const out = run("file-cost-analysis",
    "size_tb=2, format=csv, compression=gzip, engine=snowflake, queries_per_day=100, warehouse_credits_hr=4, seconds_per_query=36, price_per_unit=3, growth_pct_month=10, months=2");
  // stored 2*1*0.82=1.64TB storage 37.72; credits 100*30*4*36/3600=120 -> $360
  assert.match(out, /1\.640 TB stored/);
  assert.match(out, /120\.0 credits\/month -> \$360\.00\/month/);
  assert.match(out, /Switching csv -> parquet\/zstd saves/);
  assert.match(out, /cumulative; stored size reaches 1\.98 TB/); // 1.64*1.1^2=1.9844
});
test("filecost model: garbage loud, 10MB minimum billed", () => {
  assert.throws(() => run("file-cost-analysis", "format=parquet"), /size_tb is required/);
  assert.throws(() => run("file-cost-analysis", "size_tb=abc"), /plain number/);
  assert.throws(() => run("file-cost-analysis", "size_tb=1, format=parquet, compression=brotli"), /compression must be/);
  assert.throws(() => run("file-cost-analysis", "size_tb=1, format=csv, compression=zstd"), /gzip-or-nothing/);
  assert.throws(() => run("file-cost-analysis", "size_tb=1, bogus=2"), /Unknown option/);
  const tiny = run("file-cost-analysis", "size_tb=0.001, format=parquet, engine=athena, queries_per_day=10, scan_pct=1");
  assert.match(tiny, /10 MB minimum billed applies/);
});

/* ---------- boot stubs ---------- */
test("platform: extras registered in boot stubs", () => {
  const reg = fs.readFileSync(path.join(ROOT, "assets/js/boot-registry.js"), "utf8");
  for (const id of ["docker-stack", "terraform-gen", "precommit-data", "cost-per-query"]) {
    const m = reg.match(new RegExp('__lt\\("data-engineering/' + id + '",\\{.*?\\},\\[([^\\]]*)\\]\\)'));
    assert.ok(m, id + " stub exists");
    assert.ok(m[1].includes('"extras"'), id + " stub keys " + m[1]);
    assert.ok(/extras\s*:/.test(fs.readFileSync(path.join(ROOT, "assets/tools/data-engineering", id + ".js"), "utf8")), id + " defines extras");
  }
});
