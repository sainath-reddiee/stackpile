/* Deep audit 2026-12-26: orchestration-airflow group (12 tools).
   Regression tests for every defect found executing the audit matrix:
   cron DOM/DOW-OR, Feb 29, DST gap/fold, URI encoding, naive pastes. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { execFileSync } from "node:child_process";

function load(id) {
  const tools = {}, els = {};
  const el = (eid) => (els[eid] ??= { id: eid, value: "", checked: false });
  const ctx = { console, __lazyFill: (i, o) => (tools[i] = o), $: el };
  ctx.window = ctx; ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(`assets/tools/data-engineering/${id}.js`, "utf8"), ctx);
  const tool = tools[id];
  // seed extras defaults (select first/selected option, input value)
  const html = String(tool.extras || "");
  for (const m of html.matchAll(/<input\b[^>]*\bid="([^"]+)"[^>]*>/g)) {
    const v = m[0].match(/\bvalue="([^"]*)"/); if (v) el(m[1]).value = v[1];
  }
  for (const m of html.matchAll(/<select\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)) {
    const opts = [...m[2].matchAll(/<option\b[^>]*\bvalue="([^"]*)"([^>]*)>/g)];
    const sel = opts.find((o) => /\bselected\b/.test(o[2])) || opts[0];
    if (sel) el(m[1]).value = sel[1];
  }
  return { tool, el };
}
function run(id, inp, extras = {}) {
  const { tool, el } = load(id);
  for (const [k, v] of Object.entries(extras)) el(k).value = String(v);
  return tool.run(inp ?? tool.sample ?? "");
}
function pyParses(code, label) {
  execFileSync("python3", ["-c",
    "import ast,sys; ast.parse(sys.stdin.read())"], { input: code });
  assert.ok(true, label);
}

/* ---------- airflow-connection-uri-builder ---------- */
test("connection: native sample unchanged", () => {
  assert.match(run("airflow-connection-uri-builder"),
    /postgres:\/\/etl_user:\*\*\*\*@db\.example\.com:5432\/analytics/);
});
test("connection: schema/login special chars percent-encoded, no shell break", () => {
  const out = run("airflow-connection-uri-builder",
    "postgres | db.example.com | 5432 | u'quote | pw | sch'ema/x?y#z");
  assert.match(out, /u%27quote:\*\*\*\*@db\.example\.com:5432\/sch%27ema%2Fx%3Fy%23z/);
  assert.ok(!out.includes("sch'ema"), "raw quote must not reach shell string");
});
test("connection: encoded URI round-trips, password masked", () => {
  const out = run("airflow-connection-uri-builder",
    "postgres://etl%40corp:p%40ss@db.example.com:5432/my%20schema?sslmode=require&x=a%20b");
  assert.match(out, /etl%40corp:\*\*\*\*@db\.example\.com:5432\/my%20schema\?sslmode=require&x=a%20b/);
  assert.ok(!out.includes("p%40ss"));
});
test("connection: malformed URI loud, no English fallback dropping fields", () => {
  assert.throws(() => run("airflow-connection-uri-builder",
    "postgres://u:p@db.example.com/my schema"), /does not parse/);
});
test("connection: IPv6 URI and host validation", () => {
  assert.match(run("airflow-connection-uri-builder", "postgres://u:p@[::1]:5432/db"), /@\[::1\]:5432\/db/);
  assert.throws(() => run("airflow-connection-uri-builder",
    "postgres | bad_host!.com | 5432 | u | pw | db"), /not a valid hostname/);
  assert.throws(() => run("airflow-connection-uri-builder",
    "postgres | 999.1.1.1 | 5432 | u | pw | db"), /IPv4/);
});

/* ---------- airflow-data-interval-calculator ---------- */
test("interval: @daily boundary is local midnight in tz", () => {
  const out = run("airflow-data-interval-calculator");
  assert.match(out, /logical_date \(data_interval_start\): 2026-01-01 00:00 Asia\/Kolkata/);
  assert.match(out, /Catchup runs.*: 7/);
});
test("interval: @monthly is a calendar month, not 720h", () => {
  const out = run("airflow-data-interval-calculator", "@monthly | 2026-01-15 | UTC | 2026-04-15");
  assert.match(out, /data_interval_end: 2026-02-15/);
  assert.match(out, /744 absolute hours/);
});
test("interval: @daily over DST is 23h spring / 25h fall", () => {
  assert.match(run("airflow-data-interval-calculator",
    "@daily | 2026-03-08 | America/New_York"), /23 absolute hours/);
  assert.match(run("airflow-data-interval-calculator",
    "@daily | 2026-11-01 | America/New_York"), /25 absolute hours/);
});
test("interval: every-N is absolute timedelta; English hyphen tz", () => {
  assert.match(run("airflow-data-interval-calculator",
    "every 6 hours | 2026-03-08T00:00 | America/New_York"), /2026-03-08 07:00/);
  assert.match(run("airflow-data-interval-calculator",
    "daily DAG starting 2026-01-01 in America/Port-au-Prince until 2026-01-08"),
    /America\/Port-au-Prince/);
  assert.throws(() => run("airflow-data-interval-calculator",
    "0 2 * * 1-5 | 2026-01-01 | UTC"), /Cron → Airflow/);
});

/* ---------- airflow-retry-timeout ---------- */
test("retry: sample worst case recomputed", () => {
  const out = run("airflow-retry-timeout");
  assert.match(out, /Retry waits: 5\.0m, 10\.0m, 20\.0m/);
  assert.match(out, /Worst-case total: 1\.38h/);
});
test("retry: garbage/negative/unknown/duplicate loud", () => {
  for (const bad of ["retries=3, timeout=-5m", "retries=3, runtime=abc",
    "retries=3, retrys=9", "retries=3, retries=2", "retries=3, max_delay=abc"])
    assert.throws(() => run("airflow-retry-timeout", bad), /.+/, bad);
});
test("retry: English delay-before-noun, exponential, hourly", () => {
  const out = run("airflow-retry-timeout",
    "3 retries with exponential backoff, 5m delay, 30m timeout, runs 12m, hourly schedule");
  assert.match(out, /Detected: plain-English/);
  assert.match(out, /Retry waits: 5\.0m, 10\.0m, 20\.0m/);
});
test("retry: runtime>timeout capped; custom backoff labelled inexpressible", () => {
  const out = run("airflow-retry-timeout",
    "retries=3, delay=5m, backoff=3, timeout=10m, runtime=12m");
  assert.match(out, /runtime exceeds execution_timeout/);
  assert.match(out, /backoff=3 is not expressible in Airflow/);
});

/* ---------- cron-airflow ---------- */
test("cron: WED/THU/JUL names legal, Quartz tokens still loud", () => {
  assert.match(run("cron-airflow", "0 0 * * WED | UTC | 2026-01-01T00:00"), /2026-01-07 Wed/);
  assert.match(run("cron-airflow", "0 0 1 JUL * | UTC | 2026-01-01T00:00"), /2026-07-01/);
  assert.throws(() => run("cron-airflow", "0 0 L * *"), /Quartz/);
  assert.throws(() => run("cron-airflow", "0 0 15W * *"), /Quartz/);
});
test("cron: DOM/DOW OR semantics ground truth", () => {
  const out = run("cron-airflow", "0 0 1 * MON | UTC | 2026-01-01T00:00");
  assert.match(out, /1\. 2026-01-05 Mon/);
  assert.match(out, /5\. 2026-02-01 Sun/); // 1st fires though Sunday
  assert.match(out, /OR SEMANTICS/);
});
test("cron: Feb 29 leap-only; DST gap skipped, fold once", () => {
  assert.match(run("cron-airflow", "0 0 29 2 * | UTC | 2025-01-01T00:00"), /2028-02-29/);
  const gap = run("cron-airflow", "30 2 * * * | America/New_York | 2026-03-07T00:00");
  assert.match(gap, /2026-03-09 Mon 02:30/);
  assert.ok(!/2\. 2026-03-08/.test(gap));
  const fold = run("cron-airflow", "30 1 * * * | America/New_York | 2026-10-31T00:00");
  assert.match(fold, /occurs twice/);
  assert.match(fold, /2\. 2026-11-01 Sun 01:30 GMT-4/);
});
test("cron: English + schedule= paste; :60 rejected; output parses as Python", () => {
  const out = run("cron-airflow", "every weekday at 2:30am | Asia/Kolkata | 2026-01-01T00:00");
  assert.match(out, /Detected: plain-English schedule.*30 2 \* \* 1-5/);
  pyParses(out, "cron output is valid Python");
  assert.match(run("cron-airflow", "schedule='30 2 * * 1-5' | UTC | 2026-01-01T00:00"),
    /Detected: schedule=/);
  assert.throws(() => run("cron-airflow", "@daily | UTC | 2026-01-01T00:00:60"),
    /not a real calendar/);
});

/* ---------- airflow-dag ---------- */
test("dag: cron 2/15, OR-rescued Feb 30 accepted; impossible/step>range loud", () => {
  for (const sched of ["2/15 * * * *", "0 0 30 2 MON"])
    pyParses(run("airflow-dag", `nightly | ${sched} | a >> b`), sched);
  assert.throws(() => run("airflow-dag", "nightly | 0 0 30 2 * | a >> b"), /can never fire/);
  assert.throws(() => run("airflow-dag", "nightly | 0 0 31 4,6 * | a >> b"), /can never fire/);
  assert.throws(() => run("airflow-dag", "nightly | */999 * * * * | a >> b"), /step 999 exceeds/);
});
test("dag: English description Detected; sample parses", () => {
  const out = run("airflow-dag",
    "daily DAG called nightly_orders with tasks extract, transform, load");
  assert.match(out, /# Detected: plain-English DAG description/);
  pyParses(out, "english dag");
  pyParses(run("airflow-dag"), "sample dag");
  pyParses(run("airflow-dag",
    "x_dag | @daily | [a:bash, b:sensor] >> c:map | style=taskflow | tz=Asia/Kolkata"),
    "taskflow dag");
});

/* ---------- airflow-validator ---------- */
const DAG_HEAD = "from airflow import DAG\nfrom airflow.operators.bash import BashOperator\nfrom datetime import datetime\n";
test("validator: legal cron not flagged; self-loop is a cycle", () => {
  const out = run("airflow-validator", DAG_HEAD +
    "with DAG('x', start_date=datetime(2026,1,1), schedule='2/15 * * * *', catchup=False) as dag:\n" +
    "    a=BashOperator(task_id='a',bash_command='echo')\n    a >> a");
  assert.match(out, /Dependency cycle: a → a/);
  assert.ok(!/Invalid cron/.test(out));
});
test("validator: multi-DAG missing start_date per DAG", () => {
  const out = run("airflow-validator",
    "from airflow import DAG\nwith DAG('x', schedule='@daily', catchup=False) as dag:\n    pass\n" +
    "with DAG('y', start_date=datetime(2026,1,1), schedule='@daily', catchup=False) as dag2:\n    pass");
  assert.match(out, /DAG "x" \(line 2\) has no start_date of its own/);
});
test("validator: Airflow 3 sla removal; multiline >>; unbalanced", () => {
  const src = DAG_HEAD.replace("datetime", "datetime, timedelta") +
    "with DAG('x', start_date=datetime(2026,1,1), schedule='@daily', catchup=False, default_args={'sla': timedelta(hours=2)}) as dag:\n" +
    "    a=BashOperator(task_id='a',bash_command='echo')\n    b=BashOperator(task_id='b',bash_command='echo')\n    a >>\n        b";
  assert.match(run("airflow-validator", src, { avVer: "3" }), /sla= was removed in Airflow 3/);
  assert.ok(!/never wired/.test(run("airflow-validator", src)), "multiline >> wired");
  assert.match(run("airflow-validator", "with DAG('x', schedule='@daily':\n    pass"),
    /Brackets are unbalanced/);
});

/* ---------- backfill-planner ---------- */
test("backfill: weekend-only skip_weekends loud, not TypeError", () => {
  assert.throws(() => run("backfill-planner",
    "2026-01-03 | 2026-01-04 | 1w | skip_weekends=true"), /no business days/);
});
test("backfill: unit conflict, duplicates, ambiguous basis loud", () => {
  assert.throws(() => run("backfill-planner", "2026-01-01 | 2026-01-31 | 7d | unit=month"), /conflict/);
  assert.throws(() => run("backfill-planner",
    "2026-01-01 | 2026-01-31 | 7 | parallelism=2 | parallelism=9"), /given twice/);
});
test("backfill: English month + CLI paste; chunks tile range exactly", () => {
  assert.match(run("backfill-planner", "backfill January 2026 in weekly chunks"),
    /Detected: 'January 2026' read as 2026-01-01 to 2026-01-31/);
  const out = run("backfill-planner", "2026-01-01 | 2026-03-31 | 7");
  const chunks = [...out.matchAll(/^Chunk \d+: (\d{4}-\d{2}-\d{2}) → (\d{4}-\d{2}-\d{2})/gm)];
  assert.equal(chunks.length, 13);
  assert.equal(chunks[0][1], "2026-01-01");
  assert.equal(chunks.at(-1)[2], "2026-03-31");
  for (let i = 1; i < chunks.length; i++) {
    const prevEnd = Date.parse(chunks[i - 1][2]), start = Date.parse(chunks[i][1]);
    assert.equal(start - prevEnd, 86400000, "no gap/overlap at chunk " + (i + 1));
  }
});

/* ---------- dag-dependency-visualiser ---------- */
test("dagvis: list stages, DAG python, dedupe, mermaid collision", () => {
  const out = run("dag-dependency-visualiser", "[extract_a, extract_b] >> transform >> [load, audit]");
  assert.match(out, /Tasks: 5, edges: 4/);
  assert.match(out, /extract_a --> transform/);
  const py = run("dag-dependency-visualiser",
    "extract = PythonOperator(task_id='extract_data')\nload = BashOperator(task_id='load_data')\nextract >> load");
  assert.match(py, /Detected: Airflow DAG Python/);
  assert.match(py, /extract_data --> load_data/);
  const col = run("dag-dependency-visualiser", "a-b -> c\na.b -> c\na -> b\na -> b");
  assert.match(col, /duplicate edge\(s\) removed/);
  assert.match(col, /a_b\["a-b"\]/);
  assert.match(col, /a_b_2\["a\.b"\]/);
  assert.throws(() => run("dag-dependency-visualiser", "a -> b | 10\nb | 5\nb -> c"),
    /Conflicting durations/);
});

/* ---------- freshness-sla ---------- */
test("freshness: daily cadence wall-clock across DST; +00 offset; English", () => {
  const out = run("freshness-sla",
    "2026-03-07T06:30:00 | 8 | tz=America/New_York | now=2026-03-07T12:00:00 | cadence=24");
  assert.match(out, /Next expected landing: 2026-03-08 06:30:00/);
  assert.match(run("freshness-sla", "2026-12-08T06:30:00+00 | 8 | now=2026-12-08T12:00:00"),
    /Age now:\s+5\.5/);
  assert.match(run("freshness-sla", "last landed 2026-12-08 06:30, SLA 8 hours"),
    /Detected: plain-English/);
});

/* ---------- kubernetes-pod-operator-calculator ---------- */
test("k8s: millicores, GB decimal conversion, strict keys/quota", () => {
  assert.match(run("kubernetes-pod-operator-calculator", "cpu=500m, memory=512Mi, parallel=10"),
    /request 500m CPU \/ 512Mi/);
  assert.match(run("kubernetes-pod-operator-calculator", "2 cpu, 4GB memory, 10 parallel pods"),
    /3\.73Gi/);
  assert.throws(() => run("kubernetes-pod-operator-calculator", "cpu=2, quota_cpu=abc"), /quota_cpu/);
  assert.throws(() => run("kubernetes-pod-operator-calculator", "cpu=2, bogus=1"), /Unknown key/);
});

/* ---------- pipeline-sla-freshness-deadline ---------- */
test("pipeline-sla: sla honoured, previous day labelled, English upstream", () => {
  const out = run("pipeline-sla-freshness-deadline",
    "deadline=01:00, runtime=3h, buffer=30m, sla=2h");
  assert.match(out, /21:30 \(previous day\)/);
  assert.match(out, /BREACHES by construction/);
  assert.match(run("pipeline-sla-freshness-deadline",
    "data ready by 7am, pipeline takes 45m, buffer 15m, upstream delay 20m"),
    /Upstream must be ready by: 05:40/);
  assert.throws(() => run("pipeline-sla-freshness-deadline",
    "deadline=07:00, runtime=45m, bogus=9"), /Unknown key/);
});

/* ---------- precommit-data ---------- */
test("precommit: English, YAML paste, dialect conflict; output is valid YAML", () => {
  assert.match(run("precommit-data", "sqlfluff and dbt and yaml"), /Detected: plain-English/);
  const y = run("precommit-data",
    "repos:\n  - repo: https://github.com/sqlfluff/sqlfluff\n    hooks:\n      - id: sqlfluff-lint\n        args: [--dialect, postgres]\n  - repo: https://github.com/pre-commit/pre-commit-hooks\n    hooks:\n      - id: check-yaml");
  assert.match(y, /Detected: existing pre-commit config/);
  assert.match(y, /--dialect, postgres/);
  assert.throws(() => run("precommit-data", "sqlfluff:postgres:mysql"), /Two sqlfluff dialects/);
  const out = run("precommit-data", "sqlfluff:postgres, dbt, yaml, python | ci=github".replace(" | ", ", "));
  try {
    const parsed = execFileSync("python3", ["-c",
      "import yaml,sys,json; d=yaml.safe_load(sys.stdin.read().split('# ---')[0]); print(json.dumps([r['repo'] for r in d['repos']]))"],
      { input: out, encoding: "utf8" });
    assert.match(parsed, /sqlfluff/);
  } catch (e) {
    if (!/No module named 'yaml'/.test(String(e.stderr || e))) throw e;
  }
});

/* ---------- naive pastes: first-try count ---------- */
test("naive pastes: cold artifacts succeed first try", () => {
  const naive = [
    ["airflow-connection-uri-builder", "postgres on db.example.com port 5432 user etl_user schema analytics"],
    ["airflow-data-interval-calculator", "daily DAG starting 2026-01-01 in Asia/Kolkata until 2026-01-08"],
    ["airflow-retry-timeout", "3 retries, 5m delay, 30m timeout, runs 12m"],
    ["cron-airflow", "every weekday at 2:30am"],
    ["airflow-dag", "daily DAG called nightly_orders with tasks extract, transform, load"],
    ["backfill-planner", "backfill January 2026 in weekly chunks"],
    ["dag-dependency-visualiser", "[a, b] >> c >> d"],
    ["freshness-sla", "last landed 2026-12-08 06:30, SLA 8 hours"],
    ["kubernetes-pod-operator-calculator", "2 cpu, 4GB memory, 10 parallel pods"],
    ["pipeline-sla-freshness-deadline", "data ready by 7am, pipeline takes 45m, buffer 15m"],
    ["precommit-data", "sqlfluff and dbt and yaml"],
    ["airflow-validator", DAG_HEAD +
      "with DAG('x', start_date=datetime(2026,1,1), schedule='@daily', catchup=False) as dag:\n    a=BashOperator(task_id='a',bash_command='echo')"],
  ];
  let ok = 0;
  for (const [id, inp] of naive) { run(id, inp); ok++; }
  assert.equal(ok, naive.length, `${ok}/${naive.length} naive pastes`);
});
