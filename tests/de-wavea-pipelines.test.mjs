import test from "node:test"; import assert from "node:assert/strict";
import { createRequire } from "node:module"; import fs from "node:fs";
const require = createRequire(import.meta.url);
require("../assets/js/preset-wave1.js"); require("../assets/js/preset-wave2.js");
require("../assets/js/preset-wave3.js"); require("../assets/js/preset-de-wavea.js");
/* Later packs (cse-ee/civil/vlsi/it/soon) took the registry from the
   Wave-A-era 31 to 52; load them all, in browser order, so the total
   below is the real registry count the pipelines page advertises. */
require("../assets/js/preset-cse-ee.js"); require("../assets/js/preset-civil-wave1.js");
require("../assets/js/preset-vlsi.js"); require("../assets/js/preset-it.js");
require("../assets/js/preset-soon.js");
const P = require("../assets/js/preset-pipelines.js");
const W = require("../assets/js/preset-de-wavea.js");

const fake = (name, text) => ({ name, type: "text/plain",
  text: async () => text,
  arrayBuffer: async () => new TextEncoder().encode(text).buffer });
const SAMPLES = {
  "csv-snowflake-loadpack": fake("orders.csv",
    "order_id,customer,amount,ordered_at\n1,Asha,10.5,2026-12-01\n2,Ravi,20,2026-12-02\n2,Ravi,20,2026-12-02\n"),
  "sql-lineage-dbt-pack": fake("daily_revenue.sql",
    "with paid as (select * from raw.payments where status = 'paid') " +
    "select o.customer_id, sum(p.amount) as revenue from raw.orders o " +
    "join paid p on p.order_id = o.id group by 1"),
  "dbt-manifest-impact": fake("manifest.json", JSON.stringify({
    metadata: { project_name: "shop", dbt_version: "1.8" },
    nodes: {
      "model.shop.stg_orders": { name: "stg_orders", resource_type: "model",
        depends_on: { nodes: ["source.shop.raw.orders"] },
        config: { materialized: "view" }, columns: { id: {} } },
      "model.shop.fct_orders": { name: "fct_orders", resource_type: "model",
        depends_on: { nodes: ["model.shop.stg_orders"] },
        config: { materialized: "table" } },
      "test.shop.unique_stg": { name: "unique_stg", resource_type: "test",
        depends_on: { nodes: ["model.shop.stg_orders"] } } },
    sources: { "source.shop.raw.orders": { source_name: "raw", name: "orders" } } })),
  "snowflake-cost-savings": fake("metering.csv",
    "WAREHOUSE_NAME,START_TIME,CREDITS_USED,CREDITS_USED_COMPUTE,CREDITS_USED_CLOUD_SERVICES\n" +
    "WH_ETL,2026-12-01 00:00:00,100,80,20\nWH_BI,2026-12-01 01:00:00,10,9,1\n"),
  "medallion-pack": fake("customers.sql",
    "CREATE TABLE raw.customers (customer_id NUMBER NOT NULL, email VARCHAR, " +
    "signup_date DATE, lifetime_value FLOAT);"),
  "airflow-dag-hardening": fake("etl_dag.py",
    "from airflow import DAG\nfrom airflow.operators.python import PythonOperator\n" +
    "with DAG(dag_id='etl_daily', schedule='0 6 * * *', " +
    "start_date=datetime(2026,1,1), catchup=True) as dag:\n" +
    "    t = PythonOperator(task_id='extract', python_callable=f)\n")
};

test("DE Wave A: 52 presets total (31 at Wave A + 21 later packs), Data cards, blog guides present", () => {
  assert.equal(P.PRESETS.length, 52);
  assert.equal(W.PRESETS.length, 6);
  const app = fs.readFileSync(new URL("../assets/js/app-part-13.js", import.meta.url), "utf8");
  const src = fs.readFileSync(new URL("../assets/js/preset-pipelines.js", import.meta.url), "utf8");
  assert.ok(app.includes("All 52 Stackpile"), "pipelines page count");
  for (const p of W.PRESETS) {
    assert.ok(P.presetById(p.id), p.id + " registered");
    assert.ok(p.blog && app.includes(p.blog), p.id + " blog " + p.blog);
    assert.ok(src.includes('"' + p.id + '":["Data"'), p.id + " Data card meta");
    assert.ok(p.steps.length >= 4, p.id + " steps");
  }
  /* camera 25th pipeline must survive */
  assert.ok(P.presetById("camera-scan-pdf"), "camera-scan-pdf preserved");
  /* home featured is the explicit SPP_FEATURED re-pick (launch UX),
     no longer PRESETS.slice(0, 6); all six must resolve */
  assert.deepEqual(P.featuredPresets().map(p => p.id),
    ["screenshot-share-pack", "image-pdf", "csv-report",
     "logo-brand-kit-zip", "social-sizes-pack", "email-list-clean"],
    "home featured 6");
});

test("DE Wave A sample chains run end-to-end (pure paths)", async () => {
  for (const p of W.PRESETS) {
    const r = await P.runPreset(p.id, [SAMPLES[p.id]], {});
    assert.ok(r.output.downloads.length >= 1, p.id + " downloads");
    assert.equal(r.carry.length, p.steps.length, p.id + " carry-over steps");
  }
});

test("DE Wave A pure helpers: honest outputs", () => {
  const profile = W.profileRows(W.cleanRows(W.parseCSV(
    "id,amount\n1,10\n2,20\n")).rows);
  assert.match(W.sodaChecks(profile, "orders"), /checks for orders:/);
  assert.match(W.snowflakeLoadSql(profile, "orders", "orders.csv"), /COPY INTO orders/);
  assert.match(W.dbtSourceYml(profile, "orders"), /- name: orders/);

  const parsed = W.parseSqlLineage("select id, amount from raw.orders where amount > 0");
  assert.deepEqual(parsed.tables, ["raw.orders"]);
  assert.match(W.formatSql("select a from t where x = 'a,b'"), /'a,b'/);

  const mf = W.parseManifest(JSON.stringify({ nodes: {
    "model.p.a": { name: "a", resource_type: "model", depends_on: { nodes: [] } },
    "model.p.b": { name: "b", resource_type: "model",
      depends_on: { nodes: ["model.p.a"] } } }, sources: {} }));
  assert.equal(mf.models.find(m => m.name === "a").downstreamModels.length, 1);
  assert.throws(() => W.parseManifest("{}"), /manifest\.json/);

  const cost = W.analyseAccountUsage(W.parseCSV(
    "WAREHOUSE_NAME,START_TIME,CREDITS_USED,CREDITS_USED_COMPUTE,CREDITS_USED_CLOUD_SERVICES\n" +
    "WH,2026-12-01,10,9,1\n"));
  assert.equal(cost.totalCredits, 10);
  assert.match(W.costReportMd(cost, "m.csv"), /YOUR edition\/region credit price/);
  assert.throws(() => W.analyseAccountUsage(W.parseCSV("a,b\n1,2\n")),
    /WAREHOUSE_METERING_HISTORY/);

  const schema = W.parseSourceSchema(
    "CREATE TABLE raw.t (user_id NUMBER NOT NULL, created_at TIMESTAMP);", "t.sql");
  const pack = W.medallionPack(schema);
  assert.match(pack.ddl, /bronze\.t/); assert.match(pack.ddl, /silver\.t/);
  assert.match(pack.dbtSilver, /ref\('bronze_t'\)/);

  assert.match(W.explainCron("0 6 * * *"), /06:00/);
  assert.match(W.explainCron("@daily"), /midnight/);
  const dag = W.analyseDag("from airflow import DAG\nDAG(dag_id='x', schedule='@daily', catchup=True)");
  assert.ok(dag.findings.some(f => /catchup=True/.test(f[1])));
  assert.throws(() => W.analyseDag("print('hi')"), /Airflow DAG/);
});
