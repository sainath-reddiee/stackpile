/* Stackpile tool: dbt-schema (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("dbt-schema",{id:"dbt-schema",cat:"Data Engineering",name:"dbt Schema YAML Generator",desc:"Generate schema.yml with not_null and unique tests for a model — paste “model: col1, col2” and get tested docs scaffolding.",
 sample:"orders: order_id, customer_id, total, placed_on",
 run:function(inp){
   var raw=String(inp).trim();
   if(!raw)throw new Error("Use: model_name: col1, col2, col3  — enrich columns as 'status(placed,paid)', 'customer_id->customers.customer_id', 'total numeric'. Options after | : kind=model|source, database=raw, schema=shopify, loaded_at=loaded_at, freshness_warn_hours=12, freshness_error_hours=24");
   var segs=raw.split("|");
   var body=segs[0].trim();
   var opt={kind:"model",database:null,schema:null,loaded_at:null,warn:null,err:null};
   for(var i=1;i<segs.length;i++){
     var m=segs[i].trim().match(/^([a-z_]+)\s*=\s*(.+)$/);
     if(!m)throw new Error("Option '"+segs[i].trim()+"' is not key=value. Supported: kind, database, schema, loaded_at, freshness_warn_hours, freshness_error_hours.");
     var k=m[1],v=m[2].trim();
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
         var vals=c[1].split(",").map(function(s){return s.trim().replace(/^'|'$/g,"");});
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
   return L.join("\n");
 }});
