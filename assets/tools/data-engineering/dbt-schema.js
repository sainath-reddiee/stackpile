/* Stackpile tool: dbt-schema (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("dbt-schema",{id:"dbt-schema",cat:"Data Engineering",name:"dbt Schema YAML Generator",desc:"Generate schema.yml with not_null and unique tests for a model — paste “model: col1, col2” and get tested docs scaffolding.",
 sample:"orders: order_id, customer_id, total, placed_on",
 run:function(inp){
   var raw=String(inp).trim(),detectedNote="";
   if(/^create\s+table/i.test(raw)){
     var dm=raw.match(/create\s+table\s+(?:if\s+not\s+exists\s+)?((?:[\w]+\s*\.\s*)?[\w]+)\s*\(([\s\S]*)\)\s*;?\s*$/i);
     if(!dm)throw new Error("Detected CREATE TABLE but it did not parse — use CREATE TABLE name (col type, col type), or native: orders: order_id, total");
     var dcols=[],ddepth=0,dcur="";
     for(var di=0;di<dm[2].length;di++){var dch=dm[2][di];if(dch==="(")ddepth++;else if(dch===")")ddepth--;
       if(dch===","&&ddepth===0){dcols.push(dcur);dcur="";}else dcur+=dch;}
     if(dcur.trim())dcols.push(dcur);
     var dparts=dcols.map(function(c){return c.trim();}).filter(function(c){return c&&!/^(primary|foreign|check|constraint|unique)\b/i.test(c);})
       .map(function(c){var cm=c.match(/^"?([A-Za-z_][\w]*)"?\s+([A-Za-z][\w]*(?:\s*\([^)]*\))?)/);return cm?cm[1]+" "+cm[2].toLowerCase():c.split(/\s+/)[0];});
     if(!dparts.length)throw new Error("Detected CREATE TABLE "+dm[1]+" but found no columns inside it.");
     detectedNote="# Detected: CREATE TABLE DDL ("+dparts.length+" columns, types kept as comments) — converted to native syntax.";
     raw=dm[1].split(".").pop().trim()+": "+dparts.join(", ");
   }else if(raw.indexOf(",")>0&&raw.indexOf(":")<0&&raw.split("\n")[0].split(",").every(function(h){return /^\s*"?[A-Za-z_][\w ]*"?\s*$/.test(h);})){
     var headers=raw.split("\n")[0].split(",").map(function(h){return h.trim().replace(/^"|"$/g,"");});
     detectedNote="# Detected: CSV header ("+headers.length+" columns) — model name assumed my_table (rename it); types unknown, none invented.";
     raw="my_table: "+headers.join(", ");
   }
   if(!raw)throw new Error("Use: model_name: col1, col2, col3  — enrich columns as 'status(placed,paid)', 'customer_id->customers.customer_id', 'total numeric'. Options after | : kind=model|source, database=raw, schema=shopify, loaded_at=loaded_at, freshness_warn_hours=12, freshness_error_hours=24");
   var segs=raw.split("|");
   var body=segs[0].trim();
   var opt={kind:"model",database:null,schema:null,loaded_at:null,warn:null,err:null};
   var optPairs=[];
   for(var i=1;i<segs.length;i++){
     var seg=segs[i].trim(),pairs=[...seg.matchAll(/([a-z_]+)\s*=\s*([^\s,]+)/g)];
     if(!pairs.length||seg.replace(/([a-z_]+)\s*=\s*([^\s,]+)/g,"").replace(/[\s,]/g,""))
       throw new Error("Option '"+seg+"' is not key=value. Supported: kind, database, schema, loaded_at, freshness_warn_hours, freshness_error_hours — e.g. | kind=source, database=raw");
     pairs.forEach(function(pr){optPairs.push([pr[1],pr[2]]);});
   }
   for(var oi=0;oi<optPairs.length;oi++){
     var k=optPairs[oi][0],v=optPairs[oi][1];
     if(k==="kind"){
       if(v!=="model"&&v!=="source")throw new Error("kind='"+v+"' must be model or source.");
       opt.kind=v;
     }else if(k==="database"||k==="schema"){
       if(!/^[A-Za-z_][\w]*$/.test(v))throw new Error(k+"='"+v+"' is not a plain identifier.");
       opt[k]=v;
     }else if(k==="loaded_at"){
       if(!/^[A-Za-z_][\w]*$/.test(v))throw new Error("loaded_at='"+v+"' is not a plain column name.");
       opt.loaded_at=v;
     }else if(k==="freshness_warn_hours"||k==="freshness_error_hours"){
       if(!/^\d+(\.\d+)?$/.test(v)||+v<=0)throw new Error(k+"='"+v+"' must be a positive number of hours.");
       opt[k==="freshness_warn_hours"?"warn":"err"]=+v;
     }else throw new Error("Unknown option '"+k+"'. Supported: kind, database, schema, loaded_at, freshness_warn_hours, freshness_error_hours.");
   }
   if(opt.warn!==null&&opt.err!==null&&opt.err<=opt.warn)
     throw new Error("freshness_error_hours ("+opt.err+") must be greater than freshness_warn_hours ("+opt.warn+").");
   var mm=body.match(/^([A-Za-z_][\w]*)\s*:\s*([\s\S]+)$/);
   if(!mm)throw new Error("Use: model_name: col1, col2, col3");
   var model=mm[1];
   /* split columns, paren-aware for accepted values */
   var parts=[],depth=0,cur="";
   for(var j=0;j<mm[2].length;j++){
     var ch=mm[2][j];
     if(ch==="(")depth++;
     else if(ch===")")depth--;
     if(ch===","&&depth===0){parts.push(cur);cur="";}
     else cur+=ch;
   }
   if(depth!==0)throw new Error("Unbalanced parentheses in the column list — accepted values look like status(placed,paid,shipped).");
   if(cur.trim())parts.push(cur);
   parts=parts.map(function(s){return s.trim();}).filter(Boolean);
   if(!parts.length)throw new Error("List at least one column.");
   var cols=[],seen={};
   parts.forEach(function(part){
     var col={name:null,type:null,values:null,ref:null};
     var rest=part;
     var nm=rest.match(/^([A-Za-z_][\w]*)\s*/);
     if(!nm)throw new Error("Column '"+part+"' does not start with a plain column name.");
     col.name=nm[1];rest=rest.slice(nm[0].length).trim();
     var low=col.name.toLowerCase();
     if(seen[low])throw new Error("Duplicate column '"+col.name+"' (case-insensitive) — dbt would emit two entries for one column; keep one spelling.");
     seen[low]=1;
     while(rest){
       var c;
       if(c=rest.match(/^->\s*([A-Za-z_][\w]*)\.([A-Za-z_][\w]*)\s*/)){
         col.ref={to:c[1],field:c[2]};
       }else if(c=rest.match(/^\(([^)]*)\)\s*/)){
         var vals=[],vcur="",vq=null;
         for(var vi=0;vi<c[1].length;vi++){var vch=c[1][vi];
           if(vq){if(vch===vq)vq=null;else vcur+=vch;continue;}
           if(vch==="'"||vch==='"'){vq=vch;continue;}
           if(vch===","){vals.push(vcur.trim());vcur="";}else vcur+=vch;}
         if(vq)throw new Error("Column '"+col.name+"': unbalanced quote in accepted values.");
         vals.push(vcur.trim());
         if(vals.some(function(x){return !x;}))throw new Error("Column '"+col.name+"': accepted-values list has an empty value.");
         var vseen={};
         vals.forEach(function(x){
           if(vseen[x])throw new Error("Column '"+col.name+"': accepted value '"+x+"' is listed twice.");
           vseen[x]=1;
         });
         col.values=vals;
       }else if(c=rest.match(/^([A-Za-z]+(?:\([^)]*\))?)\s*/)){
         if(col.type)throw new Error("Column '"+col.name+"': unexpected extra token '"+c[1]+"'. Shape: name [type] [(values)] [->model.column].");
         col.type=c[1].toLowerCase();
       }else{
         throw new Error("Column '"+col.name+"': cannot parse '"+rest+"'. Shape: name [type] [(values)] [->model.column].");
       }
       rest=rest.slice(c[0].length).trim();
     }
     cols.push(col);
   });
   if(opt.loaded_at&&!seen[opt.loaded_at.toLowerCase()])
     throw new Error("loaded_at='"+opt.loaded_at+"' is not one of the listed columns — freshness would reference a column that does not exist.");
   /* ---- exactly one primary key gets unique ---- */
   var stem=model.replace(/s$/i,"").toLowerCase();
   var pk=null;
   cols.forEach(function(c){if(!pk&&c.name.toLowerCase()==="id")pk=c;});
   if(!pk)cols.forEach(function(c){if(!pk&&c.name.toLowerCase()===stem+"_id")pk=c;});
   if(!pk&&/_id$/i.test(cols[0].name))pk=cols[0];
   function yamlVal(s){
     return /^[A-Za-z0-9_][\w .-]*$/.test(s)&&!/^(true|false|null|yes|no|on|off|\d+(\.\d+)?)$/i.test(s)?s:JSON.stringify(s);
   }
   var NUMERIC=/^(bigint|int|integer|smallint|decimal|numeric|number|float|double|real)/;
   var L=["version: 2",""];
   var ind;
   if(opt.kind==="source"){
     L.push("sources:");
     L.push("  - name: "+(opt.schema||model));
     if(opt.database)L.push("    database: "+opt.database);
     if(opt.schema)L.push("    schema: "+opt.schema);
     if(opt.loaded_at||opt.warn!==null||opt.err!==null){
       if(!opt.loaded_at)throw new Error("Freshness needs loaded_at=<timestamp column> so dbt knows what to measure.");
       L.push("    loaded_at_field: "+opt.loaded_at);
       L.push("    freshness:");
       L.push("      warn_after: {count: "+(opt.warn===null?12:opt.warn)+", period: hour}");
       L.push("      error_after: {count: "+(opt.err===null?24:opt.err)+", period: hour}");
     }
     L.push("    tables:");
     L.push("      - name: "+model);
     L.push("        description: \"TODO: describe "+model+"\"");
     L.push("        columns:");
     ind="          ";
   }else{
     if(opt.database||opt.schema||opt.loaded_at||opt.warn!==null||opt.err!==null)
       throw new Error("database/schema/loaded_at/freshness options only apply to kind=source; a model schema.yml does not carry them.");
     L.push("models:");
     L.push("  - name: "+model);
     L.push("    description: \"TODO: describe "+model+"\"");
     L.push("    columns:");
     ind="      ";
   }
   cols.forEach(function(c){
     L.push(ind+"- name: "+c.name);
     L.push(ind+"  description: \"\""+(c.type?"  # "+c.type:""));
     var tests=[];
     if(c===pk)tests.push("unique","not_null");
     else if(c.ref)tests.push("not_null");
     else if(/_id$/i.test(c.name))tests.push("not_null");
     else if(/(_at|_on|_date)$/i.test(c.name)||/^(date|created|updated|loaded)/i.test(c.name))tests.push("not_null");
     else if(/(^|_)(total|amount|price|cost|revenue|quantity|qty|count)$/i.test(c.name)&&(!c.type||NUMERIC.test(c.type)))tests.push("not_null");
     else if(/^is_|^has_/i.test(c.name)&&(!c.type||/^(boolean|bool)/.test(c.type)))tests.push("not_null");
     if(tests.length||c.values||c.ref){
       L.push(ind+"  data_tests:");
       tests.forEach(function(t){L.push(ind+"    - "+t);});
       if(c.values){
         L.push(ind+"    - accepted_values:");
         L.push(ind+"        values: ["+c.values.map(yamlVal).join(", ")+"]");
       }
       if(c.ref){
         L.push(ind+"    - relationships:");
         L.push(ind+"        to: ref('"+c.ref.to+"')");
         L.push(ind+"        field: "+c.ref.field);
       }
     }else if(/(^|_)(status|state|type|category|channel|source)$/i.test(c.name)){
       L.push(ind+"  # TODO: add an accepted_values test — paste the column as "+c.name+"(value1,value2) to generate it");
     }
   });
   if(!pk)L.push("# NOTE: no id / "+stem+"_id column found, so no unique test was asserted — add the grain column or a unique_combination_of_columns test.");
   return (detectedNote?detectedNote+"\n":"")+L.join("\n");
 }});
