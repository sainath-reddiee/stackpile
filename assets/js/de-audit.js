/*
 * Stackpile DE tools: dbt project audit (reverse direction).
 *
 * Generation is half the job; the other half is auditing the project
 * an engineer already has. auditProject() takes a {path: content}
 * file map, a pasted bundle (files separated by "--- path ---"
 * headers), a single schema.yml / model SQL paste, or a dbt
 * manifest.json, and reports findings with a 0-100 score whose
 * deductions are stated per rule. Every finding carries a generated
 * fix patch (schema.yml fragment, singular test SQL, config snippet,
 * stub model) ready to apply; generateFixFiles() merges those
 * patches into a file map suitable for DeExport.zipStore.
 *
 * Honesty rules, same as the rest of the DE suite:
 *  - Assumptions are stated, never silent (e.g. a ref() to a model
 *    not in the paste may come from an installed package).
 *  - Generated descriptions/columns are labelled TODO placeholders,
 *    never invented documentation presented as real.
 *  - Garbage input throws loudly with a working example instead of
 *    producing a plausible-looking empty audit.
 *  - The YAML reader is a subset parser (maps, lists, flow
 *    collections, block scalars, quoted scalars). Anchors/aliases
 *    and exotic YAML throw rather than being misread.
 *
 * Pure functions only. No DOM, no network, no AI.
 * UMD: window.DeAudit in browser, module.exports in Node tests.
 */
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.DeAudit = api;
})(typeof self !== "undefined" ? self : typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  // ------------------------------------------------------------ utilities

  function isPlainObject(v) {
    return v != null && typeof v === "object" && !Array.isArray(v);
  }

  function ensureTrailingNewline(s) {
    s = String(s == null ? "" : s).replace(/\r\n?/g, "\n");
    return s.endsWith("\n") ? s : s + "\n";
  }

  function baseName(path) {
    var parts = String(path).split("/");
    return parts[parts.length - 1];
  }

  function stem(path) {
    return baseName(path).replace(/\.[^.]+$/, "");
  }

  function uniq(list) {
    var seen = {}, out = [];
    list.forEach(function (x) {
      if (!seen[x]) { seen[x] = true; out.push(x); }
    });
    return out;
  }

  var BUNDLE_EXAMPLE =
    "Paste either a dbt manifest.json, or files separated by headers:\n" +
    "--- models/staging/stg_orders.sql ---\n" +
    "select order_id, total from {{ source('raw', 'orders') }}\n" +
    "--- models/schema.yml ---\n" +
    "version: 2\nmodels:\n  - name: stg_orders\n    columns:\n" +
    "      - name: order_id\n        data_tests: [unique, not_null]";

  // ------------------------------------------------- YAML subset parser
  /*
   * Indentation-based subset: block maps/lists, flow [..]/{..},
   * single/double quoted scalars, block scalars (| and >), comments.
   * Anchors (&x), aliases (*x) and merge keys (<<) throw loudly —
   * misreading them would silently corrupt the audit.
   */

  function stripYamlComment(line) {
    var inS = false, inD = false;
    for (var i = 0; i < line.length; i++) {
      var c = line.charAt(i);
      if (c === "'" && !inD) inS = !inS;
      else if (c === '"' && !inS) inD = !inD;
      else if (c === "#" && !inS && !inD && (i === 0 || /\s/.test(line.charAt(i - 1)))) {
        return line.slice(0, i).replace(/\s+$/, "");
      }
    }
    return line;
  }

  function parseYamlScalar(raw) {
    var s = String(raw).trim();
    if (s === "" || s === "~" || /^(null|Null|NULL)$/.test(s)) return null;
    if (/^(true|True|TRUE)$/.test(s)) return true;
    if (/^(false|False|FALSE)$/.test(s)) return false;
    if (/^[&*]/.test(s)) {
      throw new Error("YAML anchors/aliases are not supported by the audit parser: " + s);
    }
    if (s.charAt(0) === "[") return parseYamlFlow(s);
    if (s.charAt(0) === "{") return parseYamlFlow(s);
    if (s.charAt(0) === "'" && s.endsWith("'") && s.length >= 2) {
      return s.slice(1, -1).replace(/''/g, "'");
    }
    if (s.charAt(0) === '"' && s.endsWith('"') && s.length >= 2) {
      try { return JSON.parse(s); } catch (e) { return s.slice(1, -1); }
    }
    if (/^-?\d+$/.test(s)) return parseInt(s, 10);
    if (/^-?\d*\.\d+$/.test(s)) return parseFloat(s);
    return s;
  }

  function splitFlow(inner) {
    var parts = [], depth = 0, inS = false, inD = false, cur = "";
    for (var i = 0; i < inner.length; i++) {
      var c = inner.charAt(i);
      if (c === "'" && !inD) inS = !inS;
      else if (c === '"' && !inS) inD = !inD;
      else if (!inS && !inD && (c === "[" || c === "{")) depth++;
      else if (!inS && !inD && (c === "]" || c === "}")) depth--;
      if (c === "," && depth === 0 && !inS && !inD) {
        parts.push(cur); cur = "";
      } else cur += c;
    }
    if (cur.trim() !== "") parts.push(cur);
    return parts;
  }

  function parseYamlFlow(s) {
    s = s.trim();
    if (s.charAt(0) === "[") {
      if (!s.endsWith("]")) throw new Error("Unterminated YAML flow list: " + s);
      var inner = s.slice(1, -1).trim();
      if (!inner) return [];
      return splitFlow(inner).map(function (p) { return parseYamlScalar(p); });
    }
    if (s.charAt(0) === "{") {
      if (!s.endsWith("}")) throw new Error("Unterminated YAML flow map: " + s);
      var body = s.slice(1, -1).trim(), out = {};
      if (!body) return out;
      splitFlow(body).forEach(function (pair) {
        var idx = pair.indexOf(":");
        if (idx === -1) throw new Error("Bad YAML flow map entry: " + pair);
        out[String(parseYamlScalar(pair.slice(0, idx)))] =
          parseYamlScalar(pair.slice(idx + 1));
      });
      return out;
    }
    return parseYamlScalar(s);
  }

  function parseYaml(text, pathLabel) {
    var rawLines = String(text).replace(/\r\n?/g, "\n").split("\n");
    var lines = [];
    rawLines.forEach(function (raw, i) {
      if (/^\t/.test(raw) || /^ +\t/.test(raw)) {
        throw new Error("YAML tab indentation in " + (pathLabel || "input") +
          " line " + (i + 1) + " — dbt YAML must use spaces.");
      }
      var noComment = stripYamlComment(raw);
      if (noComment.trim() === "" || noComment.trim() === "---" ||
          noComment.trim() === "...") return;
      var indent = noComment.length - noComment.replace(/^ +/, "").length;
      lines.push({ indent: indent, text: noComment.trim(), raw: raw, lineNo: i + 1 });
    });
    if (!lines.length) return null;
    var pos = 0;

    function parseBlock(minIndent) {
      if (pos >= lines.length) return null;
      var first = lines[pos];
      if (first.indent < minIndent) return null;
      if (first.text === "-" || first.text.indexOf("- ") === 0) {
        return parseList(first.indent);
      }
      if (/^[^:\s][^:]*:(\s|$)/.test(first.text)) return parseMap(first.indent);
      // Lone scalar document.
      pos++;
      return parseYamlScalar(first.text);
    }

    function parseList(indent) {
      var out = [];
      while (pos < lines.length) {
        var line = lines[pos];
        if (line.indent !== indent || !(line.text === "-" || line.text.indexOf("- ") === 0)) break;
        var rest = line.text === "-" ? "" : line.text.slice(2);
        if (rest === "") {
          pos++;
          out.push(parseBlock(indent + 1));
        } else if (/^[^:\s][^:]*:(\s|$)/.test(rest)) {
          // Inline first key of a map item: rewrite as a virtual line.
          lines[pos] = { indent: indent + 2, text: rest, raw: line.raw, lineNo: line.lineNo };
          out.push(parseMap(indent + 2));
        } else {
          pos++;
          out.push(parseYamlScalar(rest));
        }
      }
      return out;
    }

    function parseMap(indent) {
      var out = {};
      while (pos < lines.length) {
        var line = lines[pos];
        if (line.indent !== indent) break;
        var m = line.text.match(/^([^:]+):(?:\s+(.*))?$/);
        if (!m) break;
        var key = String(parseYamlScalar(m[1].trim()));
        if (key === "<<") {
          throw new Error("YAML merge keys (<<) are not supported by the audit parser" +
            (pathLabel ? " in " + pathLabel : "") + ".");
        }
        var value = m[2];
        pos++;
        if (value == null || value === "") {
          out[key] = pos < lines.length && lines[pos].indent > indent
            ? parseBlock(indent + 1) : null;
        } else if (/^[|>][+-]?$/.test(value.trim())) {
          // Block scalar: swallow deeper-indented raw lines.
          var folded = value.trim().charAt(0) === ">";
          var chunks = [];
          while (pos < lines.length && lines[pos].indent > indent) {
            chunks.push(lines[pos].text); pos++;
          }
          out[key] = chunks.join(folded ? " " : "\n");
        } else {
          out[key] = parseYamlScalar(value);
        }
      }
      return out;
    }

    var result = parseBlock(lines[0].indent);
    if (pos < lines.length) {
      throw new Error("Could not parse YAML" + (pathLabel ? " in " + pathLabel : "") +
        " at line " + lines[pos].lineNo + ": " + lines[pos].text);
    }
    return result;
  }

  // ------------------------------------------------------- bundle input
  /*
   * parseBundle(text) -> { files: {path: content}, kind }
   * Headers: "--- path ---" (also "--- file: path ---"). A bare
   * manifest.json is detected by JSON shape (nodes + metadata).
   * A single schema.yml / model SQL / dbt_project.yml paste gets a
   * stated conventional path. Anything else throws with an example.
   */

  function looksLikeManifest(obj) {
    return isPlainObject(obj) && isPlainObject(obj.nodes) &&
      (isPlainObject(obj.metadata) || isPlainObject(obj.sources) ||
       Object.keys(obj.nodes).some(function (k) { return /^(model|snapshot|test|seed)\./.test(k); }));
  }

  function parseBundle(text) {
    if (typeof text !== "string" || text.trim() === "") {
      throw new Error("Nothing to audit: input is empty.\n" + BUNDLE_EXAMPLE);
    }
    var trimmed = text.trim();

    if (trimmed.charAt(0) === "{") {
      var obj = null;
      try { obj = JSON.parse(trimmed); } catch (e) { obj = null; }
      if (obj && looksLikeManifest(obj)) {
        var mf = {};
        mf["target/manifest.json"] = ensureTrailingNewline(trimmed);
        return { files: mf, kind: "manifest" };
      }
      if (obj) {
        throw new Error("JSON input is not a dbt manifest (no nodes/metadata). " +
          "Paste target/manifest.json from a dbt project, or a file bundle.\n" + BUNDLE_EXAMPLE);
      }
      throw new Error("Input starts with { but is not valid JSON.\n" + BUNDLE_EXAMPLE);
    }

    var headerRe = /^---\s+(?:file:\s*)?(\S.*?)\s+---\s*$/;
    var lines = text.replace(/\r\n?/g, "\n").split("\n");
    var files = {}, currentPath = null, buf = [], sawHeader = false;
    function flush() {
      if (currentPath != null) {
        if (Object.prototype.hasOwnProperty.call(files, currentPath)) {
          throw new Error("Duplicate file in bundle: " + currentPath);
        }
        files[currentPath] = ensureTrailingNewline(buf.join("\n").replace(/^\n+/, ""));
      }
      buf = [];
    }
    lines.forEach(function (line) {
      var m = line.match(headerRe);
      // A header must look like a path, not a YAML document marker.
      if (m && /[./]/.test(m[1]) && !/\s/.test(m[1])) {
        flush();
        sawHeader = true;
        currentPath = m[1].replace(/^\.\//, "");
        return;
      }
      if (currentPath != null) buf.push(line);
      else if (line.trim() !== "") buf.push(line);
    });
    flush();
    if (sawHeader) {
      if (!Object.keys(files).length) {
        throw new Error("Bundle headers found but no file content.\n" + BUNDLE_EXAMPLE);
      }
      return { files: files, kind: "bundle" };
    }

    // Single-file pastes, path assumed and stated by caller via kind.
    if (/^\s*version:\s*2\s*$/m.test(trimmed) &&
        /^\s*(models|sources|snapshots|seeds):/m.test(trimmed)) {
      var sf = {}; sf["models/schema.yml"] = ensureTrailingNewline(trimmed);
      return { files: sf, kind: "single-schema-yml" };
    }
    if (/^\s*name:\s*\S+/m.test(trimmed) && /^\s*(profile|model-paths|models):/m.test(trimmed)) {
      var pf = {}; pf["dbt_project.yml"] = ensureTrailingNewline(trimmed);
      return { files: pf, kind: "single-dbt-project-yml" };
    }
    if (/\bselect\b/i.test(trimmed) &&
        (/ref\s*\(|source\s*\(|config\s*\(|\bfrom\b/i.test(trimmed))) {
      var qf = {}; qf["models/model.sql"] = ensureTrailingNewline(trimmed);
      return { files: qf, kind: "single-model-sql" };
    }
    throw new Error("Could not recognise the paste as a dbt project bundle, " +
      "manifest.json, schema.yml or model SQL.\n" + BUNDLE_EXAMPLE);
  }

  // -------------------------------------------------------- SQL reading

  function extractConfig(sql) {
    var cfg = {};
    var m = String(sql).match(/\{\{-?\s*config\s*\(([\s\S]*?)\)\s*-?\}\}/);
    if (!m) return cfg;
    var body = m[1];
    var mat = body.match(/materialized\s*=\s*['"]([^'"]+)['"]/);
    if (mat) cfg.materialized = mat[1];
    var uk = body.match(/unique_key\s*=\s*(\[[^\]]*\]|['"][^'"]+['"])/);
    if (uk) {
      cfg.uniqueKey = uk[1].replace(/[\[\]'"]/g, "").split(",")
        .map(function (s) { return s.trim(); }).filter(Boolean);
    }
    if (/contract\s*=\s*\{[^}]*enforced\s*:\s*true/.test(body) ||
        /contract\s*=\s*\{\s*['"]enforced['"]\s*:\s*true/.test(body)) {
      cfg.contractEnforced = true;
    }
    var strat = body.match(/strategy\s*=\s*['"]([^'"]+)['"]/);
    if (strat) cfg.strategy = strat[1];
    var upd = body.match(/updated_at\s*=\s*['"]([^'"]+)['"]/);
    if (upd) cfg.updatedAt = upd[1];
    var checkCols = body.match(/check_cols\s*=\s*(\[[^\]]*\]|['"][^'"]+['"])/);
    if (checkCols) cfg.checkCols = checkCols[1];
    return cfg;
  }

  function extractRefs(sql) {
    var refs = [], re = /\bref\s*\(\s*(?:'([^']+)'\s*,\s*)?'([^']+)'\s*\)/g, m;
    while ((m = re.exec(sql)) !== null) {
      refs.push({ packageName: m[1] || null, model: m[2] });
    }
    return refs;
  }

  function extractSourcesUsed(sql) {
    var out = [], re = /\bsource\s*\(\s*'([^']+)'\s*,\s*'([^']+)'\s*\)/g, m;
    while ((m = re.exec(sql)) !== null) out.push({ source: m[1], table: m[2] });
    return out;
  }

  function hasSelectStar(sql) {
    // select * / select t.* — but not count(*).
    return /\bselect\s+(distinct\s+)?([A-Za-z_][\w]*\.)?\*/i.test(sql);
  }

  function cteNames(sql) {
    var names = {}, re = /(?:\bwith\b|,)\s*([A-Za-z_][\w]*)\s+as\s*\(/gi, m;
    while ((m = re.exec(sql)) !== null) names[m[1].toLowerCase()] = true;
    return names;
  }

  /*
   * Hardcoded relations: literal schema.table or db.schema.table in
   * FROM/JOIN instead of ref()/source(). CTE names and table
   * functions (name followed by "(") are excluded.
   */
  function hardcodedRelations(sql) {
    var ctes = cteNames(sql);
    var cleaned = String(sql)
      .replace(/\{\{[\s\S]*?\}\}/g, " __jinja__ ")
      .replace(/--[^\n]*/g, " ")
      .replace(/\/\*[\s\S]*?\*\//g, " ");
    var out = [], seen = {};
    var re = /\b(?:from|join)\s+("?[\w]+"?(?:\s*\.\s*"?[\w]+"?){1,2})(\s*\()?/gi, m;
    while ((m = re.exec(cleaned)) !== null) {
      if (m[2]) continue; // table function
      var rel = m[1].replace(/["\s]/g, "");
      var parts = rel.split(".");
      if (ctes[parts[0].toLowerCase()]) continue;
      if (/^information_schema$/i.test(parts[0])) continue;
      if (!seen[rel.toLowerCase()]) {
        seen[rel.toLowerCase()] = true;
        out.push({ relation: rel, parts: parts.length });
      }
    }
    return out;
  }

  /* Best-effort output column names: `expr as name` aliases plus bare
   * identifiers in the final select list. Used only to spot *_id
   * columns when schema.yml does not declare columns. */
  function sqlOutputColumns(sql) {
    var cols = [];
    var re = /\bas\s+("?)([A-Za-z_][\w]*)\1/gi, m;
    while ((m = re.exec(sql)) !== null) cols.push(m[2]);
    var sel = String(sql).match(/\bselect\b([\s\S]*?)\bfrom\b/i);
    if (sel) {
      sel[1].split(",").forEach(function (piece) {
        var p = piece.trim();
        if (/^[A-Za-z_][\w]*$/.test(p)) cols.push(p);
        var dotted = p.match(/^[A-Za-z_][\w]*\.([A-Za-z_][\w]*)$/);
        if (dotted) cols.push(dotted[1]);
      });
    }
    return uniq(cols);
  }

  // ------------------------------------------------- project normalising

  function testNames(column) {
    var raw = column.data_tests || column.tests || [];
    if (!Array.isArray(raw)) raw = [raw];
    return raw.map(function (t) {
      if (typeof t === "string") return t;
      if (isPlainObject(t)) return Object.keys(t)[0] || "";
      return String(t);
    }).filter(Boolean);
  }

  function normaliseSchemaEntry(entry) {
    var cols = Array.isArray(entry.columns) ? entry.columns : [];
    var cfg = isPlainObject(entry.config) ? entry.config : {};
    var contract = isPlainObject(cfg.contract) ? cfg.contract : {};
    return {
      name: String(entry.name),
      description: typeof entry.description === "string" ? entry.description.trim() : "",
      contractEnforced: contract.enforced === true,
      columns: cols.filter(isPlainObject).map(function (c) {
        return {
          name: String(c.name),
          description: typeof c.description === "string" ? c.description.trim() : "",
          dataType: c.data_type ? String(c.data_type) : null,
          tests: testNames(c)
        };
      })
    };
  }

  function isMart(model) {
    return /(^|\/)marts(\/|$)/.test(model.path || "") ||
      /^(fct|dim|mart|agg|rpt)_/.test(model.name);
  }

  function classifyPath(path) {
    var p = path.replace(/^\.\//, "");
    if (/(^|\/)manifest\.json$/.test(p)) return "manifest";
    if (/(^|\/)dbt_project\.ya?ml$/.test(p)) return "project-yml";
    if (/\.sql$/i.test(p)) {
      if (/(^|\/)tests\//.test(p)) return "singular-test";
      if (/(^|\/)snapshots\//.test(p)) return "snapshot";
      if (/(^|\/)(macros|analyses|seeds)\//.test(p)) return "other-sql";
      return "model";
    }
    if (/\.ya?ml$/i.test(p)) return "yaml";
    return "other";
  }

  function projectFromFiles(files) {
    var project = {
      models: [], sources: [], snapshots: [],
      singularTests: 0, genericTests: 0, fileCount: Object.keys(files).length,
      assumptions: []
    };
    var schemaByModel = {}, snapshotYaml = {}, manifestText = null;

    Object.keys(files).sort().forEach(function (path) {
      var content = String(files[path] == null ? "" : files[path]);
      var kind = classifyPath(path);
      if (kind === "manifest") { manifestText = content; return; }
      if (kind === "singular-test") { project.singularTests++; return; }
      if (kind === "yaml") {
        var doc;
        try { doc = parseYaml(content, path); }
        catch (e) { throw new Error("YAML parse failed: " + e.message); }
        if (!isPlainObject(doc)) return;
        (Array.isArray(doc.models) ? doc.models : []).forEach(function (entry) {
          if (isPlainObject(entry) && entry.name) {
            schemaByModel[String(entry.name)] = normaliseSchemaEntry(entry);
          }
        });
        (Array.isArray(doc.sources) ? doc.sources : []).forEach(function (src) {
          if (!isPlainObject(src) || !src.name) return;
          var tables = Array.isArray(src.tables) ? src.tables : [];
          project.sources.push({
            name: String(src.name), path: path,
            freshness: src.freshness || null,
            loadedAtField: src.loaded_at_field || null,
            tables: tables.filter(isPlainObject).map(function (t) {
              return {
                name: String(t.name),
                freshness: t.freshness || null,
                loadedAtField: t.loaded_at_field || null
              };
            })
          });
        });
        (Array.isArray(doc.snapshots) ? doc.snapshots : []).forEach(function (snap) {
          if (isPlainObject(snap) && snap.name) {
            var c = isPlainObject(snap.config) ? snap.config : {};
            snapshotYaml[String(snap.name)] = {
              strategy: c.strategy || snap.strategy || null,
              uniqueKey: c.unique_key || snap.unique_key || null,
              path: path
            };
          }
        });
        return;
      }
      if (kind === "model" || kind === "snapshot") {
        var cfg = extractConfig(content);
        var item = {
          name: stem(path), path: path, sql: content,
          materialized: cfg.materialized || null,
          uniqueKey: cfg.uniqueKey || null,
          contractEnforced: !!cfg.contractEnforced,
          strategy: cfg.strategy || null,
          refs: extractRefs(content),
          sourcesUsed: extractSourcesUsed(content),
          selectStar: hasSelectStar(content),
          hardcoded: hardcodedRelations(content),
          sqlColumns: sqlOutputColumns(content),
          schemaEntry: null
        };
        if (kind === "model") project.models.push(item);
        else project.snapshots.push(item);
      }
    });

    if (manifestText != null && !project.models.length && !project.sources.length) {
      return projectFromManifest(manifestText, project.fileCount);
    }
    if (manifestText != null) {
      project.assumptions.push(
        "Both source files and manifest.json were supplied; source files were audited and the manifest ignored.");
    }

    // Schema entries whose SQL was not pasted still describe real
    // models: synthesise them (SQL checks simply find nothing) and
    // state the assumption instead of refusing to audit.
    Object.keys(schemaByModel).forEach(function (name) {
      if (!project.models.some(function (m) { return m.name === name; })) {
        project.models.push({
          name: name, path: "models/" + name + ".sql", sql: "",
          materialized: null, uniqueKey: null, contractEnforced: false,
          strategy: null, refs: [], sourcesUsed: [], selectStar: false,
          hardcoded: [], sqlColumns: [], schemaEntry: null, sqlMissing: true
        });
        project.assumptions.push(
          "Model " + name + " declared in schema.yml but its SQL was not supplied; SQL checks skipped for it.");
      }
    });

    project.models.forEach(function (model) {
      model.schemaEntry = schemaByModel[model.name] || null;
      if (model.schemaEntry && model.schemaEntry.contractEnforced) {
        model.contractEnforced = true;
      }
      model.mart = isMart(model);
      if (model.schemaEntry) {
        model.schemaEntry.columns.forEach(function (c) {
          project.genericTests += c.tests.length;
        });
      }
    });
    project.snapshots.forEach(function (snap) {
      var y = snapshotYaml[snap.name];
      if (y) {
        if (!snap.strategy) snap.strategy = y.strategy;
        if (!snap.uniqueKey) snap.uniqueKey = y.uniqueKey;
      }
    });
    Object.keys(snapshotYaml).forEach(function (name) {
      if (!project.snapshots.some(function (s) { return s.name === name; })) {
        project.snapshots.push({
          name: name, path: snapshotYaml[name].path, sql: "",
          strategy: snapshotYaml[name].strategy,
          uniqueKey: snapshotYaml[name].uniqueKey,
          refs: [], sourcesUsed: [], selectStar: false, hardcoded: [],
          sqlColumns: [], schemaEntry: null, materialized: null,
          contractEnforced: false
        });
      }
    });
    return project;
  }

  function projectFromManifest(text, fileCount) {
    var manifest;
    try { manifest = JSON.parse(text); }
    catch (e) { throw new Error("manifest.json is not valid JSON: " + e.message); }
    if (!looksLikeManifest(manifest)) {
      throw new Error("JSON input is not a dbt manifest (no nodes/metadata).");
    }
    var project = {
      models: [], sources: [], snapshots: [],
      singularTests: 0, genericTests: 0, fileCount: fileCount || 1,
      assumptions: ["Audited from manifest.json: SQL checks use raw_code as recorded at compile time."]
    };
    var nodes = manifest.nodes || {};
    var testNodes = [];
    Object.keys(nodes).forEach(function (id) {
      var node = nodes[id];
      if (!isPlainObject(node)) return;
      var type = node.resource_type || id.split(".")[0];
      if (type === "test") { testNodes.push(node); return; }
      if (type !== "model" && type !== "snapshot") return;
      var cfg = isPlainObject(node.config) ? node.config : {};
      var contract = isPlainObject(cfg.contract) ? cfg.contract : {};
      var sql = node.raw_code || node.compiled_code || "";
      var columns = isPlainObject(node.columns) ? node.columns : {};
      var schemaEntry = {
        name: node.name,
        description: typeof node.description === "string" ? node.description.trim() : "",
        contractEnforced: contract.enforced === true,
        columns: Object.keys(columns).map(function (colName) {
          var c = columns[colName] || {};
          return {
            name: colName,
            description: typeof c.description === "string" ? c.description.trim() : "",
            dataType: c.data_type || null, tests: []
          };
        })
      };
      var item = {
        name: node.name,
        path: node.patch_path || node.original_file_path || ("models/" + node.name + ".sql"),
        sql: sql,
        materialized: cfg.materialized || null,
        uniqueKey: cfg.unique_key
          ? (Array.isArray(cfg.unique_key) ? cfg.unique_key : [String(cfg.unique_key)]) : null,
        contractEnforced: contract.enforced === true,
        strategy: cfg.strategy || null,
        refs: extractRefs(sql),
        sourcesUsed: extractSourcesUsed(sql),
        selectStar: hasSelectStar(sql),
        hardcoded: hardcodedRelations(sql),
        sqlColumns: sqlOutputColumns(sql),
        schemaEntry: (node.patch_path || schemaEntry.columns.length || schemaEntry.description)
          ? schemaEntry : null
      };
      item.mart = isMart(item);
      if (type === "model") project.models.push(item);
      else project.snapshots.push(item);
    });

    var sources = isPlainObject(manifest.sources) ? manifest.sources : {};
    var sourceByName = {};
    Object.keys(sources).forEach(function (id) {
      var s = sources[id];
      if (!isPlainObject(s)) return;
      var name = s.source_name || (id.split(".")[2] || "");
      if (!sourceByName[name]) {
        sourceByName[name] = {
          name: name, path: s.path || "models/sources.yml",
          freshness: null, loadedAtField: null, tables: []
        };
        project.sources.push(sourceByName[name]);
      }
      sourceByName[name].tables.push({
        name: s.name,
        freshness: s.freshness || null,
        loadedAtField: s.loaded_at_field || null
      });
    });

    // Attach generic test nodes to model columns where identifiable.
    testNodes.forEach(function (t) {
      var meta = isPlainObject(t.test_metadata) ? t.test_metadata : {};
      if (!meta.name) { project.singularTests++; return; }
      project.genericTests++;
      var deps = isPlainObject(t.depends_on) && Array.isArray(t.depends_on.nodes)
        ? t.depends_on.nodes : [];
      var colName = t.column_name || (isPlainObject(meta.kwargs) ? meta.kwargs.column_name : null);
      deps.forEach(function (depId) {
        var dep = nodes[depId];
        if (!dep || dep.resource_type !== "model" || !colName) return;
        var model = project.models.filter(function (m) { return m.name === dep.name; })[0];
        if (!model) return;
        if (!model.schemaEntry) {
          model.schemaEntry = { name: model.name, description: "", contractEnforced: false, columns: [] };
        }
        var col = model.schemaEntry.columns.filter(function (c) {
          return c.name.toLowerCase() === String(colName).toLowerCase();
        })[0];
        if (!col) {
          col = { name: String(colName), description: "", dataType: null, tests: [] };
          model.schemaEntry.columns.push(col);
        }
        col.tests.push(meta.name);
      });
    });
    return project;
  }

  // ------------------------------------------------------- fix fragments

  function yamlQuote(s) {
    return '"' + String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"';
  }

  /*
   * Render one models: entry. Descriptions are TODO placeholders —
   * the audit cannot invent what a model means.
   */
  function modelEntryYaml(spec) {
    var lines = ["  - name: " + spec.name];
    lines.push("    description: " + yamlQuote(
      spec.description || ("TODO: describe " + spec.name + " — grain, owner, consumers.")));
    if (spec.contract) {
      lines.push("    config:");
      lines.push("      contract:");
      lines.push("        enforced: true");
    }
    if (spec.columns && spec.columns.length) {
      lines.push("    columns:");
      spec.columns.forEach(function (c) {
        lines.push("      - name: " + c.name);
        if (c.dataType) lines.push("        data_type: " + c.dataType);
        else if (spec.contract) {
          lines.push("        data_type: TODO_type  # contract needs a real type per column");
        }
        lines.push("        description: " + yamlQuote(
          c.description || ("TODO: describe " + c.name + ".")));
        if (c.tests && c.tests.length) {
          lines.push("        data_tests: [" + c.tests.join(", ") + "]");
        }
      });
    }
    return lines.join("\n") + "\n";
  }

  function schemaFix(modelName, spec, note) {
    var entry = modelEntryYaml(spec);
    return {
      path: "models/_audit_fixes.yml",
      apply: "merge",
      note: note || ("Merge into the existing " + modelName +
        " entry if one exists — dbt errors on duplicate model entries across YAML files."),
      content: "version: 2\nmodels:\n" + entry,
      schemaModel: { name: modelName, entryYaml: entry }
    };
  }

  function sourceFix(sourceName, tableName, note) {
    var entry =
      "  - name: " + sourceName + "\n" +
      "    # TODO: set database/schema for this source.\n" +
      "    loaded_at_field: TODO_loaded_at_column\n" +
      "    freshness:\n" +
      "      warn_after: {count: 12, period: hour}   # TODO: confirm SLA\n" +
      "      error_after: {count: 24, period: hour}  # TODO: confirm SLA\n" +
      "    tables:\n" +
      "      - name: " + tableName + "\n";
    return {
      path: "models/_audit_fixes_sources.yml",
      apply: "merge",
      note: note || "Merge into the existing source definition if one exists.",
      content: "version: 2\nsources:\n" + entry,
      schemaSource: { name: sourceName, entryYaml: entry }
    };
  }

  function fileFix(path, content, note) {
    return { path: path, apply: "create", note: note || "", content: ensureTrailingNewline(content) };
  }

  // ---------------------------------------------------------------- rules
  /*
   * Deduction per finding, capped per rule so one systemic issue
   * cannot zero the score alone. Caps are part of the stated math.
   */
  var RULES = {
    "no-tests-at-all":        { severity: "critical", points: 15, cap: 15 },
    "incremental-no-unique-key": { severity: "critical", points: 8, cap: 16 },
    "snapshot-no-strategy":   { severity: "critical", points: 8, cap: 16 },
    "ref-missing-model":      { severity: "major", points: 6, cap: 18 },
    "source-not-declared":    { severity: "major", points: 6, cap: 12 },
    "model-no-schema-entry":  { severity: "major", points: 6, cap: 18 },
    "id-missing-tests":       { severity: "major", points: 5, cap: 15 },
    "source-no-freshness":    { severity: "major", points: 4, cap: 12 },
    "hardcoded-relation":     { severity: "major", points: 4, cap: 12 },
    "mart-no-description":    { severity: "minor", points: 3, cap: 9 },
    "select-star":            { severity: "minor", points: 2, cap: 8 },
    "no-data-contract":       { severity: "minor", points: 2, cap: 8 },
    "column-undocumented":    { severity: "minor", points: 1, cap: 10 }
  };

  /*
   * Companion tools per rule: specific Stackpile tool ids (from the
   * 44 ported DE tools) that help fix or verify the finding, with the
   * reason stated. Additive only — score/grade/deductions unchanged.
   * chainId points at the DePipelines chain that walks the same fix.
   */
  var COMPANION_TOOLS = {
    "no-tests-at-all": { chainId: "incident-checks", tools: [
      ["anomaly-threshold-calculator", "Derive row-count alert thresholds from history while real tests are written."],
      ["referential-integrity-checker", "Generate orphan-row checks for every FK — the highest-value first tests."],
      ["sql-anti-pattern-linter", "Lint model SQL for anti-patterns tests would otherwise catch late."]] },
    "incremental-no-unique-key": { chainId: "cost-review", tools: [
      ["pipeline-cost-per-run", "Price each duplicate-producing rerun so the fix has a number attached."],
      ["anomaly-threshold-calculator", "Alert when reruns inflate row counts beyond the normal band."]] },
    "snapshot-no-strategy": { chainId: "migration", tools: [
      ["retention-purge-sql-generator", "Plan batched purge/archive SQL before snapshot history grows unbounded."],
      ["date-spine-generator", "Build the calendar spine point-in-time snapshot queries join against."]] },
    "ref-missing-model": { chainId: "sql-quality", tools: [
      ["openlineage-event-generator", "Emit lineage events so missing upstream producers surface in the catalog."],
      ["dag-dependency-visualiser", "Visualise the dependency graph and spot the dangling node."]] },
    "source-not-declared": { chainId: "table-onboarding", tools: [
      ["openlineage-event-generator", "Declare the source as a lineage input with its real schema."],
      ["naming-convention-linter", "Check source/table naming before it is baked into YAML."]] },
    "model-no-schema-entry": { chainId: "table-onboarding", tools: [
      ["naming-convention-linter", "Lint model/column names while writing the first schema entry."],
      ["sql-query-explainer", "Explain the model SQL in plain English to draft an honest description."]] },
    "id-missing-tests": { chainId: "incident-checks", tools: [
      ["referential-integrity-checker", "Turn each FK into an orphan-check query / relationships test."],
      ["join-visualiser", "See fan-out and unmatched keys on sample data before adding unique tests."]] },
    "source-no-freshness": { chainId: "airflow-pipeline", tools: [
      ["pipeline-sla-freshness-deadline", "Work back from the freshness deadline to latest start / upstream SLA."],
      ["anomaly-threshold-calculator", "Set volume thresholds that catch stale-but-present loads."],
      ["airflow-retry-timeout", "Check retries still fit the freshness window after a failure."]] },
    "hardcoded-relation": { chainId: "access-security", tools: [
      ["openlineage-event-generator", "Hardcoded relations hide lineage — emit events until ref()/source() lands."],
      ["access-matrix-auditor", "Audit who can read the raw relation the model bypasses governance to reach."]] },
    "mart-no-description": { chainId: "sql-quality", tools: [
      ["sql-query-explainer", "Draft the grain/purpose description from the actual SQL."],
      ["bi-dashboard-query-cost", "Price what dashboard consumers run against this undocumented mart."]] },
    "select-star": { chainId: "sql-quality", tools: [
      ["sql-anti-pattern-linter", "Find the other anti-patterns (comma joins, NOT IN, rand()) in the same SQL."],
      ["snowflake-credit-cost", "Price the extra columns select * scans on every run."],
      ["snowflake-auto-suspend", "Cut idle warehouse credits while the explicit-column rewrite lands."]] },
    "no-data-contract": { chainId: "access-security", tools: [
      ["naming-convention-linter", "Contract column names should pass naming rules before they freeze."],
      ["referential-integrity-checker", "Add FK orphan checks alongside the contract's type checks."]] },
    "column-undocumented": { chainId: "sql-quality", tools: [
      ["naming-convention-linter", "Undocumented columns are often misnamed too — lint while documenting."]] }
  };
  // PII-looking column names escalate to access companions on top of
  // the rule's own list (access review, not just documentation).
  var PII_COLUMN = /(^|_)(email|phone|mobile|ssn|aadhaar|passport|dob|date_of_birth|address|salary|iban|card_number|patient|diagnosis)(_|$)/i;
  var PII_COMPANIONS = [
    ["access-matrix-auditor", "PII-looking columns present — audit which roles can SELECT them (PUBLIC/admin sprawl)."],
    ["cidr-network-policy-generator", "Restrict warehouse network access while PII exposure is reviewed."]
  ];
  function companionsFor(rule, extra) {
    var spec = COMPANION_TOOLS[rule] || { tools: [] };
    var seen = {}, out = [];
    spec.tools.concat(extra || []).forEach(function (pair) {
      if (seen[pair[0]]) return;
      seen[pair[0]] = true;
      out.push({ id: pair[0], why: pair[1] });
    });
    return { chainId: spec.chainId || null, tools: out };
  }
  function piiCompanionsFor(names) {
    return (names || []).some(function (n) { return PII_COLUMN.test(n); })
      ? PII_COMPANIONS : [];
  }

  function idColumnsOf(model) {
    var names = [];
    if (model.schemaEntry) {
      model.schemaEntry.columns.forEach(function (c) { names.push(c.name); });
    }
    model.sqlColumns.forEach(function (c) { names.push(c); });
    return uniq(names).filter(function (n) { return /_id$/i.test(n); });
  }

  function auditProject(input) {
    var files, kind = "files";
    if (typeof input === "string") {
      var parsed = parseBundle(input);
      files = parsed.files; kind = parsed.kind;
    } else if (isPlainObject(input) && looksLikeManifest(input)) {
      files = { "target/manifest.json": JSON.stringify(input) };
      kind = "manifest";
    } else if (isPlainObject(input)) {
      files = input;
    } else {
      throw new Error("auditProject needs a {path: content} map, a bundle " +
        "string, or a manifest object.\n" + BUNDLE_EXAMPLE);
    }
    if (!Object.keys(files).length) {
      throw new Error("Nothing to audit: no files supplied.\n" + BUNDLE_EXAMPLE);
    }

    var project = projectFromFiles(files);
    if (!project.models.length && !project.snapshots.length && !project.sources.length) {
      throw new Error("No dbt models, snapshots or sources found in the input — " +
        "nothing to audit. Check the file paths (models/*.sql, models/schema.yml).\n" +
        BUNDLE_EXAMPLE);
    }

    var findings = [];
    function add(rule, path, message, fix, extraCompanions) {
      var comp = companionsFor(rule, extraCompanions);
      findings.push({
        severity: RULES[rule].severity, rule: rule, path: path,
        message: message, fix: fix || null,
        companionTools: comp.tools, chainId: comp.chainId
      });
    }

    var modelNames = {};
    project.models.forEach(function (m) { modelNames[m.name] = true; });
    var declaredSources = {};
    project.sources.forEach(function (s) {
      declaredSources[s.name] = {};
      s.tables.forEach(function (t) { declaredSources[s.name][t.name] = true; });
    });
    var totalTests = project.genericTests + project.singularTests;

    if (totalTests === 0 && project.models.length) {
      var first = project.models[0];
      add("no-tests-at-all", first.path,
        "Project has no data tests at all (no generic tests in schema.yml, no singular tests in tests/).",
        fileFix("tests/assert_" + first.name + "_not_empty.sql",
          "-- Singular test generated by Stackpile audit: fails when the model is empty.\n" +
          "-- TODO: add unique/not_null tests on key columns in schema.yml as well.\n" +
          "select count(*) as row_count\nfrom {{ ref('" + first.name + "') }}\nhaving count(*) = 0\n",
          "Starter test only — key-column tests matter more."));
    }

    project.models.forEach(function (model) {
      var entry = model.schemaEntry;

      if (!entry) {
        var cols = idColumnsOf(model).map(function (n) {
          return { name: n, tests: ["unique", "not_null"] };
        });
        add("model-no-schema-entry", model.path,
          "Model " + model.name + " has no schema.yml entry (no description, columns or tests declared).",
          schemaFix(model.name, { name: model.name, columns: cols }),
          piiCompanionsFor(model.sqlColumns));
      } else {
        if (model.mart && !entry.description) {
          add("mart-no-description", model.path,
            "Mart " + model.name + " has a schema.yml entry but no description — consumers cannot tell its grain or owner.",
            schemaFix(model.name, {
              name: model.name,
              columns: entry.columns.map(function (c) {
                return { name: c.name, description: c.description, tests: c.tests };
              })
            }));
        }
        entry.columns.forEach(function (c) {
          if (!c.description) {
            add("column-undocumented", model.path,
              "Column " + model.name + "." + c.name + " is declared in schema.yml without a description.",
              schemaFix(model.name, {
                name: model.name, description: entry.description,
                columns: [{ name: c.name, tests: c.tests }]
              }), piiCompanionsFor([c.name]));
          }
        });
      }

      var idCols = idColumnsOf(model);
      idCols.forEach(function (colName) {
        var declared = entry ? entry.columns.filter(function (c) {
          return c.name.toLowerCase() === colName.toLowerCase();
        })[0] : null;
        var tests = declared ? declared.tests.map(function (t) { return t.toLowerCase(); }) : [];
        // unique is only expected on the PK candidate: the *_id whose
        // entity names the model (order_id in fct_orders), or the sole
        // *_id. Foreign keys (customer_id in an orders fact) must not
        // be unique; they still need not_null.
        var stemName = colName.replace(/_id$/i, "").toLowerCase();
        var isPkCandidate = idCols.length === 1 ||
          model.name.toLowerCase().indexOf(stemName) !== -1;
        var wanted = isPkCandidate ? ["unique", "not_null"] : ["not_null"];
        var missing = wanted.filter(function (t) { return tests.indexOf(t) === -1; });
        if (missing.length) {
          add("id-missing-tests", model.path,
            (isPkCandidate ? "Key column " : "Foreign-key column ") +
              model.name + "." + colName + " is missing " +
              missing.join(" + ") + " test" + (missing.length > 1 ? "s" : "") + ".",
            schemaFix(model.name, {
              name: model.name, description: entry ? entry.description : "",
              columns: [{ name: colName, tests: wanted }]
            }));
        }
      });

      if (model.materialized === "incremental" &&
          !(model.uniqueKey && model.uniqueKey.length)) {
        var guessKey = idColumnsOf(model)[0] || "TODO_unique_key_column";
        add("incremental-no-unique-key", model.path,
          "Incremental model " + model.name + " has no unique_key — re-runs can duplicate rows instead of merging.",
          fileFix("audit_fixes/" + model.name + "_config_snippet.sql",
            "-- Add unique_key to the config block in " + model.path + ":\n" +
            "{{ config(materialized='incremental', unique_key='" + guessKey + "') }}\n" +
            "-- TODO: confirm '" + guessKey + "' is the real merge key" +
            (idColumnsOf(model).length ? " (inferred from *_id columns)." : ".") + "\n"));
      }

      if (model.selectStar) {
        var knownCols = entry && entry.columns.length
          ? entry.columns.map(function (c) { return c.name; }) : model.sqlColumns;
        add("select-star", model.path,
          "Model " + model.name + " uses select * — upstream column changes silently change its shape.",
          fileFix("audit_fixes/" + model.name + "_explicit_columns.sql",
            "-- Replace select * in " + model.path + " with explicit columns:\nselect\n" +
            (knownCols.length
              ? knownCols.map(function (c) { return "    " + c; }).join(",\n") + "\n"
              : "    TODO_column_1,  -- list every column the model should expose\n    TODO_column_2\n") +
            "from ...\n"));
      }

      model.hardcoded.forEach(function (h) {
        var table = h.relation.split(".").pop();
        add("hardcoded-relation", model.path,
          "Model " + model.name + " reads hardcoded relation " + h.relation +
            " instead of ref()/source() — lineage and environment switching break.",
          fileFix("audit_fixes/" + model.name + "_relation_fix.sql",
            "-- Replace " + h.relation + " in " + model.path + " with one of:\n" +
            "--   {{ source('TODO_source_name', '" + table + "') }}  -- if it is a raw table\n" +
            "--   {{ ref('" + table + "') }}  -- if it is another dbt model\n"));
      });

      model.refs.forEach(function (r) {
        if (r.packageName) return; // package ref: cannot verify locally
        if (!modelNames[r.model]) {
          add("ref-missing-model", model.path,
            "Model " + model.name + " refs '" + r.model + "', which is not in the audited files " +
              "(ignore if it comes from an installed package — then use ref('package', '" + r.model + "')).",
            fileFix("models/" + r.model + ".sql",
              "-- Stub generated by Stackpile audit for missing ref target.\n" +
              "-- TODO: replace with the real model logic.\n" +
              "{{ config(materialized='view') }}\n\nselect 1 as TODO_placeholder\n"));
        }
      });

      model.sourcesUsed.forEach(function (s) {
        if (!declaredSources[s.source] || !declaredSources[s.source][s.table]) {
          add("source-not-declared", model.path,
            "Model " + model.name + " uses source('" + s.source + "', '" + s.table +
              "') but that source/table is not declared in any sources YAML.",
            sourceFix(s.source, s.table));
        }
      });

      if (model.mart && !model.contractEnforced) {
        var contractCols = entry && entry.columns.length
          ? entry.columns.map(function (c) {
              return { name: c.name, description: c.description, dataType: c.dataType, tests: c.tests };
            })
          : idColumnsOf(model).map(function (n) { return { name: n, tests: ["unique", "not_null"] }; });
        add("no-data-contract", model.path,
          "Mart " + model.name + " has no enforced data contract — column names/types can change without failing the build.",
          schemaFix(model.name, {
            name: model.name, description: entry ? entry.description : "",
            contract: true, columns: contractCols
          }), piiCompanionsFor(contractCols.map(function (c) { return c.name; })));
      }
    });

    project.sources.forEach(function (src) {
      src.tables.forEach(function (t) {
        var freshness = t.freshness || src.freshness;
        var loadedAt = t.loadedAtField || src.loadedAtField;
        if (!freshness || !loadedAt) {
          add("source-no-freshness", src.path,
            "Source " + src.name + "." + t.name + " has no " +
              (!freshness && !loadedAt ? "freshness thresholds or loaded_at_field"
                : !freshness ? "freshness thresholds" : "loaded_at_field") +
              " — stale raw data will not be caught by dbt source freshness.",
            sourceFix(src.name, t.name));
        }
      });
    });

    project.snapshots.forEach(function (snap) {
      if (!snap.strategy || !snap.uniqueKey) {
        add("snapshot-no-strategy", snap.path,
          "Snapshot " + snap.name + " is missing " +
            (!snap.strategy && !snap.uniqueKey ? "strategy and unique_key"
              : !snap.strategy ? "a strategy (timestamp/check)" : "unique_key") +
            " — dbt cannot detect changes without them.",
          fileFix("audit_fixes/" + snap.name + "_snapshot_config.sql",
            "-- Add to the snapshot config in " + snap.path + ":\n" +
            "{{ config(\n" +
            "    target_schema='snapshots',\n" +
            "    unique_key='" + (idColumnsOf(snap)[0] || "TODO_unique_key_column") + "',\n" +
            "    strategy='timestamp',\n" +
            "    updated_at='TODO_updated_at_column'\n" +
            ") }}\n"));
      }
    });

    // Score with stated, capped deductions.
    var byRule = {};
    findings.forEach(function (f) { byRule[f.rule] = (byRule[f.rule] || 0) + 1; });
    var deductions = Object.keys(byRule).sort().map(function (rule) {
      var r = RULES[rule];
      return {
        rule: rule, severity: r.severity, count: byRule[rule],
        pointsEach: r.points, cap: r.cap,
        points: Math.min(r.cap, r.points * byRule[rule])
      };
    });
    var totalDeducted = deductions.reduce(function (s, d) { return s + d.points; }, 0);
    var score = Math.max(0, 100 - totalDeducted);
    var grade = score >= 90 ? "A" : score >= 75 ? "B" : score >= 60 ? "C" : score >= 40 ? "D" : "F";

    var sevRank = { critical: 0, major: 1, minor: 2 };
    findings.sort(function (a, b) {
      return sevRank[a.severity] - sevRank[b.severity] ||
        a.rule.localeCompare(b.rule) || a.path.localeCompare(b.path);
    });

    // Deduped companion-tool roll-up across findings (first why wins),
    // ordered by how many findings recommend each tool.
    var compById = {};
    findings.forEach(function (f) {
      f.companionTools.forEach(function (c) {
        if (!compById[c.id]) {
          compById[c.id] = { id: c.id, why: c.why, rules: [], findings: 0 };
        }
        if (compById[c.id].rules.indexOf(f.rule) === -1) {
          compById[c.id].rules.push(f.rule);
        }
        compById[c.id].findings++;
      });
    });
    var companionTools = Object.keys(compById).map(function (id) {
      return compById[id];
    }).sort(function (a, b) {
      return b.findings - a.findings || a.id.localeCompare(b.id);
    });

    return {
      score: score, grade: grade, kind: kind,
      deductions: deductions, totalDeducted: totalDeducted,
      findings: findings,
      companionTools: companionTools,
      summary: {
        files: project.fileCount,
        models: project.models.length,
        marts: project.models.filter(function (m) { return m.mart; }).length,
        sources: project.sources.length,
        sourceTables: project.sources.reduce(function (s, x) { return s + x.tables.length; }, 0),
        snapshots: project.snapshots.length,
        genericTests: project.genericTests,
        singularTests: project.singularTests,
        critical: findings.filter(function (f) { return f.severity === "critical"; }).length,
        major: findings.filter(function (f) { return f.severity === "major"; }).length,
        minor: findings.filter(function (f) { return f.severity === "minor"; }).length
      },
      assumptions: project.assumptions.concat([
        "Data-contract check applies to marts only (fct_/dim_/mart_/agg_/rpt_ or models/marts/).",
        "Freshness fix defaults (warn 12h / error 24h) are placeholders — confirm your SLA.",
        "Generated descriptions are TODO placeholders, not real documentation."
      ])
    };
  }

  // ------------------------------------------------------- fix file merge
  /*
   * generateFixFiles(findings) -> {path: content} for DeExport.zipStore.
   * Schema fragments merge by model/source name so the zip holds one
   * _audit_fixes.yml instead of N conflicting fragments. A README
   * index explains apply/merge semantics, including the dbt
   * duplicate-entry trap.
   */
  function generateFixFiles(findings) {
    if (!Array.isArray(findings)) {
      throw new Error("generateFixFiles needs the findings array from auditProject().");
    }
    var files = {};
    var modelEntries = {}, sourceEntries = {};
    var indexLines = [
      "# Stackpile audit fixes",
      "",
      "Generated patches — review every TODO before applying.",
      "Schema fragments for models that already have a schema.yml entry must be",
      "MERGED into that entry: dbt errors if the same model is defined in two",
      "YAML files. Fragments for models with no entry can be kept as-is.",
      ""
    ];

    findings.forEach(function (f) {
      indexLines.push("- [" + f.severity + "] " + f.rule + " — " + f.message);
      if (!f.fix) return;
      if (f.fix.schemaModel) {
        var name = f.fix.schemaModel.name;
        if (!modelEntries[name]) modelEntries[name] = f.fix.schemaModel.entryYaml;
        else if (modelEntries[name].indexOf(f.fix.schemaModel.entryYaml) === -1) {
          // Keep the richer entry: prefer the one with more columns/tests.
          if (f.fix.schemaModel.entryYaml.length > modelEntries[name].length) {
            modelEntries[name] = f.fix.schemaModel.entryYaml;
          }
        }
        return;
      }
      if (f.fix.schemaSource) {
        var sName = f.fix.schemaSource.name;
        if (!sourceEntries[sName]) sourceEntries[sName] = f.fix.schemaSource.entryYaml;
        return;
      }
      var path = f.fix.path;
      var content = ensureTrailingNewline(f.fix.content);
      if (!files[path]) files[path] = content;
      else if (files[path].indexOf(content) === -1) {
        files[path] = ensureTrailingNewline(files[path]) + "\n" + content;
      }
    });

    var modelNames = Object.keys(modelEntries).sort();
    if (modelNames.length) {
      files["models/_audit_fixes.yml"] = ensureTrailingNewline(
        "# Generated by Stackpile audit. Merge entries into existing schema.yml\n" +
        "# definitions where the model already has one (dbt rejects duplicates).\n" +
        "version: 2\nmodels:\n" +
        modelNames.map(function (n) { return modelEntries[n]; }).join(""));
    }
    var sourceNames = Object.keys(sourceEntries).sort();
    if (sourceNames.length) {
      files["models/_audit_fixes_sources.yml"] = ensureTrailingNewline(
        "# Generated by Stackpile audit. Merge into existing source definitions\n" +
        "# where the source already exists; confirm database/schema and SLA values.\n" +
        "version: 2\nsources:\n" +
        sourceNames.map(function (n) { return sourceEntries[n]; }).join(""));
    }
    files["AUDIT_FIXES.md"] = ensureTrailingNewline(indexLines.join("\n"));
    return files;
  }

  return {
    parseBundle: parseBundle,
    auditProject: auditProject,
    generateFixFiles: generateFixFiles,
    RULES: RULES,
    COMPANION_TOOLS: COMPANION_TOOLS,
    _parseYaml: parseYaml
  };
});
