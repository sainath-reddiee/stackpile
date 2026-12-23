/*
 * Stackpile DE tools: cost / performance advisor.
 *
 * analyzeQuery(input) accepts what an engineer actually has in hand:
 *   - Snowflake EXPLAIN text (TableScan / partitions scanned+total /
 *     bytes scanned / Filter: lines)
 *   - query-profile / QUERY_HISTORY-ish key: value text
 *     (BYTES_SCANNED, ROWS_PRODUCED, EXECUTION_TIME, WAREHOUSE_SIZE,
 *     BYTES_SPILLED_TO_REMOTE_STORAGE, ...)
 *   - plain-English stats ("scanned 2.3 TB, 900M rows, took 14
 *     minutes on X-Large, partitions 3800 of 4000, spilled 40 GB,
 *     runs 24 times a day, filters on order_date and region")
 *   - a metrics object with the same field names, for programmatic use
 *
 * It extracts metrics, derives pruning ratio / bytes-per-row / join
 * amplification, estimates credits from the warehouse table below
 * (stated, not hidden), and ranks recommendations — clustering key
 * candidate from the filter columns, partition pruning, warehouse
 * resize up/down with the math shown, result cache, materialization,
 * join-explosion warning, queueing, SELECT * column pruning.
 *
 * Honesty rules (same as the other DE accelerators): every derived
 * number shows its inputs, hypothetical savings are labelled as
 * scenarios with the assumed target, unknown columns are never
 * invented, contradictions (partitions scanned > total, negative
 * values, unknown warehouse size) and metric-free garbage throw
 * loudly with a working example.
 *
 * Pure functions, no DOM, no network, no external deps.
 * UMD: window.DePerf in browser, module.exports in Node tests.
 */
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.DePerf = api;
})(typeof self !== "undefined" ? self : typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  /* Snowflake warehouse credits/hour per cluster (Gen1 list rates).
   * Stated in every report so the math can be checked; Gen2 and
   * negotiated rates differ — pass opts.creditPriceUsd / scale. */
  var WAREHOUSES = [
    { name: "X-Small", creditsPerHour: 1, aliases: ["x-small", "xsmall", "extra small", "extra-small", "xs"] },
    { name: "Small", creditsPerHour: 2, aliases: ["small", "s"] },
    { name: "Medium", creditsPerHour: 4, aliases: ["medium", "m"] },
    { name: "Large", creditsPerHour: 8, aliases: ["large", "l"] },
    { name: "X-Large", creditsPerHour: 16, aliases: ["x-large", "xlarge", "extra large", "extra-large", "xl"] },
    { name: "2X-Large", creditsPerHour: 32, aliases: ["2x-large", "2xlarge", "2xl", "xxl"] },
    { name: "3X-Large", creditsPerHour: 64, aliases: ["3x-large", "3xlarge", "3xl"] },
    { name: "4X-Large", creditsPerHour: 128, aliases: ["4x-large", "4xlarge", "4xl"] },
    { name: "5X-Large", creditsPerHour: 256, aliases: ["5x-large", "5xlarge", "5xl"] },
    { name: "6X-Large", creditsPerHour: 512, aliases: ["6x-large", "6xlarge", "6xl"] }
  ];

  var EXAMPLE =
    "Example that works: \"scanned 2.3 TB, 900M rows, took 14 minutes on " +
    "X-Large, partitions 3800 of 4000, spilled 40 GB, runs 24 times a " +
    "day, filters on order_date and region, 6 joins, output 120 rows\" — " +
    "or paste EXPLAIN / query-profile text with partitions scanned, " +
    "bytes scanned and warehouse size.";

  // ------------------------------------------------------------ numbers

  var SUFFIX = { k: 1e3, thousand: 1e3, m: 1e6, million: 1e6, b: 1e9, billion: 1e9, t: 1e12, trillion: 1e12 };

  function numToken(s) {
    if (s == null) return null;
    var m = String(s).trim().toLowerCase().replace(/,/g, "")
      .match(/^(-?\d+(?:\.\d+)?)\s*(thousand|million|billion|trillion|[kmbt])?$/);
    if (!m) return null;
    var v = parseFloat(m[1]);
    if (m[2]) v *= SUFFIX[m[2]];
    return v;
  }

  var SIZE_BYTES = { b: 1, byte: 1, bytes: 1, kb: 1e3, mb: 1e6, gb: 1e9, tb: 1e12, pb: 1e15,
                     kib: 1024, mib: 1048576, gib: 1073741824, tib: 1099511627776 };

  function sizeToken(numStr, unit) {
    var v = numToken(numStr);
    if (v == null) return null;
    var mult = SIZE_BYTES[String(unit || "b").toLowerCase()];
    return mult == null ? null : v * mult;
  }

  function fmt(n, digits) {
    if (n == null || !isFinite(n)) return "n/a";
    var d = digits == null ? 2 : digits;
    return Number(n.toFixed(d)).toLocaleString("en-US", { maximumFractionDigits: d });
  }
  function fmtBytes(b) {
    if (b == null) return "n/a";
    var units = ["B", "KB", "MB", "GB", "TB", "PB"];
    var i = 0, v = b;
    while (v >= 1000 && i < units.length - 1) { v /= 1000; i++; }
    return fmt(v, v >= 100 ? 0 : 2) + " " + units[i];
  }
  function fmtSec(s) {
    if (s == null) return "n/a";
    if (s < 90) return fmt(s, 1) + "s";
    if (s < 5400) return fmt(s / 60, 1) + " min";
    return fmt(s / 3600, 2) + " h";
  }
  function uniq(list) {
    var seen = {}, out = [];
    (list || []).forEach(function (x) {
      var k = String(x).toLowerCase();
      if (x && !seen[k]) { seen[k] = 1; out.push(x); }
    });
    return out;
  }

  function warehouseByName(raw) {
    if (!raw) return null;
    var key = String(raw).trim().toLowerCase().replace(/\s+/g, " ");
    for (var i = 0; i < WAREHOUSES.length; i++) {
      if (WAREHOUSES[i].aliases.indexOf(key) >= 0) return WAREHOUSES[i];
    }
    return null;
  }

  // ------------------------------------------------------------ parsing

  var NUM = "(-?[\\d,]+(?:\\.\\d+)?(?:\\s*(?:thousand|million|billion|trillion)\\b|\\s*[kmbt](?![a-z]))?)";
  var SIZE = "(-?[\\d,]+(?:\\.\\d+)?)\\s*(bytes?|kb|mb|gb|tb|pb|kib|mib|gib|tib)\\b";

  function firstMatch(text, patterns) {
    for (var i = 0; i < patterns.length; i++) {
      var m = text.match(patterns[i]);
      if (m) return m;
    }
    return null;
  }

  function parseText(text) {
    var t = " " + text.replace(/\r/g, "") + " ";
    var low = t.toLowerCase();
    var m = { tables: [], filterColumns: [], joinKeys: [], groupByColumns: [] };
    var hit;

    // partitions: "partitions scanned: 3,800" / "partitions 3800 of 4000"
    hit = firstMatch(low, [
      new RegExp("partitions?\\s+(?:scanned\\s*)?[:=]?\\s*" + NUM + "\\s*(?:of|/|out of)\\s*" + NUM),
      new RegExp("partitions?\\s+scanned\\s*[:=]\\s*" + NUM + "[^\\n]*?partitions?\\s+total\\s*[:=]\\s*" + NUM),
      new RegExp("partitions?_scanned\\s*[:=]\\s*" + NUM + "[^\\n]*?partitions?_total\\s*[:=]\\s*" + NUM)
    ]);
    if (hit) { m.partitionsScanned = numToken(hit[1]); m.partitionsTotal = numToken(hit[2]); }
    if (m.partitionsScanned == null) {
      hit = firstMatch(low, [new RegExp("partitions?[ _]scanned\\s*[:=]?\\s*" + NUM)]);
      if (hit) m.partitionsScanned = numToken(hit[1]);
      hit = firstMatch(low, [new RegExp("partitions?[ _]total\\s*[:=]?\\s*" + NUM)]);
      if (hit) m.partitionsTotal = numToken(hit[1]);
    }

    // bytes scanned: key=value raw bytes, or sized ("scanned 2.3 TB")
    hit = firstMatch(low, [/bytes?_scanned\s*[:=]\s*(-?[\d,]+(?:\.\d+)?)\s*(bytes?|kb|mb|gb|tb|pb)?\b/,
                           /bytes?\s+scanned\s*[:=]\s*(-?[\d,]+(?:\.\d+)?)\s*(bytes?|kb|mb|gb|tb|pb)?\b/]);
    if (hit) m.bytesScanned = sizeToken(hit[1], hit[2] || "b");
    if (m.bytesScanned == null) {
      hit = firstMatch(low, [new RegExp("(?:scanned|scan(?:s|ning)?|read)\\s+(?:about\\s+|~\\s*)?" + SIZE),
                             new RegExp(SIZE + "\\s+(?:scanned|read)\\b")]);
      if (hit) m.bytesScanned = sizeToken(hit[1], hit[2]);
    }
    hit = firstMatch(low, [/table\s+size\s*[:=]?\s*(-?[\d,]+(?:\.\d+)?)\s*(kb|mb|gb|tb|pb)\b/,
                           /(-?[\d,]+(?:\.\d+)?)\s*(kb|mb|gb|tb|pb)\s+table\b/]);
    if (hit) m.tableBytes = sizeToken(hit[1], hit[2]);

    // spill (local + remote summed when both present)
    var spill = 0, spillSeen = false;
    [["bytes_spilled_to_local_storage", "spillLocalBytes"],
     ["bytes_spilled_to_remote_storage", "spillRemoteBytes"]].forEach(function (pair) {
      var mm = low.match(new RegExp(pair[0] + "\\s*[:=]\\s*(-?[\\d,]+(?:\\.\\d+)?)\\s*(bytes?|kb|mb|gb|tb|pb)?\\b"));
      if (mm) { m[pair[1]] = sizeToken(mm[1], mm[2] || "b"); spill += m[pair[1]]; spillSeen = true; }
    });
    if (!spillSeen) {
      hit = firstMatch(low, [new RegExp("spill(?:ed|ing|s)?\\s+(?:to\\s+(?:local|remote)\\s+(?:storage\\s+)?)?" + SIZE),
                             new RegExp(SIZE + "\\s+spill")]);
      if (hit) { spill = sizeToken(hit[1], hit[2]); spillSeen = true; }
      else if (/\bspill(?:ed|ing|s)?\b/.test(low) && !/no spill|not spill|without spill/.test(low)) {
        m.spillMentioned = true; // known to spill, size unknown — never invent it
      }
    }
    if (spillSeen) m.spillBytes = spill;

    // rows scanned / produced
    hit = firstMatch(low, [new RegExp("rows?[ _]scanned\\s*[:=]\\s*" + NUM),
                           new RegExp("(?:scanned|reading|read)\\s+(?:about\\s+)?" + NUM + "\\s+rows?\\b"),
                           new RegExp(NUM + "\\s+rows?\\s+(?:scanned|read)\\b"),
                           new RegExp("(?:^|[,;]\\s*)" + NUM + "\\s+rows?\\b(?!\\s+(?:returned|produced|out))")]);
    if (hit) m.rowsScanned = numToken(hit[1]);
    hit = firstMatch(low, [new RegExp("rows?[ _](?:produced|returned|output)\\s*[:=]\\s*" + NUM),
                           new RegExp("(?:output|returned|produced|result(?:s)?(?:\\s+of)?)\\s+(?:only\\s+)?" + NUM + "\\s+rows?\\b"),
                           new RegExp(NUM + "\\s+rows?\\s+(?:returned|produced|out)\\b")]);
    if (hit) m.rowsProduced = numToken(hit[1]);

    // runtime / queue / compile (ms keys, or English durations)
    hit = firstMatch(low, [/execution_time\s*[:=]\s*(-?[\d,]+(?:\.\d+)?)\s*(ms|milliseconds?|s|seconds?)?\b/]);
    if (hit) m.runtimeSec = parseFloat(hit[1].replace(/,/g, "")) / (/^s/.test(hit[2] || "ms") ? 1 : 1000);
    if (m.runtimeSec == null) {
      hit = firstMatch(low, [/(?:took|takes|runtime(?:\s+of)?|ran\s+(?:for|in)|elapsed(?:\s+time)?(?:\s+of)?|duration(?:\s+of)?)\s+(?:about\s+|~\s*)?(-?[\d,]+(?:\.\d+)?)\s*(ms|milliseconds?|seconds?|secs?|s|minutes?|mins?|hours?|hrs?|h)\b/,
                             /(-?[\d,]+(?:\.\d+)?)\s*(minutes?|mins?|hours?|hrs?)\s+(?:query|runtime|to run)\b/]);
      if (hit) {
        var v = parseFloat(hit[1].replace(/,/g, "")), u = hit[2];
        m.runtimeSec = /^ms|millisecond/.test(u) ? v / 1000
          : /^s/.test(u) ? v : /^m/.test(u) ? v * 60 : v * 3600;
      }
    }
    hit = firstMatch(low, [/queued(?:_overload)?_time\s*[:=]\s*(-?[\d,]+(?:\.\d+)?)\s*(ms|s)?\b/,
                           /(?:queued|queue(?:ing)?(?:\s+time)?(?:\s+of)?|waited)\s+(?:for\s+)?(-?[\d,]+(?:\.\d+)?)\s*(ms|seconds?|secs?|s|minutes?|mins?)\b/]);
    if (hit) {
      var qv = parseFloat(hit[1].replace(/,/g, "")), qu = hit[2] || "ms";
      m.queueSec = /^ms/.test(qu) ? qv / 1000 : /^m/.test(qu) ? qv * 60 : qv;
    }
    hit = firstMatch(low, [/compilation_time\s*[:=]\s*(-?[\d,]+(?:\.\d+)?)\s*(ms|s)?\b/]);
    if (hit) m.compileSec = parseFloat(hit[1].replace(/,/g, "")) / (hit[2] === "s" ? 1 : 1000);

    // warehouse size (explicit context first, then a bare size name)
    hit = firstMatch(low, [/warehouse[ _]size\s*[:=]\s*([a-z0-9][a-z0-9\- ]*?)(?:[,;\n]|$)/,
                           /warehouse\s*[:=]\s*([a-z0-9][a-z0-9\- ]*?)(?:[,;\n]|$)/,
                           /\bon\s+(?:an?\s+)?([0-9]?x-?large|x-?small|small|medium|large)\s+warehouse\b/,
                           /\bwarehouse\s+(?:is\s+)?([0-9]?x-?large|x-?small|small|medium|large)\b/]);
    if (hit) {
      var wh = warehouseByName(hit[1].replace(/\s+warehouse$/, ""));
      if (!wh) {
        throw new Error("analyzeQuery: unknown warehouse size '" + hit[1].trim() +
          "' — expected one of: " + WAREHOUSES.map(function (w) { return w.name; }).join(", ") + ".");
      }
      m.warehouse = wh;
    } else {
      hit = low.match(/\bon\s+(?:an?\s+)?([0-9]?x-large|x-small|small|medium|large)(?=[,.;]|\s+warehouse\b|$)/);
      if (hit) m.warehouse = warehouseByName(hit[1]);
    }

    // runs / frequency, credit price, cache
    hit = firstMatch(low, [new RegExp("runs?\\s+" + NUM + "\\s*(?:times?\\s+)?(?:a|per)\\s+day\\b"),
                           new RegExp(NUM + "\\s*(?:runs?|times?)\\s+(?:a|per)\\s+day\\b"),
                           /runs?_per_day\s*[:=]\s*(-?[\d,]+(?:\.\d+)?)/]);
    if (hit) m.runsPerDay = numToken(hit[1]);
    else if (/\bhourly\b/.test(low)) m.runsPerDay = 24;
    else if (/\bevery\s+(\d+)\s+minutes?\b/.test(low)) {
      m.runsPerDay = 1440 / parseFloat(low.match(/\bevery\s+(\d+)\s+minutes?\b/)[1]);
    }
    hit = firstMatch(low, [/\$\s*([\d]+(?:\.\d+)?)\s*(?:per|\/)\s*credit/,
                           /credit\s+price\s*[:=]?\s*\$?\s*([\d]+(?:\.\d+)?)/]);
    if (hit) m.creditPriceUsd = parseFloat(hit[1]);
    hit = firstMatch(low, [/result[ _]cache[^\n]{0,30}?([\d]+(?:\.\d+)?)\s*%\s*(?:hit)?/,
                           /cache\s+hit(?:\s+rate)?\s*[:=]?\s*([\d]+(?:\.\d+)?)\s*%/]);
    if (hit) m.cacheHitPct = parseFloat(hit[1]);
    if (/result\s+cache/.test(low)) m.resultCacheMentioned = true;
    if (/dashboard|report refresh|same query/.test(low)) m.repeatedQuery = true;

    // joins: stated count wins, else count JOIN keywords in SQL-ish text
    hit = firstMatch(low, [new RegExp(NUM + "\\s+joins?\\b"), /joins?\s*[:=]\s*(\d+)/]);
    if (hit) m.joinCount = Math.round(numToken(hit[1]));
    else {
      var joinOps = low.match(/->\s*join\b/g);
      var joinHits = joinOps || low.match(/\b(?:inner\s+|left\s+(?:outer\s+)?|right\s+(?:outer\s+)?|full\s+(?:outer\s+)?|cross\s+)?join\b/g);
      if (joinHits) m.joinCount = joinHits.length;
    }
    if (/many[- ]to[- ]many|cross join|cartesian/.test(low)) m.manyToMany = true;

    // tables, filter columns, join keys, group by, select *
    var tm;
    var tableRe = /(?:tablescan|table scan)\s*\[?([a-z0-9_.$]+)\]?/gi;
    while ((tm = tableRe.exec(text))) m.tables.push(tm[1].replace(/\.$/, ""));
    var fromRe = /\b(?:from|join)\s+([a-z_][a-z0-9_]*(?:\.[a-z_][a-z0-9_]*){0,2})\b/gi;
    while ((tm = fromRe.exec(text))) {
      if (!/^(select|where|group|order|limit)$/i.test(tm[1])) m.tables.push(tm[1]);
    }
    m.tables = uniq(m.tables);

    var cols = [];
    var filterLine = text.match(/filter\s*:\s*([^\n]+)/gi) || [];
    filterLine.forEach(function (line) {
      var cm, re = /([a-z_][a-z0-9_]*)\s*(?:>=|<=|<>|!=|=|>|<|\bin\b|\bbetween\b|\blike\b)/gi;
      while ((cm = re.exec(line))) cols.push(cm[1]);
    });
    var where = text.match(/\bwhere\b([\s\S]*?)(?:\bgroup\s+by\b|\border\s+by\b|\blimit\b|;|$)/i);
    if (where) {
      var wm, wre = /(?:^|[\s(])([a-z_][a-z0-9_]*(?:\.[a-z_][a-z0-9_]*)?)\s*(?:>=|<=|<>|!=|=|>|<|\bin\b|\bbetween\b|\blike\b)/gi;
      while ((wm = wre.exec(where[1]))) cols.push(wm[1].split(".").pop());
    }
    hit = text.match(/filters?\s+(?:on|by)\s+([a-z0-9_,\s]+?)(?:,?\s+(?:and\s+)?\d|\.|;|\n|$)/i);
    if (hit) {
      hit[1].split(/\s*,\s*|\s+and\s+/i).forEach(function (c) {
        c = c.trim().replace(/^the\s+/i, "");
        if (/^[a-z_][a-z0-9_.]*$/i.test(c)) cols.push(c.split(".").pop());
      });
    }
    var lm, lre = /(?:^|[\s(\[])([a-z_][a-z0-9_]*(?:\.[a-z_][a-z0-9_]*)?)\s*(?:>=|<=|>|<|!=|<>|=)\s*(?:'[^']*'|\d)/gi;
    while ((lm = lre.exec(text))) cols.push(lm[1].split(".").pop());
    m.filterColumns = uniq(cols.filter(function (c) {
      return !/^(runs|spilled|took|output|joins|partitions|scanned|warehouse)$/i.test(c);
    }).filter(function (c) {
      return !/^(and|or|not|null|true|false|case|when)$/i.test(c);
    }));

    var jk, jre = /\bon\s+[a-z_][a-z0-9_]*\.([a-z_][a-z0-9_]*)\s*=\s*[a-z_][a-z0-9_]*\.([a-z_][a-z0-9_]*)/gi;
    while ((jk = jre.exec(text))) { m.joinKeys.push(jk[1]); m.joinKeys.push(jk[2]); }
    m.joinKeys = uniq(m.joinKeys);

    var gb = text.match(/\bgroup\s+by\s+([a-z0-9_,.\s]+?)(?:\border\s+by\b|\blimit\b|;|\n|$)/i);
    if (gb) m.groupByColumns = uniq(gb[1].split(",").map(function (c) {
      return c.trim().split(".").pop();
    }).filter(function (c) { return /^[a-z_][a-z0-9_]*$/i.test(c); }));

    m.selectStar = /\bselect\s+(?:distinct\s+)?\*/i.test(text);
    m.hasDistinct = /\bselect\s+distinct\b|\bcount\s*\(\s*distinct\b/i.test(text);
    m.hasSort = /\border\s+by\b|->\s*sort\b|\bsort\s*\[/i.test(text);
    m.hasAggregate = /\bgroup\s+by\b|->\s*aggregate\b|\baggregate\s*\[/i.test(text);

    m.format = /tablescan|partitions?\s+scanned|->\s*(?:join|aggregate|sort|filter)/i.test(text)
      ? "explain"
      : /bytes_scanned|rows_produced|warehouse_size|execution_time|bytes_spilled/i.test(text)
        ? "query-profile"
        : /\bselect\b[\s\S]*\bfrom\b/i.test(text) ? "sql+stats" : "english-stats";
    return m;
  }

  function metricsFromObject(obj) {
    var m = { tables: [], filterColumns: [], joinKeys: [], groupByColumns: [], format: "object" };
    ["rowsScanned", "rowsProduced", "bytesScanned", "tableBytes", "spillBytes",
     "partitionsScanned", "partitionsTotal", "runtimeSec", "queueSec", "compileSec",
     "joinCount", "runsPerDay", "creditPriceUsd", "cacheHitPct"].forEach(function (k) {
      if (obj[k] != null) {
        if (typeof obj[k] !== "number" || !isFinite(obj[k])) {
          throw new Error("analyzeQuery: '" + k + "' must be a finite number, got " + JSON.stringify(obj[k]) + ".");
        }
        m[k] = obj[k];
      }
    });
    ["tables", "filterColumns", "joinKeys", "groupByColumns"].forEach(function (k) {
      if (obj[k] != null) {
        if (!Array.isArray(obj[k])) throw new Error("analyzeQuery: '" + k + "' must be an array of strings.");
        m[k] = uniq(obj[k].map(String));
      }
    });
    ["selectStar", "hasDistinct", "hasSort", "hasAggregate", "manyToMany",
     "repeatedQuery", "spillMentioned"].forEach(function (k) {
      if (obj[k]) m[k] = true;
    });
    if (obj.warehouseSize != null || obj.warehouse != null) {
      var raw = obj.warehouseSize != null ? obj.warehouseSize : obj.warehouse;
      var wh = typeof raw === "object" ? raw : warehouseByName(raw);
      if (!wh || typeof wh.creditsPerHour !== "number") {
        throw new Error("analyzeQuery: unknown warehouse size " + JSON.stringify(raw) +
          " — expected one of: " + WAREHOUSES.map(function (w) { return w.name; }).join(", ") + ".");
      }
      m.warehouse = wh;
    }
    return m;
  }

  function validate(m) {
    ["rowsScanned", "rowsProduced", "bytesScanned", "tableBytes", "spillBytes",
     "partitionsScanned", "partitionsTotal", "runtimeSec", "queueSec",
     "compileSec", "joinCount", "runsPerDay", "cacheHitPct"].forEach(function (k) {
      if (m[k] != null && m[k] < 0) {
        throw new Error("analyzeQuery: " + k + " is negative (" + m[k] +
          ") — that cannot be a real measurement; check the paste. " + EXAMPLE);
      }
    });
    if (m.partitionsScanned != null && m.partitionsTotal != null &&
        m.partitionsScanned > m.partitionsTotal) {
      throw new Error("analyzeQuery: partitions scanned (" + fmt(m.partitionsScanned, 0) +
        ") exceeds partitions total (" + fmt(m.partitionsTotal, 0) +
        ") — the two numbers are probably swapped or from different tables.");
    }
    if (m.cacheHitPct != null && m.cacheHitPct > 100) {
      throw new Error("analyzeQuery: cache hit rate " + m.cacheHitPct + "% is over 100%.");
    }
    if (m.runtimeSec === 0 && (m.bytesScanned > 0 || m.rowsScanned > 0)) {
      throw new Error("analyzeQuery: runtime is 0 but the query scanned data — " +
        "check whether the duration was milliseconds, not seconds.");
    }
    var signals = ["rowsScanned", "bytesScanned", "partitionsScanned", "runtimeSec",
                   "spillBytes", "joinCount"].filter(function (k) { return m[k] != null; });
    if (signals.length === 0 && !m.spillMentioned) {
      throw new Error("analyzeQuery: no measurable stats found (need at least one of " +
        "bytes/rows scanned, partitions, runtime, spill, joins). " + EXAMPLE);
    }
  }

  // ------------------------------------------------------------ analysis

  function analyzeQuery(input, opts) {
    opts = opts || {};
    var m;
    if (typeof input === "string") {
      if (!input.trim()) throw new Error("analyzeQuery: input is empty. " + EXAMPLE);
      m = parseText(input);
    } else if (input && typeof input === "object" && !Array.isArray(input)) {
      m = metricsFromObject(input);
    } else {
      throw new Error("analyzeQuery: input must be EXPLAIN/profile/English text or a metrics object. " + EXAMPLE);
    }
    validate(m);

    var assumptions = [
      "Warehouse credits/hour from the stated Gen1 table (" +
        WAREHOUSES.map(function (w) { return w.name + "=" + w.creditsPerHour; }).join(", ") +
        "); Gen2/negotiated rates differ."
    ];
    var unknowns = [];

    var creditPrice = opts.creditPriceUsd != null ? opts.creditPriceUsd
      : m.creditPriceUsd != null ? m.creditPriceUsd : 3;
    if (opts.creditPriceUsd == null && m.creditPriceUsd == null) {
      assumptions.push("Credit price assumed $3/credit (pass creditPriceUsd or state \"$2.50 per credit\").");
    }
    if (!(creditPrice > 0)) throw new Error("analyzeQuery: creditPriceUsd must be positive.");

    var derived = {};
    if (m.partitionsScanned != null && m.partitionsTotal > 0) {
      derived.partitionsScannedPct = 100 * m.partitionsScanned / m.partitionsTotal;
      derived.pruningRatio = 1 - m.partitionsScanned / m.partitionsTotal;
    }
    if (m.bytesScanned != null && m.rowsScanned > 0) {
      derived.bytesPerRow = m.bytesScanned / m.rowsScanned;
    }
    if (m.rowsScanned != null && m.rowsProduced > 0) {
      derived.rowsScannedPerOutputRow = m.rowsScanned / m.rowsProduced;
    }
    if (m.rowsProduced != null && m.rowsScanned > 0) {
      derived.joinAmplification = m.rowsProduced / m.rowsScanned;
    }
    if (m.bytesScanned != null && m.tableBytes > 0) {
      derived.scanPctOfTable = 100 * m.bytesScanned / m.tableBytes;
    }
    if (m.spillBytes != null && m.bytesScanned > 0) {
      derived.spillPctOfScan = 100 * m.spillBytes / m.bytesScanned;
    }

    // credits: billed seconds include Snowflake's 60s minimum per resume
    var creditsPerRun = null, billedSec = null;
    if (m.warehouse && m.runtimeSec != null) {
      billedSec = Math.max(m.runtimeSec, 60);
      if (billedSec > m.runtimeSec) {
        assumptions.push("Runtime " + fmtSec(m.runtimeSec) + " billed as 60s " +
          "(Snowflake 60-second minimum each time a warehouse resumes; " +
          "if it was already running, actual credits are lower).");
      }
      creditsPerRun = m.warehouse.creditsPerHour * billedSec / 3600;
      derived.billedSec = billedSec;
      derived.creditsPerRun = creditsPerRun;
      derived.costPerRunUsd = creditsPerRun * creditPrice;
      if (m.runsPerDay != null) {
        derived.creditsPerDay = creditsPerRun * m.runsPerDay;
        derived.costPerDayUsd = derived.creditsPerDay * creditPrice;
        derived.costPerMonthUsd = derived.costPerDayUsd * 30;
        assumptions.push("Monthly cost = daily × 30 days at " + fmt(m.runsPerDay, 1) + " runs/day.");
      }
    } else {
      if (!m.warehouse) unknowns.push("warehouse size (needed for credits estimate)");
      if (m.runtimeSec == null) unknowns.push("runtime (needed for credits estimate)");
    }
    if (m.partitionsTotal == null) unknowns.push("partitions total (needed for pruning ratio)");
    if (m.bytesScanned == null) unknowns.push("bytes scanned");
    if (m.rowsScanned == null) unknowns.push("rows scanned");

    var recs = [];
    function rec(r) { recs.push(r); }
    // saving scenario helper: fraction of per-run credits avoided
    function saving(fraction) {
      if (creditsPerRun == null || fraction == null) return {};
      var perRun = creditsPerRun * fraction;
      var out = { estimatedSavingCreditsPerRun: perRun,
                  estimatedSavingUsdPerRun: perRun * creditPrice };
      if (m.runsPerDay != null) out.estimatedSavingUsdPerMonth = perRun * creditPrice * m.runsPerDay * 30;
      return out;
    }
    function merge(base, extra) {
      Object.keys(extra).forEach(function (k) { base[k] = extra[k]; });
      return base;
    }

    var table = m.tables[0] || "<your_table>";
    var dateCol = m.filterColumns.filter(function (c) {
      return /date|time|_at$|_on$|day|month|year/i.test(c);
    })[0];
    var clusterCols = uniq([dateCol].concat(m.filterColumns)).slice(0, 3);

    // 1. poor pruning -> clustering / filter
    if (derived.partitionsScannedPct != null && derived.partitionsScannedPct >= 50) {
      var targetPct = 10;
      var frac = Math.max(0, 1 - targetPct / derived.partitionsScannedPct);
      if (clusterCols.length) {
        rec(merge({
          id: "clustering-key", severity: derived.partitionsScannedPct >= 90 ? "critical" : "major",
          title: "Poor partition pruning — cluster on the filter columns",
          why: "Scanned " + fmt(m.partitionsScanned, 0) + " of " + fmt(m.partitionsTotal, 0) +
            " partitions (" + fmt(derived.partitionsScannedPct, 1) + "%); pruning ratio only " +
            fmt(derived.pruningRatio * 100, 1) + "%. Filters touch " + m.filterColumns.join(", ") + ".",
          action: "ALTER TABLE " + table + " CLUSTER BY (" + clusterCols.join(", ") +
            "); then check SYSTEM$CLUSTERING_INFORMATION and re-run EXPLAIN. " +
            "Clustering costs credits to maintain — worth it on large, frequently filtered tables, not small ones.",
          math: "Scenario, not a promise: if clustering+pruning cut scanned partitions from " +
            fmt(derived.partitionsScannedPct, 1) + "% to " + targetPct + "%, scan work falls ~" +
            fmt(frac * 100, 0) + "%" + (creditsPerRun != null
              ? " ≈ " + fmt(creditsPerRun * frac, 3) + " of " + fmt(creditsPerRun, 3) + " credits/run." : "."),
          confidence: "medium — depends on data distribution along " + clusterCols.join(", ")
        }, saving(frac)));
      } else {
        rec(merge({
          id: "add-filter-pruning", severity: "major",
          title: "Poor partition pruning and no filter columns detected",
          why: "Scanned " + fmt(derived.partitionsScannedPct, 1) + "% of partitions, and no " +
            "WHERE/filter columns were found in the paste, so no clustering candidate can be named honestly.",
          action: "Add a selective filter (date range first) or paste the WHERE clause / EXPLAIN Filter lines " +
            "so a clustering key can be derived from real columns.",
          math: "Scenario: pruning to " + targetPct + "% of partitions would cut scan work ~" +
            fmt(frac * 100, 0) + "%.",
          confidence: "low until filter columns are known"
        }, saving(frac)));
      }
    } else if (derived.partitionsScannedPct != null && derived.partitionsScannedPct >= 25) {
      rec({
        id: "pruning-watch", severity: "minor",
        title: "Moderate pruning — watch it as the table grows",
        why: "Scanned " + fmt(derived.partitionsScannedPct, 1) + "% of partitions (pruning ratio " +
          fmt(derived.pruningRatio * 100, 1) + "%).",
        action: clusterCols.length
          ? "Candidate clustering key if this worsens: (" + clusterCols.join(", ") + ") on " + table + "."
          : "Check the filter is on a clustered/partitioned column.",
        math: "No saving claimed at this level; re-check after table growth.",
        confidence: "medium"
      });
    }

    // 2. spill -> memory: resize up or shrink the working set
    if ((m.spillBytes != null && m.spillBytes > 0) || m.spillMentioned) {
      var idx = m.warehouse ? WAREHOUSES.indexOf(m.warehouse) : -1;
      var next = idx >= 0 && idx < WAREHOUSES.length - 1 ? WAREHOUSES[idx + 1] : null;
      rec({
        id: "spill-resize-or-shrink", severity: m.spillRemoteBytes > 0 ? "critical" : "major",
        title: "Query spills — memory is the constraint, not scan",
        why: (m.spillBytes != null
          ? "Spilled " + fmtBytes(m.spillBytes) +
            (derived.spillPctOfScan != null ? " (" + fmt(derived.spillPctOfScan, 1) + "% of bytes scanned)" : "") +
            (m.spillRemoteBytes > 0 ? ", including remote storage — the expensive kind." : ".")
          : "Spilling reported but size not stated, so no spill math is claimed."),
        action: (next
          ? "Try one size up (" + m.warehouse.name + " " + m.warehouse.creditsPerHour + " → " + next.name +
            " " + next.creditsPerHour + " credits/hr, ~2× memory) and compare spill + runtime; "
          : "Try one warehouse size up (~2× memory per step) and compare spill + runtime; ") +
          "in parallel shrink the working set: pre-aggregate before the join, drop unneeded columns, " +
          "avoid ORDER BY/DISTINCT on wide rows.",
        math: next && creditsPerRun != null
          ? "Resize math: credits/hr doubles (" + m.warehouse.creditsPerHour + "→" + next.creditsPerHour +
            "); if runtime halves, credits/run stay ≈ " + fmt(creditsPerRun, 3) +
            " and you buy time + no spill, not a saving. If runtime barely moves, revert — spilling was not memory-bound."
          : "Credits/run = credits/hr × billed hours; a size up doubles the rate, so it only pays if runtime/spill fall materially.",
        confidence: "high that spill hurts; medium that resize alone fixes it"
      });
    }

    // 3. warehouse oversized for the work
    if (m.warehouse && m.runtimeSec != null && m.runtimeSec <= 30 &&
        m.warehouse.creditsPerHour >= 8 && !(m.spillBytes > 0)) {
      var downIdx = WAREHOUSES.indexOf(m.warehouse) - 1;
      var down = WAREHOUSES[downIdx];
      rec(merge({
        id: "resize-down", severity: "major",
        title: "Warehouse looks oversized — try one size down",
        why: fmtSec(m.runtimeSec) + " runtime on " + m.warehouse.name + " (" +
          m.warehouse.creditsPerHour + " credits/hr)" +
          (m.bytesScanned != null ? ", scanning " + fmtBytes(m.bytesScanned) : "") +
          ", no spill reported.",
        action: "Run the same query on " + down.name + " (" + down.creditsPerHour +
          " credits/hr) and compare runtime; also set AUTO_SUSPEND=60 so idle time stops billing.",
        math: "Rate halves (" + m.warehouse.creditsPerHour + "→" + down.creditsPerHour +
          " credits/hr). Even if runtime doubles to " + fmtSec(m.runtimeSec * 2) +
          ", credits/run are unchanged; any less and you save. Billed floor is 60s per resume either way.",
        confidence: "medium — concurrency/queueing on the shared warehouse not in the paste"
      }, saving(0.5)));
    }

    // 4. long + big scan, no spill -> resize up buys time, cost-neutral-ish
    if (m.warehouse && m.runtimeSec != null && m.runtimeSec >= 600 &&
        !(m.spillBytes > 0) && derived.partitionsScannedPct != null &&
        derived.partitionsScannedPct < 50) {
      var upIdx = WAREHOUSES.indexOf(m.warehouse) + 1;
      if (upIdx < WAREHOUSES.length) {
        var up = WAREHOUSES[upIdx];
        rec({
          id: "resize-up-time", severity: "minor",
          title: "Long runtime with decent pruning — size up buys time, not savings",
          why: fmtSec(m.runtimeSec) + " on " + m.warehouse.name + ", pruning already " +
            fmt(derived.pruningRatio * 100, 1) + "%, no spill.",
          action: "If the SLA needs it, test " + up.name + " (" + up.creditsPerHour + " credits/hr).",
          math: "Linear-scaling scenario: runtime ~" + fmtSec(m.runtimeSec / 2) + " at 2× rate ⇒ " +
            "credits/run ≈ unchanged (" + fmt(creditsPerRun, 3) + "). Justify on time, never on cost.",
          confidence: "medium — joins/aggregates may not scale linearly"
        });
      }
    }

    // 5. join explosion
    var explosion = m.manyToMany ||
      (derived.joinAmplification != null && derived.joinAmplification > 1 && (m.joinCount || 0) >= 2) ||
      ((m.joinCount || 0) >= 5 && derived.rowsScannedPerOutputRow != null &&
       derived.rowsScannedPerOutputRow < 10);
    if (explosion) {
      rec({
        id: "join-explosion", severity: m.manyToMany ? "critical" : "major",
        title: "Join explosion risk — check key uniqueness before scaling compute",
        why: (m.joinCount != null ? m.joinCount + " joins. " : "") +
          (derived.joinAmplification != null
            ? "Output/input row ratio " + fmt(derived.joinAmplification, 2) + "× " +
              "(" + fmt(m.rowsProduced, 0) + " out vs " + fmt(m.rowsScanned, 0) + " scanned). "
            : "") +
          (m.manyToMany ? "Many-to-many / cross join stated in the paste." : ""),
        action: "Verify each join key is unique on the dimension side " +
          "(SELECT key, COUNT(*) c FROM dim GROUP BY 1 HAVING c > 1), pre-aggregate facts " +
          "before joining, and add dbt unique/not_null tests on " +
          (m.joinKeys.length ? m.joinKeys.join(", ") : "the join keys") + ".",
        math: "No saving claimed: duplicated rows inflate every downstream scan, " +
          "so fix correctness first, then re-measure bytes/rows.",
        confidence: "medium — amplification can be legitimate (e.g. exploding line items)"
      });
    } else if ((m.joinCount || 0) >= 4) {
      rec({
        id: "many-joins", severity: "minor",
        title: m.joinCount + " joins — pre-aggregate where possible",
        why: "Each join shuffles rows; wide intermediate results drive spill and runtime.",
        action: "Aggregate each fact to the output grain before joining; carry only needed columns through joins.",
        math: "Saving depends on intermediate row counts — not in the paste, so none claimed.",
        confidence: "low-medium"
      });
    }

    // 6. repeated expensive query -> result cache / materialization
    var expensive = creditsPerRun != null && creditsPerRun >= 0.5;
    if (m.runsPerDay != null && m.runsPerDay >= 4 &&
        (expensive || m.repeatedQuery || m.cacheHitPct != null)) {
      if (m.cacheHitPct != null && m.cacheHitPct >= 80) {
        rec({
          id: "cache-healthy", severity: "info",
          title: "Result cache already doing the work",
          why: "Cache hit rate " + fmt(m.cacheHitPct, 0) + "% at " + fmt(m.runsPerDay, 0) + " runs/day.",
          action: "Keep query text stable (no volatile functions like CURRENT_TIMESTAMP in filters) so hits continue.",
          math: "Only ~" + fmt(100 - m.cacheHitPct, 0) + "% of runs pay full compute.",
          confidence: "high"
        });
      } else {
        rec(merge({
          id: "result-cache", severity: "major",
          title: "Repeated query — result cache / stable query text",
          why: fmt(m.runsPerDay, 0) + " runs/day" +
            (creditsPerRun != null ? " at ≈" + fmt(creditsPerRun, 3) + " credits/run" : "") +
            (m.cacheHitPct != null ? ", cache hit only " + fmt(m.cacheHitPct, 0) + "%" : "") + ".",
          action: "Ensure USE_CACHED_RESULT=TRUE, keep SQL text byte-stable, avoid volatile functions; " +
            "identical queries on unchanged data then return from result cache at ~0 warehouse credits.",
          math: "Scenario: if 80% of runs hit cache, compute falls ~80%" +
            (derived.costPerMonthUsd != null
              ? " ≈ $" + fmt(derived.costPerMonthUsd * 0.8, 0) + "/month of $" +
                fmt(derived.costPerMonthUsd, 0) + "." : "."),
          confidence: "medium — only if inputs truly repeat between runs"
        }, saving(0.8)));
      }
      if ((expensive || m.repeatedQuery) && !(m.cacheHitPct >= 80)) rec(merge({
        id: "materialize", severity: "major",
        title: "Materialize the aggregate instead of rescanning",
        why: "Same heavy scan repeated " + fmt(m.runsPerDay, 0) + "×/day" +
          (derived.rowsScannedPerOutputRow != null
            ? ", scanning " + fmt(derived.rowsScannedPerOutputRow, 0) + " rows per output row" : "") + ".",
        action: "Build an incremental dbt model / materialized aggregate at the output grain " +
          (m.groupByColumns.length ? "(" + m.groupByColumns.join(", ") + ") " : "") +
          "and point readers at it; refresh once per data arrival, not per read.",
        math: "Scenario: incremental refresh touching 5% of the scan saves ~95% of per-run scan work; " +
          "storage + refresh credits are the offset, usually far smaller at this run rate.",
        confidence: "medium — depends on late-data / restatement needs"
      }, saving(0.95)));
    }

    // 7. queueing dominates
    if (m.queueSec != null && m.runtimeSec != null && m.queueSec > m.runtimeSec && m.queueSec >= 30) {
      rec({
        id: "queueing", severity: "major",
        title: "Queueing exceeds execution — concurrency, not query cost",
        why: "Queued " + fmtSec(m.queueSec) + " vs executed " + fmtSec(m.runtimeSec) + ".",
        action: "Enable multi-cluster (min 1, max sized to peak concurrency) or split workloads " +
          "onto separate warehouses; resizing a single cluster does not fix queueing.",
        math: "Credits are billed while clusters run, queued or not — added clusters cost " +
          "credits/hr × hours active; compare against SLA pain, not per-query credits.",
        confidence: "high"
      });
    }

    // 8. SELECT * / wide rows
    if (m.selectStar) {
      rec({
        id: "select-star", severity: "minor",
        title: "SELECT * scans every column",
        why: "Columnar storage only reads referenced columns; * defeats that" +
          (derived.bytesPerRow != null ? " (currently " + fmt(derived.bytesPerRow, 0) + " bytes/row scanned)" : "") + ".",
        action: "List only needed columns, especially dropping wide text/JSON columns early in CTEs.",
        math: "Saving ∝ share of bytes in unused columns — unknown from the paste, so none claimed.",
        confidence: "high on direction, unknown on size"
      });
    }
    if (derived.bytesPerRow != null && derived.bytesPerRow >= 2000 && !m.selectStar) {
      rec({
        id: "wide-rows", severity: "minor",
        title: "Wide rows scanned (" + fmt(derived.bytesPerRow, 0) + " bytes/row)",
        why: fmtBytes(m.bytesScanned) + " over " + fmt(m.rowsScanned, 0) + " rows.",
        action: "Check for wide text/JSON columns in the scan; project them out before joins/aggregates.",
        math: "Bytes/row = bytes scanned ÷ rows scanned, shown so it can be checked.",
        confidence: "medium"
      });
    }

    // 9. compile time
    if (m.compileSec != null && m.runtimeSec != null && m.compileSec > 0.3 * m.runtimeSec && m.compileSec >= 5) {
      rec({
        id: "compile-time", severity: "minor",
        title: "Compilation is a large share of runtime",
        why: "Compile " + fmtSec(m.compileSec) + " of " + fmtSec(m.runtimeSec) + " total.",
        action: "Simplify deeply nested views/CTEs and huge IN lists; consider materializing a view layer.",
        math: "Compile share = " + fmt(100 * m.compileSec / m.runtimeSec, 0) + "% of runtime.",
        confidence: "medium"
      });
    }

    if (recs.length === 0) {
      rec({
        id: "no-red-flags", severity: "info",
        title: "No red flags in the stats provided",
        why: "Pruning, spill, joins and runtime show no obvious waste at these numbers.",
        action: "Re-check with partitions total + bytes scanned + warehouse size for a fuller picture.",
        math: "Nothing claimed — absence of evidence in a partial paste is not proof of efficiency.",
        confidence: "low-medium"
      });
    }

    var sevRank = { critical: 0, major: 1, minor: 2, info: 3 };
    recs.sort(function (a, b) {
      var sa = a.estimatedSavingUsdPerMonth != null ? a.estimatedSavingUsdPerMonth
        : a.estimatedSavingCreditsPerRun != null ? a.estimatedSavingCreditsPerRun * creditPrice : -1;
      var sb = b.estimatedSavingUsdPerMonth != null ? b.estimatedSavingUsdPerMonth
        : b.estimatedSavingCreditsPerRun != null ? b.estimatedSavingCreditsPerRun * creditPrice : -1;
      if (sb !== sa) return sb - sa;
      return sevRank[a.severity] - sevRank[b.severity];
    });
    recs.forEach(function (r, i) { r.rank = i + 1; });

    return {
      format: m.format,
      metrics: m,
      derived: derived,
      creditPriceUsd: creditPrice,
      recommendations: recs,
      assumptions: assumptions,
      unknowns: unknowns
    };
  }

  function formatReport(result) {
    var m = result.metrics, d = result.derived, lines = [];
    lines.push("Cost/perf analysis (detected: " + result.format + ")");
    if (m.tables.length) lines.push("Tables: " + m.tables.join(", "));
    if (m.warehouse) lines.push("Warehouse: " + m.warehouse.name + " (" +
      m.warehouse.creditsPerHour + " credits/hr)");
    if (m.runtimeSec != null) lines.push("Runtime: " + fmtSec(m.runtimeSec) +
      (d.billedSec != null && d.billedSec !== m.runtimeSec ? " (billed " + fmtSec(d.billedSec) + ")" : ""));
    if (m.bytesScanned != null) lines.push("Bytes scanned: " + fmtBytes(m.bytesScanned) +
      (d.bytesPerRow != null ? " · " + fmt(d.bytesPerRow, 0) + " bytes/row" : ""));
    if (m.rowsScanned != null) lines.push("Rows scanned: " + fmt(m.rowsScanned, 0) +
      (m.rowsProduced != null ? " → produced " + fmt(m.rowsProduced, 0) : ""));
    if (d.partitionsScannedPct != null) lines.push("Partitions: " +
      fmt(m.partitionsScanned, 0) + "/" + fmt(m.partitionsTotal, 0) + " scanned (" +
      fmt(d.partitionsScannedPct, 1) + "%), pruning ratio " + (d.pruningRatio * 100).toFixed(1) + "%");
    if (m.spillBytes != null) lines.push("Spill: " + fmtBytes(m.spillBytes));
    if (d.creditsPerRun != null) lines.push("Credits/run ≈ " + fmt(d.creditsPerRun, 3) +
      " ≈ $" + fmt(d.costPerRunUsd, 2) + " at $" + result.creditPriceUsd + "/credit" +
      (d.costPerMonthUsd != null ? " · ≈$" + fmt(d.costPerMonthUsd, 0) + "/month at " +
        fmt(m.runsPerDay, 0) + " runs/day" : ""));
    lines.push("", "Recommendations (ranked):");
    result.recommendations.forEach(function (r) {
      lines.push(r.rank + ". [" + r.severity + "] " + r.title);
      lines.push("   Why: " + r.why);
      lines.push("   Do: " + r.action);
      lines.push("   Math: " + r.math);
    });
    lines.push("", "Assumptions:");
    result.assumptions.forEach(function (a) { lines.push("- " + a); });
    if (result.unknowns.length) {
      lines.push("Unknowns (not invented): " + result.unknowns.join("; "));
    }
    return lines.join("\n");
  }

  return {
    analyzeQuery: analyzeQuery,
    parseMetrics: function (input) {
      var m = typeof input === "string" ? parseText(input) : metricsFromObject(input || {});
      validate(m);
      return m;
    },
    formatReport: formatReport,
    warehouseByName: warehouseByName,
    WAREHOUSES: WAREHOUSES,
    EXAMPLE: EXAMPLE
  };
});
