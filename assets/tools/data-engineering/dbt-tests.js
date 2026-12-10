/* Stackpile tool: dbt-tests (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("dbt-tests",{id:"dbt-tests",cat:"Data Engineering",name:"dbt Tests Generator (schema.yml)",desc:"Generate a dbt schema.yml with sensible starter tests from a column list — unique + not_null on the primary key, not_null on foreign keys, accepted_values placeholders on status columns.",
 sample:"order_id: bigint\ncustomer_id: bigint\nemail: string\nstatus: string\ntotal: numeric\ncreated_at: timestamp",
 extras:'<label class="f" for="dtModel">Model name</label><input type="text" id="dtModel" value="orders">',
 run:function(inp){
   var model=(($("dtModel")&&$("dtModel").value.trim())||"orders");
   var singular=model.replace(/s$/,"")+"_id";
   var cols=[];
   inp.split("\n").forEach(function(l){var p=l.split(":").map(function(x){return x.trim();});if(p[0])cols.push(p[0]);});
   if(!cols.length)throw new Error("Add at least one column, one per line: name: type");
   var out=["version: 2","","models:","  - name: "+model,"    description: \"TODO — describe "+model+" in one line\"","    columns:"];
   cols.forEach(function(col){
     out.push("      - name: "+col);
     out.push("        description: \"\"");
     var tests=[];
     if(col==="id"||col===singular)tests=["unique","not_null"];
     else if(/_id$/.test(col))tests=["not_null"];
     else if(/email/.test(col))tests=["not_null"];
     else if(/(status|state|type|category)$/.test(col))tests=["not_null","accepted_values"];
     else if(/(created_at|updated_at|_date$|^date$)/.test(col))tests=["not_null"];
     else if(/(total|amount|price|cost|revenue|balance)$/.test(col))tests=["not_null"];
     if(tests.length){
       out.push("        tests:");
       tests.forEach(function(t){
         if(t==="accepted_values"){out.push("          - accepted_values:","              values: ['TODO_value_1', 'TODO_value_2']");}
         else out.push("          - "+t);
       });
       if(/_id$/.test(col)&&col!=="id"&&col!==singular)out.push("          # TODO: add a relationships test to the parent model for "+col);
     }
   });
   out.push("","-- Starter tests only. accepted_values lists are placeholders, unique is only asserted on the primary key, and freshness/recency checks belong in a separate source/model config.");
   return out.join("\n");
 }});
