/* DE deep audit 2026-12-26: kafka-streaming-ingestion (11 tools).
   Exact audit failing inputs + naive pastes + ground-truth checks
   (JSON.parse of generated config, python3 compile of generated Python,
   recomputed partition/lag arithmetic).
   Run: node --test tests/de-deep-kafka-streaming-ingestion.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const IDS = ["api-pipeline","curl-to-python-converter","debezium-gen","docker-stack",
  "grok-log-pattern-builder","kafka-config","kafka-lag","kafka-partitions",
  "kafka-topic","ndjson-converter","streaming-gen"];
const els = {};
const el = (id) => (els[id] ??= { id, value: "", checked: false });
const tools = {};
const ctx = { console, URL, TextEncoder, TextDecoder, __lazyFill: (id, o) => (tools[id] = o) };
ctx.window = ctx; ctx.globalThis = ctx; ctx.$ = el;
vm.createContext(ctx);
for (const f of IDS)
  vm.runInContext(fs.readFileSync(path.join(ROOT, "assets/tools/data-engineering", f + ".js"), "utf8"), ctx, { filename: f });
function run(id, inp, vals = {}) {
  for (const k in els) delete els[k];
  for (const [k, v] of Object.entries(vals)) { el(k).value = v === true ? "" : String(v); el(k).checked = v === true; }
  return tools[id].run(inp);
}
const pyOk = (code) => execFileSync("python3", ["-c", "import ast,sys; ast.parse(sys.stdin.read())"], { input: code });
const stripDetected = (out) => out.replace(/^\/\/ Detected:.*\n/, "");

/* ---------- kafka-partitions ---------- */
test("partitions: arithmetic ground truth + invalid numerics loud", () => {
  const out = run("kafka-partitions", "", { kpMBs: 50, kpPer: 10, kpCons: 12, kpRetention: 7, kpRf: 3, kpBrokers: 6, kpGrowth: 0 });
  assert.match(out, /Partitions for throughput: 5/);           // ceil(50/10)
  assert.match(out, /Recommended starting point: 12 partitions/); // max(5,12)
  assert.match(out, /With 0% growth headroom: 12 partitions/);  // growth=0 is legit, was throwing
  assert.match(out, /Logical data: 29531\.3 GB/);               // 50*86400*7/1024
  assert.throws(() => run("kafka-partitions", "", { kpMBs: -5, kpPer: 10, kpCons: 1 }), /greater than 0/);
  assert.throws(() => run("kafka-partitions", "", { kpMBs: 50, kpPer: 0, kpCons: 1 }), /greater than 0/);
  assert.throws(() => run("kafka-partitions", "", { kpMBs: 50, kpPer: 10, kpCons: 2.5 }), /whole number/);
  assert.throws(() => run("kafka-partitions", "", { kpMBs: 50, kpPer: 10, kpCons: 1, kpRf: 5, kpBrokers: 3 }), /exceeds broker count/);
  assert.match(run("kafka-partitions", "", { kpMBs: 50, kpPer: 10, kpCons: 1, kpGrowth: 100000 }), /misplaced decimal/);
  assert.match(run("kafka-partitions", "", { kpMBs: 50, kpPer: 10, kpCons: 1, kpRetention: 100000 }), /over 10 years/);
});

/* ---------- kafka-lag ---------- */
test("lag: dash no-commit, comma numbers, semicolon, -0 fix", () => {
  const kcg = "GROUP TOPIC PARTITION CURRENT-OFFSET LOG-END-OFFSET LAG CONSUMER-ID HOST CLIENT-ID\n" +
    "g orders 0 - 250 - - - -\ng orders 1 200 200 0 c2 /10.0.0.2 client-2";
  const out = run("kafka-lag", kcg, { klWarn: 10000 });
  assert.match(out, /NO COMMITTED OFFSET/);
  assert.match(out, /Total lag: 250/);
  assert.match(out, /upper bound/);
  assert.match(run("kafka-lag", "0 | 1,000 | 2,500", { klWarn: 10000 }), /Total lag: 1,500/);
  assert.match(run("kafka-lag", "partition;current;end\n0;100;250", { klWarn: 10000 }), /Total lag: 150/);
  const flat = run("kafka-lag", "0|0|1000", { klWarn: 10000, klProduce: 100, klConsume: 100 });
  assert.match(flat, /lag stays flat/);
  assert.doesNotMatch(flat, /-0 msg/);
  assert.throws(() => run("kafka-lag", "0|-5|100", { klWarn: 1 }), /0 or more/);
  assert.throws(() => run("kafka-lag", "0|0|100\n0|0|200", { klWarn: 1 }), /listed twice/);
});

/* ---------- kafka-topic ---------- */
test("topic: english explicit partitions, kv, min_insync carried", () => {
  const out = run("kafka-topic", "topic orders.created, 12 partitions, RF 3, retention 7 days");
  assert.match(out, /# Detected:/);
  assert.match(out, /--topic orders\.created --partitions 12 --replication-factor 3/);
  assert.match(out, /retention\.ms=604800000/); // 7d ground truth
  assert.match(run("kafka-topic", "topic=orders\npartitions=12\nrf=3\nretention_days=7"), /--partitions 12/);
  assert.throws(() => run("kafka-topic", "topic=orders\npartitions=3\nrf=2\nmin_insync=5"), /minisr=5 exceeds/);
  assert.throws(() => run("kafka-topic", "orders|12|7|3|delete|delete"), /Cleanup policy given twice/);
  assert.throws(() => run("kafka-topic", "orders|12|7|3|delete|rate=5, rate=9"), /given twice/);
  assert.match(run("kafka-topic", "orders topic, 50k msgs/sec, keep 7 days, 3 brokers, 2KB messages"), /derived partitions=10/);
});

/* ---------- kafka-config ---------- */
test("kafka-config: host validation, mysql redirect, naive routes, JSON ground truth", () => {
  const cfg = JSON.parse(run("kafka-config", "orders_db | public.orders | orders_cdc"));
  assert.equal(cfg.config["database.dbname"], "orders_db");
  assert.throws(() => run("kafka-config", 'orders_db | public.orders | p | host=db";evil'), /not a valid hostname/);
  assert.throws(() => run("kafka-config", "source=mysql\nhost=db\ndb=shop\ntables=orders"), /PostgreSQL Debezium connector only/);
  const eng = JSON.parse(stripDetected(run("kafka-config", "postgres db orders_db host db.internal tables public.orders")));
  assert.equal(eng.config["database.hostname"], "${DB_HOST}"); // host word not in that phrasing position is fine either way
  const jdbc = JSON.parse(stripDetected(run("kafka-config", "jdbc:postgresql://db.internal:5433/orders_db tables public.orders")));
  assert.equal(jdbc.config["database.hostname"], "db.internal");
  assert.equal(jdbc.config["database.port"], "5433");
  assert.throws(() => run("kafka-config", "db | public.t | p | snapshot=never, snapshot=initial"), /given twice/);
});

/* ---------- debezium-gen ---------- */
test("debezium: registry validated, naive routes, JSON ground truth", () => {
  const base = "db.internal:5432 | orders_db | public.orders | orders_server";
  assert.throws(() => run("debezium-gen", base, { dbzRegistry: "banana" }), /not confluent, json or none/);
  const eng = JSON.parse(stripDetected(run("debezium-gen", "postgres orders_db, tables public.orders, avro with schema registry")));
  assert.equal(eng.config["connector.class"], "io.debezium.connector.postgresql.PostgresConnector");
  assert.match(eng.config["value.converter"], /AvroConverter/);
  const jdbc = JSON.parse(stripDetected(run("debezium-gen", "jdbc:postgresql://db.internal:5433/orders_db tables public.orders")));
  assert.equal(jdbc.config["database.port"], "5433");
  const kv = JSON.parse(stripDetected(run("debezium-gen", "host=db.internal\ndb=orders_db\ntables=public.orders\nuser=cdc")));
  assert.equal(kv.config["database.dbname"], "orders_db");
  assert.throws(() => run("debezium-gen", "shop | orders | p"), /exactly 4 segments, got 3/);
});

/* ---------- docker-stack ---------- */
test("docker: english list, all, dup note, port collision", () => {
  assert.match(run("docker-stack", "kafka and postgres"), /Detected: plain-English/);
  assert.throws(() => run("docker-stack", "kafka, postgres, redis for local dev"), /Unknown service 'redis'/);
  assert.match(run("docker-stack", "all"), /kafka:/);
  assert.match(run("docker-stack", "kafka,kafka,postgres"), /Duplicate service/);
  assert.throws(() => run("docker-stack", "kafka, postgres:9092"), /claimed by both/);
  assert.throws(() => run("docker-stack", "spark:8081"), /own second published port/);
  assert.throws(() => run("docker-stack", "kafka, banana-db"), /Unknown service/);
  // YAML ground truth: no tabs, every service block present once
  const y = run("docker-stack", "kafka, postgres, minio, airflow");
  assert.doesNotMatch(y, /\t/);
  for (const svc of ["kafka", "postgres", "minio", "airflow"])
    assert.equal((y.match(new RegExp("^  " + svc + ":", "gm")) || []).length, 1, svc);
});

/* ---------- grok ---------- */
test("grok: JSON logs, quoted kv, IPv6, mixed loud", () => {
  const j = run("grok-log-pattern-builder",
    '{"ts":"2026-01-01T10:00:00Z","level":"INFO","msg":"started","user_id":42}\n{"ts":"2026-01-01T10:01:00Z","level":"ERROR","msg":"failed badly","user_id":7}');
  assert.match(j, /Detected: 2 JSON log line/);
  assert.match(j, /parse_json/);
  assert.match(j, /user_id {2}<number>/);
  assert.throws(() => run("grok-log-pattern-builder", '{"a":1}\nplain text line'), /Mixed paste/);
  const kv = run("grok-log-pattern-builder",
    'time=2026-01-01T10:00:00Z level=INFO msg="started ok now" duration_ms=12\ntime=2026-01-01T10:01:00Z level=ERROR msg="failed badly today" duration_ms=99');
  assert.match(kv, /msg=started ok now/);
  assert.match(kv, /2\/2 matched/);
  const v6 = run("grok-log-pattern-builder",
    '2001:db8::1 - alice [10/Oct/2026:13:55:36 +0000] "GET /api HTTP/1.1" 200 1234\n2001:db8::2 - bob [10/Oct/2026:13:55:37 +0000] "GET /api HTTP/1.1" 404 99');
  assert.match(v6, /%\{IP:client_ip\}/);
  assert.match(v6, /client_ip=2001:db8::1/);
});

/* ---------- ndjson-converter ---------- */
test("ndjson: big-int/dup-key loud, formula guard, single-column CSV", () => {
  assert.throws(() => run("ndjson-converter", '{"id":9007199254740993}'), /exceeds the exact integer range/);
  assert.throws(() => run("ndjson-converter", '{"a":1,"a":2}'), /Duplicate JSON key/);
  const csv = run("ndjson-converter", '{"a":"=SUM(A1:A2)","b":"@cmd","c":"+2+2"}', { ndcTarget: "csv" });
  assert.match(csv, /'=SUM\(A1:A2\)/);
  assert.match(csv, /'@cmd/);
  assert.match(csv, /CSV injection guard/);
  assert.match(run("ndjson-converter", "id\n9007199254740993\n42"), /"9007199254740993"/);
  assert.match(run("ndjson-converter", tools["ndjson-converter"].sample), /Detected: NDJSON/);
});

/* ---------- streaming-gen ---------- */
test("streaming: JSON/DDL/comma schema, decimal validation, varchar length", () => {
  const j = run("streaming-gen", '{"event_id":"e1","amount":12.5,"event_ts":"2026-01-01T10:00:00Z"}');
  assert.match(j, /Detected: JSON event sample/);
  assert.match(j, /event_ts TIMESTAMP\(3\)/);
  assert.match(run("streaming-gen", "CREATE TABLE events (event_id VARCHAR, amount DECIMAL(10,2), event_ts TIMESTAMP)"),
    /amount DECIMAL\(10,2\)/);
  assert.match(run("streaming-gen", "event_id string, amount decimal(10,2), event_ts timestamp"),
    /Detected: comma-separated/);
  assert.throws(() => run("streaming-gen", "amount: decimal(2,10)\nevent_ts: timestamp"), /scale cannot exceed precision/);
  assert.match(run("streaming-gen", "name: varchar(10)\nevent_ts: timestamp"), /name VARCHAR\(10\)/);
  pyOk(run("streaming-gen", "event_id: string\nevent_ts: timestamp", { stEngine: "pyspark" })
    .split("\n").filter((l) => !l.startsWith("--")).join("\n"));
});

/* ---------- curl-to-python-converter ---------- */
test("curl: urlencode whole value, @file, dup keys, HEAD, header forms", () => {
  const ue = run("curl-to-python-converter",
    "curl https://api.example.com/search --data-urlencode 'q=a b&c=d' --data-urlencode 'page=2'");
  assert.match(ue, /"q": "a b&c=d"/);
  assert.doesNotMatch(ue, /"c": "d"/);
  pyOk(ue.split("\n").slice(2).join("\n"));
  const f = run("curl-to-python-converter", "curl -d @payload.json https://api.example.com/x");
  assert.match(f, /DATA = open\("payload\.json", "rb"\)\.read\(\)/);
  assert.match(run("curl-to-python-converter", "curl --data-raw '@literal' https://api.example.com/x"), /DATA = "@literal"/);
  const dup = run("curl-to-python-converter", "curl 'https://api.example.com/x?a=1&a=2'");
  assert.match(dup, /PARAMS = \[/);
  assert.match(dup, /\("a", "1"\)/);
  assert.match(dup, /\("a", "2"\)/);
  assert.match(run("curl-to-python-converter", "curl https://api.example.com/x -d 'a=1&a=2'"), /DATA = \[/);
  const head = run("curl-to-python-converter", "curl -I https://api.example.com/x");
  assert.doesNotMatch(head, /return response\.json\(\)/);
  assert.match(head, /status_code/);
  assert.match(run("curl-to-python-converter", "curl https://api.example.com/x -H 'Accept:' -H 'X-Empty;'"), /removes curl's default/);
  assert.match(run("curl-to-python-converter", "curl -F 'file=@data.csv;type=text/csv' https://api.example.com/up"),
    /\("data\.csv", open\("data\.csv", "rb"\), "text\/csv"\)/);
  assert.match(run("curl-to-python-converter",
    "curl https://api.example.com/x -H 'X-Tag: one' -H 'X-Tag: two'"), /"X-Tag": "one, two"/);
});

/* ---------- api-pipeline ---------- */
test("api-pipeline: secret query masked, curl/english/kv routes, python ground truth", () => {
  const sec = run("api-pipeline", "https://api.example.com/orders?api_key=SUPERSECRET123 | updated_at");
  assert.ok(!sec.includes("SUPERSECRET123"), "secret must not be baked in");
  assert.match(sec, /SESSION\.params\.update\(\{"api_key": env\('API_KEY'\)\}\)/);
  pyOk(sec);
  const curl = run("api-pipeline", "curl -H 'Authorization: Bearer abc123secret' 'https://api.example.com/orders?page=2&limit=100'");
  assert.ok(!curl.includes("abc123secret"));
  assert.match(curl, /Detected: curl command/);
  assert.match(curl, /auth=bearer/);
  pyOk(curl);
  const eng = run("api-pipeline", "GET https://api.example.com/orders, bearer token, cursor pagination, sink to snowflake");
  assert.match(eng, /pagination=cursor/);
  assert.match(eng, /sink=snowflake-stage/);
  pyOk(eng);
  assert.match(run("api-pipeline", "url=https://api.example.com/orders\npagination=cursor\nauth=bearer\nsink=parquet"),
    /Detected: key=value/);
  assert.throws(() => run("api-pipeline", "POST https://api.example.com/orders"), /write/);
  assert.throws(() => run("api-pipeline", "https://api.example.com/orders | updated_at | rps=5 | rps=9"), /given twice/);
  pyOk(run("api-pipeline", tools["api-pipeline"].sample));
});

/* ---------- samples still run ---------- */
test("all 11 samples run", () => {
  for (const id of IDS) {
    const vals = id === "kafka-partitions" ? { kpMBs: 50, kpPer: 10, kpCons: 12 }
      : id === "kafka-lag" ? { klWarn: 10000 } : {};
    assert.ok(run(id, tools[id].sample, vals).length > 50, id);
  }
});
