/* DE accelerator wave 1: Kafka/streaming — scenario-executed.
   Run: node --test tests/de-acc-kafka.test.mjs */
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
for (const f of ["kafka-lag","debezium-gen","streaming-gen","kafka-config","kafka-topic","kafka-partitions"])
  vm.runInContext(fs.readFileSync(path.join(ROOT, "assets/tools/data-engineering", f + ".js"), "utf8"), ctx, { filename: f });
function run(id, inp, vals = {}) {
  for (const k in els) delete els[k];
  for (const [k, v] of Object.entries(vals)) { el(k).value = String(v); el(k).checked = v === true; }
  return tools[id].run(inp);
}
const pyOk = (code) => execFileSync("python3", ["-c", "import sys; compile(sys.stdin.read(),'x','exec')"], { input: code });

/* ---------- kafka-lag ---------- */
test("lag: sample + skew + catch-up math exact", () => {
  const out = run("kafka-lag", tools["kafka-lag"].sample, { klWarn: 10000, klProduce: 1000, klConsume: 2000, klTarget: 10 });
  // lags 0, 8548, 15774, 39 -> total 24361; net drain 1000/s -> 24.4s; need 24361/600+1000=1041
  assert.match(out, /Total lag: 24,361/);
  assert.match(out, /median 4,294/);
  assert.match(out, /time to catch up: 25 s/);
  assert.match(out, /consume rate must be >= 1,041 msg\/s/);
  assert.match(out, /OVER THRESHOLD/);
});
test("lag: CSV header, consumer-groups output, JSON, multi-topic", () => {
  assert.match(run("kafka-lag", "partition,current,end\n0,100,250\n1,0,50"), /Total lag: 200/);
  const kcg = "GROUP TOPIC PARTITION CURRENT-OFFSET LOG-END-OFFSET LAG CONSUMER-ID HOST CLIENT-ID\ng1 orders 0 100 250 150 c1 /1.2.3.4 client\ng1 orders 1 0 50 50 - - -";
  assert.match(run("kafka-lag", kcg), /Total lag: 200.*1 topic/);
  assert.match(run("kafka-lag", '[{"topic":"a","partition":0,"current":0,"end":10},{"topic":"b","partition":0,"currentOffset":5,"logEndOffset":25}]'), /Total lag: 30.*2 topic/);
  assert.match(run("kafka-lag", "orders | 0 | 0 | 100\npayments | 0 | 0 | 5"), /Total lag: 105/);
});
test("lag: never-catches-up + hot partition skew", () => {
  const out = run("kafka-lag", "0|0|100000\n1|0|100\n2|0|100\n3|0|100", { klProduce: 5000, klConsume: 4000 });
  assert.match(out, /NEVER catches up/);
  assert.match(out, /lag grows at 1,000 msg\/s/);
  assert.match(out, /Skew: coefficient of variation .*HIGH/);
  assert.match(out, /Hot partitions.*0 \(100,000\)/);
});
test("lag: garbage loud (dup, fractional, negative partition, bad threshold, >2^53)", () => {
  assert.throws(() => run("kafka-lag", "0|0|10\n0|0|20"), /listed twice/);
  assert.throws(() => run("kafka-lag", "0|100.5|200"), /whole number/);
  assert.throws(() => run("kafka-lag", "-1|0|50"), /Partition must be 0 or more/);
  assert.throws(() => run("kafka-lag", "0|0|5000", { klWarn: "abc" }), /refusing to silently default/);
  assert.throws(() => run("kafka-lag", "0|9007199254740993|9007199254741093"), /2\^53/);
  assert.throws(() => run("kafka-lag", "hello world"), /Cannot parse/);
});

/* ---------- debezium-gen ---------- */
test("dbz: postgres sample + outbox in include list + SMT", () => {
  const out = run("debezium-gen", tools["debezium-gen"].sample, { dbzSource: "postgres", dbzSnap: "initial", dbzRegistry: "confluent", dbzOutbox: true, dbzTomb: true, dbzHeart: true });
  assert.match(out, /"table\.include\.list": "public\.orders,public\.customers,public\.outbox"/);
  assert.match(out, /EventRouter/);
  assert.match(out, /heartbeat\.topics\.prefix/);
});
test("dbz: mysql schema history + derived server id; sqlserver; mongo", () => {
  const my = JSON.parse(run("debezium-gen", "h:3306 | shop | shop.orders, shop.customers | shop_cdc", { dbzSource: "mysql", dbzSnap: "initial", dbzRegistry: "json", dbzTomb: true }));
  assert.equal(my.config["schema.history.internal.kafka.topic"], "shop_cdc_schema_history");
  assert.equal(my.config["database.include.list"], "shop");
  assert.equal(my.config["value.converter"], "io.confluent.connect.json.JsonSchemaConverter");
  assert.ok(+my.config["database.server.id"] > 100000);
  const ss = JSON.parse(run("debezium-gen", "h:1433 | erp | dbo.orders | erp_cdc", { dbzSource: "sqlserver", dbzSnap: "schema_only", dbzRegistry: "none" }));
  assert.equal(ss.config["snapshot.mode"], "schema_only");
  assert.ok(ss.config["schema.history.internal.kafka.topic"]);
  const mg = JSON.parse(run("debezium-gen", "mongo1:27017 | shop | orders, customers | shop_cdc", { dbzSource: "mongo", dbzSnap: "initial", dbzRegistry: "none", dbzOutbox: false }));
  assert.equal(mg.config["connector.class"], "io.debezium.connector.mongodb.MongoDbConnector");
  assert.equal(mg.config["collection.include.list"], "shop.orders,shop.customers");
  assert.match(mg.config["mongodb.connection.string"], /replicaSet=rs0/);
});
test("dbz: garbage loud (empty, IPv6, bad port, wrong snapshot per source)", () => {
  assert.throws(() => run("debezium-gen", " | | | ", { dbzSource: "postgres" }), /Host is empty/);
  assert.throws(() => run("debezium-gen", "h:abc | db | public.t | srv", { dbzSource: "postgres" }), /Port must be/);
  const v6 = JSON.parse(run("debezium-gen", "[::1]:5432 | db | public.t | srv", { dbzSource: "postgres", dbzRegistry: "none" }));
  assert.equal(v6.config["database.hostname"], "::1");
  assert.throws(() => run("debezium-gen", "h:3306 | db | t | srv", { dbzSource: "mysql", dbzSnap: "schema_only" }), /not valid for mysql/);
  assert.throws(() => run("debezium-gen", "h | db | notatable | srv", { dbzSource: "postgres" }), /schema\.table/);
});

/* ---------- streaming-gen ---------- */
const schema = tools["streaming-gen"].sample;
test("stream: flink tumbling window + TTL + kafka sink", () => {
  const out = run("streaming-gen", schema, { stEngine: "flink", stTopic: "orders.events", stFormat: "json", stSink: "kafka", stWmCol: "event_ts", stWmDelay: "10 minutes", stWindow: "tumbling", stWindowSize: "5 minutes", stGroupKey: "customer_id", stTtl: "1 hour" });
  assert.match(out, /TUMBLE\(TABLE source_events, DESCRIPTOR\(event_ts\), INTERVAL '5 MINUTE'\)/);
  assert.match(out, /SUM\(total\) AS total_total/);
  assert.match(out, /table\.exec\.state\.ttl' = '3600 s'/);
  assert.match(out, /WATERMARK FOR event_ts AS event_ts - INTERVAL '10 MINUTE'/);
});
test("stream: flink hopping/session + interval join; pyspark session compiles; scala csv", () => {
  assert.match(run("streaming-gen", schema, { stEngine: "flink", stWindow: "hopping", stWindowSize: "10 minutes", stGroupKey: "customer_id" }), /HOP\(TABLE/);
  assert.match(run("streaming-gen", schema, { stEngine: "flink", stWindow: "session", stWindowSize: "30 minutes", stGroupKey: "customer_id" }), /SESSION\(TABLE/);
  assert.match(run("streaming-gen", schema, { stEngine: "flink", stGroupKey: "customer_id", stJoinTopic: "payments.events" }), /BETWEEN s\.event_ts - INTERVAL '10 MINUTE'/);
  const py = run("streaming-gen", schema, { stEngine: "pyspark", stFormat: "csv", stSink: "iceberg", stWindow: "session", stWindowSize: "15 minutes", stGroupKey: "customer_id" });
  assert.match(py, /from_csv/); assert.match(py, /session_window/); pyOk(py);
  const sc = run("streaming-gen", schema, { stEngine: "scala", stFormat: "csv", stWindow: "tumbling", stWindowSize: "5 minutes", stGroupKey: "customer_id" });
  assert.match(sc, /from_csv/); assert.match(sc, /DecimalType\(10,2\)/);
});
test("stream: kafka streams windowed count + grace + suppress", () => {
  const out = run("streaming-gen", schema, { stEngine: "kstreams", stSink: "kafka", stWindow: "tumbling", stWindowSize: "5 minutes", stGroupKey: "customer_id", stTtl: "2 hours" });
  assert.match(out, /EXACTLY_ONCE_V2/);
  assert.match(out, /TimeWindows\.ofSizeAndGrace\(Duration\.ofMinutes\(5\), Duration\.ofMinutes\(10\)\)/);
  assert.match(out, /withRetention\(Duration\.ofHours\(2\)\)/);
  assert.match(out, /untilWindowCloses/);
});
test("stream: garbage loud (injection topic, bad delay, missing wm, dup/unknown cols, window w/o key)", () => {
  assert.throws(() => run("streaming-gen", schema, { stTopic: "t'; DROP--" }), /invalid/);
  assert.throws(() => run("streaming-gen", schema, { stWmDelay: "whenever" }), /not a duration/);
  assert.throws(() => run("streaming-gen", schema, { stWmCol: "nope" }), /not in the schema/);
  assert.throws(() => run("streaming-gen", "id: string\nid: bigint\nevent_ts: timestamp"), /listed twice/);
  assert.throws(() => run("streaming-gen", "id: nonsense\nevent_ts: timestamp"), /not recognised/);
  assert.throws(() => run("streaming-gen", schema, { stWindow: "tumbling" }), /needs a group key/);
});

/* ---------- kafka-config / topic / partitions capacity ---------- */
test("config: avro converter + unwrap SMT + decimal default string", () => {
  const cfg = JSON.parse(run("kafka-config", "db | public.t | p | converter=avro, unwrap=true"));
  assert.equal(cfg.config["value.converter"], "io.confluent.connect.avro.AvroConverter");
  assert.equal(cfg.config["transforms.unwrap.type"], "io.debezium.transforms.ExtractNewRecordState");
  assert.equal(cfg.config["decimal.handling.mode"], "string");
  assert.throws(() => run("kafka-config", "db | public.t | p | unwrap=true, tombstones=true"), /pick one behaviour/);
  assert.throws(() => run("kafka-config", "db | public.t, public.t | p"), /listed twice/);
});
test("topic: capacity + durability + compaction math exact", () => {
  const out = run("kafka-topic", "orders.created | 12 | 7 | 3 | delete | brokers=6, rate=50");
  // 50 MB/s * 7d = 29.6 GB logical... 50*86400*7/1024 = 29531 MB? compute: 50*604800=30,240,000 MB /1024=29531 GB? no: MB->GB /1024 => 29531? assert via formula below
  const logical = (50 * 86400 * 7 / 1024).toFixed(1);
  assert.ok(out.includes("Logical " + logical + " GB"), out.slice(out.indexOf("# Capacity"), out.indexOf("# Capacity") + 300));
  assert.match(out, /Lose 1 broker\(s\): ISR 2 — writes continue/);
  assert.match(out, /Lose 2 broker\(s\): ISR 1 — writes BLOCK/);
  const comp = run("kafka-topic", "user.profile | 6 | -1 | 3 | compact | keys=1000000, valuesize=1024");
  assert.match(comp, /Compaction sizing: 1,000,000 keys × 1024 B.*0\.95 GB logical/);
  assert.throws(() => run("kafka-topic", "t | 6 | 7 | 10 | delete | brokers=6"), /exceeds broker count/);
  assert.throws(() => run("kafka-topic", "t | 6 | 7 | 3 | delete | minisr=4"), /could never succeed/);
});
test("partitions: retention/RF/broker capacity + growth headroom", () => {
  const out = run("kafka-partitions", "", { kpMBs: 50, kpPer: 10, kpCons: 12, kpRetention: 7, kpRf: 3, kpBrokers: 6, kpGrowth: 50 });
  assert.match(out, /Recommended starting point: 12 partitions/);
  assert.match(out, /With 50% growth headroom: 18 partitions/);
  assert.match(out, /replicas\/broker/);
  assert.match(out, /Durability: RF 3 \+ min\.insync\.replicas=2 \+ acks=all tolerates 1 broker loss/);
  assert.throws(() => run("kafka-partitions", "", { kpMBs: 50, kpPer: 10, kpCons: 12, kpRf: 5, kpBrokers: 3 }), /exceeds broker count/);
});
