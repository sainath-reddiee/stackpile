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
    total: 1, sum: 1, count: 1, average: 1, latest: 1, keep: 1,
    using: 1, join: 1, joining: 1, joined: 1, flag: 1, convert: 1,
    converting: 1, build: 1, check: 1, checks: 1, daily: 1 };
  // Words that follow "from/in" but are never a table name.
  var SOURCE_STOP = { utc: 1, ist: 1, raw: 1, write: 1, kafka: 1,
    iceberg: 1, snowflake: 1, dbt: 1, soda: 1, airflow: 1, table: 1,
    model: 1, jan: 1, january: 1, looker: 1, dashboard: 1, no: 1, without: 1, the: 1,
    a: 1, an: 1, staging: 0 };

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


    // ---- joins / anti-join / reconciliation (before source: join tables
    // must not be mistaken for the source)
    var joins = [], joinSourceHint = null, antiJoin = null, recon = null;
    function addJoin(table, type, keys, rawJ) {
      table = snake(table);
      if (!table || SOURCE_STOP[table] || STOP[table]) return;
      if (joins.some(function (j) { return j.table === table; })) return;
      joins.push({ table: table, type: type || "left", keys: keys || [], raw: rawJ });
    }
    function joinKeysFrom(textAfter) {
      var km = textAfter.match(/\bon ([a-z][a-z0-9_]*(?:\s*(?:,|and)\s*[a-z][a-z0-9_]*)*)/);
      if (!km) return [];
      return km[1].split(/\s*(?:,|and)\s*/).map(snake).filter(function (k) {
        return (isIdent(k) && !STOP[k] && k !== "order" && k !== "date" &&
          ["flags", "flag", "customers", "users"].indexOf(k) === -1) ||
          /_id$|_date$/.test(k);
      });
    }
    if ((m = eat(/\banti[- ]join ([a-z][a-z0-9_]*) with no ([a-z][a-z0-9_]*)\b/)) ||
        (m = eat(/\b([a-z][a-z0-9_]*) (?:with no|without any|that have no) ([a-z][a-z0-9_]*)\b/)) ||
        (m = eat(/\bin ([a-z][a-z0-9_]*) not in ([a-z][a-z0-9_]*)\b/))) {
      joinSourceHint = snake(m[1]); antiJoin = { table: snake(m[2]) };
      addJoin(m[2], "anti", [], m[0].trim());
      assumptions.push("Anti-join read as left join " + snake(m[2]) +
        " where the joined key is null (rows in " + snake(m[1]) + " with no match).");
    }
    if ((m = eat(/\bcompare ([a-z][a-z0-9_]*) (?:vs|versus|against|to) ([a-z][a-z0-9_]*)\b/)) ||
        (m = eat(/\breconciliation[:\s]+([a-z][a-z0-9_]*) (?:vs|and) ([a-z][a-z0-9_]*)\b/))) {
      joinSourceHint = snake(m[1]); recon = { table: snake(m[2]) };
      addJoin(m[2], "full", [], m[0].trim());
      assumptions.push("Reconciliation read as full outer join so missing rows on " +
        "either side surface instead of disappearing.");
    }
    // "joining A and B", "join A to B and C", "left join A to B"
    eatAll(/\b(left |inner |right |full )?(?:joins?|joining) ([a-z][a-z0-9_]*) (?:to|with|and) ([a-z][a-z0-9_]*(?: (?:tickets|items|events|records))?)(?: and ([a-z][a-z0-9_]*))?/g)
      .forEach(function (mm) {
        if (!joinSourceHint) joinSourceHint = snake(mm[2]);
        var type = (mm[1] || "left ").trim();
        addJoin(mm[3], type, joinKeysFrom(text.slice(mm.index)), mm[0].trim());
        if (mm[4]) addJoin(mm[4], type, [], mm[0].trim());
        if (!mm[1]) assumptions.push("Join type not stated for " + snake(mm[3]) +
          "; left join assumed so source rows are never silently dropped.");
      });
    // "A joined with B", "using X table joined on k"
    eatAll(/\b([a-z][a-z0-9_]*)(?: table)? joined (?:with|to) ([a-z][a-z0-9_]*)/g)
      .forEach(function (mm) {
        if (!joinSourceHint && !SOURCE_STOP[snake(mm[1])]) joinSourceHint = snake(mm[1]);
        addJoin(mm[2], "left", joinKeysFrom(text.slice(mm.index)), mm[0].trim());
      });
    eatAll(/\busing ([a-z][a-z0-9_]*)(?: table)? joined on ([a-z][a-z0-9_]*(?:\s*(?:,|and)\s*[a-z][a-z0-9_]*)*)/g)
      .forEach(function (mm) {
        addJoin(mm[1], "left", mm[2].split(/\s*(?:,|and)\s*/).map(snake), mm[0].trim());
      });
    // "join B on key" (source named elsewhere)
    eatAll(/\b(left |inner )?joins? ([a-z][a-z0-9_]*) on ([a-z][a-z0-9_]*)/g)
      .forEach(function (mm) {
        addJoin(mm[2], (mm[1] || "left ").trim(), [snake(mm[3])], mm[0].trim());
      });
    if (eat(/\bmissing in ([a-z][a-z0-9_]*)\b/) && recon) { /* recon flag below */ }
    var includeZero = !!eat(/\bincluding zero(?:s| [a-z]+)?\b/);
    if (includeZero) assumptions.push("'Including zero' read as left join + count of " +
      "the joined key (not count(*)), so unmatched rows show 0.");

    // ---- conditional flags and rates
    var flags = [], rates = [];
    function condSql(cond) {
      cond = cond.trim().replace(/[.,;]+$/, "")
        .replace(/^(?:they |customers? |users? )?(?:have |has )?/, "");
      var cm;
      if ((cm = cond.match(/^no ([a-z][a-z0-9_ ]*?) (?:in )?(?:the )?(?:last )?(\d+) days?$/))) {
        var noun = singular(snake(cm[1]));
        var isEvent = ["order", "purchase", "event", "activity", "transaction"].indexOf(noun) !== -1;
        var col = isEvent ? "last_" + noun + "_at" : "last_" + snake(cm[1]);
        todos.push("Flag condition 'no " + cm[1] + " " + cm[2] + " days' read as " +
          col + " < current_date - " + cm[2] + " — confirm the recency column name" +
          (isEvent ? " (null = never, counts as churned)" : "") + ".");
        return isEvent
          ? "(" + col + " is null or " + col + " < current_date - " + cm[2] + ")"
          : col + " < current_date - " + cm[2];
      }
      if ((cm = cond.match(/^([a-z][a-z0-9_]*) (?:>|>=|<|<=|=|!=) ?(\d+(?:\.\d+)?)$/))) {
        var cname = /s$/.test(cm[1]) && !/_/.test(cm[1]) ? singular(cm[1]) + "_count" : snake(cm[1]);
        if (cname !== snake(cm[1])) todos.push("Flag condition column '" + cm[1] +
          "' read as aggregate '" + cname + "' — confirm it is computed before the flag.");
        return cname + " " + cond.match(/(>=|<=|!=|>|<|=)/)[1] + " " + cm[2];
      }
      if ((cm = cond.match(/^([a-z][a-z0-9_]*) (?:is|=) ([a-z][a-z0-9_]*)$/))) {
        return snake(cm[1]) + " = '" + cm[2] + "'";
      }
      todos.push("Flag condition '" + cond + "' could not be translated safely — " +
        "the CASE condition is a TODO placeholder, not a guess.");
      return "/* TODO condition: " + cond + " */ true";
    }
    eatAll(/\bflags? (?:customers? |users? |accounts? )?as ([a-z][a-z0-9\-]*) with an? ([a-z][a-z0-9_]*_flag) (?:if|when) ([^,.;]+(?: and [^,.;]+)?)/g)
      .forEach(function (mm) {
        var parts = mm[3].split(/\s+and\s+/).map(condSql);
        flags.push({ name: snake(mm[2]), condition: parts.join(" and "), raw: mm[0].trim() });
        assumptions.push("'" + mm[1] + "' flag emitted as boolean column '" + snake(mm[2]) + "'.");
      });
    eatAll(/\bflags? ([a-z][a-z0-9\- ]*?) (?:if|when) ([^,.;]+(?: and [^,.;]+)?)/g)
      .forEach(function (mm) {
        var fname = snake(mm[1]) + "_flag";
        var parts = mm[2].split(/\s+and\s+/).map(condSql);
        flags.push({ name: fname, condition: parts.join(" and "), raw: mm[0].trim() });
      });
    if (recon) {
      if (eat(/\bflag ([a-z][a-z0-9_ ]*?) mismatch\b/)) {
        flags.push({ name: "amount_mismatch_flag",
          condition: "a.amount is distinct from b_" + recon.table + ".amount", raw: "flag amount mismatch" });
        todos.push("Reconciliation compares 'amount' on both sides — confirm the " +
          "amount column name on each table.");
      }
      flags.push({ name: "missing_in_" + recon.table + "_flag",
        condition: "b_" + recon.table + "." + singular(joinSourceHint || "record") +
          "_id is null", raw: "missing in " + recon.table });
    }
    eatAll(/\b([a-z][a-z0-9_]*) rate\b/g).forEach(function (mm) {
      var w = mm[1];
      if (w === "conversion" || w === "exchange" || w === "fx") return;
      var statusVal = STATUS_VALUES.indexOf(w) !== -1 ? w :
        STATUS_VALUES.indexOf(w + "ed") !== -1 ? w + "ed" : null;
      rates.push({ name: w + "_rate", numerator: statusVal, raw: mm[0].trim() });
      if (statusVal) assumptions.push("'" + w + " rate' read as share of rows with " +
        "status = '" + statusVal + "' (count_if / count) — confirm the status column/value.");
      else todos.push("'" + w + " rate': numerator condition not stated — the rate " +
        "uses a TODO count_if condition instead of guessing.");
    });
    if (!/\bmask\b/.test(text) && (m = eat(/\bshare of ([a-z][a-z0-9_]*)(?! table)\b/))) {
      rates.push({ name: snake(m[1]) + "_share", numerator: null, raw: m[0].trim() });
      todos.push("'Share of " + m[1] + "': numerator condition not stated — TODO in code.");
    }

    // ---- window analytics
    var windowSpec = null;
    if ((m = eat(/\brolling (\d+) ?(day|week|month)s? (average|avg|sum|total)?\b/))) {
      windowSpec = { kind: "rolling", n: parseInt(m[1], 10), unit: m[2],
        agg: m[3] === "sum" || m[3] === "total" ? "sum" : "avg", raw: m[0].trim() };
      var rollPart = text.match(/\b(?:by|per) ([a-z][a-z0-9_]*)\b[^.]*?\border(?:ed)? by ([a-z][a-z0-9_]*)/) ||
        text.match(/\bpartition(?:ed)? by ([a-z][a-z0-9_]*)\b[^.]*?\border(?:ed)? by ([a-z][a-z0-9_]*)/);
      if (rollPart) {
        windowSpec.partition = snake(rollPart[1]);
        windowSpec.orderBy = snake(rollPart[2]);
        eat(new RegExp("\\border(?:ed)? by " + windowSpec.orderBy + "\\b"));
        assumptions.push("Rolling window partitioned by " + windowSpec.partition +
          " and ordered by " + windowSpec.orderBy + "; frame is ROWS between " +
          (windowSpec.n - 1) + " preceding and current row (last " + windowSpec.n +
          " rows per " + windowSpec.partition + " — equals " + windowSpec.n + " " +
          windowSpec.unit + "s only at one row per " + windowSpec.unit +
          "; use RANGE for calendar gaps).");
      }
    } else if (eat(/\b(?:yoy|year over year|same month last year|compare (?:to )?last year)\b/)) {
      windowSpec = { kind: "yoy", lag: 12, raw: "yoy" };
      assumptions.push("YoY read as lag(12) over monthly grain — confirm the grain is monthly.");
    } else if (eat(/\b(?:previous period|prior period|month over month|mom)\b/)) {
      windowSpec = { kind: "lag", lag: 1, raw: "previous period" };
    } else if ((m = eat(/\bsessionize\b[^.]*?(\d+) ?minute[^.]*?\bper ([a-z][a-z0-9_]*)\b/)) ||
               (m = eat(/\bsessions? with (\d+) ?minute (?:inactivity )?gap per ([a-z][a-z0-9_]*)\b/))) {
      windowSpec = { kind: "sessionize", gapMinutes: parseInt(m[1], 10),
        partition: /_id$/.test(snake(m[2])) ? snake(m[2]) : snake(m[2]) + "_id",
        raw: m[0].trim() };
      if (!joinSourceHint && /\bsessionize ([a-z][a-z0-9_]*)/.test(text)) {
        joinSourceHint = snake(text.match(/\bsessionize ([a-z][a-z0-9_]*)/)[1]);
      }
      todos.push("Sessionize orders by 'event_at' placeholder — point it at the real event timestamp.");
    } else if ((m = eat(/\bfunnel (?:conversion )?([a-z][a-z0-9_]*) to ([a-z][a-z0-9_]*)\b/))) {
      windowSpec = { kind: "funnel", steps: [m[1], m[2]], raw: m[0].trim() };
      assumptions.push("Funnel steps read as event_type values '" + m[1] + "' -> '" + m[2] +
        "' counted with count_if — confirm the event-type column and values; " +
        "ordered within-user funnel needs a user key + timestamps.");
    } else if (eat(/\bcohort\b/)) {
      windowSpec = { kind: "cohort", raw: "cohort" };
      eat(/\bretention\b/); eat(/\bsignup month\b/);
      assumptions.push("Cohort read as first-activity month per user_id with " +
        "months-since-cohort retention — confirm user key and activity timestamp.");
      todos.push("Cohort user key 'user_id' and timestamp 'event_at' are placeholders — confirm both.");
    }
    var topN = null;
    if ((m = eat(/\btop (\d+) ([a-z][a-z0-9_]*)(?: per ([a-z][a-z0-9_]*))?\b/))) {
      topN = { n: parseInt(m[1], 10), entity: snake(m[2]),
        per: m[3] ? snake(m[3]) : null, raw: m[0].trim() };
    } else if ((m = eat(/\brank(?:ed)? (?:by [a-z][a-z0-9_]* )?per ([a-z][a-z0-9_]*)\b/))) {
      topN = { n: null, entity: null, per: snake(m[1]), rankOnly: true, raw: m[0].trim() };
    }
    var percentile = null;
    if ((m = eat(/\bmedian\b/))) percentile = { p: 0.5, label: "median" };
    if ((m = eat(/\bp(\d{2})\b/))) {
      percentile = percentile || {};
      percentile.p95 = parseInt(m[1], 10) / 100;
    }

    // ---- transforms: timezone, currency, PII, flatten, pivot
    var transforms = {};
    var TZ = { ist: "Asia/Kolkata", utc: "UTC", est: "America/New_York",
      pst: "America/Los_Angeles", cet: "Europe/Berlin", gmt: "UTC" };
    if ((m = eat(/\bconvert (?:[a-z_ ]*? )?from (utc|ist|est|pst|cet|gmt) to (utc|ist|est|pst|cet|gmt)\b/)) ||
        (m = eat(/\btimezone (utc|ist|est|pst|cet|gmt) to (utc|ist|est|pst|cet|gmt)\b/))) {
      transforms.timezone = { from: TZ[m[1]], to: TZ[m[2]], column: "event_at" };
      todos.push("Timezone conversion applies convert_timezone('" + TZ[m[1]] + "', '" +
        TZ[m[2]] + "', event_at) — 'event_at' is a placeholder for the real timestamp column.");
    }
    if ((m = eat(/\b(?:revenue|amount|sales|price) in (usd|eur|gbp|inr)\b/)) ||
        eat(/\bcurrency conversion\b/) || eat(/\bconverting ([a-z][a-z0-9_]*) and currency\b/)) {
      transforms.currency = { target: (m && m[1] ? m[1] : "usd").toUpperCase(),
        amountColumn: "amount", rateColumn: "rate" };
      todos.push("Currency conversion multiplies amount by the joined fx rate column " +
        "'rate' — confirm amount/rate column names and that the fx join is as-of dated.");
      if (!joins.length) addJoin("fx_rates", "left", ["currency"], "currency conversion");
    }
    var maskCols = [], hashCols = [];
    eatAll(/\bmask ([a-z][a-z0-9_]*(?:\s*(?:,|and)\s*[a-z][a-z0-9_]*)*)/g)
      .forEach(function (mm) {
        mm[1].split(/\s*(?:,|and)\s*/).forEach(function (c) {
          c = snake(c); if (c && !STOP[c] && c !== "for") maskCols.push(c);
        });
      });
    eatAll(/\bhash ([a-z][a-z0-9_]*)/g).forEach(function (mm) { hashCols.push(snake(mm[1])); });
    if (maskCols.length || hashCols.length) {
      transforms.pii = { mask: uniq(maskCols), hash: uniq(hashCols) };
      assumptions.push("PII masking uses a fixed '***' suffix mask and sha2(...,256) " +
        "for hashed ids — confirm your masking standard (salt/tokenisation) before sharing.");
      eat(/\bpii[- ]safe share\b/);
    }
    if ((m = eat(/\bflatten (?:nested )?json ([a-z][a-z0-9_]*)?(?: array)?\b/))) {
      transforms.flatten = { column: m[1] ? snake(m[1]) : "items" };
      assumptions.push("Flatten uses Snowflake lateral flatten on '" +
        transforms.flatten.column + "' — confirm the variant column name.");
    }
    if ((m = eat(/\bexposure\b[^.]*?depends on ([a-z][a-z0-9_]*) and ([a-z][a-z0-9_]*)(?: for ([a-z][a-z0-9_]*))?/))) {
      transforms.exposure = { dependsOn: [snake(m[1]), snake(m[2])],
        tool: m[3] ? snake(m[3]) : "bi" };
    }
    if (eat(/\bpivot\b/)) transforms.pivot = true;
    if (eat(/\bunpivot\b/)) transforms.unpivot = true;

    // ---- CDC deletes / late data / backfill
    var cdc = null;
    if ((m = eat(/\bapply deletes from ([a-z][a-z0-9_]*) to ([a-z][a-z0-9_]*)\b/)) ||
        eat(/\bcdc deletes?\b/) || eat(/\bhard delete\b/)) {
      cdc = { deletes: true, opColumn: "op", deleteValue: "D" };
      if (m) { joinSourceHint = snake(m[1]); cdc.target = snake(m[2]); }
      if ((m = eat(/\bwhen ([a-z][a-z0-9_]*) = '?([a-z])'?\b/))) {
        cdc.opColumn = snake(m[1]); cdc.deleteValue = m[2].toUpperCase();
      }
      incremental.enabled = true;
      assumptions.push("CDC deletes: rows with " + cdc.opColumn + " = '" + cdc.deleteValue +
        "' delete from the target; other ops merge. Confirm op column/values.");
    }
    var lookbackDays = null;
    if ((m = eat(/\blate (?:arriving )?data up to (\d+) days?\b/)) ||
        (m = eat(/\brestate\b[^.]*?(\d+) days?\b/)) ||
        (m = eat(/\blookback (\d+) days?\b/))) {
      lookbackDays = parseInt(m[1], 10);
      incremental.enabled = true;
      eat(/\brestate\b/); eat(/\blate arriving\b/);
      assumptions.push("Late data: incremental watermark re-reads a " + lookbackDays +
        "-day lookback and merges/restates those partitions instead of append-only.");
    }
    var backfill = null;
    if ((m = eat(/\bbackfill ([a-z][a-z0-9_]*)\b/))) {
      backfill = { target: snake(m[1]) };
      eat(/\bidempotent(?:ly)?\b/); eat(/\bdelete and reload\b/);
      eat(/\bfor (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* \d{4}\b/);
      assumptions.push("Backfill read as delete-and-reload by partition date " +
        "(idempotent: re-running a date replaces it, never duplicates).");
    }

    // ---- artifact routing: the ask is not always a model. Route first
    // so generateAll emits the artifact actually requested (contract,
    // unit test, policy, ...) instead of the same generic bundle.
    var artifactType = "model", artifact = {};
    var MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug",
      "sep", "oct", "nov", "dec"];
    function monthRange(a, b) {
      var i = MONTHS.indexOf(a.slice(0, 3)), j = MONTHS.indexOf(b.slice(0, 3));
      if (i === -1 || j === -1 || j < i) return MONTHS.slice();
      return MONTHS.slice(i, j + 1);
    }
    if (eat(/\b(?:build|create|scaffold|generate) (?:a )?(?:whole )?(?:dbt )?project\b/) ||
        eat(/\bdbt project\b[^.]*\bstaging\b[^.]*\bmarts?\b/)) {
      artifactType = "project_scaffold";
      artifact.layers = ["staging", "intermediate", "marts"]
        .filter(function (l) { return text.indexOf(l) !== -1; });
      if (!artifact.layers.length) artifact.layers = ["staging", "intermediate", "marts"];
      var entM = text.match(/\bfor (?:ecommerce |e-commerce )?([a-z][a-z0-9_]*(?:[ ,]+(?:and )?[a-z][a-z0-9_]*)*?)(?: with tests| with docs|$)/);
      artifact.entities = entM ? uniq(entM[1].split(/[ ,]+/).filter(function (w) {
        return w && w !== "and" && !STOP[w] &&
          ["staging", "intermediate", "marts", "tests", "docs"].indexOf(w) === -1;
      })) : [];
      eat(/\bstaging\b/); eat(/\bintermediate\b/); eat(/\bmarts?\b/);
      eat(/\bwith tests and docs\b/); eat(/\becommerce\b/);
      if (!artifact.entities.length) {
        artifact.entities = ["orders"];
        todos.push("Project entities not named; scaffold shows 'orders' as a " +
          "placeholder entity — rename/add your real entities.");
      }
      assumptions.push("Project scaffold is an outline (folders, naming, config, " +
        "test/doc placeholders), not invented business logic per model.");
    } else if (eat(/\b(?:dbt )?contract(?: enforced)?\b/) || eat(/\benforced schema\b/)) {
      artifactType = "data_contract";
      artifact.enforced = /enforced/.test(text);
      var colTypes = [];
      eatAll(/\b([a-z][a-z0-9_]*) (bigint|integer|int|smallint|decimal(?:\(\d+,\d+\))?|numeric(?:\(\d+,\d+\))?|float|double|varchar(?:\(\d+\))?|string|text|boolean|bool|date|timestamp|timestamp_ntz)(?![a-z0-9_])/g)
        .forEach(function (mm) {
          if (mm[1] === "contract" || mm[1] === "schema") return;
          colTypes.push({ name: snake(mm[1]), dataType: mm[2],
            notNull: new RegExp("\\b" + mm[1] + " " + mm[2].replace(/[()]/g, "\\$&") +
              "\\b[^,]*\\bnot null\\b").test(text),
            primaryKey: new RegExp("\\b" + mm[1] + "\\b[^,]*\\bprimary key\\b").test(text) });
        });
      // Untyped column list: "with order_id, customer_id, total and
      // placed_on, with not null and unique tests" / "order_id primary
      // key and amount not null". Types inferred by name, stated.
      var globalNotNull = /\bnot null\b[^.]*\btests?\b/.test(text) ||
        /\btests?\b[^.]*\bnot null\b/.test(text);
      var globalUnique = /\bunique\b[^.]*\btests?\b/.test(text) ||
        /\btests?\b[^.]*\bunique\b/.test(text);
      eat(/\bnot null and unique tests?\b/); eat(/\bunique and not null tests?\b/);
      eat(/\b(?:not null|unique) tests?\b/);
      if (!colTypes.length) {
        var skip = { contract: 1, data: 1, table: 1, with: 1, and: 1, not: 1,
          null: 1, unique: 1, tests: 1, test: 1, primary: 1, key: 1,
          create: 1, enforced: 1, schema: 1, for: 1, the: 1 };
        var seenCol = {};
        (text.match(/[a-z][a-z0-9_]*/g) || []).forEach(function (w) {
          if (skip[w] || seenCol[w]) return;
          if (!/_/.test(w) && ["amount", "total", "price", "revenue",
              "status", "region", "email", "name"].indexOf(w) === -1) return;
          seenCol[w] = 1;
          var pk = new RegExp("\\b" + w + "\\b[^,]*\\bprimary key\\b").test(text);
          var nn = pk || globalNotNull ||
            new RegExp("\\b" + w + "\\b[^,]*\\bnot null\\b").test(text);
          var dtype = /_id$/.test(w) ? "bigint"
            : /(_at|timestamp)/.test(w) ? "timestamp"
            : /(_on|_date|date)$/.test(w) ? "date"
            : /(amount|total|price|revenue|cost)/.test(w) ? "numeric(18,2)"
            : "varchar";
          colTypes.push({ name: w, dataType: dtype, notNull: nn,
            primaryKey: pk, unique: false, inferredType: true });
        });
        if (globalUnique && colTypes.length) {
          var uq = colTypes.filter(function (c) { return c.primaryKey; })[0] ||
            colTypes.filter(function (c) { return /_id$/.test(c.name); })[0] ||
            colTypes[0];
          uq.unique = true;
          assumptions.push("'unique tests' applied to '" + uq.name +
            "' (primary-key/first id column) — move it if another column is unique.");
        }
        if (globalNotNull && colTypes.length) assumptions.push(
          "'not null tests' applied to every named contract column.");
        if (colTypes.length) assumptions.push("Contract column types inferred " +
          "from names (" + colTypes.map(function (c) {
            return c.name + " " + c.dataType; }).join(", ") +
          ") — confirm exact warehouse types before enforcing.");
      }
      artifact.columns = colTypes;
      if (!colTypes.length) todos.push("Contract columns/types not named — the " +
        "contract lists TODO placeholder columns; a contract without real " +
        "column names and types enforces nothing.");
      if (!artifact.enforced) assumptions.push("Contract enforcement not stated; " +
        "generated with enforced: true — set false if you only want documentation.");
    } else if (eat(/\bunit tests?\b/)) {
      artifactType = "unit_test";
      var um = text.match(/\bunit tests? (?:for )?(?:dbt )?model ([a-z][a-z0-9_]*)/) ||
        text.match(/\bunit tests? for ([a-z][a-z0-9_]*)/);
      artifact.model = um && !STOP[um[1]] ? snake(um[1]) : null;
      var logicM = text.match(/\bmodel ([a-z][a-z0-9_]*) logic\b/);
      artifact.logic = logicM ? snake(logicM[1]) : null;
      if (artifact.model === "discount" || artifact.logic) {
        artifact.model = (artifact.logic || artifact.model) + "_logic";
      }
      var mockM = text.match(/\bmock ([a-z][a-z0-9_]*)/);
      artifact.mockSource = mockM ? snake(mockM[1]) : null;
      eat(/\bwith mock [a-z][a-z0-9_]*\b/); eat(/\blogic\b/);
      todos.push("Unit test mock rows are placeholders: fill given/expect rows " +
        "with the real input columns and the exact expected output — the " +
        "generator will not invent the logic being tested.");
    } else if (eat(/\bsemantic (?:layer |model )?metric\b/) || eat(/\bmetric defined once\b/)) {
      artifactType = "semantic_metric";
      var mau = /\bmonthly active users\b/.test(text);
      var metM = text.match(/\bmetric ([a-z][a-z0-9_ ]*?)(?: defined| from| for bi|$)/);
      artifact.metricName = mau ? "monthly_active_users"
        : metM ? snake(metM[1]) : "my_metric";
      artifact.entity = mau ? "user" : null;
      artifact.measureColumn = mau ? "user_id" : null;
      eat(/\bfor bi\b/); eat(/\bdefined once\b/);
      if (mau) assumptions.push("'Monthly active users' read as count(distinct " +
        "user_id) per calendar month — confirm the activity event and user key.");
      else todos.push("Semantic metric measure not fully named — confirm entity, " +
        "measure column and aggregation in the generated YAML.");
    } else if (eat(/\bgdpr\b/) || eat(/\bright to be forgotten\b/) ||
               eat(/\bdelete user data\b/)) {
      artifactType = "gdpr_delete";
      var acrossM = text.match(/\bacross ([a-z][a-z0-9_]*(?:[ ,]+(?:and )?[a-z][a-z0-9_]*)*?)(?: for |$)/);
      artifact.tables = acrossM ? uniq(acrossM[1].split(/[ ,]+/).filter(function (w) {
        return w && w !== "and" && !STOP[w];
      })) : [];
      var keyM = text.match(/\bfor ([a-z][a-z0-9_]*_id)\b/) ||
        text.match(/\bby ([a-z][a-z0-9_]*_id)\b/);
      artifact.keyColumn = keyM ? snake(keyM[1]) : "user_id";
      if (!keyM) todos.push("GDPR delete key not named; 'user_id' assumed — confirm.");
      if (!artifact.tables.length) {
        artifact.tables = ["users"];
        todos.push("GDPR tables not named; 'users' is a placeholder — list every " +
          "table holding the person's data, including child/event tables.");
      }
      assumptions.push("GDPR delete is generated as a reviewed script (key list, " +
        "counts, deletes, verification), never auto-run; legal hold/retention " +
        "exceptions must be checked before executing.");
    } else if (eat(/\brow (?:level )?security\b/) || eat(/\brow access policy\b/)) {
      artifactType = "row_access_policy";
      var ownM = text.match(/\bown ([a-z][a-z0-9_]*)\b/);
      artifact.restrictColumn = ownM ? snake(ownM[1]) : "region";
      var tblM = text.match(/\bpolicy (?:on|for) ([a-z][a-z0-9_]*)/) ||
        text.match(/\bon table ([a-z][a-z0-9_]*)/) ||
        text.match(/\brestrict [a-z ]*? in ([a-z][a-z0-9_]*)\b/);
      artifact.table = tblM && ["snowflake", "bigquery"].indexOf(tblM[1]) === -1
        ? snake(tblM[1]) : null;
      eat(/\bin snowflake\b/); eat(/\bsales reps?\b/);
      todos.push("Row access policy needs a role-to-" + artifact.restrictColumn +
        " mapping table and a bypass/admin role decision — both are TODOs in " +
        "the SQL, not invented.");
      if (!artifact.table) todos.push("Policy table not named; 'target_table' " +
        "is a placeholder — set the real table before applying.");
    } else if (eat(/\bcluster(?:ing)?\b/)) {
      artifactType = "clustering";
      var clM = text.match(/\bcluster ([a-z][a-z0-9_]*(?:\.[a-z][a-z0-9_]*)?)/);
      artifact.table = clM ? clM[1] : null;
      var keysM = text.match(/\bby ([a-z][a-z0-9_]*(?:\s*(?:,|and)\s*[a-z][a-z0-9_]*)*)/);
      artifact.keys = keysM ? keysM[1].split(/\s*(?:,|and)\s*/).map(snake)
        .filter(function (k) { return isIdent(k) && !STOP[k] &&
          ["estimate","cost","saving","savings"].indexOf(k) === -1; }) : [];
      artifact.estimateCost = /cost|sav/.test(text);
      eat(/\bestimate cost saving\b/);
      if (!artifact.keys.length) todos.push("Clustering keys not named — pick " +
        "low-cardinality filter/join columns; the SQL uses a TODO placeholder.");
      if (artifact.estimateCost) todos.push("Cost saving cannot be estimated " +
        "from the prompt alone (needs table size, pruning and query history); " +
        "the generated SQL includes the measurement queries instead of a made-up number.");
    } else if (eat(/\brecursive\b/) || eat(/\bhierarchy\b/)) {
      artifactType = "recursive_hierarchy";
      var idM = text.match(/\b([a-z][a-z0-9_]*_id)\b/);
      artifact.idColumn = idM ? snake(idM[1]) : "employee_id";
      var mgrM = text.match(/\b(manager|parent)(?:_id)?\b/);
      artifact.parentColumn = mgrM ? mgrM[1] + "_id" : "manager_id";
      eat(/\borg\b/); eat(/\bchain\b/);
      if (!idM) todos.push("Hierarchy id/parent columns not named; '" +
        artifact.idColumn + "'/'" + artifact.parentColumn + "' are placeholders.");
      assumptions.push("Recursive hierarchy roots are rows where " +
        artifact.parentColumn + " is null, with a depth guard against cycles.");
    } else if (eat(/\bschema drift\b/) || eat(/\bnew keys alert\b/)) {
      artifactType = "schema_drift";
      var payM = text.match(/\bjson ([a-z][a-z0-9_]*)/) ||
        text.match(/\b([a-z][a-z0-9_]*) (?:json )?payloads?\b/);
      artifact.payloadColumn = payM && payM[1] !== "payload" && payM[1] !== "payloads"
        ? snake(payM[1]) : "payload";
      eat(/\braw\b/); eat(/\bdetect\b/); eat(/\balert\b/);
      todos.push("Schema drift needs a baseline key set: the SQL compares " +
        "current payload keys against a TODO baseline table you populate from " +
        "a known-good snapshot — without it every key looks new.");
      assumptions.push("Drift check extracts top-level JSON keys; nested key " +
        "drift needs a recursive flatten (noted in the SQL).");
    } else if (transforms.unpivot) {
      artifactType = "unpivot";
      var rangeM = text.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* to (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/);
      artifact.valueColumns = rangeM ? monthRange(rangeM[1], rangeM[2])
        : /monthly/.test(text) ? MONTHS.slice() : [];
      artifact.nameColumn = /monthly|month/.test(text) ? "month" : "attribute";
      artifact.valueColumn = "value";
      eat(/\bwide\b/); eat(/\bmonthly columns\b/); eat(/\bto rows\b/);
      if (!artifact.valueColumns.length) todos.push("Unpivot value columns not " +
        "named — list the wide columns in the SQL TODO placeholder.");
    } else if (transforms.pivot) {
      artifactType = "pivot";
      var prM = text.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* to (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/);
      artifact.values = prM ? monthRange(prM[1], prM[2]) : [];
      artifact.pivotColumn = /month|monthly|jan/.test(text) ? "month" : null;
      eat(/\bcolumns\b/);
      if (!artifact.values.length) todos.push("Pivot values not named (e.g. Jan " +
        "to Dec, or status values) — the SQL lists a TODO value set.");
      if (!artifact.pivotColumn) todos.push("Pivot column not named; 'month' " +
        "placeholder used — confirm the column whose values become columns.");
      artifact.pivotColumn = artifact.pivotColumn || "month";
    }
    if (transforms.exposure && artifactType === "model") artifactType = "exposure";
    artifact.type = artifactType;

    // ---- source & target
    var source = { name: null, kind: "unknown", raw: null };
    function setSource(name, kind, rawS) {
      name = String(name || "").replace(/["'`]/g, "");
      var leaf = name.split(".").pop();
      if (!name || SOURCE_STOP[leaf] || STOP[leaf]) return false;
      if (joins.some(function (j) { return j.table === leaf; }) &&
          joinSourceHint !== leaf) return false;
      source = { name: name, kind: kind || "table", raw: rawS };
      return true;
    }
    if ((m = eat(/\btopic[:\s]+["'`]?([a-z][a-z0-9_.\-]*)/))) {
      setSource(m[1], "topic", m[0].trim());
    }
    if (!source.name) {
      // quoted names first, then from X (skipping stopwords like utc/raw:
      // "from UTC to IST ... from orders" must land on orders)
      var fromMatches = eatAll(/\bfrom (?:the )?["'`]?([a-z][a-z0-9_]*(?:\.[a-z][a-z0-9_]*)?)["'`]?(?: table)?\b/g);
      for (var fi = 0; fi < fromMatches.length && !source.name; fi++) {
        setSource(fromMatches[fi][1], "table", fromMatches[fi][0].trim());
      }
    }
    if (!source.name && joinSourceHint) setSource(joinSourceHint, "table", "join");
    if (!source.name && (m = eat(/\bsource[:\s]+["'`]?([a-z][a-z0-9_]*(?:\.[a-z][a-z0-9_]*)?)/))) {
      setSource(m[1], "table", m[0].trim());
    }
    if (!source.name && (m = eat(/\b(?:share of|checks for|quality checks for|freshness sla|snapshot [a-z_ ]*?from|in) ([a-z][a-z0-9_]*) table\b/))) {
      setSource(m[1], "table", m[0].trim());
    }
    if (!source.name && (m = eat(/\b([a-z][a-z0-9_]*) table\b/))) {
      setSource(m[1], "table", m[0].trim());
    }
    if (!source.name && (m = eat(/\b(?:dedupe|deduplicate|de-duplicate) ([a-z][a-z0-9_]*)\b/))) {
      setSource(m[1], "table", m[0].trim());
    }
    if (!source.name && (m = eat(/\bmerge ([a-z][a-z0-9_]*) into ([a-z][a-z0-9_]*)\b/))) {
      setSource(m[1], "table", m[0].trim());
      incremental.enabled = true; incremental.strategy = "merge";
      var mergeTarget = snake(m[2]);
    }
    if (!source.name && (m = eat(/\b(?:read|ingest) ([a-z][a-z0-9_]*) (?:topic|table|stream)\b/))) {
      setSource(m[1], "table", m[0].trim());
    }
    if (!source.name && backfill) setSource(backfill.target, "table", "backfill");
    if (!source.name && (m = eat(/\bfor ([a-z][a-z0-9_]*):/))) {
      setSource(m[1], "table", m[0].trim());
    }
    if (!source.name && (m = eat(/\b(?:cluster|contract(?: enforced)?(?: schema)? for|schema for|across) ([a-z][a-z0-9_]*)/))) {
      setSource(m[1], "table", m[0].trim());
    }
    if (!source.name && (m = eat(/\b(?:read|ingest) (?:kafka )?([a-z][a-z0-9_]*) topic\b/))) {
      setSource(m[1], "topic", m[0].trim());
    }
    if (!source.name && (m = eat(/\bdedupe (?:kafka )?([a-z][a-z0-9_]*)\b/))) {
      setSource(m[1], "table", m[0].trim());
    }
    if (!source.name && transforms.exposure) {
      setSource(transforms.exposure.dependsOn[0], "table", "exposure");
    }
    if (!source.name && artifact.table) setSource(artifact.table, "table", "artifact");
    if (!source.name && artifact.tables && artifact.tables.length) {
      setSource(artifact.tables[0], "table", "artifact");
    }
    if (!source.name && artifact.mockSource) {
      setSource(artifact.mockSource, "table", "artifact");
    }
    if (!source.name && artifact.entities && artifact.entities.length) {
      setSource(artifact.entities[0], "table", "artifact");
    }
    // join keys default, stated not silent. A shared entity named in the
    // prompt (customers/users/accounts) beats singular(join table)_id:
    // subscriptions + support_tickets join on customer_id, not
    // support_ticket_id, when the prompt is about customers.
    var entityKey = /\bcustomers?\b/.test(text) ? "customer_id"
      : /\busers?\b/.test(text) ? "user_id"
      : /\baccounts?\b/.test(text) ? "account_id" : null;
    // Only when the entity is the shared subject, not itself a joined/source
    // table: "join orders to customers and products" must keep product_id
    // for products; "customers joining subscriptions and support tickets"
    // joins on customer_id.
    if (entityKey) {
      var entitySingular = entityKey.replace(/_id$/, "");
      var namedTables = joins.map(function (j) { return singular(j.table); });
      if (source.name) namedTables.push(singular(source.name));
      if (namedTables.indexOf(entitySingular) !== -1) entityKey = null;
    }
    joins.forEach(function (j) {
      if (!j.keys.length) {
        var srcKey = joinSourceHint ? singular(joinSourceHint) + "_id" : null;
        var entityApplies = !!entityKey;
        j.keys = [entityApplies ? entityKey
          : (includeZero || j.type === "anti" || j.type === "full") && srcKey
          ? srcKey : singular(j.table) + "_id"];
        todos.push("Join key for " + j.table + " not named; '" + j.keys[0] +
          "' assumed — confirm the real join key(s).");
      }
    });
    var target = { name: null, explicit: false };
    if (cdc && cdc.target) target = { name: cdc.target, explicit: true };
    if (backfill) target = { name: backfill.target, explicit: true };
    if (typeof mergeTarget !== "undefined" && mergeTarget) {
      target = { name: mergeTarget, explicit: true };
    }
    if ((m = eat(/\b(?:into\s+|target[:\s]+|called\s+|named\s+|output[:\s]+|create (?:a )?(?:model|table|view)[:\s]+)([a-z][a-z0-9_]*)\b/))) {
      if (!STOP[m[1]]) target = { name: snake(m[1]), explicit: true };
    }

    // ---- time window / grain time
    var timeWindow = null;
    if (!flags.length && (m = eat(/\blast (\d+) (day|days|hour|hours|week|weeks|month|months)\b/))) {
      timeWindow = { kind: "last_n", value: parseInt(m[1], 10),
        unit: singular(m[2]), column: null, raw: m[0].trim() };
    } else if (eat(/\byesterday\b/)) {
      timeWindow = { kind: "yesterday", column: null, raw: "yesterday" };
    } else if (eat(/\btoday\b/)) {
      timeWindow = { kind: "today", column: null, raw: "today" };
    }
    var grainTime = null;
    eatAll(/\b(hourly|daily|weekly|monthly|quarterly|yearly|per hour|per day|per week|per month|each day|each hour|by day|by month|by hour|by week)\b/)
      .forEach(function (mm) {
        var w = mm[1].replace("per ", "").replace("each ", "").replace("by ", "");
        if (!grainTime && TIME_UNITS[w]) grainTime = TIME_UNITS[w];
      });
    if ((m = eat(/\btime (?:column|col)[:\s]+([a-z][a-z0-9_]*)\b/)) ||
        (m = eat(/\bby (?:date|day|month) (?:of|on) ([a-z][a-z0-9_]*)\b/))) {
      if (!timeWindow) timeWindow = { kind: "grain_only", column: snake(m[1]) };
      else timeWindow.column = snake(m[1]);
    }

    // ---- dimensions: by/per/grouped by X (, Y and Z)
    var dimensions = [];
    var DIM_TABLE_HINT = { segment: "customers", category: "products",
      brand: "products", sku: "products" };
    function addDimension(name, hintWord) {
      var d = snake(name);
      if (!d || STOP[d] || TIME_UNITS[d] || d === "distinct" || d === "unique") return;
      if (dimensions.some(function (x) { return x.name === d; })) return;
      var known = DIMENSION_WORDS.indexOf(d) !== -1 || /_id$/.test(d) || /_name$/.test(d);
      var dim = { name: d, known: known };
      // "customer segment" names its table; category/segment conventionally
      // live on products/customers when those tables are joined.
      var hint = null;
      if (hintWord) {
        hint = joins.filter(function (j) {
          return singular(j.table) === singular(snake(hintWord));
        })[0];
      }
      if (!hint && DIM_TABLE_HINT[d]) {
        hint = joins.filter(function (j) { return j.table === DIM_TABLE_HINT[d]; })[0];
        if (hint) assumptions.push("Dimension '" + d + "' attributed to joined " +
          "table " + hint.table + " (convention) — move it to the source if it lives there.");
      }
      if (hint) dim.tableHint = hint.table;
      dimensions.push(dim);
      if (!known) todos.push("Dimension '" + d + "' was named in the prompt but is not a " +
        "recognised column name — confirm it exists on the source (rename in the model if not).");
    }
    var suppressDims = ["data_contract", "unit_test", "semantic_metric",
      "gdpr_delete", "row_access_policy", "clustering", "schema_drift",
      "project_scaffold"].indexOf(artifactType) !== -1;
    if (!suppressDims) eatAll(/\b(?:grouped by|split by|broken down by|by|per) ([a-z][a-z0-9_]*(?: (?!(?:and|from|per|by|where|only|exclude)\b)[a-z][a-z0-9_]*)?(?:\s*(?:,|and)\s*[a-z][a-z0-9_]*(?: (?!(?:and|from|per|by|where|only|exclude)\b)[a-z][a-z0-9_]*)?)*)/)
      .forEach(function (mm) {
        // "by" is overloaded (order by, merge on handled earlier, "by 2am"
        // is schedule). Only accept lists of plausible column words.
        mm[1].split(/\s*(?:,|and)\s*/).forEach(function (part) {
          part = part.trim();
          if (/^(asc|desc|the|a|an|distinct|unique)$/.test(part)) return;
          var pw = part.split(" ");
          if (pw.length === 1) addDimension(part);
          else if (pw.length === 2 && DIMENSION_WORDS.indexOf(pw[1]) !== -1) addDimension(pw[1], pw[0]);
          else if (pw.length >= 2) addDimension(pw[0]);
        });
      });
    if ((m = eat(/\bone row per ([a-z][a-z0-9_]*(?:\s*(?:,|and)\s*[a-z][a-z0-9_]*)*)/))) {
      m[1].split(/\s*(?:,|and)\s*/).forEach(function (p) { addDimension(p.trim()); });
      assumptions.push("Grain read from 'one row per ...': " +
        dimensions.map(function (d) { return d.name; }).join(", ") + ".");
    }
    if (windowSpec && windowSpec.kind === "rolling" && windowSpec.orderBy) {
      dimensions = dimensions.filter(function (d) {
        return d.name !== windowSpec.orderBy; });
      // order column is known (named for ordering), keep it as grain col
      if (!dimensions.some(function (d) { return d.name === windowSpec.orderBy; })) {
        dimensions.push({ name: windowSpec.orderBy, known: true, orderOnly: true });
      }
      for (var ti = todos.length - 1; ti >= 0; ti--) {
        if (todos[ti].indexOf("Dimension '" + windowSpec.orderBy + "'") === 0) {
          todos.splice(ti, 1);
        }
      }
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
    eatAll(/\b(?:exclude|excluding|without|drop|remove|filter out|no) ([a-z][a-z0-9_]*)(?: (?:orders|rows|records|users|customers|payments|transactions|events|accounts))?\b/)
      .forEach(function (mm) {
        var v = mm[1];
        if (v === "duplicates") return; // dedupe, handled above
        if (flags.length && ["order", "orders", "purchase", "activity"].indexOf(v) !== -1) return;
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
      if (col === "key" || col === "on" || col === "tests" || col === "test") return;
      if (artifactType === "data_contract") return;
      addMetric("count_distinct", col, "distinct_" + col, true, mm[0].trim());
    });
    eatAll(/\bnumber of ([a-z][a-z0-9_]*)\b/).forEach(function (mm) {
      var col = snake(mm[1]);
      addMetric("count", "*", singular(col) + "_count", true, mm[0].trim());
      assumptions.push("'number of " + col + "' read as count(*) — use " +
        "count(distinct <id>) if rows can repeat.");
    });
    eatAll(/\b(?:sum|total|average|avg) ([a-z][a-z0-9_]*)\b/);
    // bare metric nouns not already covered (not for routed artifacts
    // where a noun is a column/table name, not a measure to aggregate)
    var suppressBare = suppressDims || artifactType === "recursive_hierarchy";
    (suppressBare ? [] : METRIC_NOUNS).forEach(function (noun) {
      if (noun === "churn" && flags.length) return; // churn model + flag, not sum(churn)
      if (noun === "conversions" && windowSpec && windowSpec.kind === "funnel") return;
      if (joins.some(function (j) { return j.table === noun; }) && !includeZero) {
        // noun is a joined table, not a metric (unless counting it)
        var nounCount = (text.match(new RegExp("\\b" + noun + "\\b", "g")) || []).length;
        if (nounCount < 2) return;
      }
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

    if (windowSpec && (windowSpec.kind === "cohort" || windowSpec.kind === "sessionize")) {
      metrics = metrics.filter(function (x) { return x.agg !== "count"; });
      dimensions = dimensions.filter(function (d) {
        return d.name !== "signup" && d.name !== (windowSpec.partition || "") &&
          d.name + "_id" !== (windowSpec.partition || "");
      });
    }
    if (topN) {
      dimensions = dimensions.filter(function (d) {
        return !metrics.some(function (x) { return x.column === d.name; });
      });
    }
    if (includeZero && joins.length && metrics.length) {
      metrics.forEach(function (x) {
        if (x.agg === "count") { x.agg = "count_join"; x.column = "b_" + joins[0].table + "." + joins[0].keys[0]; }
      });
    }
    if (includeZero && joins.length && !metrics.length) {
      var j0 = joins[0];
      metrics.push({ agg: "count_join", column: "b_" + j0.table + "." + j0.keys[0],
        alias: singular(j0.table) + "_count", known: true, raw: "including zero" });
    }
    if (percentile && !metrics.length) {
      var latCol = /latency/.test(text) ? "latency_ms" : "value";
      if (percentile.p) metrics.push({ agg: "median", column: latCol, alias: "median_" + latCol, known: false, raw: "median" });
      if (percentile.p95) metrics.push({ agg: "percentile", column: latCol, alias: "p95_" + latCol, known: false, raw: "p95", p: percentile.p95 });
      todos.push("Percentile column '" + latCol + "' is a placeholder — confirm the latency/value column and unit.");
      eat(/\blatency\b/);
    }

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
      (incremental.enabled ? 1 : 0) + (freshness ? 1 : 0) + (grainTime ? 1 : 0) +
      joins.length + flags.length + rates.length + (windowSpec ? 1 : 0) +
      (Object.keys(transforms).length ? 1 : 0) + (cdc ? 1 : 0) + (topN ? 1 : 0) +
      (artifactType !== "model" ? 1 : 0);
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
    if (cdc && cdc.target && !incremental.uniqueKey) {
      incremental.uniqueKey = singular(cdc.target.replace(/^dim_|^fct_/, "")) + "_id";
      todos.push("CDC key derived as '" + incremental.uniqueKey +
        "' from the target name — confirm the real key.");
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
    if (!target.name && artifactType === "data_contract") {
      target = { name: source.name.split(".").pop(), explicit: true };
    }
    if (!target.name && artifactType === "unit_test" && artifact.model) {
      target = { name: artifact.model, explicit: true };
    }
    if (!target.name && artifactType === "semantic_metric") {
      target = { name: artifact.metricName, explicit: true };
    }
    if (!target.name && artifactType === "clustering" && artifact.table) {
      target = { name: artifact.table.split(".").pop(), explicit: true };
    }
    if (!target.name && artifactType === "gdpr_delete") {
      target = { name: "gdpr_delete", explicit: false };
    }
    if (!target.name && artifactType === "schema_drift") {
      target = { name: "schema_drift_alerts", explicit: false };
    }
    if (!target.name && artifactType === "row_access_policy") {
      target = { name: artifact.table || "target_table", explicit: !!artifact.table };
    }
    if (!target.name && artifactType === "pivot") {
      target = { name: source.name.split(".").pop() + "_pivot", explicit: false };
    }
    if (!target.name && artifactType === "unpivot") {
      target = { name: source.name.split(".").pop().replace(/_wide$/, "") + "_long", explicit: false };
    }
    if (!target.name && artifactType === "recursive_hierarchy") {
      target = { name: singular(source.name.split(".").pop()) + "_hierarchy", explicit: false };
    }
    if (!target.name && artifactType === "project_scaffold") {
      target = { name: "dbt_project", explicit: false };
    }
    if (!target.name) {
      var base = singular(source.name.split(".").pop());
      target.name = scd ? "dim_" + base
        : dedupe && !metrics.length ? base + "_deduped"
        : metrics.length ? "agg_" + base + (grainTime ? "_" + grainTime : "")
        : "fct_" + base;
      assumptions.push("Target name not given; derived '" + target.name + "'.");
    }
    if (!metrics.length && !scd && !dedupe && !flags.length && !rates.length &&
        !windowSpec && !Object.keys(transforms).length && !cdc &&
        artifactType === "model") {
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
    joins.forEach(function (j) { explained[j.table] = 1; j.keys.forEach(function (k) { explained[k] = 1; }); });
    flags.forEach(function (f) { explained[f.name] = 1; });
    rates.forEach(function (r) { explained[r.name] = 1; });
    ["left","inner","anti","rolling","funnel","cohort","sessionize","mask","hash",
     "flatten","pivot","unpivot","delete","deletes","backfill","restate","late",
     "conversion","converting","currency","timezone","top","rank","median","p95",
     "support","tickets","subscriptions","missing","mismatch","zero","including",
     "nested","json","array","lines","history","snapshot","closing","stock",
     "churn","multi","accounts","growth","compare","same","aggregate","apply","hard",
     "contract","enforced","bigint","decimal","numeric","varchar","boolean",
     "unit","mock","semantic","metric","defined","gdpr","across","list",
     "row","security","policy","restrict","own","cluster","clustering",
     "estimate","saving","recursive","hierarchy","manager","chain","org",
     "drift","detect","payload","payloads","keys","alert","wide","columns",
     "rows","project","staging","intermediate","marts","tests","docs",
     "ecommerce","active","monthly","users","jan","dec","values","user",
     "region","discount","new","dbt","logic","level","data","schema",
     "not","null","primary","key","enforced","joins","flags","churned",
     "churn_flag","ordered","they","have","last"]
      .forEach(function (w) { if (joins.length || flags.length || windowSpec ||
        Object.keys(transforms).length || cdc || backfill || topN ||
        artifactType !== "model") explained[w] = 1; });
    (artifact.tables || []).forEach(function (t) { explained[t] = 1; });
    (artifact.entities || []).forEach(function (t) { explained[t] = 1; });
    (artifact.columns || []).forEach(function (c) { explained[c.name] = 1; });
    (artifact.keys || []).forEach(function (k) { explained[k] = 1; });
    if (artifact.keyColumn) explained[artifact.keyColumn] = 1;
    if (artifact.model) explained[artifact.model] = 1;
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
      joins: joins,
      antiJoin: antiJoin,
      recon: recon,
      includeZero: includeZero,
      flags: flags,
      rates: rates,
      window: windowSpec,
      topN: topN,
      transforms: transforms,
      cdc: cdc,
      lookbackDays: lookbackDays,
      backfill: backfill,
      artifactType: artifactType,
      artifact: artifact,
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
  function filterSql(it, indent, qualifier) {
    var pad = indent || "    ", q = qualifier || "";
    return it.filters.filter(function (f) { return f.op !== "exclude_value_unknown"; })
      .map(function (f) {
        if (f.op === "exclude") return pad + "and " + q + f.column + " != '" + f.values[0] + "'";
        if (f.op === "only") return pad + "and " + q + f.column + " = '" + f.values[0] + "'";
        var v = /^\d/.test(f.values[0]) ? f.values[0] : "'" + f.values[0] + "'";
        return pad + "and " + q + f.column + " " + f.op + " " + v;
      }).join("\n");
  }
  function timeFilterSql(it, indent, qualifier) {
    var pad = indent || "    ", tw = it.timeWindow,
      col = it.timeColumn ? (qualifier || "") + it.timeColumn : null;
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


  function joinSql(it, indent) {
    var pad = indent || "    ";
    return (it.joins || []).map(function (j) {
      var type = j.type === "anti" ? "left" : j.type;
      var cond = j.keys.map(function (k) {
        return "a." + k + " = b_" + j.table + "." + k;
      }).join(" and ");
      return pad + type + " join " + j.table + " as b_" + j.table + " on " + cond;
    }).join("\n");
  }
  function flagSql(f, dialect) {
    var cond = f.condition;
    if (dialect === "dbt") {
      // Source CTE exposes explicit aliases, not a./b_.* star columns.
      cond = cond.replace(/\bb_([a-z][a-z0-9_]*)\.([a-z][a-z0-9_]*)/g, "b_$1_$2")
        .replace(/\ba\.([a-z][a-z0-9_]*)/g, "$1");
    }
    return "case when " + cond + " then true else false end as " + f.name;
  }
  function rateSql(r) {
    if (r.numerator) {
      return "count_if(status = '" + r.numerator + "') / nullif(count(*), 0) as " + r.name;
    }
    return "count_if(/* TODO numerator condition */ true) / nullif(count(*), 0) as " + r.name;
  }
  function extraSelectCols(it, dialect) {
    var cols = [], tr = it.transforms || {};
    (it.flags || []).forEach(function (f) { cols.push(flagSql(f, dialect)); });
    (it.rates || []).forEach(function (r) { cols.push(rateSql(r)); });
    if (tr.pii) {
      tr.pii.mask.forEach(function (c) {
        cols.push("case when " + c + " is null then null else '***' || right(" + c + ", 2) end as " + c + "_masked");
      });
      tr.pii.hash.forEach(function (c) {
        cols.push("sha2(cast(" + c + " as varchar), 256) as " + c + "_hash");
      });
    }
    if (tr.timezone) {
      cols.push("convert_timezone('" + tr.timezone.from + "', '" + tr.timezone.to +
        "', " + tr.timezone.column + ") as " + tr.timezone.column + "_local");
    }
    if (tr.currency) {
      var fx = (it.joins || []).filter(function (j) { return /fx|rate/.test(j.table); })[0];
      cols.push(tr.currency.amountColumn + " * " +
        (dialect === "dbt" ? "" : fx ? "b_" + fx.table + "." : "") + tr.currency.rateColumn +
        " as " + tr.currency.amountColumn + "_" + tr.currency.target.toLowerCase());
    }
    if (tr.flatten) {
      cols.push((dialect === "dbt" ? tr.flatten.column + "_line" : "f.value") +
        " as " + tr.flatten.column + "_line");
    }
    return cols;
  }
  function metricSql2(met, dialect) {
    if (met.agg === "count_join") {
      var col = dialect === "dbt" ? met.column.replace(".", "_") : met.column;
      return "count(" + col + ") as " + met.alias;
    }
    if (met.agg === "median") return "median(" + met.column + ") as " + met.alias;
    if (met.agg === "percentile") return "percentile_cont(" + (met.p || 0.95) +
      ") within group (order by " + met.column + ") as " + met.alias;
    return metricSql(met);
  }
  // Window final-CTE SQL given the aggregated/base CTE name and metric alias.
  function windowFinal(it, baseCte, timeCol, metricAlias) {
    var w = it.window, lines = [];
    if (!w) return null;
    if (w.kind === "rolling") {
      var frame = (w.n - 1) + " preceding";
      var rollOrder = w.orderBy || timeCol;
      var rollPartSql = w.partition ? "partition by " + w.partition + " " : "";
      lines.push("select *, " + w.agg + "(" + metricAlias + ") over (" + rollPartSql +
        "order by " + rollOrder +
        " rows between " + frame + " and current row) as rolling_" + w.n + w.unit + "_" + w.agg + "_" + metricAlias,
        "from " + baseCte);
    } else if (w.kind === "yoy" || w.kind === "lag") {
      var lag = w.lag || 12;
      lines.push("select *, lag(" + metricAlias + ", " + lag + ") over (order by " + timeCol +
        ") as previous_period_" + metricAlias + ",",
        "    (" + metricAlias + " - lag(" + metricAlias + ", " + lag + ") over (order by " + timeCol +
        ")) / nullif(lag(" + metricAlias + ", " + lag + ") over (order by " + timeCol +
        "), 0) as growth_rate",
        "from " + baseCte);
    } else if (w.kind === "sessionize") {
      lines.push("select *, sum(is_new_session) over (partition by " + w.partition +
        " order by event_at rows unbounded preceding) as session_number",
        "from (",
        "    select *, case when lag(event_at) over (partition by " + w.partition +
        " order by event_at) is null",
        "        or datediff(minute, lag(event_at) over (partition by " + w.partition +
        " order by event_at), event_at) > " + w.gapMinutes,
        "        then 1 else 0 end as is_new_session",
        "    from " + baseCte + ")");
    } else if (w.kind === "funnel") {
      var dayCol = it.grain.time ? it.grain.time + "_start" : "day_start";
      lines.push("select " + dayCol + ",",
        "    count_if(event_type = '" + w.steps[0] + "') as " + w.steps[0] + "_count,",
        "    count_if(event_type = '" + w.steps[1] + "') as " + w.steps[1] + "_count,",
        "    count_if(event_type = '" + w.steps[1] + "') / nullif(count_if(event_type = '" +
        w.steps[0] + "'), 0) as conversion_rate",
        "from " + baseCte + " group by 1");
    } else if (w.kind === "cohort") {
      lines.push("select cohort_month, months_since_cohort,",
        "    count(distinct user_id) as active_users",
        "from (",
        "    select user_id,",
        "        date_trunc('month', min(event_at) over (partition by user_id)) as cohort_month,",
        "        datediff(month, date_trunc('month', min(event_at) over (partition by user_id)),",
        "            date_trunc('month', event_at)) as months_since_cohort",
        "    from " + baseCte + ")",
        "group by 1, 2");
    }
    return lines;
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
    // Flag-per-entity models must carry the entity key, else the flag
    // cannot be joined back to a customer/user.
    if ((it.flags || []).length && !it.metrics.length && !dims.length) {
      (it.joins || []).forEach(function (j) {
        j.keys.forEach(function (k) {
          if (selectCols.indexOf(k) === -1) selectCols.push(k);
        });
      });
    }
    it.metrics.forEach(function (met) { selectCols.push(metricSql2(met, "dbt")); });
    extraSelectCols(it, "dbt").forEach(function (c) { selectCols.push(c); });
    if (it.topN && it.topN.entity && !it.topN.per) {
      var ent = singular(it.topN.entity);
      if (dims.indexOf(ent) === -1 && dims.indexOf(it.topN.entity) === -1) {
        selectCols.splice(it.grain.time ? 1 : 0, 0, ent);
        dims.unshift(ent);
      }
    }
    if (!it.metrics.length && !it.scd && !extraSelectCols(it, "dbt").length && !it.window)
      selectCols.push("*  -- row-level: no metric was named");
    if (it.transforms && it.transforms.pii && selectCols.length &&
        selectCols[0].indexOf("*") === 0) selectCols.shift();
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
    if (it.cdc && it.cdc.deletes) {
      cfg.splice(cfg.length - 1, 0,
        "    , post_hook=\"delete from " + it.target.name + " where " + it.incremental.uniqueKey +
        " in (select " + it.incremental.uniqueKey + " from " +
        (it.source.name.indexOf(".") !== -1 ? it.source.name : "raw." + it.source.name) +
        " where " + it.cdc.opColumn + " = '" + it.cdc.deleteValue + "')\"");
      extra.push("CDC hard deletes run as a post_hook delete on " +
        it.incremental.uniqueKey + " — confirm the key and op values; " +
        "the model body excludes delete rows from the merge.");
    }
    // Join source CTE: never a.* + b.* (duplicate column names collide
    // silently). Known columns are explicit, qualified and aliased;
    // joined tables contribute only named columns under prefixed aliases.
    var hasJoin = (it.joins || []).length ||
      (it.transforms && it.transforms.flatten);
    var sourceSelect = "    select * from " + sourceRef(it);
    if (hasJoin) {
      var rowStar = selectCols.some(function (c) { return c.indexOf("*") === 0; });
      var srcCols = [], joinedCols = [];
      function addSrc(col) {
        if (col && isIdent(col) && srcCols.indexOf(col) === -1) srcCols.push(col);
      }
      it.dimensions.forEach(function (d) { if (!d.tableHint) addSrc(d.name); });
      it.metrics.forEach(function (met) {
        if (met.column && met.column !== "*" && met.agg !== "count_join") addSrc(met.column);
      });
      it.filters.forEach(function (f) { addSrc(f.column); });
      if (it.grain.time || it.timeWindow) addSrc(it.timeColumn);
      if (it.dedupe) { addSrc(it.dedupe.key); addSrc(it.dedupe.orderBy); }
      if (it.scd) {
        addSrc(it.scd.key);
        (it.scd.trackedColumns || []).forEach(addSrc);
      }
      (it.flags || []).forEach(function (f) {
        (f.condition.match(/\b[a-z][a-z0-9_]*\b/g) || []).forEach(function (w) {
          if (["and", "or", "true", "false", "current_date", "null", "is",
               "not", "in", "case", "when", "then", "else", "end", "a"]
              .indexOf(w) === -1 && w.indexOf("b_") !== 0) addSrc(w);
        });
      });
      (it.rates || []).forEach(function () { addSrc("status"); });
      var tr2 = it.transforms || {};
      if (tr2.pii) { tr2.pii.mask.forEach(addSrc); tr2.pii.hash.forEach(addSrc); }
      if (tr2.timezone) addSrc(tr2.timezone.column);
      if (tr2.currency) addSrc(tr2.currency.amountColumn);
      if (tr2.flatten) addSrc(tr2.flatten.column);
      if (it.cdc && it.cdc.deletes) addSrc(it.cdc.opColumn);
      if (it.incremental.enabled) {
        addSrc(it.incremental.uniqueKey); addSrc(it.incremental.watermarkColumn);
      }
      if (it.topN && it.topN.entity) addSrc(singular(it.topN.entity));
      if (it.window && it.window.kind === "funnel") addSrc("event_type");
      if (it.window && it.window.kind === "cohort") { addSrc("user_id"); addSrc("event_at"); }
      if (it.window && it.window.kind === "sessionize") {
        addSrc(it.window.partition); addSrc("event_at");
      }
      (it.joins || []).forEach(function (j) {
        j.keys.forEach(function (k) {
          addSrc(k);
          joinedCols.push("b_" + j.table + "." + k + " as b_" + j.table + "_" + k);
        });
        it.dimensions.forEach(function (d) {
          if (d.tableHint === j.table) {
            joinedCols.push("b_" + j.table + "." + d.name + " as " + d.name);
          }
        });
        if (tr2.currency && /fx|rate/.test(j.table)) {
          joinedCols.push("b_" + j.table + "." + tr2.currency.rateColumn +
            " as " + tr2.currency.rateColumn);
        }
        if (it.recon && it.recon.table === j.table) {
          addSrc("amount");
          joinedCols.push("b_" + j.table + ".amount as b_" + j.table + "_amount");
        }
      });
      if (tr2.flatten) {
        joinedCols.push("f.value as " + tr2.flatten.column + "_line");
      }
      if (rowStar || !srcCols.length) {
        // Schema unknown and row-level output requested: keep source
        // columns, but joined side stays explicit/aliased so no
        // duplicate-name collision can occur.
        sourceSelect = "    -- WARNING: source schema unknown, so a.* is kept;\n" +
          "    -- joined tables contribute only the explicit aliased columns\n" +
          "    -- below. Add any other joined column qualified + aliased\n" +
          "    -- (never b_<table>.*) to avoid duplicate-name collisions.\n" +
          "    select a.*" + (joinedCols.length ? ", " + joinedCols.join(", ") : "") +
          " from " + sourceRef(it) + " as a";
        extra.push("Join output keeps a.* because the source schema is unknown; " +
          "joined columns are explicit aliased — extend that list qualified, " +
          "never with b_<table>.*.");
      } else {
        var explicit = srcCols.map(function (c) { return "a." + c + " as " + c; })
          .concat(joinedCols);
        sourceSelect = "    -- Explicit qualified columns only (no a.*/b.*):\n" +
          "    -- duplicate column names across joined tables cannot collide.\n" +
          "    -- Add any other needed column qualified + aliased here.\n" +
          "    select " + explicit.join(", ") +
          " from " + sourceRef(it) + " as a";
      }
    }
    var body = [header(it), "", cfg.join("\n"), "",
      "with source as (", sourceSelect];
    var js = joinSql(it);
    if (js) body.push(js);
    if (it.transforms && it.transforms.flatten) {
      body.push("    , lateral flatten(input => a." + it.transforms.flatten.column + ") as f");
    }
    body.push("    where 1 = 1");
    if (it.antiJoin) {
      body.push("    and b_" + it.antiJoin.table + "." +
        it.joins[0].keys[0] + " is null  -- anti-join: no match in " + it.antiJoin.table);
    }
    if (it.cdc && it.cdc.deletes) {
      body.push("    and " + ((it.joins || []).length ? "a." : "") + it.cdc.opColumn + " != '" + it.cdc.deleteValue + "'");
    }
    var qual = (it.joins || []).length || (it.transforms && it.transforms.flatten) ? "a." : "";
    var fs = filterSql(it, null, qual), ts = timeFilterSql(it, null, qual);
    if (fs) body.push(fs);
    if (ts) body.push(ts);
    if (it.incremental.enabled) {
      if (it.lookbackDays) {
        body.push("    {% if is_incremental() %}",
          "    and " + qual + it.incremental.watermarkColumn + " >= (select dateadd(day, -" +
            it.lookbackDays + ", max(" + it.incremental.watermarkColumn + ")) from {{ this }})",
          "    {% endif %}  -- " + it.lookbackDays + "-day lookback restates late data");
      } else {
        body.push("    {% if is_incremental() %}",
          "    and " + qual + it.incremental.watermarkColumn + " > (select max(" +
            it.incremental.watermarkColumn + ") from {{ this }})",
          "    {% endif %}");
      }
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
    body.push(")");
    var metricAlias = it.metrics.length ? it.metrics[0].alias : "value";
    var timeCol = it.grain.time ? it.grain.time + "_start" : (it.timeColumn || "event_at");
    var win = windowFinal(it, "final", timeCol, metricAlias);
    if (win && (it.window.kind === "funnel" || it.window.kind === "cohort" ||
        it.window.kind === "sessionize")) {
      // these windows read row-level source, not the aggregate
      win = windowFinal(it, it.dedupe ? "deduped" : "source", timeCol, metricAlias);
    }
    if (win) {
      body.push(", windowed as (");
      win.forEach(function (l) { body.push("    " + l); });
      body.push(")", "", "select * from windowed");
    } else if (it.topN && it.topN.per) {
      body.push(", ranked as (",
        "    select *, row_number() over (partition by " + it.topN.per +
          " order by " + metricAlias + " desc) as rank_in_" + it.topN.per,
        "    from final)", "",
        "select * from ranked" + (it.topN.n ? " where rank_in_" + it.topN.per + " <= " + it.topN.n : ""));
    } else if (it.topN && it.topN.n) {
      body.push("", "select * from final order by " + metricAlias + " desc limit " + it.topN.n);
    } else {
      body.push("", "select * from final");
    }
    body.push("");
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
    (it.flags || []).forEach(function (f) { cols.push({ name: f.name, tests: ["not_null"] }); });
    (it.rates || []).forEach(function (r) { cols.push({ name: r.name, tests: [] }); });
    if (it.transforms && it.transforms.pii) {
      it.transforms.pii.mask.forEach(function (c) { cols.push({ name: c + "_masked", tests: [] }); });
      it.transforms.pii.hash.forEach(function (c) { cols.push({ name: c + "_hash", tests: ["not_null"] }); });
    }
    if (it.window && it.window.kind === "funnel") {
      cols.push({ name: it.window.steps[0] + "_count", tests: ["not_null"] },
        { name: it.window.steps[1] + "_count", tests: ["not_null"] },
        { name: "conversion_rate", tests: [] });
    }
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
    if (it.transforms && it.transforms.exposure) {
      var ex = it.transforms.exposure;
      lines.push("", "exposures:",
        "  - name: " + ex.tool + "_dashboard",
        "    type: dashboard",
        "    owner: {name: data-engineering}  # TODO owner",
        "    depends_on:",
        "      - ref('" + ex.dependsOn[0] + "')",
        "      - ref('" + ex.dependsOn[1] + "')");
    }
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
    (it.flags || []).forEach(function (f) { lines.push("  - missing_count(" + f.name + ") = 0"); });
    (it.rates || []).forEach(function (r) {
      lines.push("  - " + r.name + " between 0 and 1");
    });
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
    var sfJoin = (it.joins || []).length || (it.transforms && it.transforms.flatten);
    if (it.grain.time) cols.push("date_trunc('" + it.grain.time + "', " +
      (sfJoin ? "a." : "") + it.timeColumn + ") as " + it.grain.time + "_start");
    it.dimensions.forEach(function (d) {
      cols.push(sfJoin
        ? (d.tableHint ? "b_" + d.tableHint + "." : "a.") + d.name + " as " + d.name
        : d.name);
    });
    it.metrics.forEach(function (met) { cols.push(metricSql2(met)); });
    extraSelectCols(it).forEach(function (c) { cols.push(c); });
    if (it.topN && it.topN.entity && !it.topN.per &&
        dims.indexOf(singular(it.topN.entity)) === -1) {
      cols.splice(it.grain.time ? 1 : 0, 0, singular(it.topN.entity));
      dims.unshift(singular(it.topN.entity));
    }
    if (!cols.length && sfJoin) {
      // a.* + explicit aliased joined keys: never b_<table>.* (collisions).
      cols.push("a.*");
      (it.joins || []).forEach(function (j) {
        j.keys.forEach(function (k) {
          cols.push("b_" + j.table + "." + k + " as b_" + j.table + "_" + k);
        });
      });
      extra.push("Join output keeps a.* (schema unknown) with explicit aliased " +
        "joined keys; add other joined columns qualified + aliased, never b_<table>.*.");
    } else if (!cols.length) cols.push("*");
    var inner = ["select"];
    cols.forEach(function (c, i) { inner.push("    " + c + (i < cols.length - 1 ? "," : "")); });
    if ((it.joins || []).length || (it.transforms && it.transforms.flatten)) {
      inner.push("from " + src + " as a");
      var sjs = joinSql(it, "");
      if (sjs) inner.push(sjs);
      if (it.transforms && it.transforms.flatten) {
        inner.push(", lateral flatten(input => a." + it.transforms.flatten.column + ") as f");
      }
    } else inner.push("from " + src);
    inner.push("where 1 = 1");
    if (it.antiJoin) inner.push("and b_" + it.antiJoin.table + "." +
      it.joins[0].keys[0] + " is null  -- anti-join");
    if (it.cdc && it.cdc.deletes) inner.push("and " + ((it.joins || []).length ? "a." : "") + it.cdc.opColumn +
      " != '" + it.cdc.deleteValue + "'");
    var squal = (it.joins || []).length || (it.transforms && it.transforms.flatten) ? "a." : "";
    var fs = filterSql(it, "", squal), ts = timeFilterSql(it, "", squal);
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
      if (it.cdc && it.cdc.deletes) {
        lines.push("-- CDC hard deletes (op = '" + it.cdc.deleteValue + "'):",
          "delete from " + it.target.name + " where " + it.incremental.uniqueKey +
          " in (select " + it.incremental.uniqueKey + " from " + src +
          " where " + it.cdc.opColumn + " = '" + it.cdc.deleteValue + "');", "");
      }
      extra.push("MERGE column lists are TODOs: the prompt did not name the columns, " +
        "so they were not invented.");
    } else {
      if (it.incremental.enabled) {
        extra.push("Incremental aggregate: schedule this with a watermark filter on " +
          it.incremental.watermarkColumn + " and merge on the grain; a plain " +
          "create-or-replace is emitted because the prompt named no merge columns.");
      }
      var baseSql = inner.join("\n");
      var mAlias = it.metrics.length ? it.metrics[0].alias : "value";
      var tCol = it.grain.time ? it.grain.time + "_start" : (it.timeColumn || "event_at");
      var winS = windowFinal(it, "base", tCol, mAlias);
      if (it.backfill) {
        lines.push("-- Idempotent backfill: delete the partition, then reload it.",
          "-- TODO set the backfill date range; re-running replaces, never duplicates.",
          "delete from " + it.target.name +
          " where order_date between '<start_date>' and '<end_date>';  -- TODO dates/column",
          "insert into " + it.target.name, baseSql + ";", "");
      } else if (winS) {
        lines.push("create or replace table " + it.target.name + " as",
          "with base as (", baseSql, ")",
          winS.join("\n") + ";", "");
      } else if (it.topN && it.topN.per) {
        lines.push("create or replace table " + it.target.name + " as",
          "with base as (", baseSql, "), ranked as (",
          "    select *, row_number() over (partition by " + it.topN.per +
          " order by " + mAlias + " desc) as rank_in_" + it.topN.per + " from base)",
          "select * from ranked" + (it.topN.n ? " where rank_in_" + it.topN.per + " <= " + it.topN.n : "") + ";", "");
      } else {
        lines.push("create or replace table " + it.target.name + " as",
          baseSql + (it.topN && it.topN.n ? "\norder by " + mAlias + " desc limit " + it.topN.n : "") + ";", "");
      }
      if (it.cdc && it.cdc.deletes) {
        lines.push("-- CDC hard deletes (op = '" + it.cdc.deleteValue + "'):",
          "delete from " + it.target.name + " where " + it.incremental.uniqueKey +
          " in (select " + it.incremental.uniqueKey + " from " + src +
          " where " + it.cdc.opColumn + " = '" + it.cdc.deleteValue + "');", "");
      }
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
    (it.joins || []).forEach(function (j) {
      var how = j.type === "anti" ? "left_anti" : j.type === "full" ? "full_outer" : j.type;
      lines.push("df = df.join(spark.table(\"" + j.table + "\"), on=[" +
        j.keys.map(function (k) { return "\"" + k + "\""; }).join(", ") +
        "], how=\"" + how + "\")  # TODO confirm join key(s)");
    });
    (it.flags || []).forEach(function (f) {
      lines.push("# Flag " + f.name + ": SQL condition was: " + f.condition,
        "df = df.withColumn(\"" + f.name + "\", F.expr(\"" +
        f.condition.replace(/"/g, "'") + "\"))");
    });
    if (it.transforms && it.transforms.pii) {
      it.transforms.pii.mask.forEach(function (c) {
        lines.push("df = df.withColumn(\"" + c + "_masked\", F.concat(F.lit(\"***\"), F.right(F.col(\"" + c + "\"), 2)))");
      });
      it.transforms.pii.hash.forEach(function (c) {
        lines.push("df = df.withColumn(\"" + c + "_hash\", F.sha2(F.col(\"" + c + "\").cast(\"string\"), 256))");
      });
    }
    if (it.window && it.window.kind === "rolling") {
      lines.push("# Rolling window: apply after aggregation below.",
        "rolling_w = Window." + (it.window.partition
          ? "partitionBy(\"" + it.window.partition + "\")." : "") +
        "orderBy(\"" + (it.window.orderBy || (it.grain.time ? it.grain.time + "_start" : "event_at")) +
        "\").rowsBetween(-" + (it.window.n - 1) + ", 0)  # ROWS frame: last " +
        it.window.n + " rows per partition");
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
        if (met.agg === "count" || met.agg === "count_join") return "F.count(\"" + met.column + "\").alias(\"" + met.alias + "\")";
        if (met.agg === "median" || met.agg === "percentile") return "F.expr(\"percentile_approx(" + met.column + ", " + (met.p || 0.5) + ")\").alias(\"" + met.alias + "\")";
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

  // ------------------------------------------------- routed artifacts
  function toDataContract(x) {
    var it = asIntent(x), a = it.artifact || {};
    var cols = (a.columns && a.columns.length) ? a.columns
      : [{ name: "todo_column", dataType: "varchar" }];
    var lines = [header(it, "hash"), "version: 2", "", "models:",
      "  - name: " + it.target.name,
      "    config:",
      "      contract:",
      "        enforced: true",
      "    columns:"];
    cols.forEach(function (c) {
      lines.push("      - name: " + c.name,
        "        data_type: " + c.dataType);
      var cons = [];
      if (c.notNull) cons.push("not_null");
      if (c.primaryKey) cons.push("primary_key");
      if (cons.length) {
        lines.push("        constraints:");
        cons.forEach(function (k) { lines.push("          - type: " + k); });
      }
      var dtests = [];
      if (c.unique || c.primaryKey) dtests.push("unique");
      if (c.notNull) dtests.push("not_null");
      if (dtests.length) {
        lines.push("        data_tests:");
        dtests.forEach(function (t) { lines.push("          - " + t); });
      }
    });
    lines.push("",
      "# Contract notes:",
      "# - enforced contracts fail the build on column name/type drift;",
      "#   every model column must be listed here with its exact type.",
      "# - TODO list ALL columns (only prompt-named columns are above) and",
      "#   confirm types against the warehouse (decimal precision matters).",
      "");
    return result(it, lines.join("\n"),
      ["Contract only lists prompt-named columns; add every remaining model " +
       "column with its exact data_type before enforcing."]);
  }

  function toUnitTest(x) {
    var it = asIntent(x), a = it.artifact || {};
    var model = a.model || it.target.name;
    var mock = a.mockSource || it.source.name;
    var lines = [header(it, "hash"), "version: 2", "", "unit_tests:",
      "  - name: test_" + model,
      "    description: \"Unit test generated from prompt — fill mock/expect rows.\"",
      "    model: " + model,
      "    given:",
      "      - input: source('raw', '" + mock + "')  # TODO ref() if " + mock + " is a model",
      "        rows:",
      "          # TODO mock input rows with real columns, e.g.",
      "          # - {order_id: 1, amount: 100, discount_pct: 10}",
      "          - {}",
      "    expect:",
      "      rows:",
      "        # TODO exact expected output rows for the mock input above.",
      "        - {}",
      "",
      "# Run: dbt test --select " + model + " (unit tests run on mocked inputs,",
      "# no warehouse data is read). Add edge cases: nulls, zero, boundary values.",
      ""];
    return result(it, lines.join("\n"));
  }

  function toSemanticMetric(x) {
    var it = asIntent(x), a = it.artifact || {};
    var name = a.metricName || it.target.name;
    var entity = a.entity || "user";
    var measureCol = a.measureColumn ||
      (it.metrics.length ? it.metrics[0].column : "todo_column");
    var agg = name === "monthly_active_users" ? "count_distinct"
      : it.metrics.length ? it.metrics[0].agg : "sum";
    var lines = [header(it, "hash"), "version: 2", "", "semantic_models:",
      "  - name: " + it.source.name.split(".").pop(),
      "    model: ref('" + it.source.name.split(".").pop() + "')  # TODO ref/source as in your project",
      "    entities:",
      "      - name: " + entity,
      "        type: primary",
      "        expr: " + entity + "_id  # TODO confirm entity key",
      "    dimensions:",
      "      - name: metric_time",
      "        type: time",
      "        type_params: {time_granularity: month}",
      "        expr: " + (it.timeColumn || "event_at") + "  # TODO confirm timestamp column",
      "    measures:",
      "      - name: " + name + "_measure",
      "        agg: " + agg,
      "        expr: " + measureCol,
      "", "metrics:",
      "  - name: " + name,
      "    type: simple",
      "    label: \"" + name.replace(/_/g, " ") + "\"",
      "    type_params:",
      "      measure: " + name + "_measure",
      "",
      "# Defined once here; BI tools query the metric instead of re-deriving it.",
      "# TODO confirm entity key, timestamp column and aggregation semantics.",
      ""];
    return result(it, lines.join("\n"));
  }

  function toGdprDelete(x) {
    var it = asIntent(x), a = it.artifact || {};
    var tables = a.tables && a.tables.length ? a.tables : ["users"];
    var key = a.keyColumn || "user_id";
    var lines = [header(it), "",
      "-- REVIEW BEFORE RUNNING: irreversible deletes. Check legal hold,",
      "-- retention law and backups/exports outside the warehouse first.",
      "create or replace temporary table gdpr_delete_keys (" + key + " varchar);",
      "-- TODO populate from the verified erasure request (one row per person):",
      "-- insert into gdpr_delete_keys values ('<user_id>');",
      "",
      "-- Pre-delete counts (save this output as the erasure record):"];
    tables.forEach(function (t) {
      lines.push("select '" + t + "' as table_name, count(*) as rows_to_delete",
        "from " + t + " where " + key + " in (select " + key + " from gdpr_delete_keys);");
    });
    lines.push("", "begin transaction;");
    tables.forEach(function (t) {
      lines.push("delete from " + t + " where " + key +
        " in (select " + key + " from gdpr_delete_keys);");
    });
    lines.push("commit;", "",
      "-- Verification: every count must be 0 after the delete.");
    tables.forEach(function (t) {
      lines.push("select '" + t + "' as table_name, count(*) as remaining_rows",
        "from " + t + " where " + key + " in (select " + key + " from gdpr_delete_keys);");
    });
    lines.push("",
      "-- TODO anonymise instead of delete where rows must be kept for",
      "-- accounting/audit; TODO purge downstream extracts, caches and backups",
      "-- per your retention policy; TODO record request id + completion date.",
      "");
    return result(it, lines.join("\n"),
      ["GDPR script deletes only from prompt-named tables; child/event/extract " +
       "tables not named still hold the person's data."]);
  }

  function toRowAccessPolicy(x) {
    var it = asIntent(x), a = it.artifact || {};
    var table = a.table || "target_table";
    var col = a.restrictColumn || "region";
    var lines = [header(it), "",
      "-- Role -> " + col + " mapping: who may see which " + col + ".",
      "-- TODO create/populate this mapping and keep it maintained (HR/CRM sync).",
      "create table if not exists role_" + col + "_access (",
      "    role_name varchar,",
      "    " + col + " varchar",
      ");",
      "-- insert into role_" + col + "_access values ('SALES_REP_EU', 'eu');  -- TODO",
      "",
      "create or replace row access policy " + table + "_" + col + "_policy",
      "    as (" + col + "_value varchar) returns boolean ->",
      "    exists (",
      "        select 1 from role_" + col + "_access",
      "        where role_name = current_role()",
      "          and " + col + " = " + col + "_value",
      "    )",
      "    -- TODO decide bypass: or current_role() in ('ACCOUNTADMIN', 'DATA_ADMIN')",
      ";",
      "",
      "-- TODO grant apply on the policy to the owning role if not owner-run:",
      "-- grant apply on row access policy " + table + "_" + col + "_policy to role <owner_role>;",
      "alter table " + table + " add row access policy " +
        table + "_" + col + "_policy on (" + col + ");",
      "",
      "-- Test as a restricted role before announcing:",
      "-- use role <sales_rep_role>; select distinct " + col + " from " + table + ";",
      "-- Note: policies also filter joins/aggregates; BI service roles need",
      "-- their own mapping rows or they will see zero rows.",
      ""];
    return result(it, lines.join("\n"));
  }

  function toClusteringSql(x) {
    var it = asIntent(x), a = it.artifact || {};
    var table = a.table || it.source.name;
    var keys = a.keys && a.keys.length ? a.keys : ["todo_cluster_key"];
    var lines = [header(it), "",
      "-- Measure before changing anything:",
      "select system$clustering_information('" + table + "', '(" +
        keys.join(", ") + ")');",
      "show tables like '" + table.split(".").pop() + "';  -- size / row count",
      "",
      "alter table " + table + " cluster by (" + keys.join(", ") + ");",
      "alter table " + table + " resume recluster;  -- automatic clustering",
      "",
      "-- Re-measure after reclustering completes:",
      "select system$clustering_information('" + table + "', '(" +
        keys.join(", ") + ")');",
      "",
      "-- Cost/saving measurement (no saving is claimed without this data):",
      "-- Compare partitions scanned + credits for representative queries",
      "-- before/after via query history:",
      "select query_id, partitions_scanned, partitions_total,",
      "       bytes_scanned, total_elapsed_time / 1000 as seconds",
      "from snowflake.account_usage.query_history",
      "where query_text ilike '%" + table.split(".").pop() + "%'",
      "  and start_time >= dateadd(day, -7, current_timestamp())",
      "order by start_time desc limit 50;",
      "",
      "-- TODO clustering keys should match real filter/join predicates and",
      "-- be low-to-medium cardinality; reclustering itself costs credits,",
      "-- so cluster only large, frequently pruned tables.",
      ""];
    return result(it, lines.join("\n"));
  }

  function toPivotSql(x) {
    var it = asIntent(x), a = it.artifact || {};
    var values = a.values && a.values.length ? a.values : ["todo_value"];
    var measure = it.metrics.length && it.metrics[0].column !== "*"
      ? it.metrics[0].column : "sales";
    var agg = it.metrics.length ? it.metrics[0].agg : "sum";
    if (agg === "count") agg = "count";
    var dims = it.dimensions.map(function (d) { return d.name; });
    var lines = [header(it), "",
      "create or replace table " + it.target.name + " as",
      "select * from (",
      "    select " + (dims.length ? dims.join(", ") + ", " : "") +
        a.pivotColumn + ", " + measure,
      "    from " + (it.source.name.indexOf(".") !== -1
        ? it.source.name : "raw." + it.source.name),
      ")",
      "pivot (" + agg + "(" + measure + ") for " + a.pivotColumn + " in (" +
        values.map(function (v) { return "'" + v + "'"; }).join(", ") + "));",
      "",
      "-- TODO confirm pivot column (" + a.pivotColumn + "), its exact values",
      "-- (case/format, e.g. 'Jan' vs 1 vs '2026-01') and measure (" + measure + ").",
      "-- New values will NOT appear automatically; add them to the IN list.",
      ""];
    return result(it, lines.join("\n"));
  }

  function toUnpivotSql(x) {
    var it = asIntent(x), a = it.artifact || {};
    var cols = a.valueColumns && a.valueColumns.length
      ? a.valueColumns : ["todo_wide_column"];
    var lines = [header(it), "",
      "create or replace table " + it.target.name + " as",
      "select * from " + (it.source.name.indexOf(".") !== -1
        ? it.source.name : "raw." + it.source.name),
      "unpivot include nulls (" + (a.valueColumn || "value") + " for " +
        (a.nameColumn || "attribute") + " in (" + cols.join(", ") + "));",
      "",
      "-- TODO confirm the wide column list; include nulls keeps empty",
      "-- months as rows (drop 'include nulls' to skip them).",
      "-- All unpivoted columns must share one data type.",
      ""];
    return result(it, lines.join("\n"));
  }

  function toRecursiveSql(x) {
    var it = asIntent(x), a = it.artifact || {};
    var id = a.idColumn || "employee_id", parent = a.parentColumn || "manager_id";
    var src = it.source.name.indexOf(".") !== -1 ? it.source.name : "raw." + it.source.name;
    var lines = [header(it), "",
      "create or replace table " + it.target.name + " as",
      "with recursive hierarchy as (",
      "    -- Anchor: roots have no manager.",
      "    select " + id + ", " + parent + ",",
      "        0 as level,",
      "        cast(" + id + " as varchar) as path",
      "    from " + src,
      "    where " + parent + " is null",
      "    union all",
      "    -- Recursive step: children of the previous level.",
      "    select e." + id + ", e." + parent + ",",
      "        h.level + 1 as level,",
      "        h.path || ' > ' || cast(e." + id + " as varchar) as path",
      "    from " + src + " as e",
      "    join hierarchy as h on e." + parent + " = h." + id,
      "    where h.level < 100  -- cycle guard: TODO set above real max depth",
      ")",
      "select " + id + ", " + parent + ", level, path from hierarchy;",
      "",
      "-- TODO confirm id/parent columns (" + id + "/" + parent + ") and add",
      "-- name/title columns; check for orphan parent ids and cycles in source.",
      ""];
    return result(it, lines.join("\n"));
  }

  function toSchemaDriftSql(x) {
    var it = asIntent(x), a = it.artifact || {};
    var payload = a.payloadColumn || "payload";
    var src = it.source.name.indexOf(".") !== -1 ? it.source.name : "raw." + it.source.name;
    var lines = [header(it), "",
      "-- Baseline: populate once from a known-good snapshot, then review",
      "-- every new key before adding it here.",
      "create table if not exists schema_baseline_keys (key_name varchar);",
      "-- insert into schema_baseline_keys",
      "--   select distinct key_name from current_keys;  -- TODO first run only",
      "",
      "with current_keys as (",
      "    select distinct f.value::varchar as key_name",
      "    from " + src + ",",
      "        lateral flatten(input => object_keys(parse_json(" + payload + "))) as f",
      "    -- TODO if " + payload + " is already VARIANT, drop parse_json().",
      ")",
      "select c.key_name as new_key, current_timestamp() as first_seen_at",
      "from current_keys as c",
      "left join schema_baseline_keys as b on b.key_name = c.key_name",
      "where b.key_name is null;",
      "",
      "-- Alert when this returns rows (schedule it; empty = no drift).",
      "-- TODO nested keys: flatten recursively; TODO type drift: also compare",
      "-- typeof(payload:key) per key against the baseline types.",
      ""];
    return result(it, lines.join("\n"));
  }

  function toProjectScaffold(x) {
    var it = asIntent(x), a = it.artifact || {};
    var entities = a.entities && a.entities.length ? a.entities : ["orders"];
    var layers = a.layers && a.layers.length
      ? a.layers : ["staging", "intermediate", "marts"];
    function martName(e) {
      return /customers|products|users|employees|stores/.test(e)
        ? "dim_" + singular(e) : "fct_" + e;
    }
    var lines = [header(it, "hash"), "",
      "# dbt project scaffold (outline — fill in real SQL per model)",
      "",
      "```text",
      "dbt_project.yml",
      "profiles.yml.example        # env_var() placeholders, never real secrets",
      "models/"];
    entities.forEach(function (e) {
      if (layers.indexOf("staging") !== -1) lines.push("  staging/stg_" + e + ".sql");
      if (layers.indexOf("intermediate") !== -1) lines.push("  intermediate/int_" + e + ".sql");
      if (layers.indexOf("marts") !== -1) lines.push("  marts/" + martName(e) + ".sql");
    });
    lines.push("  sources.yml              # TODO declare raw sources + freshness",
      "  schema.yml               # TODO descriptions + unique/not_null tests",
      "tests/                     # singular tests",
      "```", "",
      "# dbt_project.yml (models section)",
      "models:",
      "  my_project:  # TODO project name",
      "    staging: {+materialized: view}",
      "    intermediate: {+materialized: ephemeral}",
      "    marts: {+materialized: table}",
      "",
      "# Per-entity contract (repeat per entity):");
    entities.forEach(function (e) {
      lines.push("# - stg_" + e + ": rename/cast only, 1:1 with source, no joins",
        "# - int_" + e + ": joins/business logic, grain TODO state it",
        "# - " + martName(e) + ": consumer-ready, documented, unique/not_null on key");
    });
    lines.push("",
      "# TODO source systems, grains, keys, freshness SLAs and owners per entity.",
      "# Run: dbt build (models + tests), dbt docs generate.",
      "");
    return result(it, lines.join("\n"),
      ["Scaffold is structure/config only; model SQL, sources and tests are " +
       "TODO placeholders per entity, not invented business logic."]);
  }

  var ARTIFACT_GENERATORS = {
    data_contract: ["dataContract", toDataContract],
    unit_test: ["unitTest", toUnitTest],
    semantic_metric: ["semanticMetric", toSemanticMetric],
    gdpr_delete: ["gdprDelete", toGdprDelete],
    row_access_policy: ["rowAccessPolicy", toRowAccessPolicy],
    clustering: ["clusteringSql", toClusteringSql],
    pivot: ["pivotSql", toPivotSql],
    unpivot: ["unpivotSql", toUnpivotSql],
    recursive_hierarchy: ["recursiveSql", toRecursiveSql],
    schema_drift: ["schemaDrift", toSchemaDriftSql],
    project_scaffold: ["projectScaffold", toProjectScaffold]
  };
  function toArtifact(x) {
    var it = asIntent(x);
    var gen = ARTIFACT_GENERATORS[it.artifactType];
    return gen ? gen[1](it) : null;
  }

  // ---------------------------------------------------- companion tools
  /*
   * companionToolsFor(intent) -> [{id, why, chainId}] — specific
   * Stackpile tool ids (from the 44 ported DE tools) that pair with
   * this bundle, chosen from what the intent actually asked for
   * (schedule, joins, artifact type...), never a generic list.
   * Additive bundle field only; artifact contract unchanged.
   * Capped at 10, deduped, most specific first.
   */
  function companionToolsFor(x) {
    var it = asIntent(x);
    var out = [], seen = {};
    function add(id, why, chainId) {
      if (seen[id] || out.length >= 10) return;
      seen[id] = true;
      out.push({ id: id, why: why, chainId: chainId || null });
    }
    var type = it.artifactType || "model";
    if (type === "gdpr_delete" || type === "row_access_policy") {
      add("access-matrix-auditor", "Audit who can still SELECT the restricted data after this change.", "access-security");
      add("cidr-network-policy-generator", "Restrict warehouse network access alongside row-level rules.", "access-security");
      add("retention-purge-sql-generator", "Batched purge/archive SQL for data past its retention window.", "access-security");
    } else if (type === "clustering") {
      add("snowflake-credit-cost", "Price reclustering credits against the scan saving before/after.", "cost-review");
      add("snowflake-auto-suspend", "Cut idle credits on the warehouse doing the reclustering.", "cost-review");
    } else if (type === "semantic_metric") {
      add("bi-dashboard-query-cost", "Price what BI refreshes of this metric will scan per month.", "cost-review");
    } else if (type === "data_contract") {
      add("naming-convention-linter", "Contract names freeze — lint them before publishing.", "table-onboarding");
      add("referential-integrity-checker", "FK orphan checks to sit beside the contract's type checks.", "table-onboarding");
    } else if (type === "schema_drift") {
      add("ndjson-converter", "Flatten sample payloads to see the real key union behind the drift.", "incident-checks");
      add("csv-delimiter-encoding-detector", "Rule out delimiter/encoding changes masquerading as schema drift.", "incident-checks");
    } else if (type === "pivot" || type === "unpivot") {
      add("sql-case-when-generator", "Generate the CASE buckets when pivot values need grouping first.", "sql-quality");
    } else if (type === "project_scaffold") {
      add("dag-dependency-visualiser", "Sketch model/task dependencies before wiring the scaffold.", "airflow-pipeline");
      add("naming-convention-linter", "Set naming rules for the new project from day one.", "table-onboarding");
    }
    if (it.schedule) {
      add("airflow-data-interval-calculator", "Verify logical dates / data intervals for schedule '" + it.schedule.label + "' in your timezone.", "airflow-pipeline");
      add("airflow-retry-timeout", "Check retry budget fits inside the schedule interval.", "airflow-pipeline");
      add("pipeline-sla-freshness-deadline", "Work back from the freshness deadline to the latest safe start.", "airflow-pipeline");
    }
    if (it.freshness) {
      add("pipeline-sla-freshness-deadline", "Turn the freshness target into a latest-start / upstream SLA.", "airflow-pipeline");
      add("anomaly-threshold-calculator", "Volume thresholds that catch stale-but-present loads.", "incident-checks");
    }
    if (it.joins && it.joins.length) {
      add("join-visualiser", "See fan-out and unmatched keys for the join on sample rows.", "sql-quality");
      add("referential-integrity-checker", "Orphan checks for the join keys before they silently drop rows.", "sql-quality");
      add("spark-skew-shuffle-estimator", "PySpark version of this join: estimate shuffle/skew before the run.", "pipeline-from-scratch");
    }
    if (it.scd || it.cdc) {
      add("retention-purge-sql-generator", "History grows forever — plan batched purge/archive for old versions.", "migration");
      add("openlineage-event-generator", "Emit lineage for the dimension load so consumers see its inputs.", "migration");
    }
    if (it.dedupe) {
      add("anomaly-threshold-calculator", "Alert when duplicate volume spikes beyond the normal band.", "incident-checks");
    }
    if (it.incremental && it.incremental.enabled) {
      add("pipeline-cost-per-run", "Price each incremental run (credits x runtime x frequency).", "cost-review");
      add("snowflake-auto-suspend", "Idle warehouse time between incremental runs is pure waste — size the suspend.", "cost-review");
    }
    var statusFilter = (it.filters || []).some(function (f) {
      return f.column === "status" && f.values && f.values.length;
    });
    if (statusFilter) {
      add("sql-case-when-generator", "Bucket statuses (paid/pending/refunded...) with an explicit ELSE.", "sql-quality");
      add("sql-in-list-builder", "Build a quoted, deduped IN list for the status values.", "sql-quality");
    }
    if (it.includeZero || (it.grain && it.grain.time)) {
      add("date-spine-generator", "Calendar spine so zero-activity periods appear as zero, not missing.", "new-dbt-model");
    }
    // Base pair for every generated bundle.
    add("sql-anti-pattern-linter", "Lint the generated SQL for select */comma joins/NOT IN before running it.", "sql-quality");
    add("openlineage-event-generator", "Turn the load SQL into an OpenLineage run event for your catalog.", "table-onboarding");
    return out;
  }

  // ------------------------------------------------------------- bundle
  function generateAll(x) {
    var it = asIntent(x);
    var bundle = {
      intent: it,
      dbtModel: toDbtModel(it),
      dbtSchemaYml: toDbtSchemaYml(it),
      sodaChecks: toSodaChecks(it),
      airflowDag: toAirflowDag(it),
      snowflakeSql: toSnowflakeSql(it),
      pyspark: toPySpark(it)
    };
    var gen = ARTIFACT_GENERATORS[it.artifactType];
    if (gen) {
      var routed = gen[1](it);
      bundle.artifact = routed;
      bundle[gen[0]] = routed;
      // Put the routed artifact in its natural bundle slot too, so
      // existing cards/export show the thing actually asked for.
      if (["data_contract", "unit_test", "semantic_metric"]
          .indexOf(it.artifactType) !== -1) bundle.dbtSchemaYml = routed;
      if (["gdpr_delete", "row_access_policy", "clustering", "pivot",
           "unpivot", "recursive_hierarchy", "schema_drift"]
          .indexOf(it.artifactType) !== -1) bundle.snowflakeSql = routed;
    }
    bundle.companionTools = companionToolsFor(it);
    return bundle;
  }

  return {
    parseIntent: parseIntent,
    toDbtModel: toDbtModel,
    toDbtSchemaYml: toDbtSchemaYml,
    toSodaChecks: toSodaChecks,
    toAirflowDag: toAirflowDag,
    toSnowflakeSql: toSnowflakeSql,
    toPySpark: toPySpark,
    toArtifact: toArtifact,
    toDataContract: toDataContract,
    toUnitTest: toUnitTest,
    toSemanticMetric: toSemanticMetric,
    toGdprDelete: toGdprDelete,
    toRowAccessPolicy: toRowAccessPolicy,
    toClusteringSql: toClusteringSql,
    toPivotSql: toPivotSql,
    toUnpivotSql: toUnpivotSql,
    toRecursiveSql: toRecursiveSql,
    toSchemaDriftSql: toSchemaDriftSql,
    toProjectScaffold: toProjectScaffold,
    companionToolsFor: companionToolsFor,
    generateAll: generateAll
  };
});
