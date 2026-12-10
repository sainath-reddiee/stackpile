/* Stackpile tool: dbt-model (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("dbt-model",{id:"dbt-model",cat:"Data Engineering",name:"dbt Model Generator",desc:"Generate a dbt model SQL file with config, source CTE and column list from a table name and columns — or paste a CREATE TABLE and the columns are read from the DDL. In-house, no dbt Cloud needed.",
 sample:"orders: order_id, customer_id, total, placed_on",
 extras:'<label class="f" for="dbtMat">Materialization</label><select id="dbtMat"><option value="table">table</option><option value="view">view</option><option value="incremental">incremental</option></select>',
 run:function(inp){
   var table,cols;
   if(/^\s*create\s+table/i.test(inp)){
     var dm=inp.match(/create\s+table\s+(?:if\s+not\s+exists\s+)?["`\[]?([\w.]+)["`\]]?\s*\(([\s\S]*)\)\s*;?\s*$/i);
     if(!dm)throw new Error("That DDL didn't parse — use CREATE TABLE name (col type, col type, …).");
     table=dm[1].split(".").pop();
     var depth=0,segs=[],cur="";
     dm[2].split("").forEach(function(ch){if(ch==="(")depth++;if(ch===")")depth--;if(ch===","&&depth===0){segs.push(cur);cur="";}else cur+=ch;});
     if(cur.trim())segs.push(cur);
     cols=segs.map(function(sg){return sg.trim().split(/\s+/)[0].replace(/["`\[\]]/g,"");}).filter(function(c){return c&&!/^(primary|foreign|unique|check|constraint|key)$/i.test(c);});
     if(!cols.length)throw new Error("No columns found in that DDL.");
   }else{
     var m=inp.trim().match(/^([^:]+):\s*(.+)$/); if(!m)throw new Error("Use: table_name: col1, col2, col3 — or paste a CREATE TABLE statement");
     table=m[1].trim();cols=m[2].split(",").map(function(c){return c.trim();}).filter(Boolean);
   }
   var mat=($("dbtMat")&&$("dbtMat").value)||"table";
   return "{{ config(materialized='"+mat+"') }}\n\nwith source as (\n    select * from {{ source('raw', '"+table+"') }}\n),\n\nrenamed as (\n    select\n        "+cols.join(",\n        ")+"\n    from source\n)\n\nselect * from renamed";
 }});
