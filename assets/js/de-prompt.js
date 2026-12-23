/*
 * Stackpile DE tools: prompt-to-code engine.
 *
 * Engineers start from intent ("daily revenue by region from orders,
 * exclude cancelled, incremental"), not from a blank model file. This
 * module parses that intent deterministically and generates the dbt
 * model, schema.yml, Soda checks, Airflow DAG, Snowflake SQL and
 * PySpark job for it — one parse, every artifact, consistent names.
 *
 * Deterministic core only: no DOM, no network, no AI. The rules that
 * keep it honest (accelerator_tool_depth skill):
 *  - never invent columns: a name the prompt did not give becomes a
 *    clearly-named placeholder (event_at, unique_key_column, ...) and
 *    a TODO the user must resolve before running anything;
 *  - every derivation is listed in `assumptions`, everything the
 *    parser could not place is listed in `unknowns` — nothing is
 *    guessed silently;
 *  - garbage prompts throw loudly with an example that works when
 *    followed literally, instead of emitting plausible nonsense.
 *
 * UMD: window.DePrompt in browser, module.exports in Node tests.
 */
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.DePrompt = api;
})(typeof self !== "undefined" ? self : typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  // ------------------------------------------------------------- lexicons
  var STATUS_VALUES = ["cancelled", "canceled", "refunded", "pending",
    "completed", "complete", "paid", "unpaid", "shipped", "delivered",
    "failed", "active", "inactive", "deleted", "test", "draft",
    "approved", "rejected", "expired", "returned", "chargeback",
    "fraud", "spam", "void", "voided", "archived", "trial", "churned"];
  // Bare metric nouns: the prompt named a measure, not a column, so the
  // word itself becomes the placeholder column and is flagged TODO.
  var METRIC_NOUNS = ["revenue", "sales", "amount", "quantity", "price",
    "cost", "profit", "margin", "discount", "tax", "sessions", "users",
    "orders", "clicks", "impressions", "conversions", "signups",
    "payments", "transactions", "events", "visits", "downloads",
    "subscribers", "balance", "gmv", "arr", "mrr", "churn"];
  var COUNTABLE = { sessions: 1, users: 1, orders: 1, clicks: 1,
    impressions: 1, conversions: 1, signups: 1, payments: 1,
    transactions: 1, events: 1, visits: 1, downloads: 1, subscribers: 1 };
  var DIMENSION_WORDS = ["region", "country", "city", "state", "channel",
    "category", "product", "customer", "store", "platform", "device",
    "status", "currency", "segment", "campaign", "warehouse", "supplier",
    "department", "team", "plan", "tier", "source", "medium", "browser",
    "os", "language", "brand", "sku", "account", "user", "employee"];
  var TIME_UNITS = { hour: "hour", hourly: "hour", day: "day", daily: "day",
    week: "week", weekly: "week", month: "month", monthly: "month",
    quarter: "quarter", quarterly: "quarter", year: "year", yearly: "year" };
  var STOP = { the: 1, a: 1, an: 1, of: 1, to: 1, for: 1, and: 1, or: 1,
    with: 1, into: 1, from: 1, by: 1, per: 1, on: 1, in: 1, at: 1,
    that: 1, this: 1, all: 1, each: 1, every: 1, me: 1, please: 1,
    create: 1, build: 1, make: 1, generate: 1, write: 1, give: 1,
    model: 1, table: 1, pipeline: 1, job: 1, report: 1, data: 1,
    dimension: 1, run: 1, runs: 1, running: 1, schedule: 1, scheduled: 1,
    total: 1, sum: 1, count: 1, average: 1, latest: 1, keep: 1 };

  function snake(s) {
    return String(s == null ? "" : s).trim().toLowerCase()
      .replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  }
  function isIdent(s) { return /^[a-z_][a-z0-9_]*$/.test(s || ""); }
  function uniq(list) {
    var seen = {}, out = [];
    list.forEach(function (x) { if (!seen[x]) { seen[x] = 1; out.push(x); } });
    return out;
  }
  function singular(w) {
    if (/ies$/.test(w)) return w.slice(0, -3) + "y";
    if (/ses$/.test(w)) return w.slice(0, -2);
    if (/s$/.test(w) && !/ss$/.test(w)) return w.slice(0, -1);
    return w;
  }

  // ------------------------------------------------------------- parsing
  /*
   * parseIntent(prompt) -> intent object (see header). Throws on empty
   * or unrecognisable prompts. Recognisable = at least one of: a named
   * source, a metric, a dimension, an SCD/dedupe/incremental/freshness
   * instruction. Everything extracted is traceable to words in the
   * prompt; everything derived is in assumptions; everything else the
   * prompt asked for but we cannot place is in unknowns.
   */
  function parseIntent(prompt) {
    var raw = String(prompt == null ? "" : prompt).trim();
    if (!raw) {
      throw new Error("Empty prompt. Describe the output you want, e.g. " +
        "'daily revenue by region from orders, exclude cancelled, incremental'.");
    }
    var text = " " + raw.toLowerCase().replace(/\s+/g, " ") + " ";
    var assumptions = [], unknowns = [], todos = [];
    var consumed = []; // [start,end] spans already explained, for unknowns
    function eat(re) {
      var m = text.match(re);
      if (m) consumed.push([m.index, m.index + m[0].length]);
      return m;
    }
    function eatAll(re) {
      var out = [], m, g = new RegExp(re.source, "g");
      while ((m = g.exec(text)) !== null) {
        out.push(m); consumed.push([m.index, m.index + m[0].length]);
        if (m.index === g.lastIndex) g.lastIndex++;
      }
      return out;
    }

    // ---- schedule (before time-window: "every day at 2am" is a schedule)
    var schedule = null, m;
    if ((m = eat(/\bcron[:\s]+([0-9*\/,\-]+ [0-9*\/,\-]+ [0-9*\/,\-]+ [0-9*\/,\-]+ [0-9*\/,\-]+)/))) {
      schedule = { cron: m[1], label: "cron " + m[1], raw: m[0].trim() };
    } else if ((m = eat(/\bevery (\d+) (minute|minutes|hour|hours)\b/))) {
      var n = parseInt(m[1], 10);
      schedule = { cron: m[2].indexOf("minute") === 0 ? "*/" + n + " * * * *" : "0 */" + n + " * * *",
        label: "every " + n + " " + m[2], raw: m[0].trim() };
    } else if ((m = eat(/\b(?:every day|each day|every morning|every night|daily at|run daily)(?: at (\d{1,2})(?::(\d{2}))?\s*(am|pm)?)?\b/))) {
      var hh = m[1] ? parseInt(m[1], 10) : 6, mm = m[2] ? parseInt(m[2], 10) : 0;
      if (m[3] === "pm" && hh < 12) hh += 12;
      if (m[3] === "am" && hh === 12) hh = 0;
      if (!m[1]) assumptions.push("Schedule time not given; assumed 06:00 daily — change in the DAG.");
      schedule = { cron: mm + " " + hh + " * * *", label: "daily at " +
        (hh < 10 ? "0" : "") + hh + ":" + (mm < 10 ? "0" : "") + mm, raw: m[0].trim() };
    } else if ((m = eat(/\b(?:every hour|run hourly|schedule hourly)\b/))) {
      schedule = { cron: "0 * * * *", label: "hourly", raw: m[0].trim() };
    } else if ((m = eat(/\b(?:weekdays|every weekday|monday to friday)(?: at (\d{1,2})(?::(\d{2}))?\s*(am|pm)?)?\b/))) {
      var wh = m[1] ? parseInt(m[1], 10) : 6, wm = m[2] ? parseInt(m[2], 10) : 0;
      if (m[3] === "pm" && wh < 12) wh += 12;
      schedule = { cron: wm + " " + wh + " * * 1-5", label: "weekdays", raw: m[0].trim() };
    } else if ((m = eat(/\b(?:every week|run weekly)(?: on (monday|tuesday|wednesday|thursday|friday|saturday|sunday))?\b/))) {
      var dow = { sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6 };
      schedule = { cron: "0 6 * * " + (m[1] ? dow[m[1]] : 1),
        label: "weekly" + (m[1] ? " on " + m[1] : ""), raw: m[0].trim() };
    }

    // ---- freshness SLA
    var freshness = null;
    if ((m = eat(/\b(?:fresh(?:ness)?(?: sla)?|alert if|warn if)[^.]*?(?:within|under|less than|older than|max(?:imum)?(?: age)? of?)\s*(\d+(?:\.\d+)?)\s*(minute|minutes|hour|hours|day|days)\b/)) ||
        (m = eat(/\bdata (?:must be |should be )?fresh within (\d+(?:\.\d+)?)\s*(minute|minutes|hour|hours|day|days)\b/))) {
      var fv = parseFloat(m[1]);
      var hours = m[2].indexOf("minute") === 0 ? fv / 60 : m[2].indexOf("day") === 0 ? fv * 24 : fv;
      freshness = { maxAgeHours: hours, raw: m[0].trim() };
    }

    // ---- SCD
    var scd = null;
    if ((m = eat(/\b(?:scd\s*(?:type\s*)?([12])|slowly changing dimension(?: type ([12]))?|track history|keep history|historical dimension)\b/))) {
      var st = parseInt(m[1] || m[2] || "2", 10);
      scd = { type: st, key: null, trackedColumns: [], raw: m[0].trim() };
      if (!m[1] && !m[2]) assumptions.push("SCD type not stated; 'track history' read as Type 2.");
    }

    // ---- dedupe
    var dedupe = null;
    if ((m = eat(/\b(?:dedupe|deduplicate|de-duplicate|remove duplicates|distinct on)\b(?:[^.]*?\b(?:per|by|on) ([a-z][a-z0-9_ ]*?))?(?=[,.;]|$| keep| latest| earliest)/)) ||
        (m = eat(/\bkeep (?:the )?(latest|earliest|first|last)(?: record| row)?(?: per ([a-z][a-z0-9_]*))?\b/))) {
      dedupe = { enabled: true, key: null, keep: "latest", orderBy: null, raw: m[0].trim() };
      if (/earliest|first/.test(m[0])) dedupe.keep = "earliest";
      var dk = (m[2] || m[1] || "").trim();
      if (dk && isIdent(snake(dk)) && !STOP[snake(dk)]) dedupe.key = snake(dk);
    }
    if ((m = eat(/\blatest (?:record |row )?per ([a-z][a-z0-9_]*)\b/))) {
      dedupe = dedupe || { enabled: true, key: null, keep: "latest", orderBy: null, raw: m[0].trim() };
      dedupe.key = snake(m[1]); dedupe.keep = "latest";
    }

    // ---- incremental / keys / watermark
    var incremental = { enabled: false, uniqueKey: null, watermarkColumn: null, strategy: null };
    if (eat(/\bincremental(?:ly)?\b/)) incremental.enabled = true;
    if ((m = eat(/\bmerge on ([a-z][a-z0-9_]*)\b/))) {
      incremental.enabled = true; incremental.uniqueKey = snake(m[1]); incremental.strategy = "merge";
    }
    if ((m = eat(/\bunique[_ ]key[:\s]+([a-z][a-z0-9_]*)\b/))) incremental.uniqueKey = snake(m[1]);
    if ((m = eat(/\bkey(?:ed)? (?:is|on|by) ([a-z][a-z0-9_]*)\b/))) {
      if (!incremental.uniqueKey) incremental.uniqueKey = snake(m[1]);
    }
    if ((m = eat(/\bwatermark[:\s]+([a-z][a-z0-9_]*)\b/)) ||
        (m = eat(/\b(?:updated|changed|modified) since (?:last run|the last run)\b/))) {
      incremental.enabled = true;
      if (m[1]) incremental.watermarkColumn = snake(m[1]);
    }
    if (eat(/\bappend[- ]only\b/)) { incremental.enabled = true; incremental.strategy = "append"; }
    if (eat(/\bfull refresh\b/)) { incremental.enabled = false; incremental.strategy = "full_refresh"; }

    // ---- source & target
    var source = { name: null, kind: "unknown", raw: null };
    if ((m = eat(/\btopic[:\s]+([a-z][a-z0-9_.\-]*)/))) {
      source = { name: m[1], kind: "topic", raw: m[0].trim() };
    } else if ((m = eat(/\bfrom (?:the )?([a-z][a-z0-9_]*(?:\.[a-z][a-z0-9_]*)?)(?: table)?\b/)) ||
               (m = eat(/\bsource[:\s]+([a-z][a-z0-9_]*(?:\.[a-z][a-z0-9_]*)?)\b/)) ||
               (m = eat(/\b([a-z][a-z0-9_]*) table\b/))) {
      if (!STOP[m[1]]) source = { name: m[1], kind: "table", raw: m[0].trim() };
    }
    if (!source.name && (m = eat(/\b(?:dedupe|deduplicate|de-duplicate) ([a-z][a-z0-9_]*)\b/))) {
      if (!STOP[m[1]]) source = { name: m[1], kind: "table", raw: m[0].trim() };
    }
    var target = { name: null, explicit: false };
    if ((m = eat(/\b(?:into\s+|target[:\s]+|called\s+|named\s+|output[:\s]+|create (?:a )?(?:model|table|view)[:\s]+)([a-z][a-z0-9_]*)\b/))) {
      if (!STOP[m[1]]) target = { name: snake(m[1]), explicit: true };
    }

    // ---- time window / grain time
    var timeWindow = null;
    if ((m = eat(/\blast (\d+) (day|days|hour|hours|week|weeks|month|months)\b/))) {
      timeWindow = { kind: "last_n", value: parseInt(m[1], 10),
        unit: singular(m[2]), column: null, raw: m[0].trim() };
    } else if (eat(/\byesterday\b/)) {
      timeWindow = { kind: "yesterday", column: null, raw: "yesterday" };
    } else if (eat(/\btoday\b/)) {
      timeWindow = { kind: "today", column: null, raw: "today" };
    }
    var grainTime = null;
    eatAll(/\b(hourly|daily|weekly|monthly|quarterly|yearly|per hour|per day|per week|per month|each day|each hour)\b/)
      .forEach(function (mm) {
        var w = mm[1].replace("per ", "").replace("each ", "");
        if (!grainTime && TIME_UNITS[w]) grainTime = TIME_UNITS[w];
      });
    if ((m = eat(/\btime (?:column|col)[:\s]+([a-z][a-z0-9_]*)\b/)) ||
        (m = eat(/\bby (?:date|day|month) (?:of|on) ([a-z][a-z0-9_]*)\b/))) {
      if (!timeWindow) timeWindow = { kind: "grain_only", column: snake(m[1]) };
      else timeWindow.column = snake(m[1]);
    }

    // ---- dimensions: by/per/grouped by X (, Y and Z)
    var dimensions = [];
    function addDimension(name) {
      var d = snake(name);
      if (!d || STOP[d] || TIME_UNITS[d] || d === "distinct" || d === "unique") return;
      if (dimensions.some(function (x) { return x.name === d; })) return;
      var known = DIMENSION_WORDS.indexOf(d) !== -1 || /_id$/.test(d) || /_name$/.test(d);
      dimensions.push({ name: d, known: known });
      if (!known) todos.push("Dimension '" + d + "' was named in the prompt but is not a " +
        "recognised column name — confirm it exists on the source (rename in the model if not).");
    }
    eatAll(/\b(?:grouped by|split by|broken down by|by|per) ([a-z][a-z0-9_]*(?:\s*(?:,|and)\s*[a-z][a-z0-9_]*)*)/)
      .forEach(function (mm) {
        // "by" is overloaded (order by, merge on handled earlier, "by 2am"
        // is schedule). Only accept lists of plausible column words.
        mm[1].split(/\s*(?:,|and)\s*/).forEach(function (part) {
          part = part.trim();
          if (/^(asc|desc|the|a|an|distinct|unique)$/.test(part)) return;
          if (part.split(" ").length === 1) addDimension(part);
        });
      });
    if ((m = eat(/\bone row per ([a-z][a-z0-9_]*(?:\s*(?:,|and)\s*[a-z][a-z0-9_]*)*)/))) {
      m[1].split(/\s*(?:,|and)\s*/).forEach(function (p) { addDimension(p.trim()); });
      assumptions.push("Grain read from 'one row per ...': " +
        dimensions.map(function (d) { return d.name; }).join(", ") + ".");
    }
    // A dimension that is really the dedupe/scd key is not a grouping dim.
    if (dedupe && dedupe.key) {
      dimensions = dimensions.filter(function (d) { return d.name !== dedupe.key; });
    }

    // ---- filters
    var filters = [];
    function addFilter(column, op, values, rawF) {
      filters.push({ column: column, op: op, values: values, raw: rawF });
    }
    // where col = 'v' / col > 100 / col is not null
    eatAll(/\bwhere ([a-z][a-z0-9_]*) (=|!=|<>|>=|<=|>|<) ('[^']*'|\d+(?:\.\d+)?|[a-z][a-z0-9_]*)/)
      .forEach(function (mm) {
        addFilter(snake(mm[1]), mm[2], [mm[3].replace(/'/g, "")], mm[0].trim());
      });
    // exclude/excluding/without <status> [orders/rows/records]
    eatAll(/\b(?:exclude|excluding|without|drop|remove|filter out|no) ([a-z][a-z0-9_]*)(?: (?:orders|rows|records|users|customers|payments|transactions|events))?\b/)
      .forEach(function (mm) {
        var v = mm[1];
        if (v === "duplicates") return; // dedupe, handled above
        if (STATUS_VALUES.indexOf(v) !== -1) {
          addFilter("status", "exclude", [v], mm[0].trim());
          assumptions.push("'" + mm[0].trim() + "' read as status != '" + v +
            "' — confirm the status column name and value spelling.");
        } else if (!STOP[v]) {
          addFilter(v, "exclude_value_unknown", [], mm[0].trim());
          todos.push("Filter '" + mm[0].trim() + "': '" + v + "' is not a known status " +
            "value, so no column was guessed — fill in the real column/value in the model.");
        }
      });
    // only <status> / status is <value> / status = <value> (unquoted)
    eatAll(/\bonly ([a-z][a-z0-9_]*)(?: (?:orders|rows|records|users|customers|payments|transactions|events))?\b/)
      .forEach(function (mm) {
        if (STATUS_VALUES.indexOf(mm[1]) !== -1) {
          addFilter("status", "only", [mm[1]], mm[0].trim());
          assumptions.push("'" + mm[0].trim() + "' read as status = '" + mm[1] +
            "' — confirm the status column name and value spelling.");
        }
      });
    eatAll(/\bstatus (?:is|=|equals) ([a-z][a-z0-9_]*)\b/).forEach(function (mm) {
      addFilter("status", "only", [mm[1]], mm[0].trim());
    });
    // greater/less than N on a named column: "amount greater than 100"
    eatAll(/\b([a-z][a-z0-9_]*) (?:greater than|more than|above|over) (\d+(?:\.\d+)?)\b/)
      .forEach(function (mm) { addFilter(snake(mm[1]), ">", [mm[2]], mm[0].trim()); });
    eatAll(/\b([a-z][a-z0-9_]*) (?:less than|below|under) (\d+(?:\.\d+)?)\b/)
      .forEach(function (mm) { addFilter(snake(mm[1]), "<", [mm[2]], mm[0].trim()); });

    // ---- metrics
    var metrics = [];
    function addMetric(agg, column, alias, known, rawM) {
      if (metrics.some(function (x) { return x.alias === alias; })) return;
      metrics.push({ agg: agg, column: column, alias: alias, known: known, raw: rawM });
      if (!known) todos.push("Metric '" + alias + "': the prompt named a measure, not a " +
        "column — '" + column + "' is a placeholder; point it at the real source column.");
    }
    // explicit: sum/total/average/avg/min/max/count of <column>
    var AGGWORDS = { sum: "sum", total: "sum", average: "avg", avg: "avg",
      mean: "avg", minimum: "min", min: "min", maximum: "max", max: "max",
      count: "count" };
    eatAll(/\b(sum|total|average|avg|mean|minimum|min|maximum|max|count) of ([a-z][a-z0-9_]*)\b/)
      .forEach(function (mm) {
        var agg = AGGWORDS[mm[1]], col = snake(mm[2]);
        if (COUNTABLE[col] && agg === "count") {
          addMetric("count", "*", singular(col) + "_count", true, mm[0].trim());
          assumptions.push("'count of " + col + "' read as count(*) — use " +
            "count(distinct <id>) if rows can repeat.");
        } else {
          // Column explicitly named by the user: not invented.
          addMetric(agg, col, agg + "_" + col, true, mm[0].trim());
        }
      });
    eatAll(/\b(?:distinct|unique) ([a-z][a-z0-9_]*)\b/).forEach(function (mm) {
      var col = snake(mm[1]);
      if (col === "key" || col === "on") return;
      addMetric("count_distinct", col, "distinct_" + col, true, mm[0].trim());
    });
    eatAll(/\bnumber of ([a-z][a-z0-9_]*)\b/).forEach(function (mm) {
      var col = snake(mm[1]);
      addMetric("count", "*", singular(col) + "_count", true, mm[0].trim());
      assumptions.push("'number of " + col + "' read as count(*) — use " +
        "count(distinct <id>) if rows can repeat.");
    });
    eatAll(/\b(?:sum|total|average|avg) ([a-z][a-z0-9_]*)\b/);
    // bare metric nouns not already covered
    METRIC_NOUNS.forEach(function (noun) {
      var re = new RegExp("\\b" + noun + "\\b");
      var mm = text.match(re);
      if (!mm) return;
      consumed.push([mm.index, mm.index + mm[0].length]);
      if (metrics.some(function (x) { return x.column === noun || x.alias.indexOf(noun) !== -1; })) return;
      if (source.name && source.name.split(".").pop() === noun) {
        // "from orders" alone is a source; "daily orders by region from
        // orders" names the metric too. A second occurrence only counts
        // in metric position (after a grain/quantity word, before by/per)
        // — "incremental orders from raw.orders" is a subject, not a metric.
        var outside = source.raw ? text.replace(source.raw, " ") : text;
        var metricPos = new RegExp("\\b(?:daily|hourly|weekly|monthly|total|number of) " +
          noun + "\\b|\\b" + noun + " (?:by|per)\\b");
        if (!metricPos.test(outside)) return;
      }
      // "from clickstream events": noun glued to the source name is part
      // of the source phrase, not a second metric.
      if (source.name && text.indexOf(source.name + " " + noun) !== -1 &&
          (text.match(new RegExp("\\b" + noun + "\\b", "g")) || []).length < 2) return;
      if (COUNTABLE[noun]) {
        addMetric("count", "*", singular(noun) + "_count", true, noun);
        assumptions.push("'" + noun + "' read as count(*) aliased " + singular(noun) +
          "_count — use count(distinct <id>) if rows can repeat.");
      } else {
        addMetric("sum", noun, "total_" + noun, false, noun);
      }
    });

    // ---- SCD key / tracked columns
    if (scd) {
      if (incremental.uniqueKey) scd.key = incremental.uniqueKey;
      else if (dimensions.length) { /* key may be a dimension word */ }
      if ((m = eat(/\btrack(?:ing)? (?:changes (?:to|in) )?([a-z][a-z0-9_]*(?:\s*(?:,|and)\s*[a-z][a-z0-9_]*)*)/))) {
        scd.trackedColumns = m[1].split(/\s*(?:,|and)\s*/).map(snake).filter(isIdent);
      }
      if (!scd.key && source.name) {
        scd.key = singular(source.name.split(".").pop()) + "_id";
        todos.push("SCD business key not named; '" + scd.key + "' is a placeholder " +
          "derived from the source name — confirm the real key.");
      }
      if (!scd.trackedColumns.length) {
        todos.push("SCD tracked columns not named — list the attributes whose history " +
          "matters; the generator emits a placeholder column list.");
      }
    }
    if (dedupe && !dedupe.key) {
      if (incremental.uniqueKey) dedupe.key = incremental.uniqueKey;
      else {
        dedupe.key = "unique_key_column";
        todos.push("Dedupe key not named; 'unique_key_column' is a placeholder — " +
          "set the real key the latest row is kept per.");
      }
    }
    if (dedupe && !dedupe.orderBy) {
      dedupe.orderBy = "updated_at";
      todos.push("Dedupe ordering column not named; 'updated_at' is a placeholder — " +
        "point it at the real recency column.");
    }

    // ---- recognisable? garbage is loud
    var signals = (source.name ? 1 : 0) + metrics.length + dimensions.length +
      filters.length + (scd ? 1 : 0) + (dedupe ? 1 : 0) +
      (incremental.enabled ? 1 : 0) + (freshness ? 1 : 0) + (grainTime ? 1 : 0);
    if (!signals) {
      throw new Error("Could not find a source, metric, dimension or instruction in " +
        "that prompt, so nothing was generated. Try naming what to build, e.g. " +
        "'daily revenue by region from orders, exclude cancelled, incremental' or " +
        "'dedupe payments keep latest per payment_id'.");
    }

    // ---- placeholders for what generation needs but prompt did not give
    if (!source.name) {
      source = { name: "source_table", kind: "unknown", raw: null };
      todos.push("Source not named; 'source_table' is a placeholder — set the real " +
        "source table/topic before running.");
    }
    var timeColumn = (timeWindow && timeWindow.column) || null;
    if ((grainTime || timeWindow) && !timeColumn) {
      timeColumn = "event_at";
      todos.push("Time column not named; 'event_at' is a placeholder — point it at " +
        "the real event/created timestamp column.");
    }
    if (incremental.enabled && !incremental.uniqueKey && !scd) {
      incremental.uniqueKey = "unique_key_column";
      todos.push("Incremental unique key not named; 'unique_key_column' is a " +
        "placeholder — set the real merge key.");
    }
    if (incremental.enabled && !incremental.watermarkColumn) {
      incremental.watermarkColumn = timeColumn || "updated_at";
      assumptions.push("Incremental watermark assumed to be '" +
        incremental.watermarkColumn + "' — confirm it only moves forward.");
    }
    if (!target.name) {
      var base = singular(source.name.split(".").pop());
      target.name = scd ? "dim_" + base
        : dedupe && !metrics.length ? base + "_deduped"
        : metrics.length ? "agg_" + base + (grainTime ? "_" + grainTime : "")
        : "fct_" + base;
      assumptions.push("Target name not given; derived '" + target.name + "'.");
    }
    if (!metrics.length && !scd && !dedupe) {
      unknowns.push("No metric found — generated output is a filtered row-level " +
        "model; add e.g. 'total amount' or 'number of orders' for an aggregate.");
    }

    // ---- unknowns: content words no rule explained
    var chars = text.split("");
    consumed.forEach(function (span) {
      for (var i = span[0]; i < span[1] && i < chars.length; i++) chars[i] = " ";
    });
    var leftover = uniq(chars.join("").replace(/[^a-z0-9_ ]/g, " ").split(/\s+/)
      .filter(function (w) { return w.length > 2 && !STOP[w] && !TIME_UNITS[w]; }));
    // Words already represented as source/metric/dimension/filter names
    // are explained even if their span was not consumed.
    var explained = {};
    [source.name, target.name].forEach(function (x) { if (x) explained[x.split(".").pop()] = 1; });
    metrics.forEach(function (x) { explained[x.column] = 1; explained[x.alias] = 1; });
    dimensions.forEach(function (x) { explained[x.name] = 1; });
    filters.forEach(function (x) { explained[x.column] = 1; x.values.forEach(function (v) { explained[v] = 1; }); });
    leftover = leftover.filter(function (w) { return !explained[w]; });
    if (leftover.length) {
      unknowns.push("Not understood (ignored, not guessed): " + leftover.join(", ") +
        ". Rephrase those parts or add them by hand.");
    }

    return {
      prompt: raw,
      source: source,
      target: target,
      grain: { time: grainTime, columns: dimensions.map(function (d) { return d.name; }) },
      metrics: metrics,
      dimensions: dimensions,
      filters: filters,
      timeWindow: timeWindow,
      timeColumn: timeColumn,
      incremental: incremental,
      dedupe: dedupe,
      scd: scd,
      schedule: schedule,
      freshness: freshness,
      assumptions: assumptions,
      unknowns: unknowns,
      todos: todos
    };
  }

  function asIntent(x) { return typeof x === "string" ? parseIntent(x) : x; }
  function header(it, style) {
    var c = style === "hash" ? "# " : "-- ";
    var lines = [c + "Generated by Stackpile prompt-to-code from: \"" + it.prompt + "\"",
      c + "Deterministic draft — review before running."];
    it.assumptions.forEach(function (a) { lines.push(c + "Assumption: " + a); });
    it.todos.forEach(function (t) { lines.push(c + "TODO: " + t); });
    it.unknowns.forEach(function (u) { lines.push(c + "Unknown: " + u); });
    return lines.join("\n");
  }
  function result(it, code, extraTodos) {
    return { code: code, assumptions: it.assumptions.slice(),
      todos: it.todos.concat(extraTodos || []), unknowns: it.unknowns.slice() };
  }
  function sourceRef(it) {
    // Qualified name = warehouse table; bare name = dbt source placeholder.
    return it.source.name.indexOf(".") !== -1
      ? it.source.name
      : "{{ source('raw', '" + it.source.name + "') }}";
  }
  function filterSql(it, indent) {
    var pad = indent || "    ";
    return it.filters.filter(function (f) { return f.op !== "exclude_value_unknown"; })
      .map(function (f) {
        if (f.op === "exclude") return pad + "and " + f.column + " != '" + f.values[0] + "'";
        if (f.op === "only") return pad + "and " + f.column + " = '" + f.values[0] + "'";
        var v = /^\d/.test(f.values[0]) ? f.values[0] : "'" + f.values[0] + "'";
        return pad + "and " + f.column + " " + f.op + " " + v;
      }).join("\n");
  }
  function timeFilterSql(it, indent) {
    var pad = indent || "    ", tw = it.timeWindow, col = it.timeColumn;
    if (!tw || !col || tw.kind === "grain_only") return "";
    if (tw.kind === "last_n") {
      var unit = tw.unit === "day" ? "day" : tw.unit;
      return pad + "and " + col + " >= current_date - interval '" + tw.value + " " + unit + "'";
    }
    if (tw.kind === "yesterday") return pad + "and cast(" + col + " as date) = current_date - 1";
    if (tw.kind === "today") return pad + "and cast(" + col + " as date) = current_date";
    return "";
  }
  function metricSql(met) {
    if (met.agg === "count") return "count(*) as " + met.alias;
    if (met.agg === "count_distinct") return "count(distinct " + met.column + ") as " + met.alias;
    return met.agg + "(" + met.column + ") as " + met.alias;
  }

  // ------------------------------------------------------------- dbt model
  function toDbtModel(x) {
    var it = asIntent(x), extra = [];
    var materialized = it.incremental.enabled ? "incremental"
      : it.scd ? "table" : it.metrics.length ? "table" : "view";
    var cfg = ["{{ config(", "    materialized='" + materialized + "'"];
    if (it.incremental.enabled) {
      cfg.push("    , unique_key='" + it.incremental.uniqueKey + "'");
      cfg.push("    , incremental_strategy='" + (it.incremental.strategy === "append" ? "append" : "merge") + "'");
      cfg.push("    , on_schema_change='append_new_columns'");
    }
    cfg.push(") }}");
    if (it.source.name.indexOf(".") === -1) {
      extra.push("Declare source 'raw." + it.source.name + "' in your sources.yml " +
        "(or switch to ref() if it is another model).");
    }
    var dims = it.dimensions.map(function (d) { return d.name; });
    var selectCols = [];
    if (it.grain.time) selectCols.push("date_trunc('" + it.grain.time + "', " + it.timeColumn + ") as " + it.grain.time + "_start");
    dims.forEach(function (d) { selectCols.push(d); });
    it.metrics.forEach(function (met) { selectCols.push(metricSql(met)); });
    if (!it.metrics.length && !it.scd) selectCols.push("*  -- row-level: no metric was named");
    if (it.scd) {
      var tracked = it.scd.trackedColumns.length ? it.scd.trackedColumns : ["tracked_attribute"];
      selectCols = [it.scd.key].concat(tracked);
      if (it.scd.type === 2) {
        selectCols.push("cast(current_date as date) as effective_from",
          "cast(null as date) as effective_to", "true as is_current");
        extra.push("SCD2 history merge (expire changed rows, insert new versions) " +
          "is not generated from a prompt alone — use a dbt snapshot on " + it.scd.key +
          " or the SCD2 merge tool, then point this model at it.");
      }
    }
    var groupBy = [];
    if (it.metrics.length) {
      var n = (it.grain.time ? 1 : 0) + dims.length;
      for (var i = 1; i <= n; i++) groupBy.push(i);
    }
    var body = [header(it), "", cfg.join("\n"), "",
      "with source as (",
      "    select * from " + sourceRef(it),
      "    where 1 = 1"];
    var fs = filterSql(it), ts = timeFilterSql(it);
    if (fs) body.push(fs);
    if (ts) body.push(ts);
    if (it.incremental.enabled) {
      body.push("    {% if is_incremental() %}",
        "    and " + it.incremental.watermarkColumn + " > (select max(" +
          it.incremental.watermarkColumn + ") from {{ this }})",
        "    {% endif %}");
    }
    body.push(")");
    if (it.dedupe) {
      body.push(", deduped as (",
        "    select * from source",
        "    qualify row_number() over (partition by " + it.dedupe.key +
          " order by " + it.dedupe.orderBy + (it.dedupe.keep === "latest" ? " desc" : " asc") + ") = 1",
        ")");
    }
    body.push(", final as (",
      "    select");
    selectCols.forEach(function (c, i) {
      body.push("        " + c + (i < selectCols.length - 1 ? "," : ""));
    });
    body.push("    from " + (it.dedupe ? "deduped" : "source"));
    if (groupBy.length) body.push("    group by " + groupBy.join(", "));
    body.push(")", "", "select * from final", "");
    return result(it, body.join("\n"), extra);
  }

  // ------------------------------------------------------------- schema.yml
  function toDbtSchemaYml(x) {
    var it = asIntent(x), extra = [];
    var cols = [];
    if (it.grain.time) cols.push({ name: it.grain.time + "_start", tests: ["not_null"] });
    it.dimensions.forEach(function (d) { cols.push({ name: d.name, tests: ["not_null"] }); });
    if (it.scd) {
      cols = [{ name: it.scd.key, tests: it.scd.type === 2 ? ["not_null"] : ["unique", "not_null"] }];
      (it.scd.trackedColumns.length ? it.scd.trackedColumns : ["tracked_attribute"])
        .forEach(function (c) { cols.push({ name: c, tests: [] }); });
      if (it.scd.type === 2) {
        cols.push({ name: "effective_from", tests: ["not_null"] },
          { name: "effective_to", tests: [] }, { name: "is_current", tests: ["not_null"] });
        extra.push("SCD2 uniqueness is key + effective_from; add dbt_utils." +
          "unique_combination_of_columns if you use dbt_utils.");
      }
    }
    it.metrics.forEach(function (met) { cols.push({ name: met.alias, tests: ["not_null"] }); });
    if (!cols.length) cols.push({ name: "id", tests: ["unique", "not_null"] });
    // accepted_values only where the prompt said "only X": an exclusion
    // cannot be expressed as accepted_values without inventing the domain.
    var only = it.filters.filter(function (f) { return f.op === "only"; });
    var excluded = it.filters.filter(function (f) { return f.op === "exclude"; });
    if (excluded.length) {
      extra.push("Excluded values (" + excluded.map(function (f) { return f.values[0]; }).join(", ") +
        ") are filtered in the model; no accepted_values test was generated because " +
        "the full status domain was not given.");
    }
    var lines = [header(it, "hash"), "version: 2", "", "models:",
      "  - name: " + it.target.name,
      "    description: \"Generated from prompt: " + it.prompt.replace(/"/g, "'") + "\"",
      "    columns:"];
    cols.forEach(function (c) {
      lines.push("      - name: " + c.name);
      var tests = c.tests.slice();
      only.forEach(function (f) {
        if (f.column === c.name) tests.push("accepted_values: [" + f.values.join(", ") + "]");
      });
      if (tests.length) {
        lines.push("        data_tests:");
        tests.forEach(function (t) {
          if (t.indexOf("accepted_values") === 0) {
            lines.push("          - accepted_values:", "              values: " + t.slice(17));
          } else lines.push("          - " + t);
        });
      }
    });
    if (it.freshness) {
      lines.push("", "# Freshness SLA from the prompt: data no older than " +
        it.freshness.maxAgeHours + "h — enforce it on the source in sources.yml:",
        "#   freshness: { warn_after: {count: " + it.freshness.maxAgeHours +
        ", period: hour}, error_after: {count: " + (it.freshness.maxAgeHours * 2) + ", period: hour} }",
        "#   loaded_at_field: " + (it.timeColumn || "event_at") + "  # TODO confirm column");
    }
    lines.push("");
    return result(it, lines.join("\n"), extra);
  }

  // ------------------------------------------------------------- Soda
  function toSodaChecks(x) {
    var it = asIntent(x), extra = [];
    var lines = [header(it, "hash"), "checks for " + it.target.name + ":",
      "  - row_count > 0"];
    if (it.scd && it.scd.type === 1) lines.push("  - duplicate_count(" + it.scd.key + ") = 0");
    if (it.incremental.enabled && !it.metrics.length) {
      lines.push("  - duplicate_count(" + it.incremental.uniqueKey + ") = 0");
    }
    if (it.metrics.length && it.dimensions.length) {
      extra.push("Aggregate grain (" + it.dimensions.map(function (d) { return d.name; }).join(", ") +
        (it.grain.time ? ", " + it.grain.time : "") + ") has no single-column duplicate " +
        "check in Soda; add a failed-rows query if you need grain uniqueness enforced.");
    }
    it.dimensions.forEach(function (d) { lines.push("  - missing_count(" + d.name + ") = 0"); });
    it.metrics.forEach(function (met) { lines.push("  - missing_count(" + met.alias + ") = 0"); });
    it.filters.filter(function (f) { return f.op === "only"; }).forEach(function (f) {
      lines.push("  - invalid_count(" + f.column + ") = 0:",
        "      valid values: [" + f.values.join(", ") + "]");
    });
    it.filters.filter(function (f) { return f.op === "exclude"; }).forEach(function (f) {
      lines.push("  # '" + f.values[0] + "' rows are excluded in the model; this check",
        "  # fails if any leak through:",
        "  - failed rows:",
        "      name: no " + f.values[0] + " rows",
        "      fail query: select * from " + it.target.name +
          " where " + f.column + " = '" + f.values[0] + "'");
    });
    if (it.freshness) {
      var col = it.timeColumn || "event_at";
      lines.push("  - freshness(" + col + ") < " + it.freshness.maxAgeHours + "h");
      if (!it.timeColumn) extra.push("Freshness column 'event_at' is a placeholder — confirm it.");
    }
    lines.push("");
    return result(it, lines.join("\n"), extra);
  }

  // ------------------------------------------------------------- Airflow
  function toAirflowDag(x) {
    var it = asIntent(x), extra = [];
    var sched = it.schedule;
    if (!sched) {
      sched = { cron: "0 6 * * *", label: "daily at 06:00 (assumed)" };
      extra.push("No schedule in the prompt; DAG assumes daily 06:00 — set the real cadence.");
    }
    var dagId = snake(it.target.name) + "_pipeline";
    var lines = [header(it, "hash"),
      "from datetime import datetime, timedelta",
      "",
      "from airflow import DAG",
      "from airflow.operators.bash import BashOperator",
      "",
      "# TODO: point these at your dbt project / Soda config paths.",
      "DBT_DIR = \"/opt/airflow/dbt\"  # TODO",
      "SODA_DIR = \"/opt/airflow/soda\"  # TODO",
      "",
      "default_args = {",
      "    \"owner\": \"data-engineering\",  # TODO your team",
      "    \"retries\": 2,",
      "    \"retry_delay\": timedelta(minutes=5),",
      "}",
      "",
      "with DAG(",
      "    dag_id=\"" + dagId + "\",",
      "    description=\"Generated from prompt: " + it.prompt.replace(/"/g, "'") + "\",",
      "    schedule=\"" + sched.cron + "\",  # " + sched.label,
      "    start_date=datetime(2026, 1, 1),  # TODO set a real start date",
      "    catchup=False,",
      "    default_args=default_args,",
      "    tags=[\"stackpile\", \"prompt-to-code\"],",
      ") as dag:",
      "    dbt_run = BashOperator(",
      "        task_id=\"dbt_run_" + snake(it.target.name) + "\",",
      "        bash_command=\"cd \" + \"{DBT_DIR}\" + \" && dbt run --select " + it.target.name + "\",",
      "    )",
      "    dbt_test = BashOperator(",
      "        task_id=\"dbt_test_" + snake(it.target.name) + "\",",
      "        bash_command=\"cd \" + \"{DBT_DIR}\" + \" && dbt test --select " + it.target.name + "\",",
      "    )",
      "    soda_scan = BashOperator(",
      "        task_id=\"soda_scan_" + snake(it.target.name) + "\",",
      "        bash_command=(\"cd \" + \"{SODA_DIR}\" + \" && soda scan -d warehouse \"",
      "                      \"-c configuration.yml checks.yml\"),  # TODO datasource name",
      "    )",
      "",
      "    dbt_run >> dbt_test >> soda_scan",
      ""];
    // Fix the f-string placeholders: emit real Python f-strings.
    var code = lines.join("\n")
      .replace(/"cd " \+ "\{DBT_DIR\}" \+ " &&/g, 'f"cd {DBT_DIR} &&')
      .replace(/\("cd " \+ "\{SODA_DIR\}" \+ " &&/g, '(f"cd {SODA_DIR} &&');
    return result(it, code, extra);
  }

  // ------------------------------------------------------------- Snowflake
  function toSnowflakeSql(x) {
    var it = asIntent(x), extra = [];
    var src = it.source.name.indexOf(".") !== -1 ? it.source.name : "raw." + it.source.name;
    if (it.source.name.indexOf(".") === -1) {
      extra.push("Source qualified as 'raw." + it.source.name + "' — confirm database/schema.");
    }
    var dims = it.dimensions.map(function (d) { return d.name; });
    var cols = [];
    if (it.grain.time) cols.push("date_trunc('" + it.grain.time + "', " + it.timeColumn + ") as " + it.grain.time + "_start");
    dims.forEach(function (d) { cols.push(d); });
    it.metrics.forEach(function (met) { cols.push(metricSql(met)); });
    if (!cols.length) cols.push("*");
    var inner = ["select"];
    cols.forEach(function (c, i) { inner.push("    " + c + (i < cols.length - 1 ? "," : "")); });
    inner.push("from " + src, "where 1 = 1");
    var fs = filterSql(it, ""), ts = timeFilterSql(it, "");
    if (fs) inner.push(fs);
    if (ts) inner.push(ts.replace("interval '", "interval '").replace(/current_date - interval '(\d+) (\w+)'/,
      "dateadd($2, -$1, current_date)"));
    if (it.dedupe) {
      inner.push("qualify row_number() over (partition by " + it.dedupe.key +
        " order by " + it.dedupe.orderBy + (it.dedupe.keep === "latest" ? " desc" : " asc") + ") = 1");
    }
    if (it.metrics.length) {
      var gb = [], n = (it.grain.time ? 1 : 0) + dims.length;
      for (var i = 1; i <= n; i++) gb.push(i);
      if (gb.length) inner.push("group by " + gb.join(", "));
    }
    var lines = [header(it), ""];
    if (it.incremental.enabled && it.metrics.length === 0) {
      lines.push("-- Incremental merge into " + it.target.name + " on " + it.incremental.uniqueKey + ".",
        "-- TODO create the target table first (same columns as the source).",
        "merge into " + it.target.name + " as tgt",
        "using (", inner.map(function (l) { return "    " + l; }).join("\n"), ") as src",
        "on tgt." + it.incremental.uniqueKey + " = src." + it.incremental.uniqueKey,
        "when matched then update set",
        "    -- TODO list columns to update (generated code will not guess them)",
        "    tgt." + it.incremental.watermarkColumn + " = src." + it.incremental.watermarkColumn,
        "when not matched then insert (",
        "    -- TODO list insert columns",
        "    " + it.incremental.uniqueKey + ", " + it.incremental.watermarkColumn,
        ") values (src." + it.incremental.uniqueKey + ", src." + it.incremental.watermarkColumn + ");", "");
      extra.push("MERGE column lists are TODOs: the prompt did not name the columns, " +
        "so they were not invented.");
    } else {
      if (it.incremental.enabled) {
        extra.push("Incremental aggregate: schedule this with a watermark filter on " +
          it.incremental.watermarkColumn + " and merge on the grain; a plain " +
          "create-or-replace is emitted because the prompt named no merge columns.");
      }
      lines.push("create or replace table " + it.target.name + " as",
        inner.join("\n") + ";", "");
    }
    return result(it, lines.join("\n"), extra);
  }

  // ------------------------------------------------------------- PySpark
  function toPySpark(x) {
    var it = asIntent(x), extra = [];
    var lines = [header(it, "hash"),
      "from pyspark.sql import SparkSession, functions as F",
      "from pyspark.sql.window import Window",
      "",
      "spark = SparkSession.builder.appName(\"" + snake(it.target.name) + "\").getOrCreate()",
      "",
      "# TODO: point at the real source (table, path or topic).",
      "df = spark.table(\"" + it.source.name + "\")  # TODO confirm source"];
    it.filters.forEach(function (f) {
      if (f.op === "exclude") lines.push("df = df.filter(F.col(\"" + f.column + "\") != \"" + f.values[0] + "\")");
      else if (f.op === "only") lines.push("df = df.filter(F.col(\"" + f.column + "\") == \"" + f.values[0] + "\")");
      else if (f.op !== "exclude_value_unknown") {
        var v = /^\d/.test(f.values[0]) ? f.values[0] : "\"" + f.values[0] + "\"";
        lines.push("df = df.filter(F.col(\"" + f.column + "\") " +
          (f.op === "=" ? "==" : f.op === "<>" ? "!=" : f.op) + " " + v + ")");
      }
    });
    if (it.timeWindow && it.timeWindow.kind === "last_n" && it.timeColumn) {
      lines.push("df = df.filter(F.col(\"" + it.timeColumn + "\") >= " +
        "F.date_sub(F.current_date(), " + it.timeWindow.value + "))  # last " +
        it.timeWindow.value + " " + it.timeWindow.unit + "s");
    }
    if (it.dedupe) {
      lines.push("w = Window.partitionBy(\"" + it.dedupe.key + "\").orderBy(" +
        "F.col(\"" + it.dedupe.orderBy + "\")." + (it.dedupe.keep === "latest" ? "desc" : "asc") + "())",
        "df = df.withColumn(\"_rn\", F.row_number().over(w)).filter(\"_rn = 1\").drop(\"_rn\")");
    }
    if (it.metrics.length) {
      var groupCols = [];
      if (it.grain.time) {
        lines.push("df = df.withColumn(\"" + it.grain.time + "_start\", F.date_trunc(\"" +
          it.grain.time + "\", F.col(\"" + it.timeColumn + "\")))");
        groupCols.push("\"" + it.grain.time + "_start\"");
      }
      it.dimensions.forEach(function (d) { groupCols.push("\"" + d.name + "\""); });
      var aggExprs = it.metrics.map(function (met) {
        if (met.agg === "count") return "F.count(\"*\").alias(\"" + met.alias + "\")";
        if (met.agg === "count_distinct") return "F.countDistinct(\"" + met.column + "\").alias(\"" + met.alias + "\")";
        return "F." + met.agg + "(\"" + met.column + "\").alias(\"" + met.alias + "\")";
      });
      lines.push("result = df.groupBy(" + groupCols.join(", ") + ").agg(",
        aggExprs.map(function (a) { return "    " + a; }).join(",\n"), ")");
    } else {
      lines.push("result = df");
    }
    var mode = it.incremental.enabled ? "append" : "overwrite";
    lines.push("",
      "# TODO: confirm target format/location; mode '" + mode + "' from the prompt.",
      "result.write.mode(\"" + mode + "\").saveAsTable(\"" + it.target.name + "\")",
      "");
    if (it.incremental.enabled) {
      extra.push("Append mode does not dedupe on " + it.incremental.uniqueKey +
        " — use Delta/Iceberg MERGE if late or repeated batches are possible.");
    }
    return result(it, lines.join("\n"), extra);
  }

  // ------------------------------------------------------------- bundle
  function generateAll(x) {
    var it = asIntent(x);
    return {
      intent: it,
      dbtModel: toDbtModel(it),
      dbtSchemaYml: toDbtSchemaYml(it),
      sodaChecks: toSodaChecks(it),
      airflowDag: toAirflowDag(it),
      snowflakeSql: toSnowflakeSql(it),
      pyspark: toPySpark(it)
    };
  }

  return {
    parseIntent: parseIntent,
    toDbtModel: toDbtModel,
    toDbtSchemaYml: toDbtSchemaYml,
    toSodaChecks: toSodaChecks,
    toAirflowDag: toAirflowDag,
    toSnowflakeSql: toSnowflakeSql,
    toPySpark: toPySpark,
    generateAll: generateAll
  };
});
