/* Stackpile tool: ge-generator (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";

/* Input flexibility: DDL / dbt schema.yml / JSON / CSV sample -> native DSL.
   Native input returns null (unchanged). Detected note names assumptions. */
function __flexGe(inp){
  var s=String(inp==null?"":inp),t=s.trim();if(!t)return null;
  var TARGET="ge";
  function inferType(vals){var v=vals.filter(function(x){return x!=null&&String(x).trim()!=="";});
    if(!v.length)return "string";
    function all(re){return v.every(function(x){return re.test(String(x).trim());});}
    if(all(/^(true|false)$/i))return "boolean";if(all(/^[+-]?\d+$/))return "bigint";
    if(all(/^[+-]?(\d+\.\d+|\d+)([eE][+-]?\d+)?$/))return "decimal(18,2)";
    if(all(/^\d{4}-\d{2}-\d{2}$/))return "date";if(all(/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/))return "timestamp";return "string";}
  function build(table,cols,rows,kind,extra){
    cols.forEach(function(c,i){
      if(rows&&rows.length){var vals=rows.map(function(r){return r[i];});
        var present=vals.filter(function(x){return x!=null&&String(x).trim()!=="";});
        if(!c.type)c.type=inferType(vals);
        if(present.length===rows.length)c.notNull=true;
        var uniq={};present.forEach(function(x){uniq[String(x)]=1;});
        if(rows.length>1&&present.length===rows.length&&Object.keys(uniq).length===rows.length&&(/_id$/i.test(c.name)||/^id$/i.test(c.name)))c.unique=true;
      }
      if(!c.type)c.type="string";
    });
    var native;
    if(TARGET==="rule"){
      native=table+" | "+cols.map(function(c){var r=[];
        if(c.pk||c.unique)r.push("unique");if(c.pk||c.notNull)r.push("notnull");
        if(c.range)r.push("range="+c.range[0]+".."+c.range[1]);
        if(c.values)r.push("values["+c.values.join("|")+"]");
        if(c.ref)r.push("references="+c.ref);
        if(!r.length)r.push("nullable");
        return c.name+": "+r.join(", ");}).join(" | ");
    }else if(TARGET==="sql"){
      native=cols.map(function(c){var r=[];
        if(c.pk||c.unique)r.push("unique");if(c.pk||c.notNull)r.push("notnull");
        if(c.range)r.push("range="+c.range[0]+".."+c.range[1]);
        if(c.values)r.push("values="+c.values.join("|"));
        if(c.ref)r.push("references="+c.ref);
        return c.name+(r.length?"; "+r.join(", "):"");}).join("\n");
    }else if(TARGET==="ge"){
      native=table+": "+cols.map(function(c){var r=[];
        if(c.pk||c.unique)r.push("unique");if(c.pk||c.notNull)r.push("notnull");
        if(c.range)r.push("range="+c.range[0]+".."+c.range[1]);
        if(c.values)r.push("values="+c.values.join("|"));
        if(c.ref)r.push("references="+c.ref);
        return c.name+(r.length?"["+r.join(",")+"]":"");}).join(", ");
    }else{ /* odcs */
      native=table+": "+cols.map(function(c){var r=[];
        if(c.pk)r.push("pk");else{if(c.notNull)r.push("not null");if(c.unique)r.push("unique");}
        if(/(email|phone|ssn|aadhaar|passport)/i.test(c.name))r.push("pii");
        return c.name+" "+c.type+(r.length?" "+r.join(" "):"");}).join(", ");
    }
    return {native:native,table:table,
      note:"# Detected: "+kind+" ("+cols.length+" columns"+(rows&&rows.length?", "+rows.length+" sample rows":"")+") — only declared pk/unique/not-null/CHECK/FK constraints carried over"+(rows&&rows.length?"; sample-unique id columns marked unique, NOT assumed primary key":"")+(table==="dataset"||table==="my_table"?"; table name unknown, rename '"+table+"'":"")+(extra?"; "+extra:"")+". Verify before relying on these checks."};
  }
  function splitTop(str){var out=[],depth=0,cur="",q=null;
    for(var i=0;i<str.length;i++){var ch=str[i];
      if(q){cur+=ch;if(ch===q)q=null;continue;}
      if(ch==="'"||ch==='"'){q=ch;cur+=ch;continue;}
      if(ch==="(")depth++;if(ch===")")depth--;
      if(ch===","&&depth===0){out.push(cur);cur="";}else cur+=ch;}
    if(cur.trim())out.push(cur);return out.map(function(x){return x.trim();}).filter(Boolean);}
  /* CREATE TABLE DDL (odcs already native) */
  var ddl=t.match(/create\s+table\s+(?:if\s+not\s+exists\s+)?"?([a-z_][\w.]*)"?\s*\(([\s\S]*)\)\s*;?\s*$/i);
  if(ddl&&TARGET!=="odcs"){
    var table=ddl[1],cols=[],byName={};
    splitTop(ddl[2]).forEach(function(part){
      var m;
      if((m=part.match(/^(?:constraint\s+\w+\s+)?primary\s+key\s*\(([^)]+)\)/i))){
        m[1].split(",").forEach(function(n){n=n.trim().replace(/"/g,"");if(byName[n.toLowerCase()]){byName[n.toLowerCase()].pk=true;byName[n.toLowerCase()].notNull=true;}});return;}
      if((m=part.match(/^(?:constraint\s+\w+\s+)?foreign\s+key\s*\((\w+)\)\s*references\s+([a-z_][\w.]*)\s*\(\s*(\w+)\s*\)/i))){
        if(byName[m[1].toLowerCase()])byName[m[1].toLowerCase()].ref=m[2]+"."+m[3];return;}
      if((m=part.match(/^(?:constraint\s+\w+\s+)?unique\s*\(([^)]+)\)/i))){
        m[1].split(",").forEach(function(n){n=n.trim();if(byName[n.toLowerCase()])byName[n.toLowerCase()].unique=true;});return;}
      if(/^(constraint|check|key|index)\b/i.test(part))return;
      m=part.match(/^"?([a-z_]\w*)"?\s+([a-z][\w]*(?:\s*\([^)]*\))?)([\s\S]*)$/i);
      if(!m)return;
      var c={name:m[1],type:m[2].toLowerCase().replace(/\s+/g,""),rest:m[3]||""};
      if(/\bprimary\s+key\b/i.test(c.rest)){c.pk=true;c.notNull=true;}
      if(/\bnot\s+null\b/i.test(c.rest))c.notNull=true;
      if(/\bunique\b/i.test(c.rest))c.unique=true;
      var rm=c.rest.match(/\breferences\s+([a-z_][\w.]*)\s*\(\s*(\w+)\s*\)/i);if(rm)c.ref=rm[1]+"."+rm[2];
      var cm=c.rest.match(/check\s*\(\s*\w+\s+between\s+(-?[\d.]+)\s+and\s+(-?[\d.]+)\s*\)/i);
      if(cm)c.range=[cm[1],cm[2]];
      var im=c.rest.match(/check\s*\(\s*\w+\s+in\s*\(([^)]+)\)\s*\)/i);
      if(im)c.values=splitTop(im[1]).map(function(v){return v.replace(/^'|'$/g,"").replace(/''/g,"'");});
      cols.push(c);byName[c.name.toLowerCase()]=c;
    });
    if(cols.length)return build(table,cols,[],"CREATE TABLE DDL");
    throw new Error("Detected CREATE TABLE but no columns parsed — check the DDL, or use the native syntax in the hint above.");
  }
  /* dbt schema.yml */
  if(/^(version\s*:|models\s*:|sources\s*:)/m.test(t)&&/columns\s*:/.test(t)){
    var lines=t.split(/\r?\n/),stable=null,scols=[],cur=null,others=[],inCols=false;
    lines.forEach(function(line){var m;
      if(/^\s*columns:\s*$/.test(line)){inCols=true;return;}
      if((m=line.match(/^(\s*)-\s*name:\s*([\w]+)\s*$/))){
        if(inCols&&m[1].length>=4&&stable&&!others.length){cur={name:m[2]};scols.push(cur);}
        else if(!stable){stable=m[2];inCols=false;}
        else if(m[1].length<4){others.push(m[2]);cur=null;inCols=false;}
        return;}
      if(!cur)return;
      if((m=line.match(/^\s*data_type:\s*([\w() ,]+)\s*$/i)))cur.type=m[1].trim();
      if(/^\s*(data_)?tests\s*:/.test(line)||/^\s*-\s/.test(line)){
        if(/\bunique\b/.test(line))cur.unique=true;
        if(/\bnot_null\b/.test(line))cur.notNull=true;
        var vm=line.match(/accepted_values[^[]*\[([^\]]+)\]/)||line.match(/values\s*:\s*\[([^\]]+)\]/);
        if(vm)cur.values=vm[1].split(",").map(function(v){return v.trim().replace(/^['"]|['"]$/g,"");}).filter(Boolean);
        var rel=line.match(/relationships[\s\S]*?to:\s*ref\(['"]([\w]+)['"]\)[\s\S]*?field:\s*(\w+)/);
        if(rel)cur.ref=rel[1]+"."+rel[2];
      }
    });
    if(stable&&scols.length)return build(stable,scols,[],"dbt schema.yml"+(others.length?" (first model; also present: "+others.join(", ")+")":""));
    throw new Error("Detected dbt schema.yml but no model with columns found — expected models: - name: orders / columns: - name: order_id.");
  }
  /* JSON sample */
  if(/^[\[{]/.test(t)){
    var data=null;try{data=JSON.parse(t);}catch(e){
      var nd=t.split(/\r?\n/).filter(function(l){return l.trim();});
      try{data=nd.map(function(l){return JSON.parse(l);});}catch(e2){}}
    if(data!=null){
      var rows=Array.isArray(data)?data:[data];
      if(rows.length&&rows.every(function(r){return r&&typeof r==="object"&&!Array.isArray(r);})){
        var names=[],seen={};
        rows.forEach(function(r){Object.keys(r).forEach(function(k){if(!seen[k]&&/^[A-Za-z_]\w*$/.test(k)){seen[k]=1;names.push(k);}});});
        if(names.length)return build("dataset",names.map(function(n){return{name:n};}),
          rows.map(function(r){return names.map(function(n){return r[n];});}),"JSON sample");
      }
      throw new Error("Detected JSON but not an object/array of objects with identifier keys.");
    }
  }
  /* CSV sample */
  var csvLines=t.split(/\r?\n/).filter(function(l){return l.trim();});
  if(csvLines.length>=2&&csvLines[0].indexOf(",")>=0&&!/:/.test(csvLines[0])){
    function splitCsv(line){var out=[],cur="",q=false;
      for(var i=0;i<line.length;i++){var ch=line[i];
        if(q){if(ch==='"'){if(line[i+1]==='"'){cur+='"';i++;}else q=false;}else cur+=ch;}
        else if(ch==='"')q=true;else if(ch===","){out.push(cur.trim());cur="";}else cur+=ch;}
      out.push(cur.trim());return out;}
    var header=splitCsv(csvLines[0]);
    if(header.length>=2&&header.every(function(h){return /^[A-Za-z_][\w ]*$/.test(h);})){
      var crows=csvLines.slice(1).map(splitCsv);
      if(crows.every(function(r){return r.length===header.length;}))
        return build("dataset",header.map(function(h){return{name:h.replace(/\s+/g,"_")};}),crows,"CSV sample");
    }
  }
  /* comma column list (dq-sql only): order_id, email, total */
  if(TARGET==="sql"&&csvLines.length===1&&t.indexOf(",")>=0&&t.split(",").every(function(x){return /^[A-Za-z_]\w*$/.test(x.trim());})){
    return build("my_table",t.split(",").map(function(x){return{name:x.trim()};}),[],"comma-separated column list","table name from the Table field above");
  }
  /* English rules, one per line (dq-rule-gen only) */
  if(TARGET==="rule"&&/\b(must be|should be)\b/i.test(t)){
    var etable="my_table",ecols=[],ok=true;
    t.split(/\r?\n/).map(function(l){return l.trim();}).filter(Boolean).forEach(function(line){
      var tm=line.match(/^table\s+([a-z_][\w.]*)\s*:?$/i);if(tm){etable=tm[1];return;}
      var m=line.match(/^([a-z_]\w*)\s+(?:must be|should be|is)\s+(.+)$/i);
      if(!m){ok=false;return;}
      var c={name:m[1]},rest=m[2].toLowerCase();
      if(/\bunique\b/.test(rest))c.unique=true;
      if(/\bnot null\b/.test(rest))c.notNull=true;
      var bm=rest.match(/between\s+(-?[\d.]+)\s+and\s+(-?[\d.]+)/);if(bm)c.range=[bm[1],bm[2]];
      var vm=m[2].match(/(?:one of|in)\s*\(?\s*([a-z0-9_ ,|']+)\)?\s*$/i);
      if(vm&&!bm)c.values=vm[1].split(/[,|]/).map(function(v){return v.trim().replace(/^'|'$/g,"");}).filter(Boolean);
      if(!c.unique&&!c.notNull&&!c.range&&!c.values)ok=false;
      ecols.push(c);
    });
    if(ok&&ecols.length)return build(etable,ecols,[],"English rules (one per line)");
  }
  return null;
}
__lazyFill("ge-generator",{id:"ge-generator",cat:"Data Engineering",name:"Great Expectations Snippet Generator",desc:"Generate Great Expectations Python expectations for a table — row count, nulls, uniqueness, value ranges.",
 sample:"orders[rowcount=1..1000000]: order_id[unique,notnull], total[range=0..100000,notnull], status[values=paid|pending|refunded], placed_on[notnull]",
 extras:'<div class="row"><div><label class="f" for="geDialect">Custom-SQL dialect (referential/freshness)</label><select id="geDialect"><option value="snowflake" selected>Snowflake</option><option value="postgres">Postgres</option><option value="bigquery">BigQuery</option><option value="sqlserver">SQL Server</option><option value="duckdb">DuckDB</option></select></div></div><p class="hint">Syntax: <code>table[rowcount=1..1000000]: col[tag,tag], col2[tag]</code>. Shared tags: <code>unique</code> <code>notnull</code> <code>nullable</code> <code>range=0..100</code> <code>values=a|b|c</code> <code>regex=pattern</code> (last tag) <code>references=other_table.column</code> <code>fresh&lt;=26h</code> <code>gte=other_col</code> <code>lte=other_col</code> <code>eq=other_col</code> <code>unique_with=other_col</code> <code>severity=warn|fail</code> <code>threshold=N</code>. GX has no native cross-table or relative-time expectation, so referential/freshness are emitted as CUSTOM_SQL_CHECKS with severity/threshold meta. Consistency targets must be declared as columns too.</p>',
 run:function(inp){
  function elVal(id){try{var e=(typeof $==="function")?$(id):null;return e?String(e.value==null?"":e.value).trim():"";}catch(err){return "";}}
  var dialect=(elVal("geDialect")||"snowflake").toLowerCase();
  if(["snowflake","postgres","bigquery","sqlserver","duckdb"].indexOf(dialect)<0)throw new Error("Unknown dialect '"+dialect+"' — pick snowflake, postgres, bigquery, sqlserver or duckdb.");
  /* Input:  table[rowcount=min..max]: col[tag,tag], col2[range=0..100], ...
     A plain untagged column gets only an existence check — uniqueness and
     not-null are never assumed from column position or name. */
  var text=String(inp==null?"":inp).trim();  var __flex=__flexGe(inp);if(__flex)text=__flex.native;
  if(!text)throw new Error("Use: table: col[unique,notnull], total[range=0..100000], status[values=paid|pending]");
  var colon=text.indexOf(":");
  if(colon<0)throw new Error("Use: table: col1[unique,notnull], col2[range=0..100] — the table name goes before the first ':'.");
  var head=text.slice(0,colon).trim(), body=text.slice(colon+1).trim();
  var rowMin=1,rowMax=null;
  var hm=head.match(/^([A-Za-z_][\w]*(?:\.[A-Za-z_][\w]*){0,2})(?:\[rowcount=(\d+)(?:\.\.(\d+))?\])?$/i);
  if(!hm)throw new Error("Table part '"+head+"' must be a plain identifier, optionally with [rowcount=1..1000000].");
  var table=hm[1];
  if(hm[2]!=null){rowMin=parseInt(hm[2],10);rowMax=hm[3]!=null?parseInt(hm[3],10):null;
    if(rowMax!=null&&rowMax<rowMin)throw new Error("rowcount="+rowMin+".."+rowMax+" is inverted (min > max).");}
  if(!body)throw new Error("List at least one column after the colon, e.g. orders: order_id[unique,notnull].");
  /* split columns on commas that are not inside [...] */
  var parts=[],depth=0,cur="";
  for(var i=0;i<body.length;i++){
    var ch=body[i];
    if(ch==="[")depth++;
    if(ch==="]"){depth--;if(depth<0)throw new Error("Unbalanced ']' in the column list.");}
    if(ch===","&&depth===0){parts.push(cur);cur="";}else cur+=ch;
  }
  if(depth!==0)throw new Error("Unbalanced '[' in the column list — close every tag bracket.");
  if(cur.trim())parts.push(cur);
  function pyQ(v){return JSON.stringify(String(v));}
  var NUM="-?(?:0|[1-9]\\d*)(?:\\.\\d+)?";
  var seen={},cols=[];
  parts.forEach(function(part){
    var m=part.trim().match(/^([A-Za-z_][\w]*)\s*(?:\[([\s\S]*)\])?$/);
    if(!m)throw new Error("Column '"+part.trim()+"' is not a plain identifier with optional [tags].");
    var name=m[1],key=name.toLowerCase();
    if(seen[key])throw new Error("Column '"+name+"' is listed twice (case-insensitive) — keep one entry per column.");
    seen[key]=1;
    var col={name:name,tags:{},range:null,values:null,regex:null,severity:"fail",threshold:0,seenKind:{}};
    function mark(kind,tok){if(col.seenKind[kind])throw new Error("Column '"+name+"': duplicate '"+kind+"' tag ('"+tok+"') — keep one so the suite cannot contradict itself.");col.seenKind[kind]=1;}
    if(m[2]!=null&&m[2].trim()!==""){
      /* regex= swallows the rest of the bracket (commas are data there) */
      var rest=m[2];
      var rm=rest.match(/(?:^|,)\s*regex\s*=\s*([\s\S]+)$/i);
      if(rm){mark("regex","regex=");col.regex=rm[1].trim();rest=rest.slice(0,rm.index);}
      rest.split(",").map(function(x){return x.trim();}).filter(Boolean).forEach(function(tag){
        var low=tag.toLowerCase(),g;
        if((g=low.match(new RegExp("^range\\s*=\\s*("+NUM+")\\s*\\.\\.\\s*("+NUM+")$")))){
          mark("range",tag);
          if(parseFloat(g[1])>parseFloat(g[2]))throw new Error("Column '"+name+"': range "+g[1]+".."+g[2]+" is inverted (min > max).");
          col.range=[g[1],g[2]];return;
        }
        if((g=tag.match(/^values\s*=\s*(.+)$/i))){
          mark("values",tag);
          col.values=g[1].split("|").map(function(v){return v.trim();});
          if(col.values.some(function(v){return v==="";}))throw new Error("Column '"+name+"': values= has an empty entry — separate accepted values with '|'.");
          var vs={};col.values.forEach(function(v){if(vs[v])throw new Error("Column '"+name+"': values= lists '"+v+"' twice — remove the duplicate.");vs[v]=1;});
          return;
        }
        if((g=tag.match(/^references\s*=\s*([A-Za-z_][\w]*(?:\.[A-Za-z_][\w]*){1,2})$/i))){
          mark("references",tag);col.references=g[1];
          var rp=g[1].split(".");col.refTable=rp.slice(0,-1).join(".");col.refCol=rp[rp.length-1];return;
        }
        if((g=low.match(/^(?:fresh(?:ness)?\s*(?:<=\s*|=)?\s*)(\d+(?:\.\d+)?)\s*(h|d)$/))){
          mark("fresh",tag);
          col.freshH=parseFloat(g[1])*(g[2]==="d"?24:1);
          if(!(col.freshH>0))throw new Error("Column '"+name+"': freshness must be above zero — 'fresh<=0h' would fail forever.");
          return;
        }
        if((g=low.match(/^severity\s*=\s*(warn|fail)$/))){mark("severity",tag);col.severity=g[1];return;}
        if((g=low.match(/^threshold\s*=\s*(\d+)$/))){mark("threshold",tag);col.threshold=parseInt(g[1],10);return;}
        if((g=tag.match(/^(gte|lte|eq|unique_with)\s*=\s*([A-Za-z_][\w]*)$/i))){
          var kind=g[1].toLowerCase();mark(kind,tag);
          if(g[2].toLowerCase()===key)throw new Error("Column '"+name+"': "+kind+"="+g[2]+" compares the column to itself — name a different column.");
          col[kind==="unique_with"?"uniqueWith":kind]=g[2];return;
        }
        var alias={"unique":"unique","notnull":"notnull","not-null":"notnull","not_null":"notnull","nullable":"nullable"}[low];
        if(!alias)
          throw new Error("Column '"+name+"': unknown tag '"+tag+"' — tags: unique, notnull, nullable, range=0..100, values=a|b, regex=pattern, references=other.id, fresh<=26h, gte=other_col, lte=other_col, eq=other_col, unique_with=other_col, severity=warn|fail, threshold=N.");
        mark(alias,tag);col.tags[alias]=1;
      });
      if(col.regex!=null){
        if(!col.regex)throw new Error("Column '"+name+"': regex= is empty.");
        try{new RegExp(col.regex);}catch(e){throw new Error("Column '"+name+"': regex '"+col.regex+"' does not compile — "+e.message);}
      }
      if(col.tags.nullable&&col.tags.notnull)
        throw new Error("Column '"+name+"': nullable and notnull contradict each other — pick one.");
      if(col.tags.unique&&col.uniqueWith)
        throw new Error("Column '"+name+"': unique alone is stricter than unique_with="+col.uniqueWith+" — drop one.");
      if(col.eq&&((col.gte&&col.gte.toLowerCase()===col.eq.toLowerCase())||(col.lte&&col.lte.toLowerCase()===col.eq.toLowerCase())))
        throw new Error("Column '"+name+"': eq="+col.eq+" already implies the gte/lte tag on the same column — drop the redundant one.");
      var checks=(col.tags.unique?1:0)+(col.tags.notnull?1:0)+(col.range?1:0)+(col.values?1:0)+(col.regex?1:0)+
        (col.references?1:0)+(col.freshH!=null?1:0)+(col.gte?1:0)+(col.lte?1:0)+(col.eq?1:0)+(col.uniqueWith?1:0);
      if(!checks&&!col.tags.nullable)
        throw new Error("Column '"+name+"' declares no check (severity/threshold alone check nothing) — add a tag, or [nullable] to document it as intentionally unchecked.");
    }
    cols.push(col);
  });
  if(!cols.length)throw new Error("List at least one column after the colon.");
  var pairSeen={};
  cols.forEach(function(c){
    ["gte","lte","eq","uniqueWith"].forEach(function(k){
      if(c[k]&&!seen[c[k].toLowerCase()])
        throw new Error("Column '"+c.name+"': "+k+"="+c[k]+" names a column that is not declared — add '"+c[k]+"[nullable]' (or fix the typo).");
    });
    if(c.uniqueWith){
      var pk=[c.name.toLowerCase(),c.uniqueWith.toLowerCase()].sort().join("+");
      if(pairSeen[pk])throw new Error("Composite uniqueness on ("+c.name+", "+c.uniqueWith+") is declared twice — keep it on one column only.");
      pairSeen[pk]=1;
    }
  });
  function cutoff(hours){
    var mins=Math.round(hours*60),wholeH=mins%60===0;
    if(dialect==="postgres"||dialect==="duckdb")return "now() - interval '"+(wholeH?(mins/60)+" hours":mins+" minutes")+"'";
    if(dialect==="bigquery")return wholeH?"TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL "+(mins/60)+" HOUR)":"TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL "+mins+" MINUTE)";
    var fn=dialect==="sqlserver"?"SYSDATETIME()":"CURRENT_TIMESTAMP()";
    return wholeH?"DATEADD(hour, -"+(mins/60)+", "+fn+")":"DATEADD(minute, -"+mins+", "+fn+")";
  }
  function meta(c,dim){return (c.severity==="warn"||c.threshold>0)?", meta={\"severity\": "+pyQ(c.severity)+", \"threshold\": "+c.threshold+", \"dimension\": "+pyQ(dim)+"}":"";}
  var suite=table.split(".").pop().toLowerCase()+"_suite";
  var lines=["import great_expectations as gx","",
    "# Expectations for table: "+table+" (custom-SQL dialect: "+dialect+")",
    "expectation_suite_name = "+pyQ(suite),
    "validator = batch.get_validator()  # your batch / datasource here",
    "validator.expect_table_row_count_to_be_between(min_value="+rowMin+(rowMax!=null?", max_value="+rowMax:"")+")",
    "validator.expect_table_columns_to_match_ordered_list(["+cols.map(function(c){return pyQ(c.name);}).join(", ")+"])"];
  var untagged=[],customSql=[],checkMeta=[];
  cols.forEach(function(c){
    var q=pyQ(c.name),any=false;
    function note(check,dim){checkMeta.push("    "+pyQ(check)+": {\"dimension\": "+pyQ(dim)+", \"severity\": "+pyQ(c.severity)+", \"threshold\": "+c.threshold+"},");}
    if(c.tags.notnull){lines.push("validator.expect_column_values_to_not_be_null("+q+meta(c,"completeness")+")");note("not_null_"+c.name.toLowerCase(),"completeness");any=true;}
    if(c.tags.unique){lines.push("validator.expect_column_values_to_be_unique("+q+meta(c,"uniqueness")+")");note("unique_"+c.name.toLowerCase(),"uniqueness");any=true;}
    if(c.uniqueWith){lines.push("validator.expect_compound_columns_to_be_unique(["+q+", "+pyQ(c.uniqueWith)+"]"+meta(c,"uniqueness")+")");note("unique_"+c.name.toLowerCase()+"_"+c.uniqueWith.toLowerCase(),"uniqueness");any=true;}
    if(c.range){lines.push("validator.expect_column_values_to_be_between("+q+", min_value="+c.range[0]+", max_value="+c.range[1]+meta(c,"validity")+")");note("range_"+c.name.toLowerCase(),"validity");any=true;}
    if(c.values){lines.push("validator.expect_column_values_to_be_in_set("+q+", ["+c.values.map(pyQ).join(", ")+"]"+meta(c,"validity")+")");note("accepted_values_"+c.name.toLowerCase(),"validity");any=true;}
    if(c.regex){lines.push("validator.expect_column_values_to_match_regex("+q+", "+pyQ(c.regex)+meta(c,"validity")+")");note("regex_"+c.name.toLowerCase(),"validity");any=true;}
    if(c.gte){lines.push("validator.expect_column_pair_values_a_to_be_greater_than_b("+q+", "+pyQ(c.gte)+", or_equal=True"+meta(c,"consistency")+")");note("consistency_"+c.name.toLowerCase()+"_gte_"+c.gte.toLowerCase(),"consistency");any=true;}
    if(c.lte){lines.push("validator.expect_column_pair_values_a_to_be_greater_than_b("+pyQ(c.lte)+", "+q+", or_equal=True"+meta(c,"consistency")+")");note("consistency_"+c.name.toLowerCase()+"_lte_"+c.lte.toLowerCase(),"consistency");any=true;}
    if(c.eq){lines.push("validator.expect_column_pair_values_to_be_equal("+q+", "+pyQ(c.eq)+meta(c,"consistency")+")");note("consistency_"+c.name.toLowerCase()+"_eq_"+c.eq.toLowerCase(),"consistency");any=true;}
    if(c.references){
      customSql.push({name:"referential_"+c.name.toLowerCase(),dim:"referential",c:c,
        sql:"SELECT COUNT(*) FROM "+table+" t LEFT JOIN "+c.refTable+" r ON t."+c.name+" = r."+c.refCol+" WHERE t."+c.name+" IS NOT NULL AND r."+c.refCol+" IS NULL"});
      note("referential_"+c.name.toLowerCase(),"referential");any=true;
    }
    if(c.freshH!=null){
      customSql.push({name:"freshness_"+c.name.toLowerCase(),dim:"timeliness",c:c,
        sql:"SELECT CASE WHEN MAX("+c.name+") IS NULL OR MAX("+c.name+") < "+cutoff(c.freshH)+" THEN 1 ELSE 0 END FROM "+table});
      note("freshness_"+c.name.toLowerCase(),"timeliness");any=true;
    }
    if(!any&&!c.tags.nullable)untagged.push(c.name);
  });
  if(untagged.length)lines.push("# Untagged (existence only — add [unique], [notnull], [range=..], [values=..] to check values): "+untagged.join(", "));
  if(checkMeta.length){
    lines.push("","# Severity/threshold for every check (also in meta= where severity=warn or threshold>0).",
      "# threshold = failures tolerated: 1..threshold reports WARN, above it FAIL unless severity is warn.",
      "CHECK_META = {");
    checkMeta.forEach(function(l){lines.push(l);});
    lines.push("}");
  }
  if(customSql.length){
    lines.push("","# GX has no native cross-table / relative-time expectation: run these as custom SQL",
      "# (SQL datasource: ExpectQueryResultsToMatchComparison, or your scheduler's query check).",
      "# Each returns a violation count; compare against threshold, severity decides WARN vs FAIL.",
      "CUSTOM_SQL_CHECKS = [");
    customSql.forEach(function(x){
      lines.push("    {\"name\": "+pyQ(x.name)+", \"dimension\": "+pyQ(x.dim)+", \"severity\": "+pyQ(x.c.severity)+", \"threshold\": "+x.c.threshold+",",
        "     \"sql\": "+pyQ(x.sql)+"},");
    });
    lines.push("]");
  }
  lines.push("validator.save_expectation_suite(discard_failed_expectations=False)");
  return (__flex?__flex.note+"\n":"")+lines.join("\n");
 }});
