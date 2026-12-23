import { test } from "node:test";
import assert from "node:assert";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";

const require = createRequire(import.meta.url);
const P = require("../assets/js/de-prompt.js");

function pythonCompiles(code, label) {
  // Ground truth: generated Python must at least parse.
  execFileSync("python3", ["-c",
    "import sys; compile(sys.stdin.read(), " + JSON.stringify(label) + ", 'exec')"],
    { input: code });
}

test("ecommerce: daily revenue by region, exclude cancelled, incremental", () => {
  const it = P.parseIntent(
    "daily revenue by region from orders, exclude cancelled, incremental");
  assert.equal(it.source.name, "orders");
  assert.equal(it.grain.time, "day");
  assert.deepEqual(it.dimensions.map((d) => d.name), ["region"]);
  assert.deepEqual(it.metrics.map((x) => x.alias), ["total_revenue"]);
  assert.equal(it.metrics[0].known, false); // measure named, not a column
  assert.deepEqual(it.filters, [{ column: "status", op: "exclude",
    values: ["cancelled"], raw: "exclude cancelled" }]);
  assert.equal(it.incremental.enabled, true);
  assert.equal(it.schedule, null); // "daily" is grain here, not a schedule

  const dbt = P.toDbtModel(it);
  assert.match(dbt.code, /materialized='incremental'/);
  assert.match(dbt.code, /source\('raw', 'orders'\)/);
  assert.match(dbt.code, /status != 'cancelled'/);
  assert.match(dbt.code, /date_trunc\('day', event_at\) as day_start/);
  assert.match(dbt.code, /sum\(revenue\) as total_revenue/);
  assert.match(dbt.code, /group by 1, 2/);
  assert.match(dbt.code, /is_incremental\(\)/);
  // Placeholders are flagged, never silent; no invented business columns.
  assert.match(dbt.code, /TODO:.*'revenue' is a placeholder/);
  assert.match(dbt.code, /TODO:.*'event_at' is a placeholder/);
  assert.match(dbt.code, /TODO:.*'unique_key_column' is a placeholder/);
  assert.doesNotMatch(dbt.code, /order_id|customer_id|gross_amount/);
  assert.ok(dbt.todos.length >= 3 && dbt.assumptions.length >= 2);
});

test("clickstream: hourly sessions by channel, last 7 days", () => {
  const it = P.parseIntent(
    "hourly sessions by channel from clickstream events, last 7 days");
  assert.equal(it.source.name, "clickstream");
  assert.equal(it.grain.time, "hour");
  assert.deepEqual(it.metrics.map((x) => x.alias), ["session_count"]);
  assert.equal(it.timeWindow.kind, "last_n");
  assert.equal(it.timeWindow.value, 7);
  const sf = P.toSnowflakeSql(it);
  assert.match(sf.code, /create or replace table agg_clickstream_hour as/);
  assert.match(sf.code, /dateadd\(day, -7, current_date\)/);
  assert.match(sf.code, /count\(\*\) as session_count/);
  const spark = P.toPySpark(it);
  assert.match(spark.code, /date_sub\(F\.current_date\(\), 7\)/);
  assert.match(spark.code, /groupBy\("hour_start", "channel"\)/);
  pythonCompiles(spark.code, "pyspark-clickstream");
});

test("payments dedupe: keep latest per payment_id", () => {
  const it = P.parseIntent("dedupe payments keep latest per payment_id");
  assert.equal(it.source.name, "payments");
  assert.equal(it.dedupe.key, "payment_id");
  assert.equal(it.dedupe.keep, "latest");
  assert.deepEqual(it.metrics, []); // payments is the source, not a metric
  assert.equal(it.target.name, "payment_deduped");
  const dbt = P.toDbtModel(it);
  assert.match(dbt.code, /qualify row_number\(\) over \(partition by payment_id order by updated_at desc\) = 1/);
  assert.match(dbt.code, /TODO:.*'updated_at' is a placeholder/);
  const spark = P.toPySpark(it);
  assert.match(spark.code, /Window\.partitionBy\("payment_id"\)/);
  pythonCompiles(spark.code, "pyspark-dedupe");
});

test("CDC SCD2 dimension with named key and tracked columns", () => {
  const it = P.parseIntent(
    "cdc scd type 2 dimension from customers, key is customer_id, track city and tier");
  assert.equal(it.scd.type, 2);
  assert.equal(it.scd.key, "customer_id");
  assert.deepEqual(it.scd.trackedColumns, ["city", "tier"]);
  assert.equal(it.target.name, "dim_customer");
  // "cdc" is not silently swallowed.
  assert.ok(it.unknowns.some((u) => u.includes("cdc")));
  const dbt = P.toDbtModel(it);
  assert.match(dbt.code, /effective_from/);
  assert.match(dbt.code, /is_current/);
  assert.ok(dbt.todos.some((t) => t.includes("snapshot")));
  const yml = P.toDbtSchemaYml(it);
  assert.match(yml.code, /- name: customer_id\n\s+data_tests:\n\s+- not_null/);
  assert.doesNotMatch(yml.code, /- name: customer_id\n\s+data_tests:\n\s+- unique/);
});

test("freshness SLA lands in Soda checks and schema.yml notes", () => {
  const it = P.parseIntent(
    "freshness sla within 2 hours, daily orders by region from orders");
  assert.equal(it.freshness.maxAgeHours, 2);
  assert.deepEqual(it.metrics.map((x) => x.alias), ["order_count"]);
  const soda = P.toSodaChecks(it);
  assert.match(soda.code, /checks for agg_order_day:/);
  assert.match(soda.code, /freshness\(event_at\) < 2h/);
  assert.match(soda.code, /missing_count\(region\) = 0/);
  const yml = P.toDbtSchemaYml(it);
  assert.match(yml.code, /warn_after: \{count: 2, period: hour\}/);
});

test("only-active filter becomes accepted_values / invalid_count", () => {
  const it = P.parseIntent(
    "number of signups by country and status from users, only active, weekly");
  assert.equal(it.grain.time, "week");
  assert.deepEqual(it.dimensions.map((d) => d.name), ["country", "status"]);
  const yml = P.toDbtSchemaYml(it);
  assert.match(yml.code, /accepted_values:\n\s+values: \[active\]/);
  const soda = P.toSodaChecks(it);
  assert.match(soda.code, /invalid_count\(status\) = 0:\n\s+valid values: \[active\]/);
});

test("explicit columns are user-named, not placeholder-flagged", () => {
  const it = P.parseIntent(
    "sum of gross_amount and average of discount_pct by channel from orders");
  assert.deepEqual(it.metrics.map((x) => [x.agg, x.column, x.known]),
    [["sum", "gross_amount", true], ["avg", "discount_pct", true]]);
  assert.ok(!it.todos.some((t) => t.includes("gross_amount")));
  const dbt = P.toDbtModel(it);
  assert.match(dbt.code, /sum\(gross_amount\) as sum_gross_amount/);
  assert.match(dbt.code, /avg\(discount_pct\) as avg_discount_pct/);
});

test("unknown dimension kept as named placeholder with TODO", () => {
  const it = P.parseIntent("daily revenue by foobar from orders");
  assert.deepEqual(it.dimensions, [{ name: "foobar", known: false }]);
  assert.ok(it.todos.some((t) => t.includes("'foobar'")));
  assert.match(P.toDbtModel(it).code, /foobar/); // kept, not dropped/invented-over
});

test("garbage and empty prompts throw loudly with a working example", () => {
  assert.throws(() => P.parseIntent("blah blah whatever"), /daily revenue by region/);
  assert.throws(() => P.parseIntent(""), /Empty prompt/);
  assert.throws(() => P.parseIntent(null), /Empty prompt/);
  assert.throws(() => P.toDbtModel("make it pop"), /nothing was generated/);
});

test("schedules: every 15 minutes, weekdays 9am, explicit cron", () => {
  assert.equal(P.parseIntent("hourly clicks by channel from events, every 15 minutes")
    .schedule.cron, "*/15 * * * *");
  assert.equal(P.parseIntent("daily revenue by region from orders, weekdays at 9am")
    .schedule.cron, "0 9 * * 1-5");
  assert.equal(P.parseIntent("daily revenue by region from orders, cron 30 4 * * *")
    .schedule.cron, "30 4 * * *");
  const dag = P.toAirflowDag("total amount by status from payments, run every day at 2am");
  assert.match(dag.code, /schedule="0 2 \* \* \*"/);
  assert.match(dag.code, /dbt_run >> dbt_test >> soda_scan/);
  pythonCompiles(dag.code, "airflow-dag");
});

test("fully specified incremental: no placeholder TODOs for key/watermark", () => {
  const it = P.parseIntent(
    "incremental orders from raw.orders, merge on order_id, watermark updated_at, into fct_orders");
  assert.equal(it.source.name, "raw.orders");
  assert.equal(it.incremental.uniqueKey, "order_id");
  assert.equal(it.incremental.watermarkColumn, "updated_at");
  assert.equal(it.target.name, "fct_orders");
  assert.equal(it.target.explicit, true);
  assert.ok(!it.todos.some((t) => t.includes("placeholder")));
  const sf = P.toSnowflakeSql(it);
  assert.match(sf.code, /merge into fct_orders as tgt/);
  assert.match(sf.code, /on tgt\.order_id = src\.order_id/);
  // Column lists are TODOs, not invented.
  assert.match(sf.code, /TODO list columns to update/);
  const dbt = P.toDbtModel(it);
  assert.match(dbt.code, /select \* from raw\.orders/);
  assert.doesNotMatch(dbt.code, /source\('raw'/);
});

test("topic source and explicit target", () => {
  const it = P.parseIntent(
    "hourly events by channel from topic clickstream, into agg_events_hourly");
  assert.equal(it.source.kind, "topic");
  assert.equal(it.source.name, "clickstream");
  assert.equal(it.target.name, "agg_events_hourly");
});

test("exclude of unknown value: loud TODO, no invented filter", () => {
  const it = P.parseIntent("daily revenue by region from orders, exclude banana");
  assert.ok(it.todos.some((t) => t.includes("banana")));
  const dbt = P.toDbtModel(it);
  assert.doesNotMatch(dbt.code, /banana'\)|status != 'banana'/);
});

test("grain phrase and distinct count", () => {
  const it = P.parseIntent(
    "one row per customer, distinct order_id from orders");
  assert.deepEqual(it.dimensions.map((d) => d.name), ["customer"]);
  assert.deepEqual(it.metrics.map((x) => [x.agg, x.column]),
    [["count_distinct", "order_id"]]);
  assert.match(P.toDbtModel(it).code, /count\(distinct order_id\) as distinct_order_id/);
});

test("generateAll: one parse, consistent names across every artifact", () => {
  const all = P.generateAll(
    "daily revenue by region from orders, exclude cancelled, incremental, run every day at 6am");
  const name = all.intent.target.name;
  for (const k of ["dbtModel", "dbtSchemaYml", "sodaChecks",
                   "airflowDag", "snowflakeSql", "pyspark"]) {
    assert.ok(all[k].code.length > 100, k + " has code");
    assert.ok(Array.isArray(all[k].assumptions) && Array.isArray(all[k].todos), k);
  }
  assert.match(all.dbtSchemaYml.code, new RegExp("- name: " + name));
  assert.match(all.sodaChecks.code, new RegExp("checks for " + name + ":"));
  assert.match(all.airflowDag.code, new RegExp('dag_id="' + name + '_pipeline"'));
  assert.match(all.airflowDag.code, /schedule="0 6 \* \* \*"/);
  assert.match(all.sodaChecks.code, /no cancelled rows/); // leak check
  pythonCompiles(all.airflowDag.code, "dag-all");
  pythonCompiles(all.pyspark.code, "spark-all");
  // Schema.yml is structurally YAML-shaped: version, models, columns.
  assert.match(all.dbtSchemaYml.code, /^version: 2$/m);
  assert.match(all.dbtSchemaYml.code, /^ {4}columns:$/m);
});

test("no source named: placeholder + TODO, still generates", () => {
  const it = P.parseIntent("daily revenue by region");
  assert.equal(it.source.name, "source_table");
  assert.ok(it.todos.some((t) => t.includes("'source_table' is a placeholder")));
  assert.match(P.toDbtModel(it).code, /source\('raw', 'source_table'\)/);
});

test("join + conditional flag: churn subscriptions/support tickets", () => {
  const all = P.generateAll("build churn model joining subscriptions and support tickets, flag at-risk if no login 14 days and tickets > 2");
  assert.equal(all.intent.source.name, "subscriptions");
  assert.deepEqual(all.intent.joins.map((j) => j.table), ["support_tickets"]);
  assert.match(all.dbtModel.code, /left join support_tickets/);
  assert.match(all.dbtModel.code, /case when last_login < current_date - 14 and ticket_count > 2 then true else false end as at_risk_flag/);
  assert.doesNotMatch(all.dbtModel.code, /sum\(churn\)/);
  assert.ok(all.intent.todos.some((t) => t.includes("last_login")));
});

test("multi-source join with dimensions from joined tables", () => {
  const all = P.generateAll("join orders to customers and products, revenue by customer segment and category");
  assert.equal(all.intent.source.name, "orders");
  assert.deepEqual(all.intent.joins.map((j) => j.table), ["customers", "products"]);
  assert.deepEqual(all.intent.dimensions.map((d) => d.name), ["segment", "category"]);
  assert.match(all.dbtModel.code, /left join customers as b_customers on a\.customer_id/);
  assert.match(all.dbtModel.code, /left join products as b_products on a\.product_id/);
  assert.match(all.dbtModel.code, /group by 1, 2/);
});

test("left join including zero counts joined key, not count(*)", () => {
  const all = P.generateAll("left join users to orders count orders per user including zero orders");
  assert.equal(all.intent.source.name, "users");
  assert.match(all.dbtModel.code, /count\(b_orders_user_id\) as order_count/);
  assert.match(all.dbtModel.code, /left join orders as b_orders on a\.user_id = b_orders\.user_id/);
});

test("anti-join: customers with no orders", () => {
  const all = P.generateAll("anti join customers with no orders in last 90 days");
  assert.equal(all.intent.source.name, "customers");
  assert.equal(all.intent.joins.length, 1);
  assert.match(all.dbtModel.code, /b_orders\.customer_id is null  -- anti-join/);
});

test("reconciliation full outer join with mismatch/missing flags", () => {
  const all = P.generateAll("payments reconciliation: compare payments vs bank_settlements, flag amount mismatch and missing in bank");
  assert.match(all.dbtModel.code, /full join bank_settlements/);
  assert.match(all.dbtModel.code, /amount is distinct from b_bank_settlements_amount/);
  assert.match(all.dbtModel.code, /missing_in_bank_settlements_flag/);
});

test("rolling window and YoY lag/growth", () => {
  const roll = P.generateAll("rolling 7 day average daily revenue from daily_sales");
  assert.match(roll.dbtModel.code, /avg\(total_revenue\) over \(order by day_start rows between 6 preceding and current row\)/);
  const yoy = P.generateAll("YoY growth monthly revenue compare same month last year from monthly_sales");
  assert.match(yoy.dbtModel.code, /lag\(total_revenue, 12\)/);
  assert.match(yoy.dbtModel.code, /as growth_rate/);
});

test("top N per entity and rank per group", () => {
  const top = P.generateAll("top 10 products by revenue last 30 days from order_items");
  assert.match(top.dbtModel.code, /order by total_revenue desc limit 10/);
  assert.match(top.dbtModel.code, /\bproduct,/);
  const rank = P.generateAll("top 3 products per region by revenue from order_items");
  assert.match(rank.dbtModel.code, /row_number\(\) over \(partition by region order by total_revenue desc\)/);
  assert.match(rank.dbtModel.code, /rank_in_region <= 3/);
});

test("funnel, cohort, sessionize windows", () => {
  const funnel = P.generateAll("funnel conversion signup to purchase by day from events");
  assert.match(funnel.dbtModel.code, /count_if\(event_type = 'signup'\)/);
  assert.match(funnel.dbtModel.code, /as conversion_rate/);
  const cohort = P.generateAll("cohort retention by signup month, active users in month 1,2,3 from user_activity");
  assert.match(cohort.dbtModel.code, /cohort_month/);
  assert.match(cohort.dbtModel.code, /months_since_cohort/);
  assert.match(cohort.dbtModel.code, /count\(distinct user_id\) as active_users/);
  const sess = P.generateAll("sessionize events with 30 minute inactivity gap per user");
  assert.equal(sess.intent.source.name, "events");
  assert.match(sess.dbtModel.code, /lag\(event_at\) over \(partition by user_id/);
  assert.match(sess.dbtModel.code, /> 30/);
  assert.match(sess.dbtModel.code, /as session_number/);
});

test("timezone transform rejects utc as source", () => {
  const all = P.generateAll("convert order timestamps from UTC to IST and aggregate daily orders from orders");
  assert.equal(all.intent.source.name, "orders");
  assert.match(all.dbtModel.code, /convert_timezone\('UTC', 'Asia\/Kolkata', event_at\)/);
});

test("currency conversion joins fx_rates on named keys", () => {
  const all = P.generateAll("revenue in USD converting amount and currency using fx_rates table joined on currency and order_date");
  assert.deepEqual(all.intent.joins[0].keys, ["currency", "order_date"]);
  assert.match(all.dbtModel.code, /amount \* rate as amount_usd/);
  assert.equal(all.intent.source.name, "source_table"); // honest: no source named
});

test("PII mask and hash, no invented share rate", () => {
  const all = P.generateAll("mask email and phone for PII-safe share of users table, hash user_id");
  assert.equal(all.intent.source.name, "users");
  assert.match(all.dbtModel.code, /as email_masked/);
  assert.match(all.dbtModel.code, /sha2\(cast\(user_id as varchar\), 256\) as user_id_hash/);
  assert.doesNotMatch(all.dbtModel.code, /users_share/);
  pythonCompiles(all.pyspark.code, "spark-pii");
});

test("flatten nested JSON array", () => {
  const all = P.generateAll("flatten nested json items array from orders_raw to order lines");
  assert.equal(all.intent.source.name, "orders_raw");
  assert.match(all.dbtModel.code, /lateral flatten\(input => a\.items\) as f/);
  assert.match(all.dbtModel.code, /f\.value as items_line/);
});

test("CDC hard deletes with op flag and derived key", () => {
  const all = P.generateAll("CDC deletes: apply deletes from orders_cdc to dim_orders, hard delete when op = D");
  assert.equal(all.intent.source.name, "orders_cdc");
  assert.equal(all.intent.target.name, "dim_orders");
  assert.match(all.dbtModel.code, /post_hook="delete from dim_orders where order_id/);
  assert.match(all.dbtModel.code, /op != 'D'/);
  assert.match(all.snowflakeSql.code, /delete from dim_orders where order_id in/);
});

test("late data lookback restate", () => {
  const all = P.generateAll("late arriving data up to 3 days, restate daily sales by store from pos_sales");
  assert.equal(all.intent.lookbackDays, 3);
  assert.match(all.dbtModel.code, /dateadd\(day, -3, max\(event_at\)\)/);
  assert.match(all.dbtModel.code, /lookback restates late data/);
});

test("refund rate is count_if share, test accounts excluded", () => {
  const all = P.generateAll("multi currency refund rate by country from payments exclude test accounts");
  assert.match(all.dbtModel.code, /count_if\(status = 'refunded'\) \/ nullif\(count\(\*\), 0\) as refund_rate/);
  assert.match(all.dbtModel.code, /status != 'test'/);
  assert.match(all.sodaChecks.code, /refund_rate between 0 and 1/);
});

test("median and p95 percentile metrics", () => {
  const all = P.generateAll("median and p95 latency by endpoint hourly from api_logs");
  assert.match(all.dbtModel.code, /median\(latency_ms\) as median_latency_ms/);
  assert.match(all.dbtModel.code, /percentile_cont\(0\.95\) within group \(order by latency_ms\)/);
});

test("quoted source and stopword source rejection", () => {
  assert.equal(P.parseIntent("daily revenue by region from `raw_orders`").source.name, "raw_orders");
  assert.equal(P.parseIntent("daily orders from orders").source.name, "orders");
  const it = P.parseIntent("convert timestamps from UTC to IST, daily revenue by region");
  assert.equal(it.source.name, "source_table");
});

test("backfill delete-and-reload in Snowflake SQL", () => {
  const all = P.generateAll("backfill fct_orders for Jan 2026 idempotently, delete and reload by order_date");
  assert.match(all.snowflakeSql.code, /delete from fct_orders where order_date between/);
  assert.match(all.snowflakeSql.code, /insert into fct_orders/);
});

test("entity join key: customers prompt joins on customer_id, not support_ticket_id", () => {
  const it = P.parseIntent(
    "flag at-risk customers joining subscriptions and support tickets if no login 14 days and tickets > 2");
  assert.equal(it.joins.length, 1);
  assert.equal(it.joins[0].table, "support_tickets");
  assert.deepEqual(it.joins[0].keys, ["customer_id"]);
  assert.ok(it.todos.some((t) => /customer_id.*assumed/.test(t)), JSON.stringify(it.todos));
  const all = P.generateAll(
    "flag at-risk customers joining subscriptions and support tickets if no login 14 days and tickets > 2");
  assert.match(all.dbtModel.code, /customer_id/);
  assert.ok(!/support_ticket_id/.test(all.dbtModel.code));
  // users / accounts variants
  assert.deepEqual(
    P.parseIntent("active users joining sessions and purchases").joins[0].keys, ["user_id"]);
  assert.deepEqual(
    P.parseIntent("accounts joining billing and usage").joins[0].keys, ["account_id"]);
});

test("artifact routing: data contract with typed columns", () => {
  const all = P.generateAll("dbt contract enforced schema for fct_orders order_id bigint not null primary key, amount decimal(10,2)");
  assert.equal(all.intent.artifactType, "data_contract");
  assert.match(all.dataContract.code, /contract:\n\s+enforced: true/);
  assert.match(all.dataContract.code, /- name: order_id\n\s+data_type: bigint/);
  assert.match(all.dataContract.code, /- type: primary_key/);
  assert.match(all.dataContract.code, /data_type: decimal\(10,2\)/);
  assert.equal(all.dbtSchemaYml, all.artifact); // routed into natural slot
  assert.ok(all.dataContract.todos.some((t) => t.includes("every remaining")));
});

test("artifact routing: dbt unit test with mock input", () => {
  const all = P.generateAll("unit test dbt model discount logic with mock orders");
  assert.equal(all.intent.artifactType, "unit_test");
  assert.match(all.unitTest.code, /unit_tests:/);
  assert.match(all.unitTest.code, /model: discount_logic/);
  assert.match(all.unitTest.code, /input: source\('raw', 'orders'\)/);
  assert.match(all.unitTest.code, /expect:/);
  assert.ok(all.unitTest.todos.some((t) => t.includes("mock rows are placeholders")));
});

test("artifact routing: semantic metric defined once", () => {
  const all = P.generateAll("semantic metric monthly active users defined once for BI from user_activity");
  assert.equal(all.intent.artifactType, "semantic_metric");
  assert.match(all.semanticMetric.code, /semantic_models:/);
  assert.match(all.semanticMetric.code, /agg: count_distinct\n\s+expr: user_id/);
  assert.match(all.semanticMetric.code, /- name: monthly_active_users\n\s+type: simple/);
  assert.ok(all.intent.assumptions.some((a) => a.includes("count(distinct")));
});

test("artifact routing: GDPR delete across tables with verification", () => {
  const all = P.generateAll("GDPR delete user data across orders events and users for user_id list");
  assert.equal(all.intent.artifactType, "gdpr_delete");
  assert.deepEqual(all.intent.artifact.tables, ["orders", "events", "users"]);
  assert.match(all.gdprDelete.code, /delete from orders where user_id in/);
  assert.match(all.gdprDelete.code, /delete from users where user_id in/);
  assert.match(all.gdprDelete.code, /remaining_rows/);
  assert.match(all.gdprDelete.code, /REVIEW BEFORE RUNNING/);
  assert.equal(all.snowflakeSql, all.artifact);
});

test("artifact routing: row access policy with mapping table", () => {
  const all = P.generateAll("row level security policy restrict sales reps to own region in Snowflake");
  assert.equal(all.intent.artifactType, "row_access_policy");
  assert.match(all.rowAccessPolicy.code, /create or replace row access policy target_table_region_policy/);
  assert.match(all.rowAccessPolicy.code, /role_name = current_role\(\)/);
  assert.match(all.rowAccessPolicy.code, /alter table target_table add row access policy .* on \(region\)/);
  assert.ok(all.rowAccessPolicy.todos.some((t) => t.includes("mapping table")));
});

test("artifact routing: clustering SQL with measurement, no invented saving", () => {
  const all = P.generateAll("cluster fct_orders by order_date and region, estimate cost saving");
  assert.equal(all.intent.artifactType, "clustering");
  assert.deepEqual(all.intent.artifact.keys, ["order_date", "region"]);
  assert.match(all.clusteringSql.code, /alter table fct_orders cluster by \(order_date, region\)/);
  assert.match(all.clusteringSql.code, /system\$clustering_information/);
  assert.match(all.clusteringSql.code, /query_history/);
  assert.ok(all.clusteringSql.todos.some((t) => t.includes("cannot be estimated")));
});

test("artifact routing: pivot months to columns", () => {
  const all = P.generateAll("pivot monthly sales by region columns Jan to Dec from sales");
  assert.equal(all.intent.artifactType, "pivot");
  assert.match(all.pivotSql.code, /pivot \(sum\(sales\) for month in \('jan', 'feb'/);
  assert.match(all.pivotSql.code, /'dec'\)\)/);
  assert.match(all.pivotSql.code, /select region, month, sales/);
});

test("artifact routing: unpivot wide months to rows", () => {
  const all = P.generateAll("unpivot wide monthly columns to rows from budget_wide");
  assert.equal(all.intent.artifactType, "unpivot");
  assert.match(all.unpivotSql.code, /unpivot include nulls \(value for month in \(jan, feb/);
  assert.match(all.unpivotSql.code, /create or replace table budget_long/);
});

test("artifact routing: recursive hierarchy with cycle guard", () => {
  const all = P.generateAll("recursive org hierarchy manager chain from employees");
  assert.equal(all.intent.artifactType, "recursive_hierarchy");
  assert.match(all.recursiveSql.code, /with recursive hierarchy as/);
  assert.match(all.recursiveSql.code, /where manager_id is null/);
  assert.match(all.recursiveSql.code, /join hierarchy as h on e\.manager_id = h\.employee_id/);
  assert.match(all.recursiveSql.code, /h\.level < 100/);
});

test("artifact routing: schema drift new-key alert vs baseline", () => {
  const all = P.generateAll("detect schema drift in raw json payloads from events, new keys alert");
  assert.equal(all.intent.artifactType, "schema_drift");
  assert.match(all.schemaDrift.code, /object_keys\(parse_json\(payload\)\)/);
  assert.match(all.schemaDrift.code, /left join schema_baseline_keys/);
  assert.match(all.schemaDrift.code, /where b\.key_name is null/);
  assert.ok(all.schemaDrift.todos.some((t) => t.includes("baseline")));
});

test("artifact routing: whole project scaffold outline", () => {
  const all = P.generateAll("build dbt project staging intermediate marts for ecommerce orders customers products with tests and docs");
  assert.equal(all.intent.artifactType, "project_scaffold");
  assert.deepEqual(all.intent.artifact.entities, ["orders", "customers", "products"]);
  assert.match(all.projectScaffold.code, /staging\/stg_orders\.sql/);
  assert.match(all.projectScaffold.code, /marts\/fct_orders\.sql/);
  assert.match(all.projectScaffold.code, /marts\/dim_customer\.sql/);
  assert.match(all.projectScaffold.code, /intermediate: \{/);
  assert.ok(all.projectScaffold.todos.some((t) => t.includes("not invented")));
});

test("join collision: explicit aliased columns, never b.* star", () => {
  const all = P.generateAll("join orders to customers and products, revenue by customer segment and category");
  assert.doesNotMatch(all.dbtModel.code, /b_customers\.\*|b_products\.\*|select a\.\*/);
  assert.match(all.dbtModel.code, /b_customers\.segment as segment/);
  assert.match(all.dbtModel.code, /b_products\.category as category/);
  assert.match(all.dbtModel.code, /b_customers\.customer_id as b_customers_customer_id/);
  assert.match(all.dbtModel.code, /a\.revenue as revenue/);
  assert.doesNotMatch(all.snowflakeSql.code, /b_customers\.\*|b_products\.\*/);
  assert.match(all.snowflakeSql.code, /b_customers\.segment as segment/);
  // Row-level join with unknown schema: a.* kept with warning, joined
  // side explicit aliased only.
  const row = P.generateAll("join orders to customers");
  assert.match(row.dbtModel.code, /WARNING: source schema unknown/);
  assert.match(row.dbtModel.code, /select a\.\*, b_customers\.customer_id as b_customers_customer_id/);
  assert.doesNotMatch(row.dbtModel.code, /b_customers\.\*/);
});

test("live gap: contract untyped column list + not null/unique tests", () => {
  const all = P.generateAll("data contract for the orders table with order_id, customer_id, total and placed_on, with not null and unique tests");
  assert.equal(all.intent.target.name, "orders");
  assert.deepEqual(all.intent.artifact.columns.map((c) => c.name),
    ["order_id", "customer_id", "total", "placed_on"]);
  assert.match(all.dbtSchemaYml.code, /- name: order_id\n        data_type: bigint/);
  assert.match(all.dbtSchemaYml.code, /- name: total\n        data_type: numeric\(18,2\)/);
  assert.match(all.dbtSchemaYml.code, /- name: placed_on\n        data_type: date/);
  assert.match(all.dbtSchemaYml.code, /data_tests:\n          - unique\n          - not_null/);
  assert.equal((all.dbtSchemaYml.code.match(/- not_null/g) || []).length, 4);
  assert.doesNotMatch(all.dbtModel.code, /count\(distinct tests\)/);
  assert.deepEqual(all.intent.unknowns, []);
});

test("live gap: contract earlier phrasing primary key / not null", () => {
  const all = P.generateAll("create a data contract for orders with order_id primary key and amount not null");
  assert.equal(all.intent.target.name, "orders");
  assert.deepEqual(all.intent.artifact.columns.map((c) => c.name), ["order_id", "amount"]);
  assert.match(all.dbtSchemaYml.code, /- type: primary_key/);
  assert.match(all.dbtSchemaYml.code, /- name: amount[\s\S]*- not_null/);
});

test("live gap: rolling partition/order stated rows frame", () => {
  const all = P.generateAll("rolling 7 day average of total by customer_id ordered by placed_on");
  assert.equal(all.intent.window.partition, "customer_id");
  assert.equal(all.intent.window.orderBy, "placed_on");
  assert.match(all.dbtModel.code, /avg\(avg_total\) over \(partition by customer_id order by placed_on rows between 6 preceding and current row\)/);
  assert.match(all.dbtModel.code, /frame is ROWS between 6 preceding/);
  assert.doesNotMatch(all.dbtModel.code, /order by event_at/);
  assert.match(all.pyspark.code, /partitionBy\("customer_id"\)\.orderBy\("placed_on"\)\.rowsBetween\(-6, 0\)/);
});

test("live gap: churn joins/flags verb variant", () => {
  const all = P.generateAll("joins customers to orders on customer_id and flags customers as churned with a churn_flag if they have no order in the last 90 days");
  assert.equal(all.intent.source.name, "customers");
  assert.deepEqual(all.intent.joins.map((j) => [j.table, j.keys]), [["orders", ["customer_id"]]]);
  assert.equal(all.intent.flags[0].name, "churn_flag");
  assert.match(all.dbtModel.code, /left join orders as b_orders on a\.customer_id = b_orders\.customer_id/);
  assert.match(all.dbtModel.code, /case when \(last_order_at is null or last_order_at < current_date - 90\) then true else false end as churn_flag/);
  assert.match(all.dbtModel.code, /select\n        customer_id,\n        case when/);
  assert.deepEqual(all.intent.unknowns, []);
});

test("companionTools: intent-specific ids from the 44, additive only", () => {
  const links = require("../assets/js/de-blog-links.js");
  const ported = new Set(Object.keys(links.LINKS));
  const scheduled = P.generateAll(
    "daily revenue by region from orders, exclude cancelled, incremental, run every day at 6am");
  // Existing artifact contract intact.
  for (const k of ["intent", "dbtModel", "dbtSchemaYml", "sodaChecks",
                   "airflowDag", "snowflakeSql", "pyspark"]) {
    assert.ok(scheduled[k], k + " still present");
  }
  const ids = scheduled.companionTools.map(c => c.id);
  for (const id of ["airflow-data-interval-calculator",
                    "airflow-retry-timeout",
                    "pipeline-sla-freshness-deadline",
                    "pipeline-cost-per-run", "snowflake-auto-suspend",
                    "sql-anti-pattern-linter",
                    "openlineage-event-generator"]) {
    assert.ok(ids.includes(id), `scheduled bundle recommends ${id}`);
  }
  assert.equal(new Set(ids).size, ids.length, "deduped");
  assert.ok(ids.length <= 10, "capped");
  for (const c of scheduled.companionTools) {
    assert.ok(ported.has(c.id), `${c.id} is one of the 44`);
    assert.ok(c.why && c.why.length > 20, `${c.id} why stated`);
  }
  const gdpr = P.generateAll(
    "GDPR delete user data across orders events and users for user_id list");
  const gdprIds = gdpr.companionTools.map(c => c.id);
  assert.ok(gdprIds.includes("access-matrix-auditor"));
  assert.ok(gdprIds.includes("cidr-network-policy-generator"));
  assert.equal(gdpr.companionTools[0].chainId, "access-security");
  const joined = P.generateAll("join orders to customers, revenue by region");
  const joinIds = joined.companionTools.map(c => c.id);
  assert.ok(joinIds.includes("join-visualiser"));
  assert.ok(joinIds.includes("referential-integrity-checker"));
  assert.ok(joinIds.includes("spark-skew-shuffle-estimator"));
  // Helper agrees with the bundle field and accepts a raw prompt.
  assert.deepEqual(
    P.companionToolsFor("join orders to customers, revenue by region")
      .map(c => c.id), joinIds);
});
