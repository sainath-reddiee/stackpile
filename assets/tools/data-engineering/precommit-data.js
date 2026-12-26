/* Stackpile tool: precommit-data (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("precommit-data",{id:"precommit-data",cat:"Data Engineering",name:"Pre-commit Config Generator (Data Projects)",desc:"Generate a .pre-commit-config.yaml for a data project — SQLFluff lint and fix, dbt model checks, YAML/JSON validation and whitespace hygiene — that runs the same locally and in GitHub Actions CI.",
 sample:"sqlfluff, dbt, yaml",
 extras:'<div class="row"><div><label class="f" for="pcDialect">SQLFluff dialect</label><select id="pcDialect"><option value="snowflake">snowflake</option><option value="postgres">postgres</option><option value="bigquery">bigquery</option><option value="duckdb">duckdb</option><option value="redshift">redshift</option><option value="mysql">mysql</option><option value="tsql">tsql</option><option value="spark">spark</option><option value="ansi">ansi</option></select></div><div><label class="f" for="pcCi">Also generate CI workflow</label><select id="pcCi"><option value="no">No — config only</option><option value="github">Yes — GitHub Actions</option></select></div></div><p class="hint">Picks: sqlfluff[:dialect][:dbt], dbt, yaml, json, whitespace, python, terraform, markdown. Add ci=github for the workflow file.</p>',
 run:function(inp){
  /* Picks (comma list, deduped): sqlfluff[:dialect][:dbt] | dbt | yaml | json |
     whitespace | python | terraform | markdown | ci=github */
  function ctl(id){try{var e=$(id);return e&&e.value?String(e.value):"";}catch(x){return "";}}
  var DIALECTS=["ansi","snowflake","postgres","bigquery","duckdb","redshift","mysql","sqlite","tsql","spark","hive","trino","databricks"];
  var KNOWN=["sqlfluff","dbt","yaml","json","whitespace","python","terraform","markdown"];
  var picks=[],seen={},dialect=ctl("pcDialect")||"snowflake",templater=null,ci=ctl("pcCi")==="github";
  var rawIn=String(inp==null?"":inp),detectedNote="",dialectFromInput=null;
  if(/repos\s*:|-\s*repo\s*:/.test(rawIn)){
    /* Existing .pre-commit-config.yaml paste: read hook ids back into picks. */
    var found=[];
    if(/sqlfluff/.test(rawIn))found.push("sqlfluff");
    if(/dbt-checkpoint|check-model|check-source/.test(rawIn))found.push("dbt");
    if(/check-yaml/.test(rawIn))found.push("yaml");
    if(/check-json/.test(rawIn))found.push("json");
    if(/trailing-whitespace|end-of-file-fixer/.test(rawIn))found.push("whitespace");
    if(/ruff/.test(rawIn))found.push("python");
    if(/terraform/.test(rawIn))found.push("terraform");
    if(!found.length)throw new Error("That looks like a pre-commit YAML but no recognised hooks were found (sqlfluff, dbt-checkpoint, check-yaml, check-json, ruff, terraform) — or pick directly: sqlfluff, dbt, yaml.");
    var diaM=rawIn.match(/--dialect[,\s]+([a-z]+)/);
    detectedNote="# Detected: existing pre-commit config — regenerated equivalent picks ("+found.join(", ")+") with this tool's pinned revs; review rev/args diffs before replacing your file.\n";
    rawIn=found.join(",")+(diaM&&found.indexOf("sqlfluff")>=0?"": "");
    if(diaM&&found.indexOf("sqlfluff")>=0)rawIn=rawIn.replace("sqlfluff","sqlfluff:"+diaM[1]);
  }else if(/\band\b|\bplus\b/.test(rawIn.toLowerCase())){
    detectedNote="# Detected: plain-English pick list.\n";
    rawIn=rawIn.replace(/\b(and|plus)\b/gi,",");
  }
  rawIn.split(/[,\n;]+/).map(function(x){return x.trim().toLowerCase();}).filter(Boolean).forEach(function(tok){
    if(tok==="ci=github"){ci=true;return;}
    if(tok==="ci=none"||tok==="ci=no"){ci=false;return;}
    var parts=tok.split(":"),name=parts[0];
    if(KNOWN.indexOf(name)<0)throw new Error("Unknown pick '"+tok+"' — choose from "+KNOWN.join(", ")+" (sqlfluff takes :dialect, e.g. sqlfluff:postgres; add ci=github for CI).");
    if(name!=="sqlfluff"&&parts.length>1)throw new Error("Pick '"+name+"' takes no :option — only sqlfluff does (sqlfluff:dialect[:dbt]).");
    if(name==="sqlfluff"){
      parts.slice(1).forEach(function(o){
        if(o==="dbt"){if(templater)throw new Error("sqlfluff templater given twice.");templater="dbt";}
        else if(DIALECTS.indexOf(o)>=0){
          if(dialectFromInput&&dialectFromInput!==o)
            throw new Error("Two sqlfluff dialects given ("+dialectFromInput+" and "+o+") — pick one, e.g. sqlfluff:"+o+".");
          dialectFromInput=o;dialect=o;}
        else throw new Error("Unknown sqlfluff option '"+o+"' — dialect is one of "+DIALECTS.join(", ")+", or dbt for the dbt templater.");
      });
    }
    if(!seen[name]){seen[name]=1;picks.push(name);}
  });
  if(!picks.length)throw new Error("Pick at least one: "+KNOWN.join(", ")+" (e.g. sqlfluff:postgres, dbt, yaml).");
  if(DIALECTS.indexOf(dialect)<0)throw new Error("SQLFluff dialect '"+dialect+"' is not supported — use "+DIALECTS.join(", ")+".");
  var has=function(n){return picks.indexOf(n)>=0;};
  var out=["# .pre-commit-config.yaml — install once with:  pip install pre-commit && pre-commit install",
    "# The same hooks run in GitHub Actions CI, so a red local run is a red PR — no surprises.",
    "# Pin revs deliberately; bump with: pre-commit autoupdate (then review the diff).",
    "default_stages: [pre-commit]",
    "repos:"];
  if(has("sqlfluff")){
    var args="[--dialect, "+dialect+(templater?", --templater, dbt":"")+"]";
    out.push("  - repo: https://github.com/sqlfluff/sqlfluff","    rev: 3.2.5","    hooks:",
      "      - id: sqlfluff-lint","        args: "+args,
      "        files: ^models/.*\\.sql$   # widen if SQL lives elsewhere",
      "      - id: sqlfluff-fix","        args: "+args,
      "        files: ^models/.*\\.sql$");
    if(templater)out.push("        # dbt templater needs dbt installed + profiles.yml reachable in CI too");
  }
  if(has("dbt"))out.push("  - repo: https://github.com/dbt-checkpoint/dbt-checkpoint","    rev: v2.0.1","    hooks:",
    "      - id: check-model-has-description",
    "      - id: check-model-has-tests-by-name","        args: [--tests, unique, not_null, --test-cnt, '1']",
    "      - id: check-model-name-contract","        args: [--pattern, '^(stg|int|fct|dim)_', --filename-pattern, '^(stg|int|fct|dim)_']",
    "      - id: check-source-has-description",
    "      - id: check-script-has-no-table-name   # force ref()/source(), no hardcoded tables");
  if(has("yaml")||has("python")||has("json")||has("whitespace")||has("markdown")){
    out.push("  - repo: https://github.com/pre-commit/pre-commit-hooks","    rev: v4.6.0","    hooks:");
    if(has("whitespace")||has("yaml")||has("python")||has("markdown"))out.push("      - id: trailing-whitespace","      - id: end-of-file-fixer");
    if(has("yaml"))out.push("      - id: check-yaml","        args: [--unsafe]   # dbt schema.yml uses YAML anchors/tags in the wild");
    if(has("json"))out.push("      - id: check-json");
    out.push("      - id: check-added-large-files","        args: [--maxkb, '1024']   # data files do not belong in git",
      "      - id: check-merge-conflict","      - id: detect-private-key");
  }
  if(has("python"))out.push("  - repo: https://github.com/astral-sh/ruff-pre-commit","    rev: v0.6.9","    hooks:",
    "      - id: ruff","        args: [--fix]","      - id: ruff-format");
  if(has("terraform"))out.push("  - repo: https://github.com/antonbabenko/pre-commit-terraform","    rev: v1.96.1","    hooks:",
    "      - id: terraform_fmt","      - id: terraform_validate   # needs terraform init'd modules; drop if CI has no provider access");
  if(ci){
    out.push("","# --- .github/workflows/pre-commit.yml ---",
      "# name: pre-commit",
      "# on: [pull_request]",
      "# jobs:",
      "#   pre-commit:",
      "#     runs-on: ubuntu-latest",
      "#     steps:",
      "#       - uses: actions/checkout@v4",
      "#       - uses: actions/setup-python@v5",
      "#         with: { python-version: '3.12' }",
      "#       - uses: pre-commit/action@v3.0.1",
      "#         with: { extra_args: --all-files }",
      "# Cache note: pre-commit/action caches hook envs keyed on this config — rev bumps bust it automatically.");
  }else out.push("","# CI: add ci=github to this tool's input for a ready GitHub Actions workflow,",
    "# or run 'pre-commit run --all-files' in CI so hooks gate every PR, not just laptops.");
  return detectedNote+out.join("\n");
 }});
