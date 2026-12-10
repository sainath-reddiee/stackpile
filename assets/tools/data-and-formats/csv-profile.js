/* Stackpile tool: csv-profile (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("csv-profile",{id:"csv-profile",cat:"Data & Formats",name:"CSV Profiler",desc:"Profile a CSV in-house: row count, per-column nulls, distinct values, min/max and a sample — the first check on any landed file.",
 sample:"id,name,total\n1,Asha,250\n2,Ravi,\n3,Asha,480\n4,,120",
 run:function(inp){
   var rows=parseCSV(inp); if(rows.length<2)throw new Error("CSV needs a header plus at least one row.");
   var head=rows[0],body=rows.slice(1),out=["Rows: "+body.length,"Columns: "+head.length,""];
   head.forEach(function(h,j){
     var vals=body.map(function(r){return r[j]===undefined?"":r[j];});
     var nonNull=vals.filter(function(v){return v!=="";});
     var distinct={}; nonNull.forEach(function(v){distinct[v]=1;});
     var nums=nonNull.map(Number).filter(function(n){return !isNaN(n);});
     var line=h+": nulls "+(vals.length-nonNull.length)+"/"+vals.length+" · distinct "+Object.keys(distinct).length;
     if(nums.length===nonNull.length&&nums.length)line+=" · min "+Math.min.apply(null,nums)+" · max "+Math.max.apply(null,nums);
     else if(nonNull.length)line+=" · e.g. "+nonNull[0];
     out.push(line);
   });
   return out.join("\n");
 }});
