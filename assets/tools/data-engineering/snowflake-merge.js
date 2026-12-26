/* Stackpile tool: snowflake-merge (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("snowflake-merge",{id:"snowflake-merge",cat:"Data Engineering",name:"Snowflake MERGE Generator",desc:"Generate an idempotent Snowflake MERGE (upsert) from a staging table — the pattern that stops duplicate loads for good.",
 sample:"orders | stg_orders | order_id | order_id, customer_id, total, placed_on",
 extras:'<div class="row"><div><label class="f" for="sfMode">Mode</label><select id="sfMode"><option value="scd1" selected>SCD1 upsert</option><option value="scd2">SCD2 (expire + new version)</option><option value="insert-only">Insert-only (never update)</option></select></div><div><label class="f" for="sfDeletes">Deletes</label><select id="sfDeletes"><option value="none" selected>Ignore missing keys</option><option value="hard">Hard delete missing (full snapshot)</option><option value="soft">Soft delete missing (is_deleted/deleted_at)</option><option value="invalidate">Invalidate missing (SCD2)</option></select></div><div><label class="f" for="sfChange">Change detection</label><select id="sfChange"><option value="hash" selected>Hash-diff (sha2, null-safe)</option><option value="md5">Hash-diff (md5, null-safe)</option><option value="columns">Column compare (EQUAL_NULL)</option><option value="always">Always update matched</option></select></div></div><div class="row"><div><label class="f" for="sfDedupe">Duplicate staging keys</label><select id="sfDedupe"><option value="latest" selected>Dedupe latest (QUALIFY)</option><option value="fail">Fail loudly (raise)</option><option value="none">No dedupe (precheck only)</option></select></div><div><label class="f" for="sfOrder">Order / watermark column (optional)</label><input type="text" id="sfOrder" placeholder="updated_at"></div><div><label class="f" for="sfEff">SCD2 effective dating</label><select id="sfEff"><option value="date" selected>Date</option><option value="timestamp">Timestamp</option></select></div></div><div class="row"><div><label class="f" for="sfEnd">SCD2 open end</label><select id="sfEnd"><option value="sentinel" selected>9999-12-31 sentinel</option><option value="null">NULL</option></select></div><div><label class="f" for="sfStream">Stream + Task</label><select id="sfStream"><option value="none" selected>Plain MERGE script</option><option value="stream-task">CREATE STREAM + TASK</option></select></div><div><label class="f" for="sfWarehouse">Task warehouse</label><input type="text" id="sfWarehouse" placeholder="ETL_WH"></div></div>',
 run:function(inp){
  /* Grammar (unchanged): target | staging | key[,key] | col1, col2, ...
     Keys must be in the column list. Identifiers: plain, "quoted" (case and
     spaces preserved, "" escaped) or `quoted`; tables up to db.schema.table.
     Anything else is refused, never interpolated. Options are the extras. */
  function elVal(id){try{var e=(typeof $==="function")?$(id):null;return e?String(e.value==null?"":e.value).trim():"";}catch(err){return "";}}
  function opt(id,allowed,def,label){var v=(elVal(id)||def).toLowerCase();
    if(allowed.indexOf(v)<0)throw new Error("Unknown "+label+" '"+v+"' — pick one of: "+allowed.join(", ")+".");return v;}
  var mode=opt("sfMode",["scd1","scd2","insert-only"],"scd1","mode");
  var deletes=opt("sfDeletes",["none","hard","soft","invalidate"],"none","delete handling");
  var change=opt("sfChange",["hash","md5","columns","always"],"hash","change detection");
  var dedupe=opt("sfDedupe",["latest","fail","none"],"latest","dedupe");
  var eff=opt("sfEff",["date","timestamp"],"date","effective dating");
  var endMode=opt("sfEnd",["sentinel","null"],"sentinel","open end");
  var stream=opt("sfStream",["none","stream-task"],"none","stream variant");
  var RESERVED={select:1,from:1,where:1,table:1,order:1,group:1,user:1,check:1,primary:1,key:1,index:1,values:1,column:1,merge:1,into:1,using:1,when:1,matched:1,source:1,target:1,insert:1,update:1,delete:1,date:1,timestamp:1,current_date:1,current_timestamp:1,stream:1,task:1,warehouse:1,schedule:1,qualify:1,hash:1,current_role:1,current_user:1,current_warehouse:1};
  function quoteSql(content){return '"'+String(content).replace(/"/g,'""')+'"';}
  /* Parse one identifier token -> {name: raw content, quoted, sql}.
     Plain reserved words are quoted UPPERCASED: Snowflake folds unquoted
     identifiers to upper case, so "order" would not match a column ORDER. */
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
      return {name:content,quoted:true,sql:quoteSql(content),idKey:"Q:"+content};
    }
    if(!/^[A-Za-z_][A-Za-z0-9_$]*$/.test(v))
      throw new Error(what+" '"+v+"' is not a plain "+(kind||"column")+" name (plain or \"quoted\" identifier) — refusing to interpolate it into SQL. (Injection, spaces and punctuation belong inside double quotes if they are really part of the name.)");
    return {name:v,quoted:false,sql:RESERVED[v.toLowerCase()]?quoteSql(v.toUpperCase()):v,idKey:"U:"+v.toUpperCase()};
  }
  function splitTop(v,sep){
    var out=[],cur="",q=null;
    for(var i=0;i<v.length;i++){var c=v.charAt(i);
      if(q){cur+=c;if(c===q){if(v.charAt(i+1)===q){cur+=v.charAt(i+1);i++;}else q=null;}}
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
      key:parts.map(function(x){return x.idKey;}).join(".")};
  }
  function derived(tbl,suffix){
    var parts=tbl.parts.map(function(x){return {name:x.name,quoted:x.quoted,sql:x.sql};});
    var last=parts[parts.length-1];last.name=last.name+suffix;
    last.sql=(last.quoted||RESERVED[last.name.toLowerCase()])?quoteSql(last.quoted?last.name:last.name.toUpperCase()):last.name;
    return parts.map(function(x){return x.sql;}).join(".");
  }
  function colList(v,what,allowDup){
    var out=[],seen={};
    splitTop(v,",").forEach(function(raw){
      var c=parseIdent(raw,what),k=c.idKey;
      if(seen[k]){if(allowDup)return;throw new Error("Duplicate "+what+" entry '"+c.name+"' — list each column once.");}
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
        var name=m[1].replace(/\s+/g,""),i=re.lastIndex,depth=1,start=i,spanStart=m.index;
        var q=null;
        while(i<text.length&&depth>0){var cc=text[i];
          if(q){if(cc===q){if(text[i+1]===q)i++;else q=null;}}
          else if(cc==="'"||cc==='"'||cc==="`")q=cc;
          else if(cc==="(")depth++;else if(cc===")")depth--;
          i++;}
        if(depth>0)throw new Error("Detected CREATE TABLE "+name+" but its column list never closes — check the parentheses, or use native syntax.");
        var body=text.slice(start,i-1),parts=[],d=0,cur="";q=null;
        for(var j=0;j<body.length;j++){var ch=body[j];
          if(q){cur+=ch;if(ch===q){if(body[j+1]===q){cur+=body[j+1];j++;}else q=null;}continue;}
          if(ch==="'"||ch==='"'||ch==="`"){q=ch;cur+=ch;continue;}
          if(ch==="(")d++;if(ch===")")d--;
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
          if(/\bprimary\s+key\b/i.test(rest))pk.push(col[1]);
          cols.push({name:cname,token:col[1],type:(rest.match(/^[A-Za-z]+(?:\s+[A-Za-z]+)?(?:\s*\([^)]*\))?/)||[""])[0].trim(),notnull:/\bnot\s+null\b/i.test(rest)});
        });
        if(!cols.length)throw new Error("Detected CREATE TABLE "+name+" but found no columns inside it.");
        tables.push({name:name,cols:cols,pk:pk,span:[spanStart,i]});
      }
      return tables;
    }
    var tables=parseDDL(raw);
    if(!tables.length)return;
    var prose=raw;
    tables.slice().sort(function(a,b){return b.span[0]-a.span[0];}).forEach(function(t){prose=prose.slice(0,t.span[0])+" "+prose.slice(t.span[1]);});
    function hint(pats){for(var i=0;i<pats.length;i++){var m=prose.match(pats[i]);if(m)return m[1];}return null;}
    var target=tables[0];
    var keyHint=hint([/merge\s+on\s+([A-Za-z_][\w]*(?:\s*,\s*(?!columns?\b)[A-Za-z_][\w]*)*)/i,/key\s*(?:is|:|=)\s*([A-Za-z_][\w]*(?:\s*,\s*[A-Za-z_][\w]*)*)/i,/on\s+([A-Za-z_][\w]*_id)\b/i]);
    var keys=null,keyWhy="";
    if(keyHint){keys=keyHint.split(",").map(function(x){return x.trim();});keyWhy="key "+keys.join(", ")+" from your note";}
    else if(target.pk.length){keys=target.pk;keyWhy="key "+keys.join(", ")+" from PRIMARY KEY";}
    else{
      var cands=target.cols.filter(function(c){return /(^id$|_id$|_key$)/i.test(c.name);}).map(function(c){return c.token;});
      if(cands.length===1){keys=cands;keyWhy="assumed key "+cands[0]+" (only *_id column — verify)";}
      else throw new Error("Detected CREATE TABLE "+target.name+" ("+target.cols.length+" columns) but no PRIMARY KEY and "+(cands.length?("several key candidates: "+cands.join(", ")):"no *_id key candidate")+" — add a note like 'merge on order_id' or use native syntax: "+"target | staging | key | col1, col2");
    }
    var colNames=target.cols.map(function(c){return c.token;});
    var colPlain=target.cols.map(function(c){return c.name.toLowerCase();});
    var missing=keys.filter(function(k){return colNames.indexOf(k)<0&&colPlain.indexOf(k.replace(/^["`]|["`]$/g,"").toLowerCase())<0;});
    if(missing.length)throw new Error("Detected CREATE TABLE "+target.name+" but key column(s) "+missing.join(", ")+" are not in its columns ("+colNames.join(", ")+").");
    var stagingName=hint([/staging\s*(?:is|:|=)?\s*([A-Za-z_][\w.]*)/i,/stage\s*(?:is|:|=)?\s*([A-Za-z_][\w.]*)/i,/from\s+([A-Za-z_][\w.]*)/i]);
    var stagingWhy="";
    if(tables.length>1){stagingName=tables[1].name;stagingWhy="staging "+stagingName+" from second CREATE TABLE";}
    else if(stagingName){stagingWhy="staging "+stagingName+" from your note";}
    else{var base=target.name.split(".").pop();stagingName="stg_"+base;stagingWhy="assumed staging "+stagingName+" (verify)";}
    inp=target.name+" | "+stagingName+" | "+keys.join(", ")+" | "+colNames.join(", ");
    detected="-- Detected: CREATE TABLE "+target.name+" ("+colNames.length+" columns) — converted to target | staging | key | columns; "+keyWhy+"; "+stagingWhy+". Edit input to use native syntax.";
  })();

  if(!detected&&String(inp||"").indexOf("|")<0){
    var eraw=String(inp||"");
    var em=eraw.match(/merge\s+([A-Za-z_][\w.]*)\s+into\s+([A-Za-z_][\w.]*)\s+on\s+([A-Za-z_][\w]*(?:\s*,\s*(?!columns?\b)[A-Za-z_][\w]*)*)/i);
    var colsM=eraw.match(/columns?\s*[:=]?\s*([A-Za-z_][\w]*(?:\s*,\s*[A-Za-z_][\w]*)+)/i);
    function labE(n){var m=eraw.match(new RegExp(n+"\\s*[:=]\\s*([A-Za-z_][\\w.]*)","i"));return m?m[1]:null;}
    var tE=labE("target"),sE=labE("staging"),kE=labE("key");
    if(em||tE||sE){
      var tgt=em?em[2]:tE,stg=em?em[1]:sE,ky=em?em[3]:(kE||"");
      if(!colsM)throw new Error("Detected plain English (target "+(tgt||"?")+", staging "+(stg||"?")+", key "+(ky||"?")+") but no column list — add 'columns: order_id, customer_id, total' or use native syntax: target | staging | key | col1, col2");
      if(!tgt||!stg||!ky)throw new Error("Detected plain English but could not read target/staging/key — use 'merge <staging> into <target> on <key>, columns: col1, col2' or native syntax: target | staging | key | col1, col2");
      inp=tgt+" | "+stg+" | "+ky+" | "+colsM[1];
      detected="-- Detected: plain English — converted to target | staging | key | columns. Edit input to use native syntax.";
    }
  }
  var p=String(inp==null?"":inp).split("|").map(function(x){return x.trim();});
  if(p.length!==4||p.some(function(x){return !x;}))
    throw new Error("Use: target | staging | key | col1, col2, col3 (exactly four pipe-separated parts, key included in the column list).");
  var target=parseTable(p[0],"Target"),staging=parseTable(p[1],"Staging");
  if(target.key===staging.key)throw new Error("Target and staging are the same table ('"+p[0]+"') — a MERGE cannot upsert a table into itself; stage the batch in a separate table first.");
  var keys=colList(p[2],"key column",false);
  var cols=colList(p[3],"column",true); /* exact dupes collapse, first wins */
  if(!keys.length)throw new Error("Give at least one key column (comma-separated for a composite key).");
  var colSet={};cols.forEach(function(c){colSet[c.idKey]=c;});
  function hasCol(n){return cols.some(function(c){return c.name.toLowerCase()===n;});}
  var missing=keys.filter(function(k){return !colSet[k.idKey];});
  if(missing.length)throw new Error("Key column(s) "+missing.map(function(k){return k.name;}).join(", ")+" are not in the column list — the INSERT branch would write NULL keys. Add them to the list.");
  var keySet={};keys.forEach(function(k){keySet[k.idKey]=1;});
  var updCols=cols.filter(function(c){return !keySet[c.idKey];});
  if(mode!=="insert-only"&&!updCols.length)
    throw new Error("The column list holds only key columns, so there is nothing to UPDATE on a match. Add at least one non-key column (or pick insert-only mode).");
  if(!updCols.length&&mode==="insert-only"&&deletes!=="none")
    throw new Error("Insert-only with only key columns plus delete handling is a delete-sync, not an insert — pick SCD1 mode.");
  var order=null;
  if(elVal("sfOrder")){
    order=parseIdent(elVal("sfOrder"),"Order / watermark column");
    if(keySet[order.idKey])throw new Error("Order column '"+order.name+"' is a key column — it cannot order versions of the same key; pick a timestamp/sequence column.");
    if(mode!=="scd2"&&!colSet[order.idKey])
      throw new Error("Order column '"+order.name+"' is not in the column list — the late-arriving guard compares it on both staging and target, so it must be loaded. Add it to the list.");
  }
  var warehouse=null;
  if(elVal("sfWarehouse")){
    var wp=splitTop(elVal("sfWarehouse"),".");
    if(wp.length!==1)throw new Error("Task warehouse '"+elVal("sfWarehouse")+"' must be a single warehouse name, not a qualified path.");
    warehouse=parseIdent(wp[0],"Task warehouse");
  }
  /* Contradictions fail loudly instead of emitting silently wrong SQL. */
  if(deletes==="invalidate"&&mode!=="scd2")throw new Error("Invalidate-missing is SCD2 expiry — pick SCD2 mode, or hard/soft delete for SCD1.");
  if((deletes==="hard"||deletes==="soft")&&mode==="scd2")throw new Error("Hard/soft delete would destroy SCD2 history — pick invalidate-missing for SCD2, or SCD1 mode for hard/soft.");
  if(deletes!=="none"&&mode==="insert-only")throw new Error("Insert-only mode never touches matched/missing target rows, so delete handling '"+deletes+"' contradicts it — pick SCD1 or SCD2 mode.");
  if(change==="always"&&mode==="scd2")throw new Error("Change detection 'always' would expire and re-version every SCD2 row on every load — pick hash, md5 or column compare.");
  if(deletes==="soft"&&(hasCol("is_deleted")||hasCol("deleted_at")))
    throw new Error("Soft delete manages is_deleted/deleted_at itself — remove them from the column list or the UPDATE SET would assign them twice.");
  if(stream==="stream-task"&&hasCol("_is_delete"))throw new Error("Column '_is_delete' collides with the stream delete marker the generator adds — rename it.");
  if(mode==="scd2")["row_hash","effective_from","effective_to","is_current","_action","_effective_from"].forEach(function(b){
    if(hasCol(b))throw new Error("Column '"+b+"' collides with the SCD2 bookkeeping column of the same name — remove it from the list; the generator manages it.");});
  if(stream==="stream-task"){
    if(!warehouse)throw new Error("Stream + Task needs a task warehouse — fill in 'Task warehouse' (tasks do not run without one).");
    if(dedupe==="fail")throw new Error("Dedupe 'fail loudly' wraps the MERGE in a scripting block, which a Task body cannot be — pick dedupe latest for Stream + Task.");
    if(deletes==="hard"||deletes==="soft")throw new Error("A stream is a delta, not a snapshot: keys absent from the stream are NOT deleted, so '"+deletes+"' delete handling would wipe the target. Stream deletes are handled from METADATA$ACTION instead — set Deletes to none"+(mode==="scd2"?" or invalidate":"")+".");
    if(dedupe!=="latest")throw new Error("Stream + Task needs dedupe latest: an UPDATE in the stream arrives as a DELETE+INSERT pair, and without dedupe both rows match the same target row.");
    if(!order)throw new Error("Stream + Task needs an order/watermark column to pick the latest change per key from the stream window — fill in 'Order / watermark column'.");
  }
  var isStream=stream==="stream-task";
  var streamName=isStream?derived(staging,"_stream"):null;
  var taskName=isStream?derived(target,"_merge_task"):null;
  var srcTable=isStream?streamName:staging.sql;
  function sqls(list){return list.map(function(c){return c.sql;});}
  var keySql=sqls(keys),colSql=sqls(cols),updSql=sqls(updCols);
  var hashSql=mode==="scd2"&&order?updCols.filter(function(c){return c.idKey!==order.idKey;}).map(function(c){return c.sql;}):updSql;
  if(mode==="scd2"&&!hashSql.length)throw new Error("The only non-key column is the order column, so there is no tracked attribute to version — add a tracked column.");
  var loadNow=eff==="timestamp"?"current_timestamp()":"current_date";
  var openEnd=endMode==="null"?"null":(eff==="timestamp"?"timestamp '9999-12-31 00:00:00'":"date '9999-12-31'");
  /* Null-safe, separator-safe hash: array_construct keeps NULLs and types,
     to_varchar renders it as JSON (strings quoted/escaped), so ('a|b','c'),
     ('a','b|c'), (null,'~') and ('~',null) can never hash alike. Each
     column is referenced once. NOTE: this row_hash encoding is local to
     this tool — do not alternate loaders with a different hash encoding
     on the same dimension, or every row looks changed once. */
  function hashExpr(pre,list){
    var joined="to_varchar(array_construct("+list.map(function(c){return pre+c;}).join(", ")+"))";
    return change==="md5"?"md5("+joined+")":"sha2("+joined+", 256)";
  }
  function changeExpr(sPre,tPre){
    if(change==="columns")return "("+hashSql.map(function(c){return "not equal_null("+sPre+c+", "+tPre+c+")";}).join(" or ")+")";
    return hashExpr(sPre,hashSql)+" <> "+hashExpr(tPre,hashSql);
  }
  var notNullKeys=keySql.map(function(k){return "s."+k+" is not null";}).join(" and ");
  var orderBy=order?("s."+order.sql+" desc nulls last"):null;
  /* Deduped staging subquery. SCD1/insert-only keep staging's own columns
     (select *); SCD2 selects exactly keys+tracked(+order) and adds row_hash
     and the effective-from value so the union branches line up. */
  function dedupedSource(){
    var tie=!hashSql.length?keySql.map(function(k){return "s."+k;}).join(", "):(change==="hash"||change==="md5")?hashExpr("s.",hashSql)+" desc":hashSql.map(function(c){return "cast(s."+c+" as varchar)";}).join(", ");
    var qual=dedupe==="latest"
      ?" qualify row_number() over (partition by "+keySql.map(function(k){return "s."+k;}).join(", ")+" order by "+(orderBy?orderBy+", ":"")+tie+") = 1":"";
    if(mode==="scd2"){
      var sel=colSql.map(function(c){return "s."+c;});
      if(order&&!colSet[order.idKey])sel.push("s."+order.sql);
      if(change!=="columns")sel.push(hashExpr("s.",hashSql)+" as row_hash");
      var effExpr=order?(eff==="timestamp"?"cast(s."+order.sql+" as timestamp)":"cast(s."+order.sql+" as date)"):loadNow;
      sel.push(effExpr+" as _effective_from");
      if(isStream)sel.push("(s.metadata$action = 'DELETE' and not s.metadata$isupdate) as _is_delete");
      return "(select "+sel.join(", ")+" from "+srcTable+" s where "+notNullKeys+qual+")";
    }
    var star=isStream?"s.*, (s.metadata$action = 'DELETE' and not s.metadata$isupdate) as _is_delete":"s.*";
    return "(select "+star+" from "+srcTable+" s where "+notNullKeys+qual+")";
  }
  var head=[];
  head.push("-- Snowflake "+(mode==="scd2"?"SCD Type 2 load":mode==="insert-only"?"insert-only load":"SCD1 upsert")+": "+target.sql+"  (staging: "+staging.sql+")");
  head.push("-- Key: "+keys.map(function(k){return k.name;}).join(", ")+(keys.length>1?" (composite)":"")+" · columns: "+cols.map(function(c){return c.name;}).join(", "));
  if(dedupe==="latest")head.push("-- Duplicate staging keys: collapsed to one row per key with QUALIFY row_number()"+(order?" ordered by "+order.name+" desc":" — NO order column given, so the winner is deterministic but arbitrary; set the order/watermark column to make 'latest' mean latest")+".");
  else if(dedupe==="fail")head.push("-- Duplicate staging keys: the scripting guard below RAISEs before the MERGE if staging holds more than one row per key.");
  else head.push("-- Duplicate staging keys: NOT deduped. Snowflake errors when one target row matches several staging rows; the precheck below must return 0 rows or the load will fail (or, insert-only, silently insert duplicates).");
  head.push("-- NULL keys never match a MERGE join and would re-insert on every run, so staging rows with a NULL key are filtered out; the precheck counts them — fix them at source, do not let them vanish quietly.");
  if(order&&mode!=="scd2")head.push("-- Late-arriving guard: a matched row is only overwritten when staging "+order.name+" >= target "+order.name+"; older rows are dropped, not applied over newer data. Equal timestamps still apply (same-instant correction).");
  if(order&&mode==="scd2")head.push("-- Effective dating from staging "+order.name+"; a change whose effective value is not after the current version's effective_from is late/out-of-order and is NOT spliced into history — it is skipped here and needs a backfill splice, see the precheck.");
  if(mode==="scd2")head.push("-- Target must carry "+(change==="columns"?"effective_from, effective_to, is_current (no row_hash needed with column compare)":"row_hash, effective_from, effective_to, is_current")+" beside the listed columns.",
    "-- Ranges are half-open [effective_from, effective_to): the old version closes at the new version's start, so a fact joins with event "+(eff==="timestamp"?"timestamp":"date")+" >= effective_from and "+(endMode==="null"?"(effective_to is null or event < effective_to)":"event < effective_to")+"."+(eff==="date"?" Two changes on one day collapse to the last one — use timestamp dating if intraday history matters.":""),
    endMode==="null"?"-- Open end is NULL: is_current (not effective_to) identifies the current row.":"-- Open end is the 9999-12-31 sentinel: is_current and effective_to = sentinel both identify the current row.");
  if(deletes==="hard"||deletes==="soft"||(deletes==="invalidate"&&!isStream))
    head.push("-- FULL SNAPSHOT staging assumed for delete handling: target keys missing from "+staging.sql+" are "+(deletes==="hard"?"hard-deleted":deletes==="soft"?"soft-deleted (is_deleted/deleted_at must exist on the target)":"invalidated")+". If staging is really an incremental batch this deletes/expires every absent key — set Deletes to none.");
  if(isStream)head.push("-- Stream + Task: the stream captures INSERT/UPDATE/DELETE on "+staging.sql+" from creation time (existing rows are not replayed; backfill first, then create the stream).",
    "-- UPDATEs arrive as DELETE+INSERT pairs (metadata$isupdate) and are deduped to the latest per key; a true DELETE "+(mode==="scd2"?"expires the current version":mode==="insert-only"?"is ignored (insert-only)":"deletes the target row")+".",
    "-- Rows the late-arriving/change guards skip are still consumed from the stream — quarantine late data before enabling the task. The task is created suspended and resumed at the end; CREATE OR REPLACE TASK resets an existing task of the same name.");
  var lines=head.slice();
  /* Prechecks: real SELECTs, harmless to run, labelled must-be-empty. */
  if(!isStream){
    var dupWhat=dedupe==="latest"?"info: staging key groups collapsed by dedupe (rows here are expected if staging had duplicates)":"MUST return 0 rows";
    lines.push("",
      "-- Prechecks ("+dupWhat+" unless noted):",
      "select "+keySql.join(", ")+", count(*) as rows_per_key from "+staging.sql+" group by "+keySql.join(", ")+" having count(*) > 1;",
      "select count(*) as null_key_rows from "+staging.sql+" where "+keySql.map(function(k){return k+" is null";}).join(" or ")+"; -- must be 0",
      "select "+keySql.join(", ")+", count(*) as rows_per_key from "+target.sql+(mode==="scd2"?" where is_current":"")+" group by "+keySql.join(", ")+" having count(*) > 1; -- must be 0: duplicate "+(mode==="scd2"?"current versions":"target keys")+" break the MERGE");
    if(order&&mode!=="scd2")lines.push(
      "select s."+keySql.join(", s.")+", s."+order.sql+" as staging_"+order.name+", t."+order.sql+" as target_"+order.name+" from "+staging.sql+" s join "+target.sql+" t on "+keySql.map(function(k){return "t."+k+" = s."+k;}).join(" and ")+" where s."+order.sql+" < t."+order.sql+"; -- late rows the guard will drop");
    if(order&&mode==="scd2")lines.push(
      "select s."+keySql.join(", s.")+", s."+order.sql+" as staging_"+order.name+", t.effective_from from "+staging.sql+" s join "+target.sql+" t on "+keySql.map(function(k){return "t."+k+" = s."+k;}).join(" and ")+" and t.is_current where cast(s."+order.sql+" as "+eff+") <= t.effective_from; -- late/out-of-order rows skipped, needs a history splice");
    lines.push("");
  }
  var mergeLines=[];
  if(mode==="scd2"){
    var d=dedupedSource();
    var joinDT=keySql.map(function(k){return "t."+k+" = d."+k;}).join(" and ")+" and t.is_current";
    var diff=change==="columns"?changeExpr("d.","t."):"d.row_hash <> t.row_hash";
    var guard=order?"d._effective_from > t.effective_from":"t.effective_from <= "+loadNow;
    var expireCond=isStream?"(d._is_delete or ("+diff+"))":"("+diff+")";
    var insertCond=isStream?"not d._is_delete and (t."+keySql[0]+" is null or (("+diff+") and "+guard+"))"
      :"(t."+keySql[0]+" is null or (("+diff+") and "+guard+"))";
    var unionCols=colSql.map(function(c){return "d."+c;})
      .concat(change!=="columns"?["d.row_hash"]:[]).concat(["d._effective_from"]);
    mergeLines.push(
      "-- One MERGE expires and inserts: the USING side classifies each key as",
      "-- 'expire' (changed current row) or 'insert' (new key / new version); the",
      "-- ON clause only matches expire rows, so insert rows fall through to INSERT.",
      "MERGE INTO "+target.sql+" t",
      "USING (",
      "  select "+unionCols.join(", ")+", 'expire' as _action from "+d+" d join "+target.sql+" t on "+joinDT+" where "+expireCond+" and "+guard,
      "  union all",
      "  select "+unionCols.join(", ")+", 'insert' as _action from "+d+" d left join "+target.sql+" t on "+joinDT+" where "+insertCond,
      ") s ON "+keySql.map(function(k){return "t."+k+" = s."+k;}).join(" AND ")+" AND t.is_current AND s._action = 'expire'",
      "WHEN MATCHED THEN UPDATE SET effective_to = greatest(t.effective_from, s._effective_from), is_current = false",
      "WHEN NOT MATCHED THEN INSERT ("+colSql.join(", ")+(change!=="columns"?", row_hash":"")+", effective_from, effective_to, is_current) VALUES ("+colSql.map(function(c){return "s."+c;}).join(", ")+(change!=="columns"?", s.row_hash":"")+", s._effective_from, "+openEnd+", true);");
    if(deletes==="invalidate"&&!isStream)mergeLines.push("",
      "-- Invalidate keys missing from the full snapshot (cannot ride the MERGE:",
      "-- unchanged keys are absent from its USING side by design):",
      "update "+target.sql+" as t set effective_to = greatest(t.effective_from, "+loadNow+"), is_current = false",
      "where t.is_current and t.effective_from <= "+loadNow+" and not exists (select 1 from "+staging.sql+" s where "+keySql.map(function(k){return "s."+k+" = t."+k;}).join(" and ")+");");
  }else{
    var on=keySql.map(function(k){return "t."+k+" = s."+k;}).join(" AND ");
    mergeLines.push("MERGE INTO "+target.sql+" t",
      "USING "+dedupedSource()+" s ON "+on);
    if(isStream&&mode==="scd1")mergeLines.push("WHEN MATCHED AND s._is_delete THEN DELETE");
    if(mode==="scd1"){
      var conds=[];
      if(isStream)conds.push("not s._is_delete");
      if(change!=="always"){
        var ch=changeExpr("s.","t.");
        if(order)ch="("+ch+" or s."+order.sql+" > t."+order.sql+")"; /* watermark advance still updates, else a later stale row could pass the guard */
        conds.push(ch);
      }
      if(order)conds.push("s."+order.sql+" >= t."+order.sql);
      mergeLines.push("WHEN MATCHED"+(conds.length?" AND "+conds.join(" AND "):"")+" THEN UPDATE SET "+updSql.map(function(c){return c+" = s."+c;}).join(", ")+(deletes==="soft"?", is_deleted = false, deleted_at = null":""));
    }
    mergeLines.push("WHEN NOT MATCHED"+(isStream?" AND not s._is_delete":"")+" THEN INSERT ("+colSql.join(", ")+") VALUES ("+colSql.map(function(c){return "s."+c;}).join(", ")+")"+(deletes==="hard"||deletes==="soft"?"":";"));
    if(deletes==="hard")mergeLines.push("WHEN NOT MATCHED BY SOURCE THEN DELETE;");
    if(deletes==="soft")mergeLines.push("WHEN NOT MATCHED BY SOURCE AND not coalesce(t.is_deleted, false) THEN UPDATE SET is_deleted = true, deleted_at = current_timestamp();");
    if(change==="always"&&mode==="scd1")mergeLines.push("-- Note: 'always update' rewrites every matched row each load (downstream streams see churn); hash/column change detection skips unchanged rows.");
  }
  if(isStream){
    lines.push("create stream if not exists "+streamName+" on table "+staging.sql+";","",
      "create or replace task "+taskName,
      "  warehouse = "+warehouse.sql,
      "  schedule = '5 minute'",
      "  when system$stream_has_data('"+streamName.replace(/'/g,"''")+"')",
      "as");
    lines=lines.concat(mergeLines);
    lines.push("","alter task "+taskName+" resume;");
    return (detected?detected+"\n":"")+lines.join("\n");
  }
  if(dedupe==="fail"){
    lines.push("declare",
      "  dup_keys number;",
      "  dup_exception exception (-20001, 'Duplicate staging keys in "+staging.sql.replace(/'/g,"''")+" — dedupe staging to one row per key ("+keys.map(function(k){return k.name;}).join(", ")+") or pick dedupe latest');",
      "begin",
      "  dup_keys := (select count(*) from (select "+keySql.join(", ")+" from "+staging.sql+" group by "+keySql.join(", ")+" having count(*) > 1));",
      "  if (dup_keys > 0) then",
      "    raise dup_exception;",
      "  end if;");
    var txn=mode==="scd2"&&deletes==="invalidate";
    if(txn)lines.push("  begin transaction;");
    mergeLines.forEach(function(l){lines.push(l?"  "+l:l);});
    if(txn)lines.push("  commit;");
    lines.push("end;");
    return (detected?detected+"\n":"")+lines.join("\n");
  }
  if(mode==="scd2"&&deletes==="invalidate"&&!isStream){
    lines.push("begin transaction;");
    lines=lines.concat(mergeLines);
    lines.push("commit;");
    return (detected?detected+"\n":"")+lines.join("\n");
  }
  return (detected?detected+"\n":"")+lines.concat(mergeLines).join("\n");
 }});
