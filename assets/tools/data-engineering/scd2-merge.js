/* Stackpile tool: scd2-merge (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("scd2-merge",{id:"scd2-merge",cat:"Data Engineering",name:"SCD Type 2 MERGE Generator",desc:"Generate a slowly changing dimension (SCD2) load — hash-diff change detection, expire-on-change, insert-new-version — from 'target | key | tracked columns | source', as a generic two-step load or as Snowflake / Postgres / BigQuery / Databricks MERGE.",
 sample:"dim_customer | customer_id | name, city, tier | src_customer",
 extras:'<label class="f" for="scdDialect">Dialect</label><select id="scdDialect"><option value="generic">Generic two-step (any warehouse)</option><option value="snowflake">Snowflake MERGE</option><option value="postgres">Postgres MERGE</option><option value="bigquery">BigQuery MERGE</option><option value="databricks">Databricks MERGE</option><option value="duckdb">DuckDB MERGE</option></select><label class="f" for="scdDeletes">Source shape / deletes</label><select id="scdDeletes"><option value="snapshot">Full snapshot — expire keys missing from source</option><option value="incremental">Incremental batch — never expire absent keys</option><option value="hard">Full snapshot — hard-delete missing keys (all versions)</option><option value="flag">Delete flag — source has is_deleted</option></select><label class="f" for="scdEff">Effective dating</label><select id="scdEff"><option value="date">Date (effective_from/to are dates)</option><option value="timestamp">Timestamp (effective_from/to are timestamps)</option></select><div class="row"><div><label class="f" for="scdEnd">Open end</label><select id="scdEnd"><option value="sentinel" selected>9999-12-31 sentinel</option><option value="null">NULL</option></select></div><div><label class="f" for="scdHash">Change detection</label><select id="scdHash"><option value="auto" selected>Hash-diff (dialect best)</option><option value="sha256">Hash-diff (SHA-256)</option><option value="md5">Hash-diff (md5)</option><option value="none">No hash column (compare columns)</option></select></div><div><label class="f" for="scdDedupe">Duplicate source keys</label><select id="scdDedupe"><option value="latest" selected>Dedupe latest (row_number)</option><option value="fail">Fail loudly (precheck must be empty)</option><option value="none">No dedupe (precheck only)</option></select></div></div><div class="row"><div><label class="f" for="scdOrder">Effective / order column (optional)</label><input type="text" id="scdOrder" placeholder="updated_at"></div><div><label class="f" for="scdStream">Stream + Task (Snowflake)</label><select id="scdStream"><option value="none" selected>Plain load script</option><option value="stream-task">CREATE STREAM + TASK</option></select></div><div><label class="f" for="scdWarehouse">Task warehouse</label><input type="text" id="scdWarehouse" placeholder="ETL_WH"></div></div>',
 run:function(inp){
  /* Grammar (unchanged): target | key[,key] | tracked columns | source.
     Identifiers: plain, "quoted" or `quoted`; tables up to db.schema.table
     (BigQuery: one `project.dataset.table` backtick token also works).
     Ranges are half-open [effective_from, effective_to). */
  function elVal(id){try{var e=(typeof $==="function")?$(id):null;return e?String(e.value==null?"":e.value).trim():"";}catch(err){return "";}}
  function opt(id,allowed,def,label){var v=(elVal(id)||def).toLowerCase();
    if(allowed.indexOf(v)<0)throw new Error("Unknown "+label+" '"+v+"' — pick one of: "+allowed.join(", ")+".");return v;}
  var dialect=opt("scdDialect",["generic","snowflake","postgres","bigquery","databricks","duckdb"],"generic","dialect");
  var deletes=opt("scdDeletes",["snapshot","incremental","hard","flag"],"snapshot","source shape");
  var eff=opt("scdEff",["date","timestamp"],"date","effective dating");
  var endMode=opt("scdEnd",["sentinel","null"],"sentinel","open end");
  var hashKind=opt("scdHash",["auto","sha256","md5","none"],"auto","change detection");
  var dedupe=opt("scdDedupe",["latest","fail","none"],"latest","dedupe");
  var stream=opt("scdStream",["none","stream-task"],"none","stream variant");
  var bq=dialect==="bigquery",dbx=dialect==="databricks";
  var quoteChar=(bq||dbx)?"`":'"';
  function quoteSql(content){
    if(bq)return "`"+String(content).replace(/\\/g,"\\\\").replace(/`/g,"\\`")+"`";
    if(dbx)return "`"+String(content).replace(/`/g,"``")+"`";
    return '"'+String(content).replace(/"/g,'""')+'"';
  }
  var RESERVED={select:1,from:1,where:1,table:1,order:1,group:1,user:1,check:1,primary:1,key:1,index:1,values:1,column:1,merge:1,into:1,using:1,when:1,matched:1,source:1,target:1,insert:1,update:1,delete:1,date:1,timestamp:1,current_date:1,current_timestamp:1,stream:1,task:1,warehouse:1,schedule:1,qualify:1,hash:1};
  function parseIdent(raw,what,kind){
    var v=String(raw==null?"":raw).trim(),m;
    if(!v)throw new Error("Empty "+what+" — check for a trailing, leading or doubled separator.");
    if(/[\u0000-\u001f\u007f]/.test(v))throw new Error(what+" '"+v+"' contains control characters — refusing to interpolate it into SQL.");
    if(v.charAt(0)==='"'||v.charAt(0)==="`"){
      var q=v.charAt(0);
      m=q==='"'?v.match(/^"((?:[^"]|"")*)"$/):v.match(/^`((?:[^`]|``|\\`)*)`$/);
      if(!m)throw new Error(what+" '"+v+"' is not a well-formed quoted identifier — refusing to interpolate it into SQL.");
      var content=q==='"'?m[1].replace(/""/g,'"'):m[1].replace(/``/g,"`").replace(/\\`/g,"`");
      if(!content.trim())throw new Error(what+" '"+v+"' is an empty quoted identifier.");
      return {name:content,quoted:true,sql:quoteSql(content)};
    }
    if(!/^[A-Za-z_][A-Za-z0-9_$]*$/.test(v))
      throw new Error(what+" '"+v+"' is not a plain "+(kind||"column")+" name (plain or quoted identifier) — refusing to interpolate it into SQL.");
    /* Snowflake folds unquoted to UPPER, Postgres/DuckDB to lower: quote a
       plain reserved word in the folded case or it will not match. */
    var folded=dialect==="snowflake"?v.toUpperCase():(dialect==="postgres"||dialect==="duckdb")?v.toLowerCase():v;
    return {name:v,quoted:false,sql:RESERVED[v.toLowerCase()]?quoteSql(folded):v};
  }
  function splitTop(v,sep){
    var out=[],cur="",q=null;
    for(var i=0;i<v.length;i++){var c=v.charAt(i);
      if(q){cur+=c;if(c===q){if(v.charAt(i+1)===q){cur+=v.charAt(i+1);i++;}else if(q==="`"&&v.charAt(i-1)==="\\"){}else q=null;}}
      else if(c==='"'||c==="`"){q=c;cur+=c;}
      else if(c===sep){out.push(cur);cur="";}
      else cur+=c;}
    if(q)throw new Error("Unbalanced quote in '"+v.trim()+"'.");
    out.push(cur);return out;
  }
  function parseTable(v,what){
    var parts=splitTop(v,".").map(function(x){return parseIdent(x,what,"table");});
    if(parts.length>3)throw new Error(what+" '"+v.trim()+"' has more than 3 parts — use table, schema.table or db.schema.table.");
    return {parts:parts,sql:parts.map(function(x){return x.sql;}).join("."),
      key:parts.map(function(x){return x.name.toLowerCase();}).join(".")};
  }
  function derived(tbl,suffix){
    var parts=tbl.parts.map(function(x){return {name:x.name,quoted:x.quoted,sql:x.sql};});
    var last=parts[parts.length-1];last.name=last.name+suffix;
    var folded=dialect==="snowflake"&&!last.quoted?last.name.toUpperCase():last.name;
    last.sql=(last.quoted||RESERVED[last.name.toLowerCase()])?quoteSql(folded):last.name;
    return parts.map(function(x){return x.sql;}).join(".");
  }
  function colList(v,what){
    var out=[],seen={};
    splitTop(v,",").forEach(function(raw){
      var c=parseIdent(raw,what),k=c.name.toLowerCase();
      if(seen[k])throw new Error("Duplicate "+what+" entry '"+c.name+"'.");
      seen[k]=1;out.push(c);});
    return out;
  }

  /* --- input flexibility: CREATE TABLE DDL / plain-English hints sniffed
     and converted to the native grammar; native input untouched. --- */
  var detected=null;
  (function(){
    var raw=String(inp==null?"":inp);
    if(!/create\s+(or\s+replace\s+)?(temp(orary)?\s+)?table\b/i.test(raw))return;
    function parseDDL(text){
      var tables=[],re=/create\s+(?:or\s+replace\s+)?(?:temp(?:orary)?\s+)?table\s+(?:if\s+not\s+exists\s+)?("[^"]+"|`[^`]+`|[A-Za-z_][\w$]*(?:\s*\.\s*(?:"[^"]+"|`[^`]+`|[A-Za-z_][\w$]*)){0,2})\s*\(/gi,m;
      while((m=re.exec(text))){
        var name=m[1].replace(/\s+/g,""),i=re.lastIndex,depth=1,start=i;
        while(i<text.length&&depth>0){if(text[i]==="(")depth++;else if(text[i]===")")depth--;i++;}
        if(depth>0)throw new Error("Detected CREATE TABLE "+name+" but its column list never closes — check the parentheses, or use native syntax.");
        var body=text.slice(start,i-1),parts=[],d=0,cur="";
        for(var j=0;j<body.length;j++){var ch=body[j];if(ch==="(")d++;if(ch===")")d--;
          if(ch===","&&d===0){parts.push(cur);cur="";}else cur+=ch;}
        if(cur.trim())parts.push(cur);
        var cols=[],pk=[];
        parts.forEach(function(part){
          var s=part.trim().replace(/--.*$/,"").trim();if(!s)return;
          var cm=s.match(/^(?:constraint\s+\S+\s+)?primary\s+key\s*\(([^)]+)\)/i);
          if(cm){pk=cm[1].split(",").map(function(x){return x.trim().replace(/^["`]|["`]$/g,"");});return;}
          if(/^(constraint|unique|check|foreign\s+key|index|key|like|cluster|partition)\b/i.test(s))return;
          var col=s.match(/^("[^"]+"|`[^`]+`|[A-Za-z_][\w$]*)\s+([\s\S]+)$/);
          if(!col)throw new Error("Detected CREATE TABLE "+name+" but could not parse column definition '"+s.slice(0,60)+"' — fix it or use native syntax.");
          var cname=col[1].replace(/^["`]|["`]$/g,""),rest=col[2];
          if(/\bprimary\s+key\b/i.test(rest))pk.push(cname);
          cols.push({name:cname,type:(rest.match(/^[A-Za-z]+(?:\s+[A-Za-z]+)?(?:\s*\([^)]*\))?/)||[""])[0].trim(),notnull:/\bnot\s+null\b/i.test(rest)});
        });
        if(!cols.length)throw new Error("Detected CREATE TABLE "+name+" but found no columns inside it.");
        tables.push({name:name,cols:cols,pk:pk});
      }
      return tables;
    }
    var tables=parseDDL(raw);
    if(!tables.length)return;
    var prose=raw.replace(/create\s+(?:or\s+replace\s+)?(?:temp(?:orary)?\s+)?table[\s\S]*?\)\s*;?/gi," ");
    function hint(pats){for(var i=0;i<pats.length;i++){var m=prose.match(pats[i]);if(m)return m[1];}return null;}
    var target=tables[0];
    var keyHint=hint([/merge\s+on\s+([A-Za-z_][\w]*(?:\s*,\s*[A-Za-z_][\w]*)*)/i,/key\s*(?:is|:|=)\s*([A-Za-z_][\w]*(?:\s*,\s*[A-Za-z_][\w]*)*)/i,/on\s+([A-Za-z_][\w]*_id)\b/i]);
    var keys=null,keyWhy="";
    if(keyHint){keys=keyHint.split(",").map(function(x){return x.trim();});keyWhy="key "+keys.join(", ")+" from your note";}
    else if(target.pk.length){keys=target.pk;keyWhy="key "+keys.join(", ")+" from PRIMARY KEY";}
    else{
      var cands=target.cols.filter(function(c){return /(^id$|_id$|_key$)/i.test(c.name);}).map(function(c){return c.name;});
      if(cands.length===1){keys=cands;keyWhy="assumed key "+cands[0]+" (only *_id column — verify)";}
      else throw new Error("Detected CREATE TABLE "+target.name+" ("+target.cols.length+" columns) but no PRIMARY KEY and "+(cands.length?("several key candidates: "+cands.join(", ")):"no *_id key candidate")+" — add a note like 'merge on order_id' or use native syntax: "+"target | key | tracked columns | source");
    }
    var colNames=target.cols.map(function(c){return c.name;});
    var missing=keys.filter(function(k){return colNames.indexOf(k)<0;});
    if(missing.length)throw new Error("Detected CREATE TABLE "+target.name+" but key column(s) "+missing.join(", ")+" are not in its columns ("+colNames.join(", ")+").");
    var sourceName=hint([/source\s*(?:is|:|=)?\s*([A-Za-z_][\w.]*)/i,/staging\s*(?:is|:|=)?\s*([A-Za-z_][\w.]*)/i,/from\s+([A-Za-z_][\w.]*)/i]);
    var sourceWhy="";
    if(tables.length>1){sourceName=tables[1].name;sourceWhy="source "+sourceName+" from second CREATE TABLE";}
    else if(sourceName){sourceWhy="source "+sourceName+" from your note";}
    else{var base2=target.name.split(".").pop().replace(/^dim_/,"");sourceName="src_"+base2;sourceWhy="assumed source "+sourceName+" (verify)";}
    var tracked=colNames.filter(function(c){return keys.indexOf(c)<0&&!/^(row_hash|effective_from|effective_to|is_current|is_deleted|deleted_at|created_at|updated_at|loaded_at)$/i.test(c);});
    if(!tracked.length)throw new Error("Detected CREATE TABLE "+target.name+" but every column is a key/bookkeeping column — nothing to track.");
    inp=target.name+" | "+keys.join(", ")+" | "+tracked.join(", ")+" | "+sourceName;
    detected="-- Detected: CREATE TABLE "+target.name+" ("+colNames.length+" columns) — converted to target | key | tracked columns | source; "+keyWhy+"; "+sourceWhy+"; tracked = non-key columns. Edit input to use native syntax.";
  })();

  if(!/\|/.test(String(inp||""))&&/^\s*(target|table|key|tracked|source)\s*[:=]/im.test(String(inp||""))){
    var kv={};String(inp).split(/\r?\n/).forEach(function(l){var mm=l.match(/^\s*(target|table|dim|key|business[_ ]key|tracked|columns|source|staging)\s*[:=]\s*(.+)$/i);if(mm)kv[mm[1].toLowerCase().replace(/[ ]/g,"_")]=mm[2].trim();});
    var t0=kv.target||kv.table||kv.dim,k0=kv.key||kv.business_key,c0=kv.tracked||kv.columns,s0=kv.source||kv.staging;
    if(!(t0&&k0&&c0&&s0))throw new Error("Key:value form needs all four lines — target: dim_customer / key: customer_id / tracked: name, city / source: src_customer (or native: dim_customer | customer_id | name, city | src_customer).");
    inp=t0+" | "+k0+" | "+c0+" | "+s0;
    detected="-- Detected: key:value lines — converted to target | key | tracked columns | source.";
  }
  var p=String(inp==null?"":inp).split("|").map(function(x){return x.trim();});
  if(p.length!==4||p.some(function(x){return !x;}))
    throw new Error("Use: target | business_key (comma list for composite) | tracked columns (comma list) | source_table");
  var target=parseTable(p[0],"Target"),source=parseTable(p[3],"Source");
  if(target.key===source.key)throw new Error("Target and source are the same table ('"+p[0]+"') — stage the batch in a separate source table first.");
  var keys=colList(p[1],"business key"),cols=colList(p[2],"tracked columns");
  if(!keys.length)throw new Error("List at least one business key column.");
  if(!cols.length)throw new Error("List at least one tracked column — with none, change detection has nothing to compare.");
  var keySet={};keys.forEach(function(k){keySet[k.name.toLowerCase()]=1;});
  var colSet={};cols.forEach(function(c){colSet[c.name.toLowerCase()]=1;});
  cols.forEach(function(c){
    if(keySet[c.name.toLowerCase()])throw new Error("Tracked column '"+c.name+"' is also a business key — keys identify the row, tracked columns are what changes; remove it from one list.");
    if(/^(row_hash|effective_from|effective_to|is_current)$/i.test(c.name))throw new Error("Tracked column '"+c.name+"' collides with the SCD2 bookkeeping column of the same name — rename the source column.");});
  keys.concat(cols).forEach(function(c){
    if(/^(_action|_effective_from|_is_delete|_rn)$/i.test(c.name))throw new Error("Column '"+c.name+"' collides with a marker column the generator adds — rename it.");});
  var order=null;
  if(elVal("scdOrder")){
    order=parseIdent(elVal("scdOrder"),"Effective / order column");
    if(keySet[order.name.toLowerCase()])throw new Error("Effective/order column '"+order.name+"' is a business key — pick a timestamp/sequence column.");
    if(colSet[order.name.toLowerCase()])throw new Error("Effective/order column '"+order.name+"' is also tracked — it changes on every load, so every row would get a new version every load. Remove it from the tracked list.");
    if(/^(row_hash|effective_from|effective_to|is_current|is_deleted)$/i.test(order.name))throw new Error("Effective/order column '"+order.name+"' collides with an SCD2 bookkeeping column — pick the source timestamp column.");
  }
  if(deletes==="flag"&&colSet.is_deleted)throw new Error("Tracked column 'is_deleted' is the delete flag in flag mode — remove it from the tracked list.");
  var warehouse=null;
  if(elVal("scdWarehouse")){
    if(splitTop(elVal("scdWarehouse"),".").length!==1)throw new Error("Task warehouse '"+elVal("scdWarehouse")+"' must be a single warehouse name, not a qualified path.");
    warehouse=parseIdent(elVal("scdWarehouse"),"Task warehouse");
  }
  if(hashKind==="sha256"&&dialect==="generic")
    throw new Error("SHA-256 has no generic spelling (sha2 / to_hex(sha256(...)) / encode(sha256(...)) differ per warehouse) — pick a dialect, or md5 / no-hash for generic.");
  var isStream=stream==="stream-task";
  if(isStream){
    if(dialect!=="snowflake")throw new Error("Stream + Task is Snowflake-only — pick the Snowflake dialect (other warehouses have no SYSTEM$STREAM_HAS_DATA task variant here).");
    if(!warehouse)throw new Error("Stream + Task needs a task warehouse — fill in 'Task warehouse' (tasks do not run without one).");
    if(deletes==="snapshot"||deletes==="hard")throw new Error("A stream is a delta, not a snapshot: keys absent from the stream are NOT deleted, so '"+deletes+"' handling would expire/delete every absent key. Stream DELETEs expire the current version; set source shape to incremental or flag.");
    if(dedupe!=="latest")throw new Error("Stream + Task needs dedupe latest: an UPDATE in the stream arrives as a DELETE+INSERT pair, and without dedupe both rows match the same current version.");
    if(!order)throw new Error("Stream + Task needs an effective/order column to pick the latest change per key from the stream window — fill in 'Effective / order column'.");
  }
  var streamName=isStream?derived(source,"_stream"):null;
  var taskName=isStream?derived(target,"_scd2_task"):null;
  var srcTable=isStream?streamName:source.sql;
  function sqls(list){return list.map(function(c){return c.sql;});}
  var keySql=sqls(keys),colSql=sqls(cols);
  var strType=(bq||dbx)?"string":"varchar";
  var nowDate=bq||dbx?"current_date()":"current_date";
  var nowTs=dialect==="postgres"?"now()":(bq||dbx||dialect==="snowflake")?"current_timestamp()":"current_timestamp";
  var loadNow=eff==="timestamp"?nowTs:nowDate;
  var openEnd=endMode==="null"?"null":(eff==="timestamp"?"timestamp '9999-12-31 00:00:00'":"date '9999-12-31'");
  var useHash=hashKind!=="none";
  var resolvedHash=hashKind==="auto"?(dialect==="generic"?"md5":"sha256"):hashKind;
  /* Null-safe, separator-safe encoding: length-prefixed values, NULL gets
     its own marker — ('a|b','c'), ('a','b|c'), (null,'~') never collide. */
  function hashExpr(pre){
    var parts=colSql.map(function(c){
      return "case when "+pre+c+" is null then 'N;' else concat('V', cast(length(cast("+pre+c+" as "+strType+")) as "+strType+"), ':', cast("+pre+c+" as "+strType+"), ';') end";});
    var joined="concat("+parts.join(", ")+")";
    if(resolvedHash==="md5")return bq?"to_hex(md5("+joined+"))":"md5("+joined+")";
    if(bq)return "to_hex(sha256("+joined+"))";
    if(dialect==="postgres")return "encode(sha256(convert_to("+joined+", 'UTF8')), 'hex')";
    if(dialect==="duckdb")return "sha256("+joined+")";
    return "sha2("+joined+", 256)"; /* snowflake, databricks */
  }
  function distinctExpr(sPre,tPre){
    return "("+colSql.map(function(c){
      if(dialect==="snowflake")return "not equal_null("+sPre+c+", "+tPre+c+")";
      if(dbx)return "not ("+sPre+c+" <=> "+tPre+c+")";
      return sPre+c+" is distinct from "+tPre+c;
    }).join(" or ")+")";
  }
  function diffExpr(sPre,tPre){return useHash?sPre+"row_hash <> "+tPre+"row_hash":distinctExpr(sPre,tPre);}
  var notNullKeys=keySql.map(function(k){return "s."+k+" is not null";}).join(" and ");
  var effExpr=order?("cast(s."+order.sql+" as "+eff+")"):loadNow;
  /* Hashed + deduped source subquery, alias s. Explicit column list (keys,
     tracked, order, flag) so extra source columns and a pre-existing
     row_hash in the source cannot collide. No precomputed row_hash needed. */
  function srcSub(){
    var sel=keySql.concat(colSql).map(function(c){return "s."+c;});
    if(order)sel.push("s."+order.sql);
    if(deletes==="flag")sel.push("s.is_deleted");
    if(useHash)sel.push(hashExpr("s.")+" as row_hash");
    sel.push(effExpr+" as _effective_from");
    if(isStream)sel.push("(s.metadata$action = 'DELETE' and not s.metadata$isupdate) as _is_delete");
    var inner="select "+sel.join(", ")+" from "+srcTable+" s where "+notNullKeys;
    if(dedupe!=="latest")return "("+inner+") s";
    var tie=useHash?hashExpr("s.")+" desc":colSql.map(function(c){return "cast(s."+c+" as "+strType+")";}).join(", ");
    var ord=(order?"s."+order.sql+" desc nulls last, ":"")+tie;
    /* QUALIFY is Snowflake/BigQuery/DuckDB/Databricks; Postgres and generic
       get the portable row_number() window subquery. */
    if(dialect==="postgres"||dialect==="generic"){
      var win="select "+sel.join(", ")+", row_number() over (partition by "+keySql.map(function(k){return "s."+k;}).join(", ")+" order by "+ord+") as _rn from "+srcTable+" s where "+notNullKeys;
      return "(select * from ("+win+") s where s._rn = 1) s";
    }
    return "("+inner+" qualify row_number() over (partition by "+keySql.map(function(k){return "s."+k;}).join(", ")+" order by "+ord+") = 1) s";
  }
  function joinOn(a,b){return keys.map(function(k){return a+"."+k.sql+" = "+b+"."+k.sql;}).join(" and ");}
  var guard=order?"s._effective_from > t.effective_from":"t.effective_from <= "+loadNow;
  var flagCond=deletes==="flag"?"coalesce(s.is_deleted, false)":null;
  var expireCond="("+diffExpr("s.","t.")+(flagCond?" or "+flagCond:"")+") and "+guard;
  var head=["-- SCD Type 2 load: "+target.sql+"  (source: "+source.sql+(dialect==="generic"?"":", dialect: "+dialect)+")",
    "-- Business key: "+keys.map(function(k){return k.name;}).join(", ")+(keys.length>1?" (composite)":"")+" · tracked: "+cols.map(function(c){return c.name;}).join(", "),
    "-- Target carries "+(useHash?"row_hash, ":"")+"effective_from, effective_to, is_current beside key+tracked columns"+(useHash?"; the hash is computed in the load, the source needs no row_hash column.":". No hash column is read or written (column-compare mode)."),
    "-- Ranges are half-open [effective_from, effective_to): the old version closes at the new version's start. Facts join on the key and event "+(eff==="timestamp"?"timestamp":"date")+" >= effective_from and "+(endMode==="null"?"(effective_to is null or event < effective_to)":"event < effective_to")+"."+(eff==="date"?" Two changes on one day collapse to the last one — use timestamp dating for intraday history.":""),
    endMode==="null"?"-- Open end is NULL: is_current (not effective_to) identifies the current row.":"-- Open end is the 9999-12-31 sentinel: is_current and effective_to = sentinel both identify the current row.",
    "-- NULL keys never match and would re-insert every load, so source rows with a NULL key are filtered out; the precheck counts them — fix them at source."];
  if(dedupe==="latest")head.push("-- Duplicate source keys: collapsed to one row per key (row_number)"+(order?" ordered by "+order.name+" desc":" — NO order column given, so the winner is deterministic but arbitrary; set the effective/order column to make 'latest' mean latest")+".");
  else head.push("-- Duplicate source keys: NOT deduped"+(dedupe==="fail"?" — the duplicate precheck below MUST return 0 rows; do not run the load steps if it returns any":"")+". Without dedupe the expire step can match several source rows and the insert step creates duplicate current versions.");
  if(order)head.push("-- Effective dating from source "+order.name+"; a change not after the current version's effective_from is late/out-of-order, is skipped (not spliced into history) and needs a backfill splice — see the precheck.");
  if(deletes==="snapshot")head.push("-- FULL SNAPSHOT source assumed: keys missing from "+source.sql+" are expired as deletes.",
    "-- If "+source.sql+" is really an incremental batch, that expires every absent key — switch the source-shape option.");
  else if(deletes==="hard")head.push("-- FULL SNAPSHOT source assumed: keys missing from "+source.sql+" are HARD-DELETED, all versions. History for those keys is destroyed (GDPR-style erasure); if that is not intended, use snapshot-invalidate instead.",
    "-- If "+source.sql+" is really an incremental batch, that deletes every absent key — switch the source-shape option.");
  else if(deletes==="flag")head.push("-- DELETE FLAG source: rows with is_deleted true expire the current version and are never inserted; absent keys are left untouched. The source must carry is_deleted.");
  else head.push("-- INCREMENTAL source: absent keys are left untouched (no delete expiry).",
    "-- Hard deletes in the source system will NOT close rows here — handle them with a delete flag/feed or a periodic snapshot reconcile.");
  if(dialect==="postgres")head.push("-- Postgres MERGE needs PostgreSQL 15+; there is no WHEN NOT MATCHED BY SOURCE, so deletes use the companion statement.");
  if(dialect==="duckdb")head.push("-- DuckDB MERGE needs DuckDB 1.4+; on older DuckDB use the generic two-step dialect.");
  if(dbx)head.push("-- Databricks: target must be a Delta table for MERGE; no multi-statement transaction, so run the steps back-to-back and re-run the whole load on failure (it is idempotent).");
  if(isStream)head.push("-- Stream + Task: the stream captures INSERT/UPDATE/DELETE on "+source.sql+" from creation time (existing rows are not replayed; backfill first). UPDATEs arrive as DELETE+INSERT pairs and are deduped to the latest per key; a true DELETE expires the current version.",
    "-- Late rows the guard skips are still consumed from the stream — quarantine late data before enabling the task. The task is created suspended and resumed at the end; CREATE OR REPLACE TASK resets an existing task of the same name.");
  var lines=head.slice();
  if(!isStream){
    lines.push("",
      "-- Prechecks ("+(dedupe==="latest"?"duplicate groups are info: collapsed by dedupe":"duplicate check MUST return 0 rows")+"; the rest must be 0 / empty):",
      "select "+keySql.join(", ")+", count(*) as rows_per_key from "+source.sql+" group by "+keySql.join(", ")+" having count(*) > 1;",
      "select count(*) as null_key_rows from "+source.sql+" where "+keySql.map(function(k){return k+" is null";}).join(" or ")+";",
      "select "+keySql.join(", ")+", count(*) as current_versions from "+target.sql+" where is_current group by "+keySql.join(", ")+" having count(*) > 1;");
    if(order)lines.push(
      "select s."+keySql.join(", s.")+", s."+order.sql+" as source_"+order.name+", t.effective_from from "+source.sql+" s join "+target.sql+" t on "+joinOn("s","t")+" and t.is_current where cast(s."+order.sql+" as "+eff+") <= t.effective_from; -- late/out-of-order rows the load will skip");
    lines.push("");
  }
  var insertCols=keySql.concat(colSql).concat(useHash?["row_hash"]:[]).concat(["effective_from","effective_to","is_current"]);
  var insertSel=keySql.concat(colSql).map(function(c){return "s."+c;})
    .concat(useHash?["s.row_hash"]:[]).concat(["s._effective_from",openEnd,"true"]);
  var insertStep=["-- 2) Insert new + changed versions",
    "insert into "+target.sql+" ("+insertCols.join(", ")+")",
    "select "+insertSel.join(", "),
    "from "+srcSub(),
    "left join "+target.sql+" t on "+joinOn("t","s")+" and t.is_current",
    "where t."+keySql[0]+" is null"+(deletes==="flag"?" and not coalesce(s.is_deleted, false)":"")+";"];
  var deleteStep=null;
  if(deletes==="snapshot")deleteStep=["",
    "-- Expire keys gone from the snapshot (companion update: the MERGE USING",
    "-- side is the source, so missing keys cannot ride it):",
    "update "+target.sql+" as t set effective_to = greatest(t.effective_from, "+loadNow+"), is_current = false",
    "where t.is_current and t.effective_from <= "+loadNow+" and not exists (select 1 from "+source.sql+" s where "+joinOn("s","t")+");"];
  if(deletes==="hard")deleteStep=["",
    "-- Hard-delete keys gone from the snapshot, all versions (companion delete):",
    "delete from "+target.sql+" as t",
    "where not exists (select 1 from "+source.sql+" s where "+joinOn("s","t")+");"];
  var steps=[];
  if(isStream){
    /* Single MERGE consuming the stream once: classify expire vs insert,
       ON only matches expire rows, insert rows fall through to INSERT. */
    var d=srcSub();
    var unionCols=keySql.concat(colSql).map(function(c){return "s."+c;})
      .concat(useHash?["s.row_hash"]:[]).concat(["s._effective_from"]);
    var streamExpire="((s._is_delete"+(flagCond?" or "+flagCond:"")+") or ("+diffExpr("s.","t.")+")) and "+guard;
    var streamInsert="not s._is_delete"+(deletes==="flag"?" and not coalesce(s.is_deleted, false)":"")+
      " and (t."+keySql[0]+" is null or (("+diffExpr("s.","t.")+") and "+guard+"))";
    steps.push("create stream if not exists "+streamName+" on table "+source.sql+";","",
      "create or replace task "+taskName,
      "  warehouse = "+warehouse.sql,
      "  schedule = '5 minute'",
      "  when system$stream_has_data('"+streamName.replace(/'/g,"''")+"')",
      "as",
      "merge into "+target.sql+" t",
      "using (",
      "  select "+unionCols.join(", ")+", 'expire' as _action from "+d+" join "+target.sql+" t on "+joinOn("s","t")+" and t.is_current where "+streamExpire,
      "  union all",
      "  select "+unionCols.join(", ")+", 'insert' as _action from "+d+" left join "+target.sql+" t on "+joinOn("t","s")+" and t.is_current where "+streamInsert,
      ") s on "+joinOn("s","t")+" and t.is_current and s._action = 'expire'",
      "when matched then update set effective_to = greatest(t.effective_from, s._effective_from), is_current = false",
      "when not matched then insert ("+insertCols.join(", ")+") values ("+insertSel.join(", ")+");",
      "",
      "alter task "+taskName+" resume;");
    return (detected?detected+"\n":"")+lines.concat(steps).join("\n");
  }
  if(dialect!=="generic"){
    steps.push("-- A single MERGE cannot expire a row AND insert its replacement in one pass on",
      "-- any of these dialects, so the honest shape stays two steps: MERGE to expire,",
      "-- INSERT to add new versions. The ON clause pins t.is_current so a source row",
      "-- never matches history rows as well as the current row.",
      "",
      "-- 1) Expire rows that changed"+(deletes==="flag"?" or are flagged deleted":"")+" (MERGE)",
      "merge into "+target.sql+" t",
      "using "+srcSub()+" on "+joinOn("s","t")+" and t.is_current",
      "when matched and "+expireCond,
      "  then update set effective_to = greatest(t.effective_from, s._effective_from), is_current = false;");
    if(deleteStep)steps=steps.concat(deleteStep);
    steps.push("");
    steps=steps.concat(insertStep);
  }else if(order){
    steps.push("-- 1) Expire rows that changed"+(deletes==="flag"?" or are flagged deleted":""),
      "update "+target.sql+" as t",
      "set effective_to = greatest(t.effective_from, s._effective_from), is_current = false",
      "from "+srcSub(),
      "where t.is_current and "+joinOn("s","t")+" and "+expireCond+";");
    if(deleteStep)steps=steps.concat(deleteStep);
    steps.push("");
    steps=steps.concat(insertStep);
  }else{
    var expire=["-- 1) Expire rows that changed"+(deletes==="flag"?" or are flagged deleted":"")+(deletes==="snapshot"?" or disappeared":""),
      "update "+target.sql+" as t",
      "set effective_to = greatest(t.effective_from, "+loadNow+"), is_current = false",
      "where t.is_current and t.effective_from <= "+loadNow,
      "  and (exists (select 1 from "+srcSub()+" where "+joinOn("s","t")+" and ("+diffExpr("s.","t.")+(flagCond?" or "+flagCond:"")+"))"+(deletes==="snapshot"?"":");")];
    if(deletes==="snapshot")expire=expire.concat([
      "       or not exists (select 1 from "+source.sql+" s where "+joinOn("s","t")+"));"]);
    steps=steps.concat(expire);
    if(deleteStep&&deletes==="hard")steps=steps.concat(deleteStep);
    steps.push("");
    steps=steps.concat(insertStep);
  }
  /* Transaction wrapper where the dialect has one. */
  if(dialect==="snowflake"||dialect==="postgres"){steps=["begin;"].concat(steps).concat(["commit;"]);}
  else if(bq){steps=["begin transaction;"].concat(steps).concat(["commit transaction;"]);}
  else if(dialect==="duckdb"){steps=["begin transaction;"].concat(steps).concat(["commit;"]);}
  else if(dialect==="generic"){steps=["-- Run both steps in one transaction if your warehouse supports it."].concat(steps);}
  return (detected?detected+"\n":"")+lines.concat(steps).join("\n");
 }});
