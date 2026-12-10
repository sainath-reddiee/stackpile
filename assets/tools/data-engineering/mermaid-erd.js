/* Stackpile tool: mermaid-erd (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("mermaid-erd",{id:"mermaid-erd",cat:"Data Engineering",name:"Mermaid ERD Generator",desc:"Turn table definitions (table: col type, col type) into a Mermaid erDiagram — relationships are inferred from *_id columns, ready to paste into GitHub, Notion or dbt docs.",
 sample:"customers: customer_id bigint, name string, email string\norders: order_id bigint, customer_id bigint, total numeric, placed_on date\norder_items: order_item_id bigint, order_id bigint, sku string, qty int",
 run:function(inp){
   var tables={};
   inp.split("\n").forEach(function(l){
     var m=l.match(/^\s*([\w]+)\s*:\s*(.+)$/); if(!m)return;
     tables[m[1]]=m[2].split(",").map(function(c){
       var p=c.trim().split(/\s+/); return {name:p[0],type:(p[1]||"string")};
     }).filter(function(c){return c.name;});
   });
   var names=Object.keys(tables); if(!names.length)throw new Error("Use one line per table: table_name: col type, col type");
   var out=["erDiagram"];
   names.forEach(function(t){
     tables[t].forEach(function(c){
       if(/_id$/.test(c.name)&&c.name!==t.replace(/s$/,"")+"_id"){
         var base=c.name.slice(0,-3),cand=[base,base+"s",base+"es"];
         for(var i=0;i<cand.length;i++){if(tables[cand[i]]&&cand[i]!==t){out.push("  "+cand[i]+" ||--o{ "+t+" : \""+c.name+"\"");break;}}
       }
     });
   });
   names.forEach(function(t){
     out.push("  "+t+" {");
     tables[t].forEach(function(c){
       var pk=(c.name===t.replace(/s$/,"")+"_id"||c.name==="id")?" PK":(/_id$/.test(c.name)?" FK":"");
       out.push("    "+c.type+" "+c.name+pk);
     });
     out.push("  }");
   });
   out.push("","-- Paste into any Mermaid live editor or a Markdown file on GitHub. PK/FK tags and relationships are inferred from naming — verify against real constraints before publishing.");
   return out.join("\n");
 }});
