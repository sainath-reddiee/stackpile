/* Stackpile tool: dq-rule-gen (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";

/* Input flexibility: DDL / dbt schema.yml / JSON / CSV sample -> native DSL.
   Native input returns null (unchanged). Detected note names assumptions. */
function __flexDqRule(inp){
  var s=String(inp==null?"":inp),t=s.trim();if(!t)return null;
  var TARGET="rule";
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
__lazyFill("dq-rule-gen",{id:"dq-rule-gen",cat:"Data Engineering",name:"Data Quality Rule Generator (SodaCL · GX · dbt · SQL)",desc:"Declare rules per column once — unique, not_null, range, accepted values, freshness — and get all four artefacts: SodaCL checks, a Great Expectations validator snippet, dbt schema.yml tests, and plain SQL violation queries. Generation only: running the checks still needs your warehouse connection.",
 sample:"orders | order_id: unique, not_null | total: not_null, range 0..1000000 | status: not_null, values[placed,paid,shipped] | placed_on: not_null, freshness 26h",
 extras:'<div class="row"><div><label class="f" for="dqRuleDialect">SQL artefact dialect</label><select id="dqRuleDialect"><option value="snowflake" selected>Snowflake</option><option value="postgres">Postgres</option><option value="bigquery">BigQuery</option><option value="sqlserver">SQL Server</option><option value="duckdb">DuckDB</option></select></div></div><p class="hint">Syntax: <code>table[rowcount=1..1000000] | col: tag, tag | col2: tag</code>. Shared tags: <code>unique</code> <code>notnull</code>/<code>not_null</code> <code>nullable</code> <code>range=0..100</code> (or <code>range 0..100</code>) <code>values[a|b|c]</code> <code>regex=pattern</code> (last tag on the column) <code>references=other_table.column</code> <code>fresh&lt;=26h</code> (or <code>freshness 26h</code>) <code>gte=other_col</code> <code>lte=other_col</code> <code>eq=other_col</code> <code>unique_with=other_col</code> <code>severity=warn|fail</code> <code>threshold=N</code> (failures tolerated before FAIL; 1..N reports WARN). Consistency targets must be declared as columns too. Nulls are completeness: range/values/regex/references checks skip nulls, so pair them with <code>notnull</code> when nulls must fail.</p>',
 run:function(inp){
   function elVal(id){try{var e=(typeof $==="function")?$(id):null;return e?String(e.value==null?"":e.value).trim():"";}catch(err){return "";}}
   var dialect=(elVal("dqRuleDialect")||"snowflake").toLowerCase();
   if(["snowflake","postgres","bigquery","sqlserver","duckdb"].indexOf(dialect)<0)throw new Error("Unknown dialect '"+dialect+"' — pick snowflake, postgres, bigquery, sqlserver or duckdb.");
   var text=String(inp==null?"":inp).trim();   var __flex=__flexDqRule(inp);if(__flex)text=__flex.native;
   if(!text)throw new Error("Use: table | col: unique, notnull | col: range=0..100, values[a|b], fresh<=26h, references=other.id, severity=warn");
   /* Split on '|' only where a new 'column:' segment starts, so regex= and
      values[a|b] may contain literal pipes. */
   var segs=text.split(/\s*\|\s*(?=[A-Za-z_][\w]*\s*:)/).map(function(x){return x.trim();}).filter(Boolean);
   if(segs.length<2)throw new Error("Use: table | col: rule, rule | col: rule — rules: unique, notnull, range=0..100, values[a|b], regex=pattern, references=other.id, fresh<=26h, gte=other_col, severity=warn, threshold=N");
   var hm=segs[0].match(/^([A-Za-z_][\w]*(?:\.[A-Za-z_][\w]*){0,2})(?:\[rowcount=(\d+)(?:\.\.(\d+))?\])?$/i);
   if(!hm)throw new Error("Table part '"+segs[0]+"' is not a plain identifier (letters, digits, underscore, dots for schema, optional [rowcount=1..1000000]) — quote it in your warehouse tooling instead of generating broken SQL here.");
   var table=hm[1],model=table.split(".").pop();
   var rowMin=hm[2]!=null?parseInt(hm[2],10):1,rowMax=hm[3]!=null?parseInt(hm[3],10):null;
   if(rowMax!=null&&rowMax<rowMin)throw new Error("rowcount="+rowMin+".."+rowMax+" is inverted (min > max).");
   var NUM="-?(?:0|[1-9]\\d*)(?:\\.\\d+)?";
   function splitRules(s){var out=[],cur="",depth=0;for(var i=0;i<s.length;i++){var ch=s[i];if(ch==="[")depth++;if(ch==="]"){depth--;if(depth<0)throw new Error("Unbalanced ']' in rule list '"+s+"'.");}if(ch===","&&depth===0){out.push(cur);cur="";}else cur+=ch;}if(depth!==0)throw new Error("Unbalanced '[' in rule list '"+s+"' — close values[...].");if(cur.trim())out.push(cur);return out.map(function(x){return x.trim();}).filter(Boolean);}
   var cols=[],seenCol={};
   segs.slice(1).forEach(function(seg){
     var m=seg.match(/^([A-Za-z_][\w]*)\s*:\s*(.+)$/);
     if(!m)throw new Error("Each column segment needs 'column: rule, rule' — got '"+seg+"'");
     var name=m[1],key=name.toLowerCase();
     if(seenCol[key])throw new Error("Column '"+name+"' is listed twice (case-insensitive) — merge its rules into one segment so the four artefacts cannot disagree.");
     seenCol[key]=1;
     var c={name:name,severity:"fail",threshold:0,seen:{}};
     function mark(kind,tok){if(c.seen[kind])throw new Error("Column "+name+" has two '"+kind+"' rules ('"+tok+"') — keep one, so the four artefacts cannot disagree.");c.seen[kind]=1;}
     var rest=m[2],regex=null;
     var rm=rest.match(/(?:^|,)\s*regex\s*=\s*([\s\S]+)$/i);
     if(rm){regex=rm[1].trim();rest=rest.slice(0,rm.index);}
     splitRules(rest).forEach(function(tok){
       var low=tok.toLowerCase(),g;
       if(low==="unique"){mark("unique",tok);c.unique=true;}
       else if(low==="notnull"||low==="not_null"||low==="not-null"||low==="not null"){mark("notnull",tok);c.notnull=true;}
       else if(low==="nullable"){mark("nullable",tok);c.nullable=true;}
       else if((g=low.match(new RegExp("^range(?:\\s+|=\\s*)("+NUM+")\\.\\.("+NUM+")$")))){
         mark("range",tok);
         if(parseFloat(g[1])>parseFloat(g[2]))throw new Error("Column "+name+": range "+g[1]+".."+g[2]+" is inverted (min > max) — swap the bounds.");
         c.range=[g[1],g[2]];
       }
       else if(/^values\[/.test(low)){
         mark("values",tok);
         var vm=tok.match(/^values\[([\s\S]*)\]$/i);
         if(!vm)throw new Error("Column "+name+": values must look like values[a|b|c] — got '"+tok+"'");
         var vv=vm[1].split(/[|,]/).map(function(v){return v.trim();});
         if(vv.some(function(v){return v==="";}))throw new Error("Column "+name+": values[...] has an empty entry — list every accepted value, e.g. values[placed|paid].");
         var vs={};vv.forEach(function(v){if(vs[v])throw new Error("Column "+name+": values[...] lists '"+v+"' twice — remove the duplicate.");vs[v]=1;});
         c.values=vv;
       }
       else if((g=tok.match(/^references\s*=\s*([A-Za-z_][\w]*(?:\.[A-Za-z_][\w]*){1,2})$/i))){
         mark("references",tok);c.references=g[1];
         var rp=g[1].split(".");c.refTable=rp.slice(0,-1).join(".");c.refCol=rp[rp.length-1];
       }
       else if((g=low.match(/^(?:fresh(?:ness)?\s*(?:<=\s*|=)?\s*|freshness\s+)(\d+(?:\.\d+)?)\s*(h|d)$/))){
         mark("fresh",tok);
         var fh=parseFloat(g[1])*(g[2]==="d"?24:1);
         if(!(fh>0))throw new Error("Column "+name+": freshness must be above zero — 'fresh<=0h' would fail every check forever.");
         c.freshH=fh;
       }
       else if((g=low.match(/^severity\s*=\s*(warn|fail)$/))){mark("severity",tok);c.severity=g[1];}
       else if((g=low.match(/^threshold\s*=\s*(\d+)$/))){mark("threshold",tok);c.threshold=parseInt(g[1],10);}
       else if((g=tok.match(/^(gte|lte|eq|unique_with)\s*=\s*([A-Za-z_][\w]*)$/i))){
         var kind=g[1].toLowerCase();mark(kind,tok);
         if(g[2].toLowerCase()===key)throw new Error("Column "+name+": "+kind+"="+g[2]+" compares the column to itself — name a different column.");
         c[kind==="unique_with"?"uniqueWith":kind]=g[2];
       }
       else throw new Error("Column "+name+": unknown rule '"+tok+"' — rules: unique, notnull, nullable, range=0..100, values[a|b], regex=pattern (last), references=other.id, fresh<=26h, gte=other_col, lte=other_col, eq=other_col, unique_with=other_col, severity=warn|fail, threshold=N");
     });
     if(regex!=null){
       mark("regex","regex="+regex);
       if(!regex)throw new Error("Column "+name+": regex= is empty.");
       try{new RegExp(regex);}catch(e){throw new Error("Column "+name+": regex '"+regex+"' does not compile — "+e.message);}
       c.regex=regex;
     }
     if(c.nullable&&c.notnull)throw new Error("Column "+name+": nullable and notnull contradict each other — pick one.");
     if(c.eq&&((c.gte&&c.gte.toLowerCase()===c.eq.toLowerCase())||(c.lte&&c.lte.toLowerCase()===c.eq.toLowerCase())))
       throw new Error("Column "+name+": eq="+c.eq+" already implies the gte/lte rule on the same column — drop the redundant one.");
     if(c.unique&&c.uniqueWith)throw new Error("Column "+name+": unique alone is stricter than unique_with="+c.uniqueWith+" — drop one so the artefacts cannot disagree.");
     var checks=["unique","notnull","range","values","regex","references","freshH","gte","lte","eq","uniqueWith"].filter(function(k){return c[k];}).length;
     if(!checks&&!c.nullable)throw new Error("Column "+name+" declares no check (severity/threshold alone check nothing) — add a rule, or 'nullable' to document it as intentionally unchecked.");
     cols.push(c);
   });
   var pairSeen={};
   cols.forEach(function(c){
     ["gte","lte","eq","uniqueWith"].forEach(function(k){
       if(c[k]&&!seenCol[c[k].toLowerCase()])
         throw new Error("Column "+c.name+": "+k+"="+c[k]+" names a column that is not declared — add a '"+c[k]+": nullable' segment (or fix the typo) so every artefact knows the column exists.");
     });
     if(c.uniqueWith){
       var pk=[c.name.toLowerCase(),c.uniqueWith.toLowerCase()].sort().join("+");
       if(pairSeen[pk])throw new Error("Composite uniqueness on ("+c.name+", "+c.uniqueWith+") is declared twice — keep it on one column only.");
       pairSeen[pk]=1;
     }
   });
   function sqlQ(v){return "'"+String(v).replace(/'/g,"''")+"'";}
   function yamlQ(v){return "'"+String(v).replace(/'/g,"''")+"'";}
   function pyQ(v){return JSON.stringify(String(v));}
   function castStr(col){return "CAST("+col+" AS "+(dialect==="bigquery"?"STRING":dialect==="sqlserver"?"VARCHAR(MAX)":"VARCHAR")+")";}
   function cutoff(hours){
     var mins=Math.round(hours*60),wholeH=mins%60===0;
     if(dialect==="postgres"||dialect==="duckdb")return "now() - interval '"+(wholeH?(mins/60)+" hours":mins+" minutes")+"'";
     if(dialect==="bigquery")return wholeH?"TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL "+(mins/60)+" HOUR)":"TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL "+mins+" MINUTE)";
     var fn=dialect==="sqlserver"?"SYSDATETIME()":"CURRENT_TIMESTAMP()";
     return wholeH?"DATEADD(hour, -"+(mins/60)+", "+fn+")":"DATEADD(minute, -"+mins+", "+fn+")";
   }
   function regexBad(col,pat){
     if(dialect==="postgres")return col+" !~ "+sqlQ(pat);
     if(dialect==="duckdb")return "NOT regexp_matches("+castStr(col)+", "+sqlQ(pat)+")";
     if(dialect==="bigquery")return "NOT REGEXP_CONTAINS("+castStr(col)+", "+sqlQ(pat)+")";
     if(dialect==="sqlserver")throw new Error("SQL Server has no native regex, so the SQL artefact cannot check '"+col+"' — pick another dialect for the SQL artefact or drop regex= (Soda/GX/dbt singular tests still can).");
     return "NOT REGEXP_LIKE("+castStr(col)+", "+sqlQ(pat)+")";
   }
   function statusCase(countExpr,c){
     return "CASE WHEN "+countExpr+" = 0 THEN 'PASS'"+(c.threshold>0?" WHEN "+countExpr+" <= "+c.threshold+" THEN 'WARN'":"")+" WHEN '"+c.severity+"' = 'warn' THEN 'WARN' ELSE 'FAIL' END";
   }
   var soda=["checks for "+table+":"],gx=["import great_expectations as gx","","validator = batch.get_validator()  # your batch / datasource here"],
       yml=["version: 2","","models:","  - name: "+model,"    columns:"],sql=["-- Dialect: "+dialect+". Each query returns violations + status; PASS = 0, WARN = within threshold or severity=warn, FAIL = act now."],
       customSql=[],usesDbtUtils=false;
   function sodaCount(metric,c,label,extra){
     soda.push("  - "+metric+":","      name: "+label);
     (extra||[]).forEach(function(l){soda.push("      "+l);});
     soda.push("      "+(c.severity==="warn"?"warn":"fail")+": when > "+c.threshold);
   }
   function meta(c,dim){return (c.severity==="warn"||c.threshold>0)?", meta={\"severity\": "+pyQ(c.severity)+", \"threshold\": "+c.threshold+", \"dimension\": "+pyQ(dim)+"}":"";}
   /* row count (completeness) */
   soda.push("  - row_count:","      name: Table is not empty (at least "+rowMin+" rows)","      fail: when < "+rowMin);
   if(rowMax!=null)soda.push("  - row_count:","      name: Row count stays under "+rowMax,"      fail: when > "+rowMax);
   gx.push("validator.expect_table_row_count_to_be_between(min_value="+rowMin+(rowMax!=null?", max_value="+rowMax:"")+")");
   sql.push("","-- row_count must be "+rowMin+".."+(rowMax==null?"unbounded":rowMax)+" (completeness):",
     "SELECT COUNT(*) AS row_count, CASE WHEN COUNT(*) >= "+rowMin+(rowMax!=null?" AND COUNT(*) <= "+rowMax:"")+" THEN 'PASS' ELSE 'FAIL' END AS status FROM "+table+";");
   cols.forEach(function(c){
     var ytests=[]; /* {name, args:[lines]} */
     function ytest(name,args){ytests.push({name:name,args:args||[]});}
     if(c.unique){
       sodaCount("duplicate_count("+c.name+")",c,c.name+" is unique");
       gx.push("validator.expect_column_values_to_be_unique("+pyQ(c.name)+meta(c,"uniqueness")+")");
       ytest("unique");
       sql.push("","-- "+c.name+" must be unique (uniqueness, severity="+c.severity+", threshold="+c.threshold+") — duplicated keys:",
         "SELECT "+c.name+", COUNT(*) AS copies FROM "+table+" WHERE "+c.name+" IS NOT NULL GROUP BY "+c.name+" HAVING COUNT(*) > 1;");
     }
     if(c.uniqueWith){
       soda.push("  - failed rows:","      name: ("+c.name+", "+c.uniqueWith+") is unique together",
         "      "+(c.severity==="warn"?"warn":"fail")+" query: |",
         "        SELECT "+c.name+", "+c.uniqueWith+", COUNT(*) AS copies FROM "+table+" WHERE "+c.name+" IS NOT NULL AND "+c.uniqueWith+" IS NOT NULL GROUP BY "+c.name+", "+c.uniqueWith+" HAVING COUNT(*) > 1");
       gx.push("validator.expect_compound_columns_to_be_unique(["+pyQ(c.name)+", "+pyQ(c.uniqueWith)+"]"+meta(c,"uniqueness")+")");
       usesDbtUtils=true;
       ytest("dbt_utils.unique_combination_of_columns",["combination_of_columns: ["+c.name+", "+c.uniqueWith+"]"]);
       sql.push("","-- ("+c.name+", "+c.uniqueWith+") must be unique together (uniqueness, severity="+c.severity+"):",
         "SELECT "+c.name+", "+c.uniqueWith+", COUNT(*) AS copies FROM "+table+" WHERE "+c.name+" IS NOT NULL AND "+c.uniqueWith+" IS NOT NULL GROUP BY "+c.name+", "+c.uniqueWith+" HAVING COUNT(*) > 1;");
     }
     if(c.notnull){
       sodaCount("missing_count("+c.name+")",c,"No nulls in "+c.name);
       gx.push("validator.expect_column_values_to_not_be_null("+pyQ(c.name)+meta(c,"completeness")+")");
       ytest("not_null");
       sql.push("","-- "+c.name+" must not be null (completeness, severity="+c.severity+", threshold="+c.threshold+"):",
         "SELECT COUNT(*) AS violations, "+statusCase("COUNT(*)",c)+" AS status FROM "+table+" WHERE "+c.name+" IS NULL;");
     }
     if(c.range){
       sodaCount("invalid_count("+c.name+")",c,c.name+" stays within "+c.range[0]+".."+c.range[1],
         ["valid min: "+c.range[0],"valid max: "+c.range[1]]);
       gx.push("validator.expect_column_values_to_be_between("+pyQ(c.name)+", min_value="+c.range[0]+", max_value="+c.range[1]+meta(c,"validity")+")");
       usesDbtUtils=true;
       ytest("dbt_utils.expression_is_true",["expression: "+yamlQ(c.name+" >= "+c.range[0]+" and "+c.name+" <= "+c.range[1])]);
       sql.push("","-- "+c.name+" must stay within "+c.range[0]+".."+c.range[1]+" (validity; nulls skipped — pair with notnull):",
         "SELECT COUNT(*) AS violations, "+statusCase("COUNT(*)",c)+" AS status FROM "+table+" WHERE "+c.name+" < "+c.range[0]+" OR "+c.name+" > "+c.range[1]+";");
     }
     if(c.values){
       sodaCount("invalid_count("+c.name+")",c,c.name+" holds only known values",
         ["valid values: ["+c.values.map(yamlQ).join(", ")+"]"]);
       gx.push("validator.expect_column_values_to_be_in_set("+pyQ(c.name)+", ["+c.values.map(pyQ).join(", ")+"]"+meta(c,"validity")+")");
       ytest("accepted_values",["values: ["+c.values.map(yamlQ).join(", ")+"]"]);
       sql.push("","-- "+c.name+" must be one of the accepted values (validity; nulls skipped):",
         "SELECT COUNT(*) AS violations, "+statusCase("COUNT(*)",c)+" AS status FROM "+table+" WHERE "+c.name+" IS NOT NULL AND "+castStr(c.name)+" NOT IN ("+c.values.map(sqlQ).join(", ")+");");
     }
     if(c.regex){
       sodaCount("invalid_count("+c.name+")",c,c.name+" matches the expected format",
         ["valid regex: "+yamlQ(c.regex)]);
       gx.push("validator.expect_column_values_to_match_regex("+pyQ(c.name)+", "+pyQ(c.regex)+meta(c,"validity")+")");
       sql.push("","-- "+c.name+" must match /"+c.regex+"/ (validity; nulls skipped; regex flavour is "+dialect+"'s):",
         "SELECT COUNT(*) AS violations, "+statusCase("COUNT(*)",c)+" AS status FROM "+table+" WHERE "+c.name+" IS NOT NULL AND ("+regexBad(c.name,c.regex)+");");
     }
     if(c.references){
       soda.push("  - values in ("+c.name+") must exist in "+c.refTable+" ("+c.refCol+"):");
       soda.push("      name: Every "+c.name+" exists in "+c.references+(c.severity==="warn"?" (warn)":""));
       var orphan="SELECT COUNT(*) FROM "+table+" t LEFT JOIN "+c.refTable+" r ON t."+c.name+" = r."+c.refCol+" WHERE t."+c.name+" IS NOT NULL AND r."+c.refCol+" IS NULL";
       customSql.push({name:"referential_"+c.name.toLowerCase(),dim:"referential",c:c,sql:orphan});
       ytest("relationships",["to: ref('"+c.refTable.split(".").pop()+"')","field: "+c.refCol]);
       if(c.refTable.indexOf(".")>=0)yml.push("        # relationships target "+c.refTable+" — ref() uses the model name only; confirm the dbt model/source for "+c.refTable+".");
       sql.push("","-- "+c.name+" must reference "+c.references+" (referential; null FKs skipped — pair with notnull):",
         "SELECT COUNT(*) AS orphans, "+statusCase("COUNT(*)",c)+" AS status FROM "+table+" t LEFT JOIN "+c.refTable+" r ON t."+c.name+" = r."+c.refCol+" WHERE t."+c.name+" IS NOT NULL AND r."+c.refCol+" IS NULL;");
     }
     ["gte","lte","eq"].forEach(function(k){
       if(!c[k])return;
       var op=k==="gte"?">=":k==="lte"?"<=":"=",bad=k==="gte"?"<":k==="lte"?">":"<>";
       soda.push("  - failed rows:","      name: "+c.name+" "+op+" "+c[k],
         "      "+(c.severity==="warn"?"warn":"fail")+" query: |",
         "        SELECT * FROM "+table+" WHERE "+c.name+" IS NOT NULL AND "+c[k]+" IS NOT NULL AND "+c.name+" "+bad+" "+c[k]);
       if(k==="eq")gx.push("validator.expect_column_pair_values_to_be_equal("+pyQ(c.name)+", "+pyQ(c[k])+meta(c,"consistency")+")");
       else if(k==="gte")gx.push("validator.expect_column_pair_values_a_to_be_greater_than_b("+pyQ(c.name)+", "+pyQ(c[k])+", or_equal=True"+meta(c,"consistency")+")");
       else gx.push("validator.expect_column_pair_values_a_to_be_greater_than_b("+pyQ(c[k])+", "+pyQ(c.name)+", or_equal=True"+meta(c,"consistency")+")");
       usesDbtUtils=true;
       ytest("dbt_utils.expression_is_true",["expression: "+yamlQ(c.name+" "+op+" "+c[k]+" or "+c.name+" is null or "+c[k]+" is null")]);
       sql.push("","-- "+c.name+" must be "+op+" "+c[k]+" (consistency; rows where either side is null are skipped):",
         "SELECT COUNT(*) AS violations, "+statusCase("COUNT(*)",c)+" AS status FROM "+table+" WHERE "+c.name+" IS NOT NULL AND "+c[k]+" IS NOT NULL AND "+c.name+" "+bad+" "+c[k]+";");
     });
     if(c.freshH!=null){
       var dur=c.freshH%24===0&&c.freshH>=24?(c.freshH/24)+"d":(Math.round(c.freshH*60)%60===0?(c.freshH)+"h":Math.round(c.freshH*60)+"m");
       soda.push("  - freshness("+c.name+") < "+dur+":","      name: Landed within the last "+c.freshH+" hours"+(c.severity==="warn"?" (warn)":""));
       customSql.push({name:"freshness_"+c.name.toLowerCase(),dim:"timeliness",c:c,
         sql:"SELECT CASE WHEN MAX("+c.name+") IS NULL OR MAX("+c.name+") < "+cutoff(c.freshH)+" THEN 1 ELSE 0 END FROM "+table});
       sql.push("","-- "+c.name+" must have landed within "+c.freshH+"h (timeliness, "+dialect+" syntax; empty table counts as stale):",
         "SELECT MAX("+c.name+") AS latest_landed, CASE WHEN MAX("+c.name+") IS NULL OR MAX("+c.name+") < "+cutoff(c.freshH)+" THEN '"+(c.severity==="warn"?"WARN":"FAIL")+"' ELSE 'PASS' END AS status FROM "+table+";");
     }
     yml.push("      - name: "+c.name);
     if(ytests.length){
       yml.push("        data_tests:");
       ytests.forEach(function(y){
         var cfg=[];
         if(c.severity==="warn")cfg.push("severity: warn");
         if(c.threshold>0){cfg.push("warn_if: '>0'");cfg.push("error_if: '>"+c.threshold+"'");}
         if(!y.args.length&&!cfg.length){yml.push("          - "+y.name);return;}
         yml.push("          - "+y.name+":");
         if(y.args.length){yml.push("              arguments:");y.args.forEach(function(a){yml.push("                "+a);});}
         if(cfg.length){yml.push("              config:");cfg.forEach(function(a){yml.push("                "+a);});}
       });
     }
     if(c.regex)yml.push("        # regex rule: dbt core has no regex test — use the SQL check below as a singular test.");
     if(c.freshH!=null)yml.push("        # freshness in dbt is a source property (loaded_at_field + warn_after/error_after: "+c.freshH+"h), not a column test.");
     if(c.nullable&&!ytests.length)yml.push("        # nullable: intentionally no completeness test on this column.");
   });
   if(usesDbtUtils)yml.splice(4,0,"    # range/consistency/composite tests below need the dbt_utils package (packages.yml).");
   if(customSql.length){
     gx.push("","# GX has no native cross-table / relative-time expectation: run these as custom SQL",
       "# (SQL datasource: ExpectQueryResultsToMatchComparison, or your scheduler's query check).",
       "# Each returns a violation count; compare against threshold, severity decides WARN vs FAIL.",
       "CUSTOM_SQL_CHECKS = [");
     customSql.forEach(function(x){
       gx.push("    {\"name\": "+pyQ(x.name)+", \"dimension\": "+pyQ(x.dim)+", \"severity\": "+pyQ(x.c.severity)+", \"threshold\": "+x.c.threshold+",",
         "     \"sql\": "+pyQ(x.sql)+"},");
     });
     gx.push("]");
   }
   gx.push("validator.save_expectation_suite(discard_failed_expectations=False)");
   return (__flex?__flex.note+"\n\n":"")+["════════ SODACL — checks file (e.g. checks_"+model+".yml) ════════",""].concat(soda,["","════════ GREAT EXPECTATIONS — validator snippet (Python) ════════",""],gx,["","════════ dbt — schema.yml tests ════════",""],yml,["","════════ PLAIN SQL — violation queries ("+dialect+") ════════",""],sql,["","One rule set, four artefacts — keep them in the same repo so the contract,","the checks and the tests can never drift apart. Generation only: Soda, GX and","dbt still need your warehouse connection to actually run these."]).join("\n");
 }});
