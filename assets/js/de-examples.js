/*
 * de-examples.js — worked-example content for top DE accelerators.
 *
 * Data only: no rendering, no network. Each example carries the search
 * intent it targets, a realistic input a working data engineer would
 * paste, a summary of what the tool produces, the steps to reproduce
 * it, and FAQ pairs. Example inputs are executed against the real
 * tools in tests/de-examples.test.mjs, so an example that stops
 * working fails CI instead of silently rotting on the page.
 *
 * SEO integration note: render these inside the existing tool guide
 * section (server/prerendered HTML, not client-only injection) so
 * crawlers see the text without JS. Do not change tool titles or
 * descriptions to fit these examples — i18n depth hashes key off
 * them. Examples are English source content; localized pages should
 * keep the current localized guide until examples are translated
 * through the depth pipeline, never machine-swapped at runtime.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.DeExamples = api;
})(typeof window !== "undefined" ? window : null, function () {
  "use strict";

  var EXAMPLES = [
    {
      toolId: "dbt-model",
      queryIntent: "dbt model generator from table columns",
      title: "Generate a dbt staging model from an orders table",
      exampleInput: "orders: order_id, customer_id, total, placed_on",
      exampleOutputSummary:
        "A staging model SQL file with config block, source() reference, " +
        "renamed/typed columns in a CTE, and a final select — ready to " +
        "drop into models/staging/.",
      steps: [
        "Paste the table name and its columns, or paste the CREATE TABLE DDL / a raw SELECT instead — the format is detected automatically.",
        "Pick materialization and adapter in the extras if the defaults (view, generic) are not what you want.",
        "Copy the model SQL into models/staging/stg_orders.sql and declare the source in sources.yml.",
        "Run the dbt Tests Generator on the same columns to get the matching schema.yml."
      ],
      faq: [
        { q: "Can I paste CREATE TABLE DDL instead of a column list?",
          a: "Yes. DDL, a raw SELECT, and existing dbt model SQL are all detected and converted, with a Detected line stating any assumption made." },
        { q: "Does it invent columns I did not list?",
          a: "No. Only columns you supply appear; anything the tool cannot know is flagged as a TODO rather than guessed." }
      ]
    },
    {
      toolId: "soda-gen",
      queryIntent: "generate SodaCL checks from dbt schema.yml",
      title: "Convert dbt tests to SodaCL checks",
      exampleInput: [
        "version: 2",
        "models:",
        "  - name: orders",
        "    columns:",
        "      - name: order_id",
        "        tests: [unique, not_null]",
        "      - name: status",
        "        tests:",
        "          - accepted_values:",
        "              values: [pending, paid, shipped]"
      ].join("\n"),
      exampleOutputSummary:
        "SodaCL checks for orders: row_count, duplicate_count and " +
        "missing_count on order_id, and invalid_count on status with " +
        "the accepted values carried over 1:1 from the dbt tests.",
      steps: [
        "Paste your dbt schema.yml exactly as it sits in the repo — no reformatting.",
        "Check the Detected line: it names the format found and how tests were mapped.",
        "Copy the SodaCL into soda/checks.yml and run soda scan against your warehouse.",
        "Add freshness or row-count thresholds in the extras if you need SLA checks too."
      ],
      faq: [
        { q: "Which dbt tests map to Soda checks?",
          a: "unique, not_null, accepted_values and relationships map directly to duplicate_count, missing_count, invalid_count and reference checks." },
        { q: "Can I start from DDL or a CSV instead?",
          a: "Yes — CREATE TABLE DDL and CSV header+rows are detected too; primary keys and NOT NULL constraints become checks." }
      ]
    },
    {
      toolId: "scd2-merge",
      queryIntent: "SCD type 2 merge SQL generator",
      title: "SCD Type 2 load for a customer dimension",
      exampleInput: "dim_customer | customer_id | name, city, tier | src_customer",
      exampleOutputSummary:
        "Two-step SCD2 load SQL: expire changed current rows " +
        "(effective_to, is_current=false), then insert new versions, " +
        "with hash-based change detection and prechecks.",
      steps: [
        "Name the dimension, its business key, the tracked attributes, and the source table — or paste the dimension DDL and let the tool infer tracked columns.",
        "Choose your warehouse dialect so date/hash functions match.",
        "Review the Detected/assumptions line: bookkeeping columns (effective_from/to, is_current, row_hash) are excluded from tracking automatically.",
        "Run the prechecks first, then the expire and insert steps in one transaction."
      ],
      faq: [
        { q: "How are changes detected?",
          a: "By a hash of the tracked columns compared against the current row, so unchanged customers produce no new version." },
        { q: "What if my dimension already has effective dating columns?",
          a: "Paste the DDL: effective_from/to, is_current and timestamp columns are recognised as bookkeeping and excluded from the tracked set." }
      ]
    },
    {
      toolId: "snowflake-merge",
      queryIntent: "Snowflake MERGE statement generator upsert",
      title: "Upsert orders from staging into the target table",
      exampleInput: "orders | stg_orders | order_id | order_id, customer_id, total, placed_on",
      exampleOutputSummary:
        "A Snowflake MERGE with matched-update and not-matched-insert " +
        "clauses keyed on order_id, plus guards against duplicate keys " +
        "in staging.",
      steps: [
        "Give target, staging, merge key and column list — or paste the target CREATE TABLE DDL with a note like 'staging is stg_orders, merge on order_id'.",
        "If the key is ambiguous the tool stops and lists candidates instead of guessing.",
        "Copy the MERGE into your load script; keep the duplicate-key precheck.",
        "Schedule it after the staging load in your orchestrator."
      ],
      faq: [
        { q: "What happens if staging has duplicate keys?",
          a: "Snowflake MERGE errors on duplicate matched rows; the generated precheck surfaces them before the merge runs." },
        { q: "Can it delete rows missing from staging?",
          a: "Use the extras to add a not-matched-by-source clause when you want full-sync semantics." }
      ]
    },
    {
      toolId: "dbt-manifest-lineage",
      queryIntent: "dbt manifest.json lineage impact analysis",
      title: "Blast radius of a source change from manifest.json",
      exampleInput: JSON.stringify({
        metadata: { dbt_version: "1.9.0", adapter_type: "snowflake", project_name: "analytics" },
        nodes: {
          "model.analytics.stg_orders": {
            resource_type: "model", name: "stg_orders", package_name: "analytics",
            unique_id: "model.analytics.stg_orders",
            depends_on: { nodes: ["source.analytics.raw.orders"] },
            config: { enabled: true, materialized: "view" }, columns: {}
          },
          "model.analytics.fct_orders": {
            resource_type: "model", name: "fct_orders", package_name: "analytics",
            unique_id: "model.analytics.fct_orders",
            depends_on: { nodes: ["model.analytics.stg_orders"] },
            config: { enabled: true, materialized: "incremental" }, columns: {}
          }
        },
        sources: {
          "source.analytics.raw.orders": {
            resource_type: "source", name: "orders", source_name: "raw",
            package_name: "analytics", unique_id: "source.analytics.raw.orders",
            depends_on: { nodes: [] }
          }
        },
        parent_map: {
          "source.analytics.raw.orders": [],
          "model.analytics.stg_orders": ["source.analytics.raw.orders"],
          "model.analytics.fct_orders": ["model.analytics.stg_orders"]
        },
        child_map: {
          "source.analytics.raw.orders": ["model.analytics.stg_orders"],
          "model.analytics.stg_orders": ["model.analytics.fct_orders"],
          "model.analytics.fct_orders": []
        },
        exposures: {}, metrics: {}, semantic_models: {}, disabled: {}
      }, null, 2),
      exampleOutputSummary:
        "The full dependency graph from manifest.json with upstream/" +
        "downstream impact per node — selecting the raw orders source " +
        "shows stg_orders and fct_orders in its blast radius.",
      steps: [
        "Run dbt compile (or dbt docs generate) and take target/manifest.json from your project.",
        "Drop or paste the manifest into the tool — it is parsed locally in your browser, never uploaded.",
        "Select a node to see upstream dependencies and downstream impact, including exposures and metrics.",
        "Use dbt selection syntax (model+, +model, tag:) to scope the graph before a refactor."
      ],
      faq: [
        { q: "Is my manifest uploaded anywhere?",
          a: "No. Parsing and graph computation happen entirely in your browser; nothing leaves the device." },
        { q: "How large a manifest can it handle?",
          a: "Thousands of nodes are fine — impact and blast-radius computation stays interactive at that scale." }
      ]
    },
    {
      toolId: "kafka-topic",
      queryIntent: "how many Kafka partitions do I need calculator",
      title: "Size an orders topic from throughput evidence",
      exampleInput: "orders topic, 50k msgs/sec, keep 7 days, 3 brokers, 2KB messages",
      exampleOutputSummary:
        "Derived recommendation: 10 partitions (at ~10 MB/s per " +
        "partition, assumption stated), replication factor 3, " +
        "retention.ms for 7 days, and the storage estimate behind it.",
      steps: [
        "Describe the topic in plain English: message rate, message size, retention, broker count.",
        "Read the Detected line — partitions and replication factor are derived from your evidence, with assumptions stated.",
        "Adjust partitions upward if consumer parallelism needs more than throughput does.",
        "Copy the generated topic config / kafka-topics command."
      ],
      faq: [
        { q: "Why not just tell it the partition count?",
          a: "You can — native syntax accepts partitions directly. The English route exists because most engineers arrive with rate and retention, not the answer." },
        { q: "Can I increase partitions later?",
          a: "Yes, but key-based ordering guarantees change when you do; sizing for growth up front is cheaper." }
      ]
    },
    {
      toolId: "data-contract",
      queryIntent: "data contract YAML generator from CSV",
      title: "Draft a data contract from a CSV extract",
      exampleInput: [
        "order_id,customer_id,status,total,placed_on",
        "1001,501,paid,129.99,2026-12-20",
        "1002,502,pending,49.50,2026-12-21",
        "1003,501,shipped,899.00,2026-12-22"
      ].join("\n"),
      exampleOutputSummary:
        "A YAML data contract with inferred column types " +
        "(bigint/decimal/date), nullability from the sample rows, " +
        "primary-key candidate on the unique *_id, and PII flags " +
        "where names suggest them.",
      steps: [
        "Paste a CSV header with a few representative rows, a JSON sample, or a dbt schema.yml.",
        "Check inferred types and nullability against the real dataset — samples can lie about rare nulls.",
        "Confirm the primary-key candidate and any PII flags before publishing the contract.",
        "Commit the contract next to the dataset and wire it into CI."
      ],
      faq: [
        { q: "Are inferred types safe to publish as-is?",
          a: "Treat them as a draft: widening rules are conservative, but only the producer knows the true domain — review before signing." },
        { q: "Does it flag personal data?",
          a: "Column names suggesting email, phone, name or address are flagged so governance review starts from a list, not a blank page." }
      ]
    },
    {
      toolId: "schema-diff",
      queryIntent: "schema diff breaking change migration SQL generator",
      title: "Classify a table change and generate migration SQL",
      exampleInput: [
        "CREATE TABLE orders (",
        "  order_id BIGINT PRIMARY KEY,",
        "  customer_id BIGINT NOT NULL,",
        "  total DECIMAL(10,2),",
        "  placed_on DATE",
        ");"
      ].join("\n"),
      exampleExtras: {
        optB: [
          "CREATE TABLE orders (",
          "  order_id BIGINT PRIMARY KEY,",
          "  customer_id BIGINT NOT NULL,",
          "  total_amount DECIMAL(10,2),",
          "  placed_on DATE,",
          "  channel VARCHAR(32)",
          ");"
        ].join("\n")
      },
      exampleOutputSummary:
        "Every change classified [BREAKING]/[CAUTION]/[COMPATIBLE] " +
        "with a verdict header, rename detection for total → " +
        "total_amount, and UP/DOWN migration SQL with backfill steps.",
      steps: [
        "Paste the old CREATE TABLE DDL in the main box and the new DDL in the 'New schema' box.",
        "Read the verdict first: breaking changes need a consumer migration plan, not just DDL.",
        "Check rename confidence — a detected rename emits RENAME COLUMN instead of drop+add, preserving data.",
        "Apply the UP migration in a transaction; keep the DOWN script with the change ticket."
      ],
      faq: [
        { q: "Is widening DECIMAL(10,2) to DECIMAL(12,2) safe?",
          a: "Generally compatible for readers; the tool classifies precision/scale changes explicitly, including the narrowing case (10,2) → (10,4)." },
        { q: "Which dialects are supported?",
          a: "Migration SQL is generated for five dialects including Snowflake, Postgres and BigQuery." }
      ]
    },
    {
      toolId: "avro-jsonschema",
      queryIntent: "Avro to JSON Schema converter compatibility check",
      title: "Convert an Avro record and check registry compatibility",
      exampleInput: JSON.stringify({
        type: "record", name: "Order",
        fields: [
          { name: "order_id", type: "long" },
          { name: "total", type: "double" },
          { name: "paid", type: "boolean" },
          { name: "channel", type: ["null", "string"], default: null }
        ]
      }, null, 2),
      exampleOutputSummary:
        "Equivalent JSON Schema with nullability preserved for the " +
        "union field and defaults carried over; paste a second " +
        "version to get BACKWARD/FORWARD/FULL compatibility verdicts.",
      steps: [
        "Paste an Avro schema or a JSON Schema — direction is auto-detected.",
        "Review logical types (decimal, timestamp) round-tripping instead of collapsing to plain numbers.",
        "To check evolution, supply the old and new schema: field additions without defaults fail BACKWARD, and the report says why.",
        "Register the converted schema only after the compatibility verdict matches your registry mode."
      ],
      faq: [
        { q: "What breaks BACKWARD compatibility?",
          a: "Adding a field without a default, removing a field readers still expect, or narrowing a type — each is reported per mode." },
        { q: "Are defaults preserved in conversion?",
          a: "Yes, and a field with a default is not marked required in the JSON Schema output." }
      ]
    },
    {
      toolId: "incremental-gen",
      queryIntent: "dbt incremental model generator merge unique_key",
      title: "Incremental orders fact with merge strategy",
      exampleInput: "fct_orders | order_id | updated_at | raw.orders",
      exampleOutputSummary:
        "An incremental dbt model with unique_key=order_id, merge " +
        "strategy, and an is_incremental() watermark filter on " +
        "updated_at so reruns only process new/changed rows.",
      steps: [
        "Give model name, unique key, watermark column and source — or paste an existing incremental model and let the tool extract its config.",
        "Choose merge vs delete+insert vs append based on late-arriving data behaviour.",
        "Confirm the watermark only moves forward; if it can go backwards, widen the lookback window.",
        "Test with dbt run --full-refresh once, then incremental runs in CI."
      ],
      faq: [
        { q: "Merge or delete+insert?",
          a: "Merge suits key-based updates on Snowflake/BigQuery; delete+insert is the portable fallback when merge is unavailable or costly." },
        { q: "What if late data arrives past the watermark?",
          a: "Add a lookback (e.g. watermark minus 3 days) and rely on the unique key to dedupe — the generator exposes this as an option." }
      ]
    },
    {
      toolId: "dbt-tests",
      queryIntent: "dbt schema.yml tests generator unique not_null",
      title: "Generate schema.yml tests from typed columns",
      exampleInput: [
        "order_id: bigint",
        "customer_id: bigint",
        "email: string",
        "status: string",
        "total: numeric",
        "created_at: timestamp"
      ].join("\n"),
      exampleOutputSummary:
        "A schema.yml with unique+not_null on the key column, " +
        "not_null where the type implies it, relationship and " +
        "accepted-values placeholders flagged for review, plus " +
        "singular/unit test starters.",
      steps: [
        "Paste typed column lines, or the model DDL — types drive which tests make sense.",
        "Fill in accepted values for status-like columns; the tool flags them instead of inventing a domain.",
        "Add relationships tests for foreign keys pointing at dimension models.",
        "Run dbt test; keep severity=warn on new tests until they prove stable."
      ],
      faq: [
        { q: "Which columns get unique tests?",
          a: "The primary-key candidate only — foreign keys get not_null and relationships, not unique, matching how the data actually behaves." },
        { q: "Can it generate unit tests too?",
          a: "Yes, unit test skeletons with given/expect blocks are generated alongside the generic tests." }
      ]
    },
    {
      toolId: "partition-advisor",
      queryIntent: "table partitioning strategy advisor rows query pattern",
      title: "Partition a 2.4B-row events table",
      exampleInput: "events | 2400000000 | event_date, region | daily append",
      exampleOutputSummary:
        "A partitioning recommendation sized from row count and " +
        "write pattern: partition by event_date (with region as " +
        "clustering/secondary), estimated partition sizes, and the " +
        "pruning benefit for date-filtered queries.",
      steps: [
        "Give table, row count (or GB/day in plain English), common filter columns and write pattern.",
        "Check the assumptions line — row-size estimates are stated, not hidden.",
        "Avoid over-partitioning: too many small partitions hurt metadata and small-file handling.",
        "Apply the DDL for your engine (Snowflake clustering, Iceberg/BigQuery partitioning) from the output."
      ],
      faq: [
        { q: "Partition by date or by region first?",
          a: "Whichever your queries filter on most selectively — usually date, with region as clustering within partitions." },
        { q: "Can I describe the table in plain English?",
          a: "Yes: rows or GB/day, retention, filters and engine are parsed from a sentence, with estimates stated." }
      ]
    },
    {
          "toolId": "bigquery-cost",
          "queryIntent": "bigquery cost calculator on-demand vs capacity slots",
          "title": "Price 120 TB/month BigQuery scans vs slot capacity",
          "exampleInput": "tb_scanned_per_month=120\nprice_per_tb=6.25\nactive_storage_tb=20\nlongterm_storage_tb=80",
          "exampleOutputSummary": "On-demand analysis and storage cost, capacity (slots) compare, and the break-even scan volume where capacity wins.",
          "steps": [
                "Enter TB scanned per month and price per TB (editable rate).",
                "Add active/long-term storage TB for the storage line.",
                "Read the break-even: below it on-demand wins, above it capacity."
          ],
          "faq": [
                {
                      "q": "Are rates live?",
                      "a": "No \u2014 editable assumptions dated Dec 2026; verify against your bill/contract."
                },
                {
                      "q": "What cuts billed bytes?",
                      "a": "Partition pruning, clustering and selecting fewer columns; minimum 10 MB billed per query/table."
                }
          ]
    },
    {
          "toolId": "airflow-retry-timeout",
          "queryIntent": "airflow retry timeout worst case schedule overlap",
          "title": "Check retries fit inside the schedule window",
          "exampleInput": "retries=3, delay=5m, backoff=2, timeout=30m, runtime=12m, schedule=1h",
          "exampleOutputSummary": "Attempts, per-attempt bound, retry waits, worst-case total and a warning when it exceeds the schedule interval.",
          "steps": [
                "Give retries, delay, backoff, timeout and typical runtime.",
                "Compare worst-case total with your schedule interval.",
                "Trim retries/delay or raise timeout until worst case fits."
          ],
          "faq": [
                {
                      "q": "Why worst case, not average?",
                      "a": "Overlapping runs and SLA misses happen at the tail; budget for it."
                },
                {
                      "q": "Runtime or timeout bound?",
                      "a": "The smaller of the two bounds each attempt; both are shown."
                }
          ]
    },
    {
          "toolId": "sql-anti-pattern-linter",
          "queryIntent": "sql anti pattern linter select star not in comma join",
          "title": "Lint a slow orders query for anti-patterns",
          "exampleInput": "SELECT * FROM orders o, customers c WHERE upper(o.status) = 'PAID' ORDER BY rand() LIMIT 10",
          "exampleOutputSummary": "Findings by severity (critical/major/minor) with line numbers and a rewrite suggestion per finding; no execution.",
          "steps": [
                "Paste the SQL exactly as it runs.",
                "Fix critical findings first (comma joins, NOT IN subqueries).",
                "Re-lint after the rewrite; findings should drop to zero."
          ],
          "faq": [
                {
                      "q": "Does it run my query?",
                      "a": "No \u2014 deterministic static rules only, nothing is executed or uploaded."
                },
                {
                      "q": "Which dialects?",
                      "a": "Rules are dialect-light SQL; Snowflake/BigQuery/Postgres idioms are covered."
                }
          ]
    },
    {
          "toolId": "access-matrix-auditor",
          "queryIntent": "access matrix auditor over privileged roles public grants",
          "title": "Audit grants for PUBLIC and admin sprawl",
          "exampleInput": "user,role,resource,permission\nalice,ANALYST,PROD.SALES.ORDERS,SELECT\ncarol,ACCOUNTADMIN,*,ALL\nfrank,PUBLIC,PROD.HR.EMPLOYEES,SELECT",
          "exampleOutputSummary": "Detected matrix mapping plus findings: wildcard/admin grants, PUBLIC access to sensitive tables, missing roles, SoD conflicts.",
          "steps": [
                "Export grants as CSV with user, role, resource, permission.",
                "Review critical findings (PUBLIC, wildcard ALL) first.",
                "Re-run after revoking to confirm findings clear."
          ],
          "faq": [
                {
                      "q": "What format?",
                      "a": "Delimited CSV/TSV with a header; column names are mapped and stated."
                },
                {
                      "q": "Is data uploaded?",
                      "a": "No \u2014 runs in your browser tab."
                }
          ]
    },
    {
      toolId: "databricks-cost",
      queryIntent: "databricks cost calculator dbu price per month",
      title: "Price a Databricks ETL job (DBU + VM)",
      exampleInput: "dbu_per_hour=12\nhours_per_day=10\ndays_per_month=22\nprice_per_dbu=0.55\nvm_cost_per_hour=1.80",
      exampleOutputSummary: "Monthly DBU cost plus VM cost, per-run view, and the idle-hours warning if the cluster runs 24x7.",
      steps: ["Enter DBU/hour for the cluster size and your contract price per DBU (editable assumption).", "Add VM cost/hour \u2014 DBU alone understates the bill.", "Compare scheduled hours vs always-on; jobs clusters usually win."],
      faq: [
        { q: "Are rates live?", a: "No \u2014 editable assumptions dated Dec 2026; verify against your cloud bill/contract." },
        { q: "DBU vs VM split?", a: "Both lines are shown separately so you can see which dominates." }
      ]
    },
    {
      toolId: "redshift-cost",
      queryIntent: "redshift cost calculator nodes ra3 price per month",
      title: "Price a 6-node Redshift cluster",
      exampleInput: "nodes=6\nprice_per_node_hour=1.086\nhours_per_day=24\nstorage_tb=45",
      exampleOutputSummary: "Compute cost for the node count/hours plus managed storage, with pause-schedule savings shown.",
      steps: ["Enter node count and price per node-hour from your region/contract.", "Add storage TB for the RA3 managed-storage line.", "Try fewer hours/day to price pause/resume for dev clusters."],
      faq: [
        { q: "Serverless vs provisioned?", a: "This prices provisioned nodes; compare RPU-hours separately for serverless." },
        { q: "Are rates live?", a: "No \u2014 editable Dec 2026 assumptions; confirm in your AWS bill." }
      ]
    },
    {
      toolId: "azure-fabric-capacity",
      queryIntent: "azure fabric capacity cost calculator cu sku",
      title: "Price Fabric F128 capacity with pause hours",
      exampleInput: "cu=128\nhours_per_day=12\ndays_per_month=22\nprice_per_cu_hour=0.18",
      exampleOutputSummary: "SKU mapping (F128), monthly CU-hour cost at 12h/day, and the saving vs running 24x7.",
      steps: ["Enter capacity units (CU) for your SKU.", "Set active hours/day \u2014 pausing overnight is the big lever.", "Check smoothing/bursting notes before downsizing."],
      faq: [
        { q: "What is a CU?", a: "Capacity unit; F64 = 64 CU, F128 = 128 CU, billed per CU-hour while active." },
        { q: "Are rates live?", a: "No \u2014 editable Dec 2026 assumption; verify in Azure pricing." }
      ]
    },
    {
      toolId: "snowflake-auto-suspend",
      queryIntent: "snowflake auto suspend savings calculator idle credits",
      title: "Auto-suspend 600s to 60s: idle credit saving",
      exampleInput: "credits_per_hour=4\nsessions_per_day=60\ncurrent_suspend_seconds=600\nproposed_suspend_seconds=60\nprice_per_credit=3",
      exampleOutputSummary: "Idle credits burned after each session at 600s vs 60s suspend, monthly saving, and resume-latency caveat.",
      steps: ["Enter warehouse credits/hour and sessions per day.", "Compare current vs proposed auto-suspend seconds.", "Keep resume latency in mind for BI-facing warehouses."],
      faq: [
        { q: "Any downside to 60s?", a: "More cold resumes (seconds of latency); fine for batch, test for dashboards." },
        { q: "Minimum billing?", a: "Snowflake bills a 60s minimum per resume \u2014 included in the math." }
      ]
    },
    {
      toolId: "airflow-data-interval-calculator",
      queryIntent: "airflow data interval logical date calculator timezone",
      title: "Data interval for a daily IST DAG",
      exampleInput: "@daily | 2026-01-01 | Asia/Kolkata | 2026-01-08",
      exampleOutputSummary: "Each run's logical_date, data_interval_start/end in IST and UTC, and when the run actually fires.",
      steps: ["Give schedule, start date, timezone and an end date to preview runs.", "Read interval start/end \u2014 that is the data each run should process.", "Check the UTC conversion before hardcoding dates in SQL."],
      faq: [
        { q: "Why does @daily fire a day late?", a: "Airflow runs at the END of the interval; the table shows both instants." },
        { q: "Timezone handling?", a: "IANA names only; invalid zones fail loudly instead of guessing." }
      ]
    },
    {
      toolId: "pipeline-sla-freshness-deadline",
      queryIntent: "pipeline sla freshness deadline latest start calculator",
      title: "Latest start for a 07:00 freshness deadline",
      exampleInput: "deadline=07:00, runtime=45m, buffer=15m, upstream_delay=20m",
      exampleOutputSummary: "Latest pipeline start (06:00) and latest upstream-ready time, with buffer stated explicitly.",
      steps: ["State the deadline data must be ready by.", "Subtract runtime and buffer; add upstream delay for the source SLA.", "Alert on start-time breach, not just deadline breach."],
      faq: [
        { q: "Why a buffer?", a: "Runtime variance is real; buffer converts it from a miss into headroom." },
        { q: "Overnight deadlines?", a: "Times wrap correctly across midnight." }
      ]
    },
    {
      toolId: "curl-to-python-converter",
      queryIntent: "curl to python requests converter online",
      title: "Convert a vendor cURL example to Python",
      exampleInput: "curl -X GET 'https://api.example.com/v1/orders?limit=100' -H 'Authorization: Bearer <redacted>' -H 'Accept: application/json'",
      exampleOutputSummary: "requests.get code with params/headers split out and the bearer secret masked to an environment variable.",
      steps: ["Paste the cURL exactly as the vendor docs give it.", "Secrets are masked and read from env vars \u2014 never hardcode them.", "Add pagination/retry handling before production use."],
      faq: [
        { q: "Is my token uploaded?", a: "No \u2014 conversion runs in your browser; secrets are masked in output." },
        { q: "POST bodies?", a: "JSON/form/multipart bodies are converted too." }
      ]
    },
    {
      toolId: "ndjson-converter",
      queryIntent: "ndjson to csv json array converter",
      title: "Flatten NDJSON orders to CSV",
      exampleInput: "{\"order_id\":101,\"status\":\"paid\",\"amount\":249.5}\n{\"order_id\":102,\"status\":\"pending\",\"amount\":99}",
      exampleOutputSummary: "JSON array + CSV with the union of keys as columns; missing keys become empty, bad lines fail with line number.",
      steps: ["Paste one JSON object per line.", "Check the detected key union \u2014 sparse keys become mostly-empty columns.", "Copy CSV for spreadsheets or JSON array for loaders."],
      faq: [
        { q: "Nested objects?", a: "Flattened with dot-path column names." },
        { q: "Invalid line?", a: "Fails loudly naming the line, instead of silently dropping it." }
      ]
    },
    {
      toolId: "spark-skew-shuffle-estimator",
      queryIntent: "spark data skew shuffle estimator salting broadcast",
      title: "Estimate skew on an 800 GB shuffle join",
      exampleInput: "800 GB shuffle, 400 partitions, largest key is 22% of the data, 20 executors with 5 cores each, small table 6 GB",
      exampleOutputSummary: "Per-partition sizes, the hot partition from the 22% key, spill risk, and salting/broadcast/AQE options ranked.",
      steps: ["Describe shuffle size, partitions, largest-key share and executor shape.", "Read the hot-partition size vs executor memory first.", "Try salting the hot key or broadcasting the 6 GB side if it fits."],
      faq: [
        { q: "Is 22% skew bad?", a: "Yes \u2014 one task gets ~88x the median partition; the estimate shows why it straggles." },
        { q: "AQE enough?", a: "AQE skew-join helps; salting is the deterministic fix for a known hot key." }
      ]
    },
    {
      toolId: "anomaly-threshold-calculator",
      queryIntent: "anomaly detection threshold calculator row count zscore",
      title: "Row-count alert threshold from 8 days of history",
      exampleInput: "day,row_count\n2026-12-01,10240\n2026-12-02,10180\n2026-12-03,10310\n2026-12-04,10090\n2026-12-05,10220\n2026-12-06,10150\n2026-12-07,4100\n2026-12-08,10260",
      exampleOutputSummary: "Mean/median/MAD and z-score thresholds; the 4,100 day is flagged, normal days are not.",
      steps: ["Paste day + metric CSV from your pipeline history.", "Prefer median/MAD when history already contains incidents.", "Wire the threshold into Soda/dbt freshness or row-count checks."],
      faq: [
        { q: "Mean or median?", a: "Median/MAD resist the very outliers you alert on; both are shown." },
        { q: "How much history?", a: "More is better; under ~14 points treat thresholds as provisional." }
      ]
    },
    {
      toolId: "date-spine-generator",
      queryIntent: "date spine generator sql snowflake bigquery calendar",
      title: "Snowflake date spine for 2026",
      exampleInput: "2026-01-01 to 2026-12-31 daily snowflake",
      exampleOutputSummary: "GENERATOR-based spine SQL with calendar columns (day/week/month/quarter) to left-join facts onto.",
      steps: ["Give start, end, grain and dialect in one line.", "Left-join your aggregate so zero days appear as zero, not missing.", "Materialise as a calendar dimension if many models need it."],
      faq: [
        { q: "Which dialects?", a: "Snowflake, BigQuery, Postgres, DuckDB and Spark idioms." },
        { q: "Fiscal calendar?", a: "Calendar columns are stated assumptions \u2014 adjust fiscal offsets explicitly." }
      ]
    },
    {
      toolId: "sql-case-when-generator",
      queryIntent: "sql case when generator status mapping",
      title: "CASE WHEN buckets from a status mapping",
      exampleInput: "status: paid -> Revenue, pending -> Pipeline, refunded -> Refund, cancelled -> Lost",
      exampleOutputSummary: "CASE expression with one WHEN per mapping and an explicit ELSE 'Other' so unmapped values are visible.",
      steps: ["Write mappings as value -> label, comma separated.", "Check the ELSE bucket \u2014 new statuses land there, not in a wrong bucket.", "Paste into the model and add a test on the ELSE share."],
      faq: [
        { q: "Ranges too?", a: "Yes: amount: 0-99 -> Small, 100+ -> Large generates range WHENs." },
        { q: "Duplicate values?", a: "Rejected loudly instead of emitting dead WHEN branches." }
      ]
    },
    {
      toolId: "sql-in-list-builder",
      queryIntent: "sql in list builder quote escape dedupe",
      title: "Safe IN list from a pasted id column",
      exampleInput: "ORD-1001\nORD-1002\nO'Brien-7\nORD-1001",
      exampleOutputSummary: "Deduped, quoted IN ('ORD-1001', ...) with the apostrophe escaped as O''Brien and duplicates reported.",
      steps: ["Paste one value per line (or a JSON array / CSV column).", "Duplicates and NULLs are reported, not silently kept.", "Copy the IN list; for thousands of values use a temp table instead."],
      faq: [
        { q: "Numbers vs strings?", a: "Type is detected; numeric lists stay unquoted." },
        { q: "Injection-safe?", a: "Single quotes are doubled per SQL rules; still prefer bind variables in apps." }
      ]
    },
    {
      toolId: "dbt-jinja-macro-playground",
      queryIntent: "dbt jinja macro playground render compiled sql",
      title: "Render a column-loop dbt macro",
      exampleInput: "vars: env=prod, cols=[order_id, customer_id, total]\n---\nselect {% for c in cols %}{{ c }}{% if not loop.last %}, {% endif %}{% endfor %} from {{ ref('stg_orders') }}",
      exampleOutputSummary: "Compiled SQL with the loop expanded and ref() resolved to a placeholder relation, rendered in a sandbox.",
      steps: ["Declare vars above the --- line, template below.", "Render and eyeball commas/whitespace before committing the macro.", "Paste the compiled SQL into your warehouse to sanity-check it."],
      faq: [
        { q: "Full Jinja?", a: "A sandboxed subset (for/if/set, ref/source/config stubs); unsupported tags fail loudly." },
        { q: "Does it run dbt?", a: "No \u2014 deterministic local rendering, nothing uploaded." }
      ]
    },
    {
      toolId: "openlineage-event-generator",
      queryIntent: "openlineage event generator from sql insert select",
      title: "OpenLineage run event from INSERT..SELECT",
      exampleInput: "insert into mart.order_summary (order_id, total_amount) select order_id, sum(amount) as total_amount from raw.orders group by order_id",
      exampleOutputSummary: "START/COMPLETE run events JSON with job, inputs (raw.orders), outputs (mart.order_summary) and column lineage.",
      steps: ["Paste the INSERT..SELECT (or CREATE TABLE AS) that loads the mart.", "Check detected inputs/outputs against the real job.", "Emit the event from your orchestrator with the real run id."],
      faq: [
        { q: "Column lineage?", a: "Output columns are mapped to source columns where the SQL allows." },
        { q: "Which spec version?", a: "OpenLineage run-event shape with facets; validate against your backend." }
      ]
    },
    {
      toolId: "grok-log-pattern-builder",
      queryIntent: "grok pattern builder access log parser",
      title: "Grok pattern from an access-log line",
      exampleInput: "203.0.113.7 - alice [10/Oct/2026:13:55:36 +0000] \"GET /api/orders?id=42 HTTP/1.1\" 200 2326 84ms",
      exampleOutputSummary: "Grok pattern with named fields (ip, user, timestamp, method, path, status, bytes, duration) plus a test match.",
      steps: ["Paste 1-3 sample lines of the same format.", "Recognised tokens become fields; other words stay literal.", "Test the pattern against a second line before deploying the parser."],
      faq: [
        { q: "Custom fields?", a: "Unrecognised segments stay literal so you see exactly what to name." },
        { q: "Logstash vs Vector?", a: "Standard grok syntax works in Logstash/Fluentd-style parsers." }
      ]
    }
  ];

  function listExamples() {
    return EXAMPLES.map(function (e) { return Object.assign({}, e); });
  }
  function exampleForTool(toolId) {
    for (var i = 0; i < EXAMPLES.length; i++) {
      if (EXAMPLES[i].toolId === toolId) return Object.assign({}, EXAMPLES[i]);
    }
    throw new Error("No worked example for tool '" + toolId + "'. Known: " +
      EXAMPLES.map(function (e) { return e.toolId; }).join(", "));
  }

  return { EXAMPLES: EXAMPLES, listExamples: listExamples, exampleForTool: exampleForTool };
});
