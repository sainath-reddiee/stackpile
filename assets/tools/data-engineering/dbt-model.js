/* Stackpile tool: dbt-model (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("dbt-model",{id:"dbt-model",cat:"Data Engineering",name:"dbt Model Generator",desc:"Generate a dbt model SQL file with config, source CTE and column list from a table name and columns — or paste a CREATE TABLE and the columns are read from the DDL. In-house, no dbt Cloud needed.",
 sample:"orders: order_id, customer_id, total, placed_on",
 extras:'<label class="f" for="dbtMat">Materialization</label><select id="dbtMat"><option value="table">table</option><option value="view">view</option><option value="incremental">incremental</option></select>',
 run:function(inp){
   var table,cols;
   function splitTop(str){
     var depth=0,segs=[],cur="",q=null;
     for(var i=0;i<str.length;i++){var ch=str[i];
       if(q){cur+=ch;if(ch===q){if(str[i+1]===q){cur+=str[i+1];i++;}else q=null;}continue;}
       if(ch==="'"||ch==='"'||ch==="`"){q=ch;cur+=ch;continue;}
       if(ch==="(")depth++;if(ch===")")depth--;
       if(ch===","&&depth===0){segs.push(cur);cur="";}else cur+=ch;
     }
     if(cur.trim())segs.push(cur);
     return segs;
   }
   if(/^\s*create\s+table/i.test(inp)){
     var dm=inp.match(/create\s+table\s+(?:if\s+not\s+exists\s+)?(?:"([^"]+)"|`([^`]+)`|\[([^\]]+)\]|([\w.]+))\s*\(([\s\S]*)\)\s*(?:[\s\S]*)$/i);
     if(!dm)throw new Error("That DDL didn't parse — use CREATE TABLE name (col type, col type, …).");
     table=(dm[1]||dm[2]||dm[3]||dm[4]).split(".").pop();
     /* body is up to the matching close paren of the column list */
     var body=dm[5],depth=0,cut=body.length;
     for(var bi=0;bi<body.length;bi++){var bc=body[bi];if(bc==="(")depth++;else if(bc===")"){if(depth===0){cut=bi;break;}depth--;}}
     cols=[];
     splitTop(body.slice(0,cut)).forEach(function(sg){
       var t=sg.trim();if(!t)return;
       var qm=t.match(/^"([^"]+)"|^`([^`]+)`|^\[([^\]]+)\]/);
       if(qm){cols.push(qm[1]||qm[2]||qm[3]);return;}
       var first=t.split(/\s+/)[0];
       /* constraint clauses, but a column literally named key/unique stays */
       if(/^(primary|foreign|check|constraint)$/i.test(first))return;
       if(/^(unique|key|index)$/i.test(first)&&/^\S+\s*\(/.test(t))return;
       if(/^(unique|key|index)$/i.test(first)&&t.split(/\s+/).length>2&&!/^(unique|key|index)\s+(varchar|char|text|int|bigint|smallint|decimal|numeric|date|timestamp|boolean|float|double)/i.test(t))return;
       cols.push(first.replace(/["`\[\]]/g,""));
     });
     if(!cols.length)throw new Error("No columns found in that DDL.");
   }else{
     var m=inp.trim().match(/^([^:]+):\s*(.+)$/); if(!m)throw new Error("Use: table_name: col1, col2, col3 — or paste a CREATE TABLE statement");
     table=m[1].trim();cols=m[2].split(",").map(function(c){return c.trim();}).filter(Boolean);
   }
   cols=cols.filter(function(c,i){return cols.indexOf(c)===i;});
   if(!cols.length)throw new Error("List at least one column.");
   var mat=($("dbtMat")&&$("dbtMat").value)||"table";
   function jinjaStr(v){return String(v).replace(/'/g,"''");}
   function ident(c){return /^[A-Za-z_][\w]*$/.test(c)?c:'"'+String(c).replace(/"/g,'""')+'"';}
   var cfg=mat==="incremental"
     ? "{{ config(materialized='incremental', unique_key='"+jinjaStr(cols[0])+"', incremental_strategy='merge') }}"
     : "{{ config(materialized='"+mat+"') }}";
   var lines=[cfg,"","with source as (","    select * from {{ source('raw', '"+jinjaStr(table)+"') }}","),","","renamed as (","    select","        "+cols.map(ident).join(",\n        "),"    from source",")",""];
   if(mat==="incremental"){
     var wm=cols.filter(function(c){return /(_at|_on|_date|_ts)$/i.test(c);})[0];
     lines.push("select * from renamed");
     if(wm)lines.push("","{% if is_incremental() %}","  where "+ident(wm)+" > (select coalesce(max("+ident(wm)+"), '1900-01-01') from {{ this }})","{% endif %}");
     else lines.push("","-- No watermark column (…_at / …_on / …_date) in the list: add an is_incremental() filter on your updated-at column, or every run merges the full source.");
     lines.push("","-- unique_key above assumes "+cols[0]+" is the key — change it if the grain differs.");
   }else lines.push("select * from renamed");
   return lines.join("\n");
 }});
