/* Stackpile tool: dbt-tests (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("dbt-tests",{id:"dbt-tests",cat:"Data Engineering",name:"dbt Tests Generator (schema.yml)",desc:"Generate a dbt schema.yml with sensible starter tests from a column list — unique + not_null on the primary key, not_null on foreign keys, accepted_values placeholders on status columns.",
 sample:"order_id: bigint\ncustomer_id: bigint\nemail: string\nstatus: string\ntotal: numeric\ncreated_at: timestamp",
 extras:'<label class="f" for="dtModel">Model name</label><input type="text" id="dtModel" value="orders">',
 run:function(inp){
   var model=(($("dtModel")&&$("dtModel").value.trim())||"orders");
   if(!/^[A-Za-z_][\w]*$/.test(model))throw new Error("Model name '"+model+"' is not a plain identifier.");
   var singular=/s$/i.test(model)&&!/ss$/i.test(model)&&!/us$/i.test(model)?model.replace(/s$/i,"")+"_id":model+"_id";
   var cols=[];
   inp.split("\n").forEach(function(l){
     var t=l.trim();if(!t||t.indexOf("#")===0||t.indexOf("--")===0)return;
     t.split(",").forEach(function(part){
       var name=part.split(":")[0].trim();
       if(name&&cols.indexOf(name)<0)cols.push(name);
     });
   });
   cols.forEach(function(c){if(!/^[A-Za-z_][\w]*$/.test(c))throw new Error("Column '"+c+"' is not a plain identifier — one 'name: type' per line.");});
   if(!cols.length)throw new Error("Add at least one column, one per line: name: type");
   var out=["version: 2","","models:","  - name: "+model,"    description: \"TODO — describe "+model+" in one line\"","    columns:"];
   cols.forEach(function(col){
     out.push("      - name: "+col);
     out.push("        description: \"\"");
     var tests=[];
     if(/^id$/i.test(col)||col.toLowerCase()===singular.toLowerCase())tests=["unique","not_null"];
     else if(/_id$/i.test(col))tests=["not_null"];
     else if(/email/i.test(col))tests=["not_null"];
     else if(/(status|state|type|category)$/i.test(col))tests=["not_null","accepted_values"];
     else if(/(created_at|updated_at|_date$|^date$)/i.test(col))tests=["not_null"];
     else if(/(total|amount|price|cost|revenue|balance)$/i.test(col))tests=["not_null"];
     if(tests.length){
       out.push("        data_tests:");
       tests.forEach(function(t){
         if(t==="accepted_values"){out.push("          - accepted_values:","              arguments:","                values: ['TODO_value_1', 'TODO_value_2']");}
         else out.push("          - "+t);
       });
       if(/_id$/i.test(col)&&!/^id$/i.test(col)&&col.toLowerCase()!==singular.toLowerCase())out.push("          # TODO: add a relationships test to the parent model for "+col);
     }
   });
   out.push("","# Starter tests only. accepted_values lists are placeholders, unique is only asserted on the primary key, and freshness/recency checks belong in a separate source/model config.");
   return out.join("\n");
 }});
