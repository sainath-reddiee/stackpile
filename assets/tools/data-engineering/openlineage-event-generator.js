/* Stackpile tool: openlineage-event-generator (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("openlineage-event-generator",{id:"openlineage-event-generator",cat:"Data Engineering",name:"OpenLineage Event Generator",desc:"Turn a SQL INSERT, a dbt model or a plain-English job description into OpenLineage START and COMPLETE events with inputs, outputs and facets.",
 sample:"insert into mart.order_summary (order_id, customer_id, total_amount)\nselect o.order_id, o.customer_id, sum(o.amount) as total_amount\nfrom raw.orders o\njoin raw.customers c on c.customer_id = o.customer_id\ngroup by 1, 2",
 extras:'<div class="row"><div><label class="f" for="olNamespace">Dataset namespace</label><input type="text" id="olNamespace" value="warehouse"></div><div><label class="f" for="olJob">Job name (optional override)</label><input type="text" id="olJob" value=""></div></div><p class="hint">Paste an INSERT/CREATE TABLE AS/MERGE, a dbt model with ref()/source(), key=value lines (job=, inputs=, outputs=), or English: “job orders_pipeline reads raw.orders and raw.customers, writes mart.order_summary”.</p>',
 run:function(inp){
  var text=String(inp==null?"":inp).trim();
  if(!text)throw new Error("Paste a SQL INSERT/CREATE TABLE AS, a dbt model (ref/source), key=value lines, or an English job description naming inputs and an output.");
  var nsEl=$("olNamespace"),jobEl=$("olJob");
  var namespace=nsEl&&String(nsEl.value||"").trim()?String(nsEl.value).trim():"warehouse";
  var jobOverride=jobEl?String(jobEl.value||"").trim():"";
  if(!/^[A-Za-z0-9][A-Za-z0-9_.\-:/]*$/.test(namespace))throw new Error("Namespace '"+namespace+"' is not a valid OpenLineage namespace (letters, digits, _ . - : / — e.g. warehouse, snowflake://acct, postgres://host:5432/db).");
  if(jobOverride&&!/^[A-Za-z0-9_][A-Za-z0-9_.\-]*$/.test(jobOverride))throw new Error("Job name '"+jobOverride+"' must be an identifier (letters, digits, _ . -).");

  var inputs=[],outputs=[],columns=[],job=null,kind=null,assumptions=[],integration=null,jobType=null;
  function normName(n){n=String(n).trim();
    if(/^"[^"]+"$/.test(n))return n.slice(1,-1).replace(/""/g,'"');
    if(/^`[^`]+`$/.test(n))return n.slice(1,-1);
    if(/^\[[^\]]+\]$/.test(n))return n.slice(1,-1);
    return n.replace(/["`[\]]/g,"");}
  function addInput(n){n=normName(n);if(n&&inputs.indexOf(n)<0)inputs.push(n);}
  function addOutput(n){n=normName(n);if(n&&outputs.indexOf(n)<0)outputs.push(n);}
  /* Blank string literals and comments (length-preserving) so 'from fake'
     or -- join fake can never invent an input dataset. */
  function maskSql(sql){var out="",i=0;
    while(i<sql.length){var two=sql.substr(i,2);
      if(two==="--"){var e=sql.indexOf("\n",i);e=e<0?sql.length:e;out+=sql.slice(i,e).replace(/[^\n]/g," ");i=e;continue;}
      if(two==="/*"){var e2=sql.indexOf("*/",i+2);e2=e2<0?sql.length:e2+2;out+=sql.slice(i,e2).replace(/[^\n]/g," ");i=e2;continue;}
      if(sql[i]==="'"){var j=i+1;while(j<sql.length){if(sql[j]==="'"){if(sql[j+1]==="'"){j+=2;continue;}j++;break;}j++;}
        out+=sql.slice(i,j).replace(/[^\n]/g," ");i=j;continue;}
      out+=sql[i];i++;}
    return out;}
  function splitTop(s){
    var parts=[],depth=0,cur="",q=null;
    for(var i=0;i<s.length;i++){var ch=s[i];
      if(q){cur+=ch;if(ch===q)q=null;continue;}
      if(ch==="'"||ch==='"'){q=ch;cur+=ch;continue;}
      if(ch==="(")depth++;if(ch===")")depth--;
      if(ch===","&&depth===0){parts.push(cur);cur="";}else cur+=ch;
    }
    if(cur.trim())parts.push(cur);
    return parts.map(function(p){return p.trim();}).filter(Boolean);
  }
  var QPART='(?:"[^"]+"|`[^`]+`|\\[[^\\]]+\\]|[A-Za-z_][A-Za-z0-9_$]*)';
  var IDENT=QPART+"(?:\\."+QPART+"){0,2}";
  var KEYWORDS={select:1,from:1,where:1,join:1,inner:1,left:1,right:1,full:1,cross:1,on:1,group:1,order:1,union:1,values:1,lateral:1,unnest:1,table:1,dual:1};

  function sqlInputs(rawSql){
    var sql=maskSql(rawSql);
    // CTE names are not datasets.
    var ctes={},m,cteRe=new RegExp("(?:\\bwith\\b|,)\\s*([A-Za-z_][A-Za-z0-9_]*)\\s*(?:\\([^)]*\\))?\\s+as\\s*\\(","gi");
    while((m=cteRe.exec(sql)))ctes[m[1].toLowerCase()]=1;
    var re=new RegExp("\\b(?:from|join)\\s+("+IDENT+")","gi");
    while((m=re.exec(sql))){
      var name=m[1];
      if(KEYWORDS[name.toLowerCase()]||ctes[name.toLowerCase()])continue;
      // A name immediately followed by '(' is a table function, not a dataset.
      var rest=sql.slice(re.lastIndex);
      if(/^\s*\(/.test(rest)){assumptions.push("'"+name+"(...)' looks like a table function — not emitted as an input dataset; add its real source table manually if it reads one.");continue;}
      addInput(name);
    }
  }
  function selectColumns(rawSql){
    var sql=maskSql(rawSql);
    var m=sql.match(/\bselect\b([\s\S]*?)\bfrom\b/i);
    if(!m)return;
    var list=m[1].replace(/^\s*distinct\s+/i,"");
    if(list.trim()==="*"||/\.\s*\*/.test(list)){assumptions.push("SELECT * — output schema facet omitted because column names are not in the paste; list columns explicitly to get a schema facet.");return;}
    splitTop(list).forEach(function(item){
      var alias=item.match(/\bas\s+["`]?([A-Za-z_][A-Za-z0-9_]*)["`]?\s*$/i);
      if(alias){columns.push(alias[1]);return;}
      var bare=item.match(new RegExp("^(?:[A-Za-z_][A-Za-z0-9_]*\\.)?([A-Za-z_][A-Za-z0-9_]*)$"));
      if(bare){columns.push(bare[1]);return;}
      var tail=item.match(/\s([A-Za-z_][A-Za-z0-9_]*)\s*$/);
      if(tail&&!/^(end|case|when|then|else)$/i.test(tail[1]))columns.push(tail[1]);
    });
    columns=columns.filter(function(c,i){return columns.indexOf(c)===i;});
  }

  var isDbt=/\{\{|\bref\s*\(|\bsource\s*\(/.test(text);
  var kvLines=text.split("\n").filter(function(l){return /^\s*(job|inputs?|outputs?|namespace|columns?)\s*[:=]/i.test(l);});
  var sqlHead=text.match(new RegExp("^\\s*(?:--[^\n]*\n\\s*)*(insert\\s+into|create\\s+(?:or\\s+replace\\s+)?(?:temp(?:orary)?\\s+)?table|merge\\s+into|select|with)\\b","i"));

  if(kvLines.length&&!isDbt&&!sqlHead){
    kind="key=value description";integration="CUSTOM";jobType="JOB";
    kvLines.forEach(function(l){
      var m=l.match(/^\s*(job|inputs?|outputs?|namespace|columns?)\s*[:=]\s*(.+)$/i);if(!m)return;
      var v=m[2].trim();
      if(/^job$/i.test(m[1]))job=v;
      else if(/^inputs?$/i.test(m[1]))splitTop(v).forEach(addInput);
      else if(/^outputs?$/i.test(m[1]))splitTop(v).forEach(addOutput);
      else if(/^namespace$/i.test(m[1]))namespace=v;
      else columns=splitTop(v);
    });
    text.split("\n").forEach(function(l){
      if(l.trim()&&!/^\s*(job|inputs?|outputs?|namespace|columns?)\s*[:=]/i.test(l))
        throw new Error("Line not understood in key=value input: \""+l.trim().slice(0,100)+"\" — use job=, inputs=, outputs=, namespace=, columns= only, or paste SQL/English instead.");
    });
  }else if(isDbt){
    kind="dbt model";integration="DBT";jobType="MODEL";
    var m;
    var refRe=/\bref\s*\(\s*['"]([^'"]+)['"]\s*(?:,\s*['"]([^'"]+)['"]\s*)?(?:,\s*version\s*=\s*(\d+)\s*)?\)/g;
    while((m=refRe.exec(text)))addInput((m[2]||m[1])+(m[3]?"_v"+m[3]:""));
    var srcRe=/\bsource\s*\(\s*['"]([^'"]+)['"]\s*,\s*['"]([^'"]+)['"]\s*\)/g;
    while((m=srcRe.exec(text)))addInput(m[1]+"."+m[2]);
    var alias=text.match(/\balias\s*=\s*['"]([^'"]+)['"]/);
    var modelComment=text.match(/--\s*(?:model|name)\s*[:=]\s*([A-Za-z_][A-Za-z0-9_]*)/i);
    var schemaM=text.match(/\bschema\s*=\s*['"]([^'"]+)['"]/);
    var clean=text.replace(/\{\{[\s\S]*?\}\}/g," __dbt_ref__ ");
    sqlInputs(clean.replace(/__dbt_ref__/g,""));
    selectColumns(clean);
    var model=alias?alias[1]:(modelComment?modelComment[1]:null);
    if(model){addOutput((schemaM?schemaM[1]+".":"")+model);job=model;}
    else{
      addOutput("REPLACE_WITH_MODEL_NAME");job="REPLACE_WITH_MODEL_NAME";
      assumptions.push("dbt paste names no model (no config alias= and no '-- model: name' comment), so the output dataset and job name are the placeholder REPLACE_WITH_MODEL_NAME — replace both with the model's file name (without .sql) before sending.");
    }
    if(schemaM&&alias)assumptions.push("Output qualified with config schema='"+schemaM[1]+"'; dbt's generate_schema_name may prefix it with the target schema — check the compiled relation name.");
  }else if(sqlHead){
    kind="SQL statement";integration="SQL";jobType="QUERY";
    var sql=maskSql(text.replace(/;\s*$/,""));
    var m2;
    if((m2=sql.match(new RegExp("\\binsert\\s+into\\s+("+IDENT+")\\s*(\\(([^)]*)\\))?","i")))){
      addOutput(m2[1]);
      if(m2[3])columns=splitTop(m2[3]).map(function(c){return c.replace(/["`[\]]/g,"");});
    }else if((m2=sql.match(new RegExp("\\bcreate\\s+(?:or\\s+replace\\s+)?(?:temp(?:orary)?\\s+)?table\\s+(?:if\\s+not\\s+exists\\s+)?("+IDENT+")","i")))){
      addOutput(m2[1]);
    }else if((m2=sql.match(new RegExp("\\bmerge\\s+into\\s+("+IDENT+")","i")))){
      addOutput(m2[1]);
      var using=sql.match(new RegExp("\\busing\\s+("+IDENT+")","i"));
      if(using&&!/^\(/.test(sql.slice(sql.toLowerCase().indexOf("using")+5).trim()))addInput(using[1]);
    }
    sqlInputs(sql);
    if(!columns.length)selectColumns(sql);
    if(!outputs.length){
      addOutput("REPLACE_WITH_OUTPUT_TABLE");
      assumptions.push("Bare SELECT with no INSERT/CREATE TABLE target — output dataset is the placeholder REPLACE_WITH_OUTPUT_TABLE; name the real target before sending, or paste the full INSERT statement.");
    }
    job="sql_"+outputs[0].split(".").pop().replace(/[^A-Za-z0-9_]/g,"_");
    assumptions.push("Job name '"+job+"' derived from the output table — rename it to your scheduler/orchestrator job name so runs group together in the lineage UI.");
  }else{
    // Plain English: "job X reads A and B, writes C" / "loads A into C" / "from A to C"
    kind="plain-English job description";integration="CUSTOM";jobType="JOB";
    var t=" "+text.replace(/\s+/g," ")+" ";
    var jm=t.match(/\b(?:job|pipeline|task|model|dag)\s+(?:called\s+|named\s+)?([A-Za-z_][A-Za-z0-9_.\-]*)/i);
    if(jm&&!/^(reads|writes|loads|that|which|the|a|an)$/i.test(jm[1]))job=jm[1];
    function nameList(s){
      return s.split(/\s*(?:,| and |&|\+)\s*/).map(function(x){
        return x.trim().replace(/^(the|a|an|table|tables|dataset|datasets)\s+/i,"").replace(/[."'`]+$/,"").split(/\s+/)[0];
      }).filter(function(x){return new RegExp("^"+IDENT+"$").test(x)&&!/^(snowflake|postgres|bigquery|daily|hourly)$/i.test(x);});
    }
    var inM=t.match(/\b(?:reads?|reading|inputs?|sources?|from|consumes?|uses?)\s+(?:from\s+)?([^;]+?)(?=\s+(?:and\s+)?(?:writes?|writing|loads?|loading|outputs?|produces?|into|to)\b|;|\.\s|$)/i);
    var outM=t.match(/\b(?:writes?|writing|outputs?|produces?|loads?\s+into|into|target(?:\s+is)?|destination(?:\s+is)?)\s+([^;]+?)(?=;|\.\s|$)/i);
    if(inM)nameList(inM[1]).forEach(addInput);
    if(outM)nameList(outM[1]).slice(0,1).forEach(addOutput);
    var engine=t.match(/\b(snowflake|bigquery|postgres(?:ql)?|redshift|databricks|spark|duckdb)\b/i);
    if(engine&&namespace==="warehouse"){namespace=engine[1].toLowerCase();assumptions.push("Namespace set to '"+namespace+"' from the engine named in the description — real OpenLineage namespaces are usually a connection URI (e.g. snowflake://account); set the field above to yours.");}
    if(!inputs.length&&!outputs.length)
      throw new Error("Could not find inputs or an output in: \""+text.slice(0,120)+"\". Try: \"job orders_pipeline reads raw.orders and raw.customers, writes mart.order_summary\" — or paste the SQL/dbt model itself, which needs no guessing.");
  }

  if(jobOverride){job=jobOverride;}
  if(!job){
    if(outputs.length)job=outputs[0].split(".").pop();
    else throw new Error("No job name and no output dataset found — name the job (job=... or the Job name field) and at least one output.");
    assumptions.push("Job name '"+job+"' taken from the output dataset name.");
  }
  if(!outputs.length)throw new Error("No output dataset found — OpenLineage events need at least one output. Name the target table (INSERT INTO ..., writes ..., or outputs=...).");
  if(!inputs.length)assumptions.push("No input datasets found — events carry an empty inputs array. If this job reads tables, add them (FROM/JOIN, ref()/source(), or inputs=) or the lineage graph will show this output appearing from nowhere.");
  inputs.forEach(function(n){
    if(outputs.indexOf(n)>=0)assumptions.push("'"+n+"' is both an input and the output (self-referencing load) — kept as-is; that is correct for incremental merges into the same table.");
  });
  columns.forEach(function(c){
    if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(c))throw new Error("Column name '"+c+"' is not a valid identifier — check the INSERT column list / select aliases.");
  });

  var PRODUCER="https://stackpile.dev",SCHEMA="https://openlineage.io/spec/2-0-2/OpenLineage.json";
  var runId="00000000-0000-4000-8000-000000000000";
  var now=new Date().toISOString();
  function dataset(name,withSchema){
    var d={namespace:namespace,name:name};
    if(withSchema&&columns.length)
      d.facets={schema:{_producer:PRODUCER,_schemaURL:"https://openlineage.io/spec/facets/1-1-1/SchemaDatasetFacet.json",
        fields:columns.map(function(c){return {name:c};})}};
    return d;
  }
  function event(type){
    var jobFacets={
      jobType:{_producer:PRODUCER,_schemaURL:"https://openlineage.io/spec/facets/2-0-3/JobTypeJobFacet.json",
        processingType:"BATCH",integration:integration,jobType:jobType}
    };
    if(kind==="SQL statement")
      jobFacets.sql={_producer:PRODUCER,_schemaURL:"https://openlineage.io/spec/facets/1-0-2/SQLJobFacet.json",query:text};
    return {
      eventType:type,eventTime:now,producer:PRODUCER,schemaURL:SCHEMA,
      run:{runId:runId},
      job:{namespace:namespace,name:job,facets:jobFacets},
      inputs:inputs.map(function(n){return dataset(n,false);}),
      outputs:outputs.map(function(n){return dataset(n,true);})
    };
  }
  var out=["Detected: "+kind+" — job '"+job+"', namespace '"+namespace+"', inputs ["+(inputs.join(", ")||"none")+"], outputs ["+outputs.join(", ")+"]"+
    (columns.length?", output columns ["+columns.join(", ")+"] (names only — types were not in the paste, so the schema facet omits them)":"")+"."];
  assumptions.forEach(function(a){out.push("Assumption: "+a);});
  out.push("Placeholders you must replace: run.runId is "+runId+" — generate one fresh UUIDv4 per run and use the SAME id in START and COMPLETE. eventTime is the generation time ("+now+") for both events — set START to the real start and COMPLETE to the real end. producer is this tool's URL — set it to your integration's URI.",
    "","--- OpenLineage events (POST each object to your backend, e.g. /api/v1/lineage) ---",
    JSON.stringify([event("START"),event("COMPLETE")],null,2),
    "","On failure send the same shape with eventType FAIL (and an errorMessage run facet) instead of COMPLETE — a START with no terminal event leaves the run hanging in every lineage UI.");
  return out.join("\n");
 }});
