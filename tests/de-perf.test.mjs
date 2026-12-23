import { test } from "node:test";
import assert from "node:assert";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const DePerf = require("../assets/js/de-perf.js");
const { analyzeQuery, parseMetrics, formatReport, warehouseByName, WAREHOUSES } = DePerf;

const near = (a, b, eps = 1e-6) => Math.abs(a - b) <= eps;
const ids = (r) => r.recommendations.map((x) => x.id);

test("english stats: extraction + verified math", () => {
  const r = analyzeQuery(
    "scanned 2.3 TB, 900M rows, took 14 minutes on X-Large, partitions 3800 of 4000, " +
    "spilled 40 GB, runs 24 times a day, filters on order_date and region, 6 joins, output 120 rows"
  );
  assert.strictEqual(r.format, "english-stats");
  const m = r.metrics;
  assert.strictEqual(m.bytesScanned, 2.3e12);
  assert.strictEqual(m.rowsScanned, 900e6);
  assert.strictEqual(m.rowsProduced, 120);
  assert.strictEqual(m.runtimeSec, 840);
  assert.strictEqual(m.warehouse.name, "X-Large");
  assert.strictEqual(m.warehouse.creditsPerHour, 16);
  assert.strictEqual(m.partitionsScanned, 3800);
  assert.strictEqual(m.partitionsTotal, 4000);
  assert.strictEqual(m.spillBytes, 40e9);
  assert.strictEqual(m.runsPerDay, 24);
  assert.strictEqual(m.joinCount, 6);
  assert.deepStrictEqual(m.filterColumns, ["order_date", "region"]);

  // derived math, recomputed independently
  assert.ok(near(r.derived.partitionsScannedPct, 95));
  assert.ok(near(r.derived.pruningRatio, 0.05));
  assert.ok(near(r.derived.bytesPerRow, 2.3e12 / 900e6, 0.01));
  assert.ok(near(r.derived.creditsPerRun, 16 * 840 / 3600));       // 3.7333
  assert.ok(near(r.derived.costPerRunUsd, 16 * 840 / 3600 * 3));    // $11.20 at assumed $3
  assert.ok(near(r.derived.costPerMonthUsd, 16 * 840 / 3600 * 3 * 24 * 30)); // $8,064
  assert.ok(r.assumptions.some((a) => /Credit price assumed \$3/.test(a)));
  assert.ok(r.assumptions.some((a) => /X-Large=16/.test(a)));

  const got = ids(r);
  for (const id of ["clustering-key", "spill-resize-or-shrink", "result-cache", "materialize"]) {
    assert.ok(got.includes(id), "missing " + id + " in " + got.join(","));
  }
  const cluster = r.recommendations.find((x) => x.id === "clustering-key");
  assert.match(cluster.action, /CLUSTER BY \(order_date, region\)/); // date column first
  // scenario saving: prune 95% -> 10% of partitions = 1 - 10/95 of scan work
  assert.ok(near(cluster.estimatedSavingCreditsPerRun, (16 * 840 / 3600) * (1 - 10 / 95), 1e-9));
  // ranked by monthly saving: materialize (95%) > clustering (~89%) > cache (80%)
  assert.strictEqual(r.recommendations[0].id, "materialize");
  assert.deepStrictEqual(r.recommendations.map((x) => x.rank),
    r.recommendations.map((_, i) => i + 1));
});

test("EXPLAIN text: partitions, filter columns, table", () => {
  const r = analyzeQuery([
    "GlobalStats:",
    "    partitionsTotal=4000",
    "    partitionsAssigned=3800",
    "Operations:",
    "1:0     ->Aggregate  [SUM(TOTAL)]",
    "1:1       ->Join  [INNER JOIN, (O.CUSTOMER_ID = C.CUSTOMER_ID)]",
    "1:2         ->TableScan  [RAW.PUBLIC.ORDERS]  (ORDER_DATE >= '2026-01-01' AND REGION = 'IN')",
    "              partitions scanned: 3800",
    "              partitions total: 4000",
    "              bytes scanned: 2.30 TB",
    "Warehouse size: Large, took 9 minutes"
  ].join("\n"));
  assert.strictEqual(r.format, "explain");
  assert.strictEqual(r.metrics.partitionsScanned, 3800);
  assert.strictEqual(r.metrics.bytesScanned, 2.3e12);
  assert.ok(r.metrics.tables.some((t) => /ORDERS/.test(t)));
  assert.ok(r.metrics.filterColumns.map((c) => c.toUpperCase()).includes("ORDER_DATE"));
  assert.ok(near(r.derived.creditsPerRun, 8 * 540 / 3600)); // Large=8 cr/hr, 9 min
  const cluster = r.recommendations.find((x) => x.id === "clustering-key");
  assert.ok(cluster, ids(r).join(","));
  assert.match(cluster.action, /CLUSTER BY \(ORDER_DATE/);
});

test("query-profile key=value text (QUERY_HISTORY style)", () => {
  const r = analyzeQuery([
    "WAREHOUSE_SIZE: Medium",
    "BYTES_SCANNED: 536870912000",
    "ROWS_PRODUCED: 5000",
    "EXECUTION_TIME: 300000",
    "BYTES_SPILLED_TO_LOCAL_STORAGE: 1073741824",
    "BYTES_SPILLED_TO_REMOTE_STORAGE: 2147483648",
    "QUEUED_OVERLOAD_TIME: 600000"
  ].join("\n"));
  assert.strictEqual(r.format, "query-profile");
  assert.strictEqual(r.metrics.runtimeSec, 300);          // ms -> s
  assert.strictEqual(r.metrics.queueSec, 600);
  assert.strictEqual(r.metrics.spillBytes, 1073741824 + 2147483648);
  assert.ok(near(r.derived.creditsPerRun, 4 * 300 / 3600)); // Medium=4
  const got = ids(r);
  assert.ok(got.includes("spill-resize-or-shrink"), got.join(","));
  assert.ok(got.includes("queueing"), got.join(","));
  const spill = r.recommendations.find((x) => x.id === "spill-resize-or-shrink");
  assert.strictEqual(spill.severity, "critical"); // remote spill
  assert.match(spill.action, /Medium 4 → Large 8 credits\/hr/);
});

test("oversized warehouse: 60s billing floor + resize-down math", () => {
  const r = analyzeQuery("scanned 5 GB, 2M rows, took 20 seconds on Large, partitions 40 of 4000");
  assert.strictEqual(r.derived.billedSec, 60);
  assert.ok(near(r.derived.creditsPerRun, 8 * 60 / 3600));
  assert.ok(r.assumptions.some((a) => /60-second minimum/.test(a)));
  assert.ok(ids(r).includes("resize-down"), ids(r).join(","));
  assert.ok(!ids(r).includes("clustering-key")); // 1% partitions scanned = pruning fine
});

test("join explosion: output rows exceed scanned rows", () => {
  const r = analyzeQuery(
    "SELECT * FROM orders o JOIN items i ON o.order_id = i.order_id " +
    "JOIN promos p ON o.order_id = p.order_id WHERE o.order_date >= '2026-01-01' " +
    "— scanned 10M rows, output 40M rows, took 6 minutes on Medium");
  assert.strictEqual(r.metrics.joinCount, 2);
  assert.ok(near(r.derived.joinAmplification, 4));
  const j = r.recommendations.find((x) => x.id === "join-explosion");
  assert.ok(j, ids(r).join(","));
  assert.match(j.action, /order_id/);
  assert.ok(ids(r).includes("select-star"));
});

test("healthy cache + object input + explicit credit price", () => {
  const r = analyzeQuery({
    warehouseSize: "Small", runtimeSec: 120, bytesScanned: 50e9,
    rowsScanned: 20e6, runsPerDay: 48, cacheHitPct: 90, creditPriceUsd: 2.5
  });
  assert.strictEqual(r.format, "object");
  assert.ok(near(r.derived.creditsPerRun, 2 * 120 / 3600));
  assert.ok(near(r.derived.costPerMonthUsd, 2 * 120 / 3600 * 2.5 * 48 * 30));
  assert.ok(ids(r).includes("cache-healthy"), ids(r).join(","));
  assert.ok(!r.assumptions.some((a) => /Credit price assumed/.test(a)));
});

test("warehouse table is the stated Gen1 ladder", () => {
  assert.deepStrictEqual(WAREHOUSES.map((w) => w.creditsPerHour),
    [1, 2, 4, 8, 16, 32, 64, 128, 256, 512]);
  assert.strictEqual(warehouseByName("2x-large").creditsPerHour, 32);
  assert.strictEqual(warehouseByName("XS").name, "X-Small");
  assert.strictEqual(warehouseByName("Huge"), null);
});

test("garbage and contradictions fail loudly", () => {
  assert.throws(() => analyzeQuery(""), /input is empty/);
  assert.throws(() => analyzeQuery("the query is slow please help"), /no measurable stats/);
  assert.throws(() => analyzeQuery("partitions 5000 of 4000, took 5 minutes on Large"),
    /exceeds partitions total/);
  assert.throws(() => analyzeQuery("warehouse size: Huge, scanned 10 GB, took 5 minutes"),
    /unknown warehouse size 'huge'/);
  assert.throws(() => analyzeQuery({ runtimeSec: -5, bytesScanned: 1e9 }), /negative/);
  assert.throws(() => analyzeQuery({ warehouseSize: "Enormous", runtimeSec: 60 }), /unknown warehouse/);
  assert.throws(() => analyzeQuery(42), /must be EXPLAIN/);
  assert.throws(() => parseMetrics("hello world"), /no measurable stats/);
});

test("unknowns are named, never invented; report renders", () => {
  const r = analyzeQuery("scanned 800 GB, took 25 minutes");
  assert.ok(r.unknowns.some((u) => /warehouse size/.test(u)));
  assert.strictEqual(r.derived.creditsPerRun, undefined);
  const report = formatReport(analyzeQuery(
    "scanned 2.3 TB, 900M rows, took 14 minutes on X-Large, partitions 3800 of 4000, " +
    "filters on order_date and region, runs 24 times a day"));
  assert.match(report, /pruning ratio 5\.0%/);
  assert.match(report, /Credits\/run ≈ 3\.73/);
  assert.match(report, /Assumptions:/);
});
