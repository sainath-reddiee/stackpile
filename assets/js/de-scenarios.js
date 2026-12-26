/*
 * Stackpile DE tools: scenario library.
 *
 * Preset business cases an engineer recognises and tweaks, instead of
 * a blank box. Every scenario carries a prompt that DePrompt parses,
 * and most carry a real artifact (DDL / SQL / CSV / plain English)
 * plus the tool that accepts it as-is — input flexibility means the
 * paste works first try, and tests/de-scenarios.test.mjs proves it
 * by running every prompt through generateAll and every toolInput
 * through the real tool.
 *
 * All data is synthetic. Healthcare scenarios use invented claim /
 * member ids only — no real patient data, ever.
 *
 * UMD: window.DeScenarios in browser, module.exports in Node tests.
 */
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.DeScenarios = api;
})(typeof self !== "undefined" ? self : typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var ALL_ARTIFACTS = ["dbtModel", "dbtSchemaYml", "sodaChecks",
    "airflowDag", "snowflakeSql", "pyspark"];

  var SCENARIOS = [
    // ---------------------------------------------------------- ecommerce
    {
      id: "ecommerce-daily-revenue",
      title: "Daily revenue by region",
      category: "ecommerce",
      description: "Incremental daily revenue aggregate from orders, cancelled orders excluded. The classic first mart.",
      prompt: "daily revenue by region from orders, exclude cancelled, incremental",
      chainId: "new-dbt-model",
      toolId: "dbt-model",
      toolInput: "select order_id, customer_id, total, placed_on from raw.orders",
      ddl: "CREATE TABLE orders (order_id NUMBER PRIMARY KEY, customer_id NUMBER NOT NULL, region VARCHAR, status VARCHAR, total NUMBER(10,2), placed_on TIMESTAMP)",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "ecommerce-orders-by-channel",
      title: "Completed orders by channel (30 days)",
      category: "ecommerce",
      description: "Order volume per sales channel over the last 30 days, completed orders only, with Soda checks from the table DDL.",
      prompt: "daily number of orders by channel from orders, only completed, last 30 days",
      chainId: "table-onboarding",
      toolId: "soda-gen",
      toolInput: "CREATE TABLE orders (order_id NUMBER PRIMARY KEY, customer_id NUMBER NOT NULL, channel VARCHAR, status VARCHAR, total NUMBER(10,2), placed_on TIMESTAMP)",
      ddl: "CREATE TABLE orders (order_id NUMBER PRIMARY KEY, customer_id NUMBER NOT NULL, channel VARCHAR, status VARCHAR, total NUMBER(10,2), placed_on TIMESTAMP)",
      expectedArtifacts: ALL_ARTIFACTS
    },
    // ----------------------------------------------------------- payments
    {
      id: "payments-dedupe-latest",
      title: "Dedupe payments, keep latest",
      category: "payments",
      description: "Payment gateways redeliver webhooks; keep one row per payment_id, latest version wins, checks generated from DDL.",
      prompt: "dedupe payments keep latest per payment_id",
      chainId: "incident-checks",
      toolId: "soda-gen",
      toolInput: "CREATE TABLE payments (payment_id NUMBER PRIMARY KEY, amount NUMBER(12,2) NOT NULL, status VARCHAR, paid_at TIMESTAMP)",
      ddl: "CREATE TABLE payments (payment_id NUMBER PRIMARY KEY, amount NUMBER(12,2) NOT NULL, status VARCHAR, paid_at TIMESTAMP)",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "payments-daily-amount-by-method",
      title: "Daily payment amount by method",
      category: "payments",
      description: "Settled amount per payment method per day, failed payments excluded, scheduled 02:00 daily.",
      prompt: "daily total amount by payment_method from payments, exclude failed, run every day at 2am",
      chainId: "pipeline-from-scratch",
      toolId: "dbt-model",
      toolInput: "select payment_id, payment_method, amount, status, paid_at from raw.payments",
      expectedArtifacts: ALL_ARTIFACTS
    },
    // -------------------------------------------------------- clickstream
    {
      id: "clickstream-hourly-sessions",
      title: "Hourly sessions by channel",
      category: "clickstream",
      description: "Session volume per acquisition channel for the last 7 days, plus Kafka topic sizing from plain-English evidence.",
      prompt: "hourly sessions by channel from clickstream events, last 7 days",
      chainId: "pipeline-from-scratch",
      toolId: "kafka-topic",
      toolInput: "clickstream events topic, 120k msgs/sec, keep 3 days, 6 brokers, 1KB messages",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "clickstream-events-by-type",
      title: "Daily events by type, incremental",
      category: "clickstream",
      description: "Incremental event-type counts and a partitioning call for a 2-billion-row events table.",
      prompt: "daily number of events by event_type from clickstream, incremental",
      chainId: "new-dbt-model",
      toolId: "partition-advisor",
      toolInput: "events table, 2 billion rows, 400 GB per day, keep 90 days, queries filter by event_date and user_id, snowflake",
      expectedArtifacts: ALL_ARTIFACTS
    },
    // ------------------------------------------------------------ CDC/SCD2
    {
      id: "cdc-customer-scd2",
      title: "Customer dimension, SCD Type 2",
      category: "cdc-scd2",
      description: "CDC-fed customer dimension tracking city and tier history with effective dating.",
      prompt: "cdc scd type 2 dimension from customers, key is customer_id, track city and tier",
      chainId: "migration",
      toolId: "scd2-merge",
      toolInput: "CREATE TABLE dim_customer (customer_id NUMBER PRIMARY KEY, city VARCHAR, tier VARCHAR, effective_from DATE, effective_to DATE, is_current BOOLEAN)",
      ddl: "CREATE TABLE dim_customer (customer_id NUMBER PRIMARY KEY, city VARCHAR, tier VARCHAR, effective_from DATE, effective_to DATE, is_current BOOLEAN)",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "cdc-product-scd2",
      title: "Product dimension, SCD Type 2",
      category: "cdc-scd2",
      description: "Product dimension tracking price and category changes so historical orders keep the price at order time.",
      prompt: "cdc scd type 2 dimension from products, key is product_id, track price and category",
      chainId: "migration",
      toolId: "snowflake-merge",
      toolInput: "CREATE TABLE dim_product (product_id NUMBER PRIMARY KEY, price NUMBER(10,2), category VARCHAR, updated_at TIMESTAMP)",
      ddl: "CREATE TABLE dim_product (product_id NUMBER PRIMARY KEY, price NUMBER(10,2), category VARCHAR, updated_at TIMESTAMP)",
      expectedArtifacts: ALL_ARTIFACTS
    },
    // ------------------------------------------------------- subscription
    {
      id: "subscription-monthly-mrr",
      title: "Monthly MRR by plan",
      category: "subscription",
      description: "Monthly recurring revenue per plan from active subscriptions, incremental model from existing SQL.",
      prompt: "monthly mrr by plan from subscriptions, only active",
      chainId: "new-dbt-model",
      toolId: "incremental-gen",
      toolInput: "select subscription_id, customer_id, mrr_amount, updated_at from raw.subscriptions",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "subscription-dedupe-latest",
      title: "Dedupe subscriptions, keep latest",
      category: "subscription",
      description: "Billing systems emit repeated subscription updates; collapse to the latest state per subscription with checks.",
      prompt: "dedupe subscriptions keep latest per subscription_id",
      chainId: "incident-checks",
      toolId: "soda-gen",
      toolInput: "CREATE TABLE subscriptions (subscription_id NUMBER PRIMARY KEY, customer_id NUMBER NOT NULL, plan VARCHAR, status VARCHAR, mrr_amount NUMBER(10,2), updated_at TIMESTAMP)",
      ddl: "CREATE TABLE subscriptions (subscription_id NUMBER PRIMARY KEY, customer_id NUMBER NOT NULL, plan VARCHAR, status VARCHAR, mrr_amount NUMBER(10,2), updated_at TIMESTAMP)",
      expectedArtifacts: ALL_ARTIFACTS
    },
    // ---------------------------------------------------------- inventory
    {
      id: "inventory-daily-quantity",
      title: "Daily stock quantity by warehouse",
      category: "inventory",
      description: "Incremental on-hand quantity per warehouse from snapshot loads, merged on SKU.",
      prompt: "daily total quantity by warehouse from inventory_snapshot, incremental",
      chainId: "table-onboarding",
      toolId: "snowflake-merge",
      toolInput: "CREATE TABLE inventory_snapshot (sku VARCHAR PRIMARY KEY, warehouse_id VARCHAR, qty_on_hand NUMBER, updated_at TIMESTAMP)",
      ddl: "CREATE TABLE inventory_snapshot (sku VARCHAR PRIMARY KEY, warehouse_id VARCHAR, qty_on_hand NUMBER, updated_at TIMESTAMP)",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "inventory-hourly-movements",
      title: "Hourly stock movements by SKU",
      category: "inventory",
      description: "Movement volume per SKU over the last 7 days for spotting shrinkage and receiving spikes.",
      prompt: "hourly number of movements by sku from inventory_movements, last 7 days",
      chainId: "new-dbt-model",
      toolId: "dbt-model",
      toolInput: "select movement_id, sku, warehouse_id, qty_delta, moved_at from raw.inventory_movements",
      expectedArtifacts: ALL_ARTIFACTS
    },
    // ---------------------------------------------------------- marketing
    {
      id: "marketing-conversions-by-campaign",
      title: "Conversions by campaign (attribution)",
      category: "marketing",
      description: "Daily conversions per campaign from touch data, test traffic excluded, contract inferred from a CSV sample.",
      prompt: "daily conversions by campaign from marketing_touches, exclude test, last 30 days",
      chainId: "table-onboarding",
      toolId: "data-contract",
      toolInput: "touch_id,campaign,channel,converted,touched_at\nT-1,spring_sale,email,true,2026-12-01T10:15:00\nT-2,spring_sale,search,false,2026-12-01T11:02:00",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "marketing-daily-spend-by-channel",
      title: "Daily ad spend by channel",
      category: "marketing",
      description: "Spend per channel loaded every morning at 06:00 for ROAS reporting.",
      prompt: "daily total spend amount by channel from ad_spend, run every day at 6am",
      chainId: "pipeline-from-scratch",
      toolId: "dbt-model",
      toolInput: "select spend_date, channel, campaign, amount from raw.ad_spend",
      expectedArtifacts: ALL_ARTIFACTS
    },
    // -------------------------------------------------------------- fraud
    {
      id: "fraud-card-transactions-hourly",
      title: "Hourly card transactions by merchant",
      category: "fraud",
      description: "Transaction velocity per merchant for fraud monitoring, declined transactions excluded, incremental.",
      prompt: "hourly number of transactions by merchant from card_transactions, exclude declined, incremental",
      chainId: "incident-checks",
      toolId: "soda-gen",
      toolInput: "CREATE TABLE card_transactions (transaction_id NUMBER PRIMARY KEY, merchant VARCHAR, amount NUMBER(12,2) NOT NULL, status VARCHAR, transacted_at TIMESTAMP)",
      ddl: "CREATE TABLE card_transactions (transaction_id NUMBER PRIMARY KEY, merchant VARCHAR, amount NUMBER(12,2) NOT NULL, status VARCHAR, transacted_at TIMESTAMP)",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "fraud-alerts-dedupe",
      title: "Dedupe fraud alerts, keep latest",
      category: "fraud",
      description: "Alerting systems re-fire the same alert; keep the latest state per alert, contract from a CSV sample.",
      prompt: "dedupe fraud_alerts keep latest per alert_id",
      chainId: "incident-checks",
      toolId: "data-contract",
      toolInput: "alert_id,account_id,risk_score,status\nA-100,ACC-7,0.92,open\nA-101,ACC-9,0.41,closed",
      expectedArtifacts: ALL_ARTIFACTS
    },
    // ---------------------------------------------------------------- IoT
    {
      id: "iot-hourly-readings",
      title: "Hourly device readings by type",
      category: "iot",
      description: "Incremental reading volume per device type, plus Kafka sizing for the telemetry stream.",
      prompt: "hourly number of readings by device_type from iot_readings, last 7 days, incremental",
      chainId: "pipeline-from-scratch",
      toolId: "kafka-topic",
      toolInput: "iot readings topic, 50k msgs/sec, keep 7 days, 3 brokers, 512B messages",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "iot-sensor-temperature",
      title: "Daily average temperature by site",
      category: "iot",
      description: "Site-level temperature trend over 30 days and a partitioning call for the raw sensor table.",
      prompt: "daily average of temperature by site from sensor_readings, last 30 days",
      chainId: "new-dbt-model",
      toolId: "partition-advisor",
      toolInput: "sensor_readings table, 900 million rows, 120 GB per day, keep 180 days, queries filter by reading_date and site, snowflake",
      expectedArtifacts: ALL_ARTIFACTS
    },
    // --------------------------------------------------------- healthcare
    {
      id: "healthcare-claims-by-diagnosis",
      title: "Monthly approved claim amount by diagnosis",
      category: "healthcare",
      description: "Synthetic claims only: approved amount per diagnosis code per month, contract inferred from a CSV sample.",
      prompt: "monthly total amount by diagnosis_code from claims, only approved",
      chainId: "table-onboarding",
      toolId: "data-contract",
      toolInput: "claim_id,member_id,diagnosis_code,amount,status\nCLM-1,M-9,J06.9,120.50,approved\nCLM-2,M-4,M54.5,80.00,denied",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "healthcare-claims-by-provider",
      title: "Daily claims by provider + PII check",
      category: "healthcare",
      description: "Synthetic claims only: daily claim volume per provider, denied excluded, and a PII classification of the patient table before sharing.",
      prompt: "daily number of claims by provider from claims, exclude denied, incremental",
      chainId: "incident-checks",
      toolId: "pii-classifier",
      toolInput: "CREATE TABLE patients (patient_id NUMBER, email VARCHAR, phone VARCHAR, diagnosis_code VARCHAR)",
      ddl: "CREATE TABLE patients (patient_id NUMBER, email VARCHAR, phone VARCHAR, diagnosis_code VARCHAR)",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "ecommerce-warehouse-cost-review",
      title: "Warehouse cost review for orders platform",
      category: "ecommerce",
      description: "Monthly credit bill is climbing: price the credits, auto-suspend savings, BigQuery compare and per-run cost in one chain.",
      prompt: "daily revenue by region from orders, exclude cancelled, incremental",
      chainId: "cost-review",
      toolId: "snowflake-credit-cost",
      toolInput: "credits=2500\nprice_per_credit=3",
      ddl: "CREATE TABLE orders (order_id NUMBER PRIMARY KEY, customer_id NUMBER NOT NULL, total NUMBER(10,2), placed_on TIMESTAMP)",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "payments-airflow-pipeline-setup",
      title: "Airflow setup for payments ingestion",
      category: "payments",
      description: "New payments DAG: masked connection URI, data interval in IST, retry budget that fits the schedule, SLA deadline math.",
      prompt: "dedupe payments keep latest per payment_id",
      chainId: "airflow-pipeline",
      toolId: "airflow-retry-timeout",
      toolInput: "retries=3, delay=5m, backoff=2, timeout=30m, runtime=12m, schedule=1h",
      ddl: "CREATE TABLE payments (payment_id VARCHAR PRIMARY KEY, amount NUMBER(10,2), updated_at TIMESTAMP)",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "fraud-sql-quality-review",
      title: "SQL quality review of fraud query",
      category: "fraud",
      description: "Slow fraud query: anti-pattern lint, plain-English explanation, naming lint and FK integrity checks before the rewrite.",
      prompt: "daily number of orders by channel from orders, only completed, last 30 days",
      chainId: "sql-quality",
      toolId: "sql-anti-pattern-linter",
      toolInput: "SELECT * FROM orders o, customers c WHERE upper(o.status) = 'PAID' ORDER BY rand() LIMIT 10",
      ddl: "CREATE TABLE orders (order_id NUMBER PRIMARY KEY, customer_id NUMBER NOT NULL, status VARCHAR, total NUMBER(10,2))",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "healthcare-access-security-review",
      title: "Access & security review (PHI tables)",
      category: "healthcare",
      description: "Quarterly access review: audit the grant matrix for PUBLIC/over-privileged roles, network policy, retention purge SQL.",
      prompt: "daily revenue by region from orders, exclude cancelled, incremental",
      chainId: "access-security",
      toolId: "access-matrix-auditor",
      toolInput: "user,role,resource,permission\nalice,ANALYST,PROD.HR.EMPLOYEES,SELECT\nfrank,PUBLIC,PROD.HR.EMPLOYEES,SELECT",
      ddl: "CREATE TABLE employees (employee_id NUMBER PRIMARY KEY, department VARCHAR, updated_at TIMESTAMP)",
      expectedArtifacts: ALL_ARTIFACTS
    },
    // ------------------------------------- ported-tool batches (44 tools)
    {
      id: "ecommerce-databricks-cost-review",
      title: "Databricks job cost for orders ETL",
      category: "ecommerce",
      description: "Orders ETL moving to Databricks: price DBU + VM hours per month before committing the cluster size.",
      prompt: "daily revenue by region from orders, exclude cancelled, incremental",
      chainId: "cost-review",
      toolId: "databricks-cost",
      toolInput: "dbu_per_hour=12\nhours_per_day=10\ndays_per_month=22\nprice_per_dbu=0.55\nvm_cost_per_hour=1.80",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "subscription-fabric-capacity-cost",
      title: "Fabric capacity cost for subscription reporting",
      category: "subscription",
      description: "Size the Azure Fabric capacity (CU) for subscription reporting and price pause/resume hours honestly.",
      prompt: "monthly mrr by plan from subscriptions, only active",
      chainId: "cost-review",
      toolId: "azure-fabric-capacity",
      toolInput: "cu=128\nhours_per_day=12\ndays_per_month=22\nprice_per_cu_hour=0.18",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "marketing-airflow-sla-deadline",
      title: "Latest start for the 07:00 marketing load",
      category: "marketing",
      description: "ROAS dashboard must be ready by 07:00: work back runtime, buffer and upstream delay to the latest safe start.",
      prompt: "daily total spend amount by channel from ad_spend, run every day at 6am",
      chainId: "airflow-pipeline",
      toolId: "pipeline-sla-freshness-deadline",
      toolInput: "deadline=07:00, runtime=45m, buffer=15m, upstream_delay=20m",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "clickstream-curl-api-ingestion",
      title: "Turn the vendor cURL example into Python ingestion",
      category: "clickstream",
      description: "Vendor docs only give a cURL call: convert it to requests code with the secret masked to an env var.",
      prompt: "hourly sessions by channel from clickstream events, last 7 days",
      chainId: "pipeline-from-scratch",
      toolId: "curl-to-python-converter",
      toolInput: "curl -X GET 'https://api.example.com/v1/orders?limit=100' -H 'Authorization: Bearer <redacted>' -H 'Accept: application/json'",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "iot-ndjson-telemetry-convert",
      title: "Convert NDJSON telemetry dump to a table",
      category: "iot",
      description: "Device gateway exports NDJSON: flatten to CSV/JSON array and see the union of keys before loading.",
      prompt: "hourly number of readings by device_type from iot_readings, last 7 days, incremental",
      chainId: "pipeline-from-scratch",
      toolId: "ndjson-converter",
      toolInput: "{\"device_id\":\"D-1\",\"device_type\":\"meter\",\"reading\":42.5}\n{\"device_id\":\"D-2\",\"device_type\":\"meter\",\"reading\":41.9,\"battery_pct\":87}",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "fraud-rowcount-anomaly-threshold",
      title: "Row-count anomaly threshold for card transactions",
      category: "fraud",
      description: "One day landed at 40% of normal volume: derive a defensible alert threshold from history instead of guessing.",
      prompt: "hourly number of transactions by merchant from card_transactions, exclude declined, incremental",
      chainId: "incident-checks",
      toolId: "anomaly-threshold-calculator",
      toolInput: "day,row_count\n2026-12-01,10240\n2026-12-02,10180\n2026-12-03,10310\n2026-12-04,10090\n2026-12-05,10220\n2026-12-06,10150\n2026-12-07,4100\n2026-12-08,10260",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "inventory-spark-skew-estimate",
      title: "Spark skew estimate for inventory join",
      category: "inventory",
      description: "One warehouse holds 22% of movements: estimate shuffle, spill risk and salting/broadcast options before the run.",
      prompt: "hourly number of movements by sku from inventory_movements, last 7 days",
      chainId: "pipeline-from-scratch",
      toolId: "spark-skew-shuffle-estimator",
      toolInput: "800 GB shuffle, 400 partitions, largest key is 22% of the data, 20 executors with 5 cores each, small table 6 GB",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "ecommerce-date-spine-calendar",
      title: "Date spine for zero-filled daily revenue",
      category: "ecommerce",
      description: "Days with no orders vanish from the chart: generate a Snowflake date spine to left-join revenue onto.",
      prompt: "daily revenue by region from orders, exclude cancelled, incremental",
      chainId: "new-dbt-model",
      toolId: "date-spine-generator",
      toolInput: "2026-01-01 to 2026-12-31 daily snowflake",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "marketing-status-case-when",
      title: "CASE WHEN mapping for campaign status",
      category: "marketing",
      description: "Map raw order statuses to reporting buckets with an explicit ELSE instead of hand-typed CASE drift.",
      prompt: "daily conversions by campaign from marketing_touches, exclude test, last 30 days",
      chainId: "sql-quality",
      toolId: "sql-case-when-generator",
      toolInput: "status: paid -> Revenue, pending -> Pipeline, refunded -> Refund, cancelled -> Lost",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "inventory-sku-in-list",
      title: "Build a safe IN list from a SKU paste",
      category: "inventory",
      description: "Ops pasted order ids with duplicates and an apostrophe: dedupe and quote them into a safe IN (...) list.",
      prompt: "daily total quantity by warehouse from inventory_snapshot, incremental",
      chainId: "sql-quality",
      toolId: "sql-in-list-builder",
      toolInput: "ORD-1001\nORD-1002\nO'Brien-7\nORD-1001",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "cdc-dbt-jinja-macro",
      title: "Render a dbt Jinja macro before committing",
      category: "cdc-scd2",
      description: "Column-loop macro for the customer dimension: render it in the playground and eyeball the compiled SQL.",
      prompt: "cdc scd type 2 dimension from customers, key is customer_id, track city and tier",
      chainId: "new-dbt-model",
      toolId: "dbt-jinja-macro-playground",
      toolInput: "vars: env=prod, cols=[customer_id, city, tier]\n---\nselect {% for c in cols %}{{ c }}{% if not loop.last %}, {% endif %}{% endfor %} from {{ ref('stg_customers') }}",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "healthcare-openlineage-event",
      title: "OpenLineage event for the claims mart load",
      category: "healthcare",
      description: "Synthetic claims only: turn the mart INSERT..SELECT into an OpenLineage run event with inputs/outputs.",
      prompt: "monthly total amount by diagnosis_code from claims, only approved",
      chainId: "table-onboarding",
      toolId: "openlineage-event-generator",
      toolInput: "insert into mart.claim_summary (provider_id, total_amount) select provider_id, sum(amount) as total_amount from raw.claims group by provider_id",
      ddl: "CREATE TABLE claims (claim_id NUMBER PRIMARY KEY, provider_id NUMBER, amount NUMBER(12,2), status VARCHAR)",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "clickstream-grok-access-logs",
      title: "Grok pattern for clickstream access logs",
      category: "clickstream",
      description: "Raw access-log lines into a grok pattern with named fields, ready for the log pipeline parser.",
      prompt: "daily number of events by event_type from clickstream, incremental",
      chainId: "incident-checks",
      toolId: "grok-log-pattern-builder",
      toolInput: "203.0.113.7 - alice [10/Oct/2026:13:55:36 +0000] \"GET /api/orders?id=42 HTTP/1.1\" 200 2326 84ms",
      expectedArtifacts: ALL_ARTIFACTS
    },
    // --------------------------------- ported-tool coverage completion
    {
      id: "ecommerce-airflow-connection-uri",
      title: "Masked Airflow connection for the orders database",
      category: "ecommerce",
      description: "New orders DAG needs a Postgres connection: build the URI and AIRFLOW_CONN env var with the password masked, never committed.",
      prompt: "daily revenue by region from orders, exclude cancelled, incremental",
      chainId: "airflow-pipeline",
      toolId: "airflow-connection-uri-builder",
      toolInput: "postgres | orders-db.internal.example.com | 5432 | airflow_ro | ${ORDERS_DB_PASSWORD} | orders_prod | sslmode=require",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "healthcare-cidr-network-policy",
      title: "Network policy for PHI warehouse access",
      category: "healthcare",
      description: "Synthetic ranges only: allow office, VPN and CI runner into the claims warehouse, block a hostile /24, generate Snowflake policy + AWS security-group JSON.",
      prompt: "monthly total amount by diagnosis_code from claims, only approved",
      chainId: "access-security",
      toolId: "cidr-network-policy-generator",
      toolInput: "allow office 203.0.113.24\nallow vpn 198.51.100.0/25\nallow ci-runner 192.0.2.80/32\nblock 45.155.204.0/24\nport 443",
      ddl: "CREATE TABLE claim_events (claim_id NUMBER PRIMARY KEY, provider_id NUMBER, event_at TIMESTAMP)",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "inventory-supplier-csv-detect",
      title: "Detect the supplier stock-count file format",
      category: "inventory",
      description: "Warehouse count file arrived semicolon-delimited with leading-zero bin codes: detect delimiter, types and the VARCHAR trap before loading.",
      prompt: "daily total quantity by warehouse from inventory_snapshot, incremental",
      chainId: "data-quality-observability",
      toolId: "csv-delimiter-encoding-detector",
      toolInput: "sku;warehouse;qty_on_hand;counted_on;bin_code\nSKU-100;BLR-1;42;2026-12-20;0017\nSKU-101;BLR-1;;2026-12-20;0021\nSKU-102;HYD-2;17;2026-12-21;0103",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "ecommerce-revenue-dag-critical-path",
      title: "Revenue mart DAG layers and critical path",
      category: "ecommerce",
      description: "Morning revenue DAG keeps missing its slot: layer the tasks, find the critical path, and get a Mermaid diagram for the runbook.",
      prompt: "daily revenue by region from orders, exclude cancelled, incremental",
      chainId: "dev-utilities",
      toolId: "dag-dependency-visualiser",
      toolInput: "extract_orders -> validate_orders | 18\nvalidate_orders -> build_revenue_mart | 35\nextract_customers | 12\nextract_customers -> build_revenue_mart | 35\nbuild_revenue_mart -> quality_checks | 8\nquality_checks -> publish_dashboard | 3",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "ecommerce-file-drop-checksum",
      title: "Verify the nightly orders file drop",
      category: "ecommerce",
      description: "Vendor drop must match its SHA-256 manifest before the load gate opens: MATCH/MISMATCH per file, computed locally.",
      prompt: "daily revenue by region from orders, exclude cancelled, incremental",
      chainId: "data-quality-observability",
      toolId: "file-checksum-verifier",
      toolInput: "manifest:\norders_2026-12-22.csv  b21ad81e2ae1f4929db3d9a0b71516f7867ca51d2a5a026be315446ef6a37abe\ncustomers_2026-12-22.csv  c5eef037f386b688718a3f01be0623318528f25275c4d1281e9c5899f8e5d00b\n---\nfile: orders_2026-12-22.csv\norder_id,customer_id,total\n2001,501,1299.00\n2002,502,499.00\nfile: customers_2026-12-22.csv\ncustomer_id,region\n501,South\n502,West",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "ecommerce-orders-customers-join",
      title: "Pick the join type: orders to customers",
      category: "ecommerce",
      description: "One order has no customer row and one customer has no orders: see exact row counts per join type and the duplicate-key fan-out warning.",
      prompt: "daily revenue by region from orders, exclude cancelled, incremental",
      chainId: "sql-authoring",
      toolId: "join-visualiser",
      toolInput: "left:\norder_id,customer_id,total,status\n2001,501,1299,paid\n2002,502,499,paid\n2003,599,250,pending\n2004,501,899,shipped\nright:\ncustomer_id,customer_name,region\n501,Asha Rao,South\n502,Ravi Menon,West\n503,Mei Chen,APAC\nkey: customer_id\ntype: left",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "iot-kubernetes-pod-sizing",
      title: "Size KubernetesPodOperator pods for telemetry",
      category: "iot",
      description: "12 parallel telemetry transform pods: requests, limits and namespace quota headroom before the DAG ships.",
      prompt: "hourly number of readings by device_type from iot_readings, last 7 days, incremental",
      chainId: "airflow-pipeline",
      toolId: "kubernetes-pod-operator-calculator",
      toolInput: "cpu=3, memory=8Gi, parallel=12, quota_cpu=48, quota_memory=128Gi",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "subscription-naming-lint",
      title: "Naming lint for the subscription events table",
      category: "subscription",
      description: "Legacy CamelCase DDL landing in the warehouse: lint snake_case, abbreviations and tbl_ prefixes with rename fixes.",
      prompt: "monthly mrr by plan from subscriptions, only active",
      chainId: "sql-quality",
      toolId: "naming-convention-linter",
      toolInput: "CREATE TABLE SubscriptionEvents (EventID NUMBER, cust_id NUMBER, isActive BOOLEAN, eventDate TIMESTAMP, amt NUMBER, tbl_status VARCHAR)",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "marketing-pandas-ddl",
      title: "Warehouse DDL from the campaign DataFrame",
      category: "marketing",
      description: "Analyst prototyped campaign spend in pandas: turn df.dtypes into Snowflake/Postgres/BigQuery CREATE TABLE with type-mapping notes.",
      prompt: "daily conversions by campaign from marketing_touches, exclude test, last 30 days",
      chainId: "table-onboarding",
      toolId: "pandas-to-sql-ddl-generator",
      toolInput: "campaign_id       int64\ncampaign_name     object\nspend_amount      float64\nis_active         bool\nlaunched_at       datetime64[ns]\ndtype: object",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "ecommerce-referential-integrity",
      title: "Orphan checks for orders foreign keys",
      category: "ecommerce",
      description: "No FK constraints in the warehouse, so orphans are silent: generate orphan-row SQL, dbt relationships tests and Soda checks for four keys.",
      prompt: "daily revenue by region from orders, exclude cancelled, incremental",
      chainId: "sql-quality",
      toolId: "referential-integrity-checker",
      toolInput: "order_items.order_id -> orders.order_id\norders.customer_id -> customers.customer_id\npayments.order_id -> orders.order_id\nsubscriptions.plan_id -> plans.plan_id",
      ddl: "CREATE TABLE orders (order_id NUMBER PRIMARY KEY, customer_id NUMBER NOT NULL, total NUMBER(10,2), placed_on TIMESTAMP)",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "healthcare-retention-purge",
      title: "Retention purge for claim events (7 years)",
      category: "healthcare",
      description: "Synthetic claims only: batched purge SQL past the 7-year retention clock, dry-run count first, legal-hold caveat stated.",
      prompt: "monthly total amount by diagnosis_code from claims, only approved",
      chainId: "access-security",
      toolId: "retention-purge-sql-generator",
      toolInput: "purge claim_events older than 2555 days on event_at, batch 5000, snowflake",
      ddl: "CREATE TABLE claim_events (claim_id NUMBER PRIMARY KEY, provider_id NUMBER, event_at TIMESTAMP)",
      expectedArtifacts: ALL_ARTIFACTS
    },
    {
      id: "ecommerce-revenue-query-explainer",
      title: "Explain the monthly revenue query before review",
      category: "ecommerce",
      description: "Inherited revenue SQL: sources, join, grain and fan-out/DISTINCT risks in pipeline terms before it goes into the mart.",
      prompt: "daily revenue by region from orders, exclude cancelled, incremental",
      chainId: "sql-quality",
      toolId: "sql-query-explainer",
      toolInput: "SELECT c.region, date_trunc('month', o.placed_at) AS month, count(distinct o.order_id) AS orders, sum(o.total) AS revenue FROM orders o LEFT JOIN customers c ON c.customer_id = o.customer_id WHERE o.status <> 'cancelled' GROUP BY 1, 2",
      expectedArtifacts: ALL_ARTIFACTS
    }
  ];

  var CATEGORIES = [];
  SCENARIOS.forEach(function (s) {
    if (CATEGORIES.indexOf(s.category) === -1) CATEGORIES.push(s.category);
  });

  function copy(s) {
    var out = {};
    Object.keys(s).forEach(function (k) {
      out[k] = Array.isArray(s[k]) ? s[k].slice() : s[k];
    });
    return out;
  }

  // filter: undefined | category string | {category, chainId, toolId}
  function listScenarios(filter) {
    var f = {};
    if (typeof filter === "string") f.category = filter;
    else if (filter && typeof filter === "object") f = filter;
    else if (filter != null) {
      throw new Error("listScenarios filter must be a category string or {category, chainId, toolId}");
    }
    return SCENARIOS.filter(function (s) {
      if (f.category && s.category !== f.category) return false;
      if (f.chainId && s.chainId !== f.chainId) return false;
      if (f.toolId && s.toolId !== f.toolId) return false;
      return true;
    }).map(copy);
  }

  function getScenario(id) {
    for (var i = 0; i < SCENARIOS.length; i++) {
      if (SCENARIOS[i].id === id) return copy(SCENARIOS[i]);
    }
    throw new Error("unknown scenario '" + id + "' — known ids: " +
      SCENARIOS.map(function (s) { return s.id; }).join(", "));
  }

  // Token-AND search over id/title/category/description/prompt;
  // title hits rank first. Empty query returns everything.
  function searchScenarios(q) {
    var tokens = String(q == null ? "" : q).toLowerCase()
      .split(/[^a-z0-9]+/).filter(Boolean);
    if (!tokens.length) return listScenarios();
    var scored = [];
    SCENARIOS.forEach(function (s) {
      var title = s.title.toLowerCase();
      var hay = (s.id + " " + s.title + " " + s.category + " " +
        s.description + " " + s.prompt).toLowerCase();
      var ok = tokens.every(function (t) { return hay.indexOf(t) !== -1; });
      if (!ok) return;
      var score = tokens.filter(function (t) {
        return title.indexOf(t) !== -1;
      }).length;
      scored.push({ s: s, score: score });
    });
    scored.sort(function (a, b) { return b.score - a.score; });
    return scored.map(function (x) { return copy(x.s); });
  }

  return {
    SCENARIOS: SCENARIOS.map(copy),
    CATEGORIES: CATEGORIES.slice(),
    listScenarios: listScenarios,
    getScenario: getScenario,
    searchScenarios: searchScenarios
  };
});
