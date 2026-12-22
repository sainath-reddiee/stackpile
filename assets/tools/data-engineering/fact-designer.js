/* Stackpile tool: fact-designer (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("fact-designer",{id:"fact-designer",cat:"Data Engineering",name:"Fact Table Designer (Grain & Measures)",desc:"Design a dimensional fact table properly: declare the grain, classify every measure as additive, semi-additive or non-additive, and get the CREATE TABLE plus the grain statement every design review asks for.",
 sample:"fct_sales | one row per order line | revenue:additive, quantity:additive, balance:semi, margin_pct:non",
 run:function(inp){
   var p=String(inp||"").split("|").map(function(x){return x.trim();});
   if(p.length<3||p.length>4)throw new Error("Use: fact_table | grain statement | measure:additivity, measure:additivity (additive / semi / non) | optional dimension keys (comma list)");
   var f=p[0],grain=p[1].replace(/\s*\n\s*/g," ");
   if(!/^[A-Za-z_][\w]*(\.[A-Za-z_][\w]*)?$/.test(f))throw new Error("Fact table name \""+f+"\" is not a valid identifier (letters, digits, underscores; optionally schema.table). Nothing unvalidated goes into generated DDL.");
   if(!grain)throw new Error("Declare the grain — one sentence, e.g. \"one row per order line\". A fact table without a declared grain cannot be reviewed.");
   var KINDS={additive:"additive",semi:"semi","semi-additive":"semi",semiadditive:"semi",non:"non","non-additive":"non",nonadditive:"non"};
   var TYPES=/^(int|integer|bigint|smallint|double|float|real|decimal\(\d{1,2},\d{1,2}\)|numeric\(\d{1,2},\d{1,2}\))$/i;
   function splitTop(s){var parts=[],depth=0,cur="";for(var i=0;i<s.length;i++){var ch=s[i];if(ch==="(")depth++;else if(ch===")")depth--;if(ch===","&&depth===0){parts.push(cur);cur="";}else cur+=ch;}if(depth!==0)throw new Error("Unbalanced parentheses in: "+s);if(cur.trim())parts.push(cur);return parts;}
   var seen={},ms=splitTop(p[2]).map(function(x){return x.trim();}).filter(Boolean).map(function(x){
     var kv=x.split(":").map(function(y){return y.trim();});
     var name=kv[0];
     if(!/^[A-Za-z_][\w]*$/.test(name))throw new Error("Measure name \""+name+"\" is not a valid identifier (letters, digits, underscores).");
     if(kv.length<2||!kv[1])throw new Error("Measure \""+name+"\" has no additivity — classify it explicitly: "+name+":additive, "+name+":semi or "+name+":non. Unclassified measures become wrong dashboard numbers.");
     var kind=KINDS[kv[1].toLowerCase()];
     if(!kind)throw new Error("Measure \""+name+"\" has unknown additivity \""+kv[1]+"\" — use additive, semi (semi-additive) or non (non-additive). It will not be silently treated as additive.");
     var type="decimal(18,2)";
     if(kv.length>2){
       if(kv.length>3||!TYPES.test(kv[2]))throw new Error("Measure \""+name+"\" has unsupported type \""+(kv[2]||"")+"\" — use int, bigint, double, or decimal(p,s) e.g. "+name+":additive:bigint.");
       type=kv[2].toLowerCase();
     }
     var k=name.toLowerCase();
     if(seen[k])throw new Error("Measure \""+name+"\" is listed twice — each measure column should appear once.");
     seen[k]=1;
     return {name:name,kind:kind,type:type};
   });
   if(!ms.length)throw new Error("List at least one measure, e.g. revenue:additive");
   var dims=["date_key"];
   if(p.length===4&&p[3]){
     dims=p[3].split(",").map(function(x){return x.trim();}).filter(Boolean);
     if(!dims.length)throw new Error("Dimension key list is empty — list keys like date_key, customer_key, product_key, or drop the fourth section.");
     var dseen={};
     dims.forEach(function(d){
       if(!/^[A-Za-z_][\w]*$/.test(d))throw new Error("Dimension key \""+d+"\" is not a valid identifier (letters, digits, underscores).");
       var k=d.toLowerCase();
       if(dseen[k])throw new Error("Dimension key \""+d+"\" is listed twice.");
       if(seen[k])throw new Error("\""+d+"\" is listed as both a dimension key and a measure — pick one.");
       dseen[k]=1;
     });
   }else if(seen["date_key"])throw new Error("\"date_key\" is a dimension key, not a measure — move it to the dimension-key section.");
   var out=["-- "+f,"-- Grain: "+grain+". If two rows can share this grain, the design is wrong — fix the grain first.","","create table "+f+" ("];
   dims.forEach(function(d){
     out.push("  "+d+" int not null,"+(d==="date_key"?"  -- yyyymmdd, joins dim_date":"  -- joins dim_"+d.replace(/_key$/i,"")));
   });
   ms.forEach(function(m,i){
     out.push("  "+m.name+" "+m.type+(i<ms.length-1?",":"")+("  -- "+(m.kind==="semi"?"SEMI-ADDITIVE: sums across every dimension except time — snapshot it, never sum it over dates":m.kind==="non"?"NON-ADDITIVE: a ratio or percentage — store the numerator and denominator and compute it at query time":"additive: safe to sum across every dimension")));
   });
   out.push(");","","-- Reviewer checklist:",
     "-- 1) Grain declared in one sentence, and the load enforces it (unique key or dedupe on the grain).",
     "-- 2) Every measure classified above — an unclassified measure becomes a wrong dashboard number later.",
     "-- 3) Degenerate dimensions (order numbers, invoice ids) stay on the fact, not in a junk dimension,",
     "--    unless they carry attributes worth conforming.");
   return out.join("\n");
 }});
