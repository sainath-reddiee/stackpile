/* Stackpile tool: dbt-tests (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("dbt-tests",{id:"dbt-tests",cat:"Data Engineering",name:"dbt Tests Generator (schema.yml)",desc:"Generate a dbt schema.yml with sensible starter tests from a column list — unique + not_null on the primary key, not_null on foreign keys, accepted_values placeholders on status columns.",
 sample:"order_id: bigint\ncustomer_id: bigint\nemail: string\nstatus: string\ntotal: numeric\ncreated_at: timestamp",
 extras:'<div class="row"><div><label class="f" for="dtModel">Model name</label><input type="text" id="dtModel" value="orders"></div>'
 +'<div><label class="f" for="dtKind">Generate</label><select id="dtKind"><option value="generic">generic tests (schema.yml)</option><option value="all">generic + singular + unit tests</option><option value="singular">singular tests (tests/*.sql)</option><option value="unit">unit tests (given / expect)</option></select></div>'
 +'<div><label class="f" for="dtSeverity">Severity</label><select id="dtSeverity"><option value="error">error (fail build)</option><option value="warn">warn</option></select></div></div>'
 +'<div class="row"><div><label class="f" for="dtKey">Business key (comma = composite)</label><input type="text" id="dtKey" placeholder="auto: &lt;model&gt;_id / id"></div>'
 +'<div><label class="f" for="dtSource">Upstream model (reconciliation / unit input)</label><input type="text" id="dtSource" placeholder="stg_orders"></div>'
 +'<div><label class="f" for="dtStore">store_failures</label><select id="dtStore"><option value="no">no</option><option value="yes">yes</option></select></div></div>'
 +'<label class="f" for="dtWhere">where filter (optional, applies to generic tests)</label><input type="text" id="dtWhere" placeholder="created_at >= \'2024-01-01\'">'
 +'<p class="hint">Per column: name: type · relationships: customer_id: bigint -&gt; customers.customer_id · accepted values: status: string [pending, paid, shipped]</p>',
 run:function(inp){
   function val(id){var e=$(id);return e&&e.value!=null?String(e.value).trim():"";}
   var model=val("dtModel")||"orders";
   if(!/^[A-Za-z_][\w]*$/.test(model))throw new Error("Model name '"+model+"' is not a plain identifier.");
   var kind=val("dtKind")||"generic";
   if(["generic","singular","unit","all"].indexOf(kind)<0)throw new Error("Unknown generate kind '"+kind+"'.");
   var severity=val("dtSeverity")||"error";
   if(["error","warn"].indexOf(severity)<0)throw new Error("Severity must be error or warn, got '"+severity+"'.");
   var store=val("dtStore")==="yes",where=val("dtWhere");
   var singular=/s$/i.test(model)&&!/ss$/i.test(model)&&!/us$/i.test(model)?model.replace(/s$/i,"")+"_id":model+"_id";
   var detectedNote="";
   if(/^\s*create\s+table/i.test(inp)){
     var dm=String(inp).match(/create\s+table\s+(?:if\s+not\s+exists\s+)?((?:[\w]+\s*\.\s*)?[\w]+)\s*\(([\s\S]*)\)\s*;?\s*$/i);
     if(!dm)throw new Error("Detected CREATE TABLE but it did not parse — use CREATE TABLE name (col type, col type), or one column per line: name: type");
     var dcols=[],dd=0,dcur="";
     for(var di=0;di<dm[2].length;di++){var dch=dm[2][di];if(dch==="(")dd++;else if(dch===")")dd--;
       if(dch===","&&dd===0){dcols.push(dcur);dcur="";}else dcur+=dch;}
     if(dcur.trim())dcols.push(dcur);
     inp=dcols.map(function(c){return c.trim();}).filter(function(c){return c&&!/^(primary|foreign|check|constraint|unique)\b/i.test(c);})
       .map(function(c){var cm=c.match(/^"?([A-Za-z_][\w]*)"?\s+([A-Za-z][\w]*(?:\s*\([^)]*\))?)/);return cm?cm[1]+": "+cm[2].toLowerCase():c.split(/\s+/)[0]+": string";}).join("\n");
     detectedNote="# Detected: CREATE TABLE DDL for "+dm[1].split(".").pop().trim()+" (types kept) — model name still comes from the Model name field ("+model+").";
   }else if(String(inp).indexOf(",")>0&&String(inp).split("\n")[0].indexOf(":")<0&&
       String(inp).split("\n")[0].split(",").every(function(h){return /^\s*"?[A-Za-z_][\w ]*"?\s*$/.test(h);})){
     var clines=String(inp).trim().split("\n").filter(function(l){return l.trim();});
     var headers=clines[0].split(",").map(function(h){return h.trim().replace(/^"|"$/g,"");});
     var row=clines[1]?clines[1].split(","):[];
     inp=headers.map(function(h,i){var v=(row[i]||"").trim();
       var ty=/^-?\d+$/.test(v)?"bigint":/^-?\d+\.\d+$/.test(v)?"numeric":/^\d{4}-\d{2}-\d{2}/.test(v)?"date":"string";
       return h+": "+ty;}).join("\n");
     detectedNote="# Detected: CSV header ("+headers.length+" columns"+(clines[1]?", types inferred from the first data row — verify before committing":"; no data rows, types assumed string")+") — model name from the Model name field ("+model+").";
   }
   var cols=[]; /* {name,type,rel:{model,field},values:[...]} */
   inp.split("\n").forEach(function(l){
     var t=l.trim();if(!t||t.indexOf("#")===0||t.indexOf("--")===0)return;
     (function(){var parts=[],dep=0,cur2="";
       for(var ci=0;ci<t.length;ci++){var cch=t[ci];
         if(cch==="("||cch==="[")dep++;else if(cch===")"||cch==="]")dep--;
         if(cch===","&&dep===0){parts.push(cur2);cur2="";}else cur2+=cch;}
       if(cur2.trim())parts.push(cur2);return parts;})().forEach(function(part){
       var p=part.trim();if(!p)return;
       var rel=null,values=null;
       var rm=p.match(/->\s*([A-Za-z_][\w]*)\.([A-Za-z_][\w]*)\s*$/);
       if(rm){rel={model:rm[1],field:rm[2]};p=p.slice(0,rm.index).trim();}
       else if(p.indexOf("->")>=0)throw new Error("Relationships syntax is: column: type -> parent_model.parent_column — got '"+p+"'.");
       var vm=p.match(/\[([^\]]*)\]\s*$/);
       if(vm){values=vm[1].split(",").map(function(s){return s.trim().replace(/^['"]|['"]$/g,"");}).filter(Boolean);
         if(!values.length)throw new Error("Accepted-values list is empty in '"+p+"'.");
         p=p.slice(0,vm.index).trim();}
       var cm=p.match(/^([A-Za-z_][\w]*)\s*(?::\s*([A-Za-z][\w]*(?:\s*\([^)]*\))?))?$/);
       if(!cm)throw new Error("Column '"+p+"' is not 'name: type' — one per line, optional -> parent.column or [values].");
       if(cols.some(function(c){return c.name.toLowerCase()===cm[1].toLowerCase();}))
         throw new Error("Duplicate column '"+cm[1]+"' (case-insensitive).");
       cols.push({name:cm[1],type:(cm[2]||"").toLowerCase(),rel:rel,values:values});
     });
   });
   if(!cols.length)throw new Error("Add at least one column, one per line: name: type");
   function findCol(name,label){
     var hit=cols.filter(function(c){return c.name.toLowerCase()===String(name).toLowerCase();})[0];
     if(!hit)throw new Error(label+" '"+name+"' is not one of the columns ("+cols.map(function(c){return c.name;}).join(", ")+").");
     return hit;
   }
   var keyCols=val("dtKey")?val("dtKey").split(",").map(function(s){return findCol(s.trim(),"Business key");}):null;
   if(!keyCols){
     var pk=cols.filter(function(c){return c.name.toLowerCase()===singular.toLowerCase();})[0]
       ||cols.filter(function(c){return /^id$/i.test(c.name);})[0];
     keyCols=pk?[pk]:[];
   }
   var tsCol=cols.filter(function(c){return /timestamp|datetime/.test(c.type)||/(_at|_ts)$/i.test(c.name);})[0];
   var dateCols=cols.filter(function(c){return /^date/.test(c.type)||/(_on|_date)$/i.test(c.name);});
   var moneyCols=cols.filter(function(c){return /(total|amount|price|cost|revenue|balance)$/i.test(c.name)&&/numeric|decimal|float|double|int|money/.test(c.type||"numeric");});
   var upstream=val("dtSource");
   if(upstream&&!/^[A-Za-z_][\w]*$/.test(upstream))throw new Error("Upstream model '"+upstream+"' is not a plain identifier.");
   function yq(s){return "'"+String(s).replace(/'/g,"''")+"'";}
   var sections=[];
   /* ---------- generic tests: schema.yml ---------- */
   if(kind==="generic"||kind==="all"){
     var out=["version: 2","","models:","  - name: "+model,"    description: \"TODO — describe "+model+" in one line\""];
     if(keyCols.length>1){
       out.push("    data_tests:",
         "      - unique_combination_of_columns:",
         "          arguments:",
         "            combination_of_columns: ["+keyCols.map(function(c){return c.name;}).join(", ")+"]",
         "          # dbt_utils generic test — or use the singular duplicate-key test (Generate: singular)");
     }
     out.push("    columns:");
     cols.forEach(function(col){
       out.push("      - name: "+col.name);
       if(col.type)out.push("        data_type: "+col.type);
       out.push("        description: \"\"");
       var tests=[]; /* {name,args:[lines]} */
       var isKey=keyCols.length===1&&keyCols[0]===col;
       var isKeyPart=keyCols.indexOf(col)>=0;
       if(isKey)tests.push({name:"unique"});
       if(isKey||isKeyPart)tests.push({name:"not_null"});
       else if(col.rel)tests.push({name:"not_null"});
       else if(/_id$/i.test(col.name))tests.push({name:"not_null"});
       else if(/email/i.test(col.name))tests.push({name:"not_null"});
       else if(col.values)tests.push({name:"not_null"});
       else if(/(status|state|type|category)$/i.test(col.name)&&(!col.type||/string|text|varchar|char/.test(col.type)))tests.push({name:"not_null"});
       else if(tsCol===col||dateCols.indexOf(col)>=0)tests.push({name:"not_null"});
       else if(moneyCols.indexOf(col)>=0)tests.push({name:"not_null"});
       if(col.values)tests.push({name:"accepted_values",args:["values: ["+col.values.map(yq).join(", ")+"]"]});
       else if(/(status|state|type|category)$/i.test(col.name)&&(!col.type||/string|text|varchar|char/.test(col.type)))
         tests.push({name:"accepted_values",args:["values: ['TODO_value_1', 'TODO_value_2']"],todo:true});
       if(col.rel)tests.push({name:"relationships",args:["to: ref('"+col.rel.model+"')","field: "+col.rel.field]});
       if(tests.length){
         out.push("        data_tests:");
         tests.forEach(function(t){
           var cfg=[];
           if(severity!=="error")cfg.push("severity: "+severity);
           if(store)cfg.push("store_failures: true");
           if(where)cfg.push("where: \""+where.replace(/"/g,'\\"')+"\"");
           if(!t.args&&!cfg.length){out.push("          - "+t.name);return;}
           out.push("          - "+t.name+":");
           if(t.args){out.push("              arguments:");t.args.forEach(function(a){out.push("                "+a);});}
           if(cfg.length){out.push("              config:");cfg.forEach(function(a){out.push("                "+a);});}
           if(t.todo)out.push("              # TODO: replace placeholder values with the real domain");
         });
       }
       if(/_id$/i.test(col.name)&&!isKey&&!isKeyPart&&!col.rel)
         out.push("        # TODO: relationships test — add '-> parent_model.parent_column' to this column line");
     });
     if(keyCols.length===1&&cols.some(function(c){return /^id$/i.test(c.name)&&c!==keyCols[0];}))
       out.push("    # NOTE: both 'id' and '"+keyCols[0].name+"' exist — unique is asserted only on "+keyCols[0].name+" (the grain). Set Business key if that is wrong.");
     sections.push(out.join("\n"));
   }
   /* ---------- singular tests: tests/*.sql ---------- */
   if(kind==="singular"||kind==="all"){
     var files=[];
     if(keyCols.length){
       var k=keyCols.map(function(c){return c.name;}).join(", ");
       files.push("-- tests/assert_"+model+"_no_duplicate_key.sql\n-- Singular test: fails (returns rows) when the business key repeats.\nselect "+k+", count(*) as row_count\nfrom {{ ref('"+model+"') }}\ngroup by "+k+"\nhaving count(*) > 1");
     }
     if(upstream){
       files.push("-- tests/assert_"+model+"_reconciles_with_"+upstream+".sql\n-- Singular test: row-count reconciliation vs upstream (tolerance 0 — adjust if filters legitimately drop rows).\nwith upstream as (select count(*) as n from {{ ref('"+upstream+"') }}),\n     downstream as (select count(*) as n from {{ ref('"+model+"') }})\nselect upstream.n as upstream_rows, downstream.n as downstream_rows\nfrom upstream, downstream\nwhere upstream.n <> downstream.n");
     }
     if(tsCol){
       files.push("-- tests/assert_"+model+"_fresh.sql\n-- Singular test: newest "+tsCol.name+" must be within 26 hours (daily load + slack). Adjust per SLA.\nselect max("+tsCol.name+") as latest_"+tsCol.name+"\nfrom {{ ref('"+model+"') }}\nhaving max("+tsCol.name+") < current_timestamp - interval '26 hours'  -- BigQuery: timestamp_sub(current_timestamp(), interval 26 hour)");
       files.push("-- tests/assert_"+model+"_no_future_"+tsCol.name+".sql\nselect *\nfrom {{ ref('"+model+"') }}\nwhere "+tsCol.name+" > current_timestamp");
     }
     dateCols.forEach(function(c){
       files.push("-- tests/assert_"+model+"_no_future_"+c.name+".sql\nselect *\nfrom {{ ref('"+model+"') }}\nwhere "+c.name+" > current_date");
     });
     cols.filter(function(c){return c.rel;}).forEach(function(c){
       files.push("-- tests/assert_"+model+"_"+c.name+"_no_orphans.sql\n-- Referential orphans (also covered by the generic relationships test; singular form lets you add filters).\nselect child."+c.name+"\nfrom {{ ref('"+model+"') }} as child\nleft join {{ ref('"+c.rel.model+"') }} as parent\n  on child."+c.name+" = parent."+c.rel.field+"\nwhere child."+c.name+" is not null and parent."+c.rel.field+" is null");
     });
     moneyCols.forEach(function(c){
       files.push("-- tests/assert_"+model+"_"+c.name+"_non_negative.sql\nselect *\nfrom {{ ref('"+model+"') }}\nwhere "+c.name+" < 0");
     });
     if(!files.length)throw new Error("No singular tests can be generated from these columns — add a business key, a timestamp column, relationships (-> parent.column), or an upstream model.");
     sections.push(files.join("\n\n"));
   }
   /* ---------- unit tests: given / expect ---------- */
   if(kind==="unit"||kind==="all"){
     var inputModel=upstream||("stg_"+model);
     function example(col,i){
       if(col.values)return col.values[i%col.values.length];
       if(/timestamp|datetime/.test(col.type)||/_at$/i.test(col.name))return "2024-01-0"+(i+1)+" 10:00:00";
       if(/^date/.test(col.type)||/_on$|_date$/i.test(col.name))return "2024-01-0"+(i+1);
       if(/bool/.test(col.type))return i===0;
       if(/int|numeric|decimal|float|double|money/.test(col.type))return (i+1)*(/_id$|^id$/i.test(col.name)?1:10);
       if(/email/i.test(col.name))return "user"+(i+1)+"@example.com";
       return col.name+"_"+(i+1);
     }
     function rowYaml(i,indent){
       var lines=[indent+"- {"+cols.map(function(c){
         var v=example(c,i);
         return c.name+": "+(typeof v==="string"?yq(v):v);
       }).join(", ")+"}"];

       return lines;
     }
     var u=["unit_tests:",
       "  - name: test_"+model+"_passthrough",
       "    description: \"TODO — state the business rule this unit test pins down\"",
       "    model: "+model,
       "    given:",
       "      - input: ref('"+inputModel+"')",
       "        rows:"];
     u=u.concat(rowYaml(0,"          "),rowYaml(1,"          "));
     u.push("    expect:","      rows:");
     u=u.concat(rowYaml(0,"        "),rowYaml(1,"        "));
     u.push("    # Edit given/expect rows to encode the real transformation (dedupe, status mapping, amount rules).",
       "    # Run: dbt test --select test_type:unit");
     sections.push(u.join("\n"));
   }
   return (detectedNote?detectedNote+"\n":"")+sections.join("\n\n");
 }});
