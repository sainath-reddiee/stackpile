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
  assert.match(all.dbtModel.code, /count\(b_orders\.user_id\) as order_count/);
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
  assert.match(all.dbtModel.code, /a\.amount is distinct from b_bank_settlements\.amount/);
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
  assert.match(all.dbtModel.code, /amount \* b_fx_rates\.rate as amount_usd/);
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
