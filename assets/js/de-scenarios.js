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
