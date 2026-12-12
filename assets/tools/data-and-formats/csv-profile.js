/* Stackpile tool: csv-profile (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("csv-profile",{id:"csv-profile",cat:"Data & Formats",name:"CSV Profiler",desc:"Profile a CSV in-house: row count, per-column nulls, distinct values, min/max and a sample — the first check on any landed file.",
 sample:"id,name,total\n1,Asha,250\n2,Ravi,\n3,Asha,480\n4,,120",
 run:function(inp){
   var info=parseCSVInfo(inp),rows=info.rows;
   if(rows.length<2)throw new Error("CSV needs a header plus at least one row.");
   var head=rows[0],body=rows.slice(1),out=["Rows: "+body.length,"Columns: "+head.length,""];
   function isNull(v){var t=String(v==null?"":v).trim();return t===""||/^(null|n\/a|na|nil|none)$/i.test(t);}
   head.forEach(function(h,j){
     var vals=body.map(function(r){return r[j]===undefined?"":r[j];});
     var nonNull=vals.filter(function(v){return !isNull(v);});
     var distinct={}; nonNull.forEach(function(v){distinct[String(v).trim()]=1;});
     var nums=[],nonNum=0;
     nonNull.forEach(function(v){
       var t=String(v).trim();
       /* strict decimal only: hex (0x10), thousands separators and codes
          like 007 are not silently read as numbers */
       if(/^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?$/.test(t))nums.push(parseFloat(t));else nonNum++;
     });
     var line=h+": nulls "+(vals.length-nonNull.length)+"/"+vals.length+" · distinct "+Object.keys(distinct).length;
     if(nums.length){
       var mn=nums[0],mx=nums[0];
       for(var i=1;i<nums.length;i++){if(nums[i]<mn)mn=nums[i];if(nums[i]>mx)mx=nums[i];}
       line+=" · min "+mn+" · max "+mx;
       if(nonNum)line+=" · non-numeric: "+nonNum+" value(s) excluded from min/max";
     }
     else if(nonNull.length)line+=" · non-numeric: "+nonNum+" value(s) · e.g. "+String(nonNull[0]).trim();
     out.push(line);
   });
   out.push("","Nulls counted: empty, whitespace-only, and the literals NULL / N/A / NA / nil / none (any case). Min/max use strict decimal numbers only — hex, 1,000-style separators and leading-zero codes are reported as non-numeric, not guessed.");
   info.warnings.forEach(function(w){out.push("⚠ "+w);});
   return out.join("\n");
 }});
