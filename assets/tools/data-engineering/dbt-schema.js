/* Stackpile tool: dbt-schema (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("dbt-schema",{id:"dbt-schema",cat:"Data Engineering",name:"dbt Schema YAML Generator",desc:"Generate schema.yml with not_null and unique tests for a model — paste “model: col1, col2” and get tested docs scaffolding.",
 sample:"orders: order_id, customer_id, total, placed_on",
 run:function(inp){
   var m=inp.trim().match(/^([^:]+):\s*(.+)$/); if(!m)throw new Error("Use: model_name: col1, col2, col3");
   var model=m[1].trim(),cols=m[2].split(",").map(function(c){return c.trim();}).filter(Boolean);
   if(!/^[A-Za-z_][\w]*$/.test(model))throw new Error("Model name '"+model+"' is not a plain identifier.");
   cols.forEach(function(c){if(!/^[A-Za-z_][\w]*$/.test(c))throw new Error("Column '"+c+"' is not a plain identifier.");});
   cols=cols.filter(function(c,i){return cols.indexOf(c)===i;});
   if(!cols.length)throw new Error("List at least one column.");
   var lines=["version: 2","","models:","  - name: "+model,"    description: \"TODO: describe "+model+"\"","    columns:"];
   cols.forEach(function(c,i){
     lines.push("      - name: "+c);
     lines.push("        description: \"\"");
     if(i===0)lines.push("        data_tests: [unique, not_null]");
     else if(/_id$/i.test(c)||/(^|_)(date|placed_on|created_at|updated_at|loaded_at)$/i.test(c)||/(_on|_at)$/i.test(c))lines.push("        data_tests: [not_null]");
   });
   return lines.join("\n");
 }});
