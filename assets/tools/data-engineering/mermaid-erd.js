/* Stackpile tool: mermaid-erd (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("mermaid-erd",{id:"mermaid-erd",cat:"Data Engineering",name:"Mermaid ERD Generator",desc:"Turn table definitions (table: col type, col type) into a Mermaid erDiagram — relationships are inferred from *_id columns, ready to paste into GitHub, Notion or dbt docs.",
 sample:"customers: customer_id bigint, name string, email string\norders: order_id bigint, customer_id bigint, total numeric, placed_on date\norder_items: order_item_id bigint, order_id bigint, sku string, qty int",
 run:function(inp){
   var IRREG={people:"person",children:"child",men:"man",women:"woman",indices:"index",matrices:"matrix",vertices:"vertex",statuses:"status",buses:"bus",aliases:"alias",data:"datum",news:"news",series:"series",species:"species"};
   function singular(t){
     var l=t.toLowerCase();
     if(IRREG[l])return IRREG[l];
     if(/ies$/.test(l)&&l.length>3)return l.slice(0,-3)+"y";
     if(/(ses|xes|zes|ches|shes)$/.test(l))return l.slice(0,-2);
     if(/s$/.test(l)&&!/ss$/.test(l))return l.slice(0,-1);
     return l;
   }
   function plural(s){
     for(var k in IRREG)if(IRREG[k]===s)return k;
     if(/[^aeiou]y$/.test(s))return s.slice(0,-1)+"ies";
     if(/(s|x|z|ch|sh)$/.test(s))return s+"es";
     return s+"s";
   }
   function splitTop(s){
     var parts=[],depth=0,cur="";
     for(var i=0;i<s.length;i++){
       var ch=s[i];
       if(ch==="("||ch==="<"||ch==="[")depth++;
       else if(ch===")"||ch===">"||ch==="]"){depth--;if(depth<0)throw new Error("Unbalanced \""+ch+"\" in column list: "+s);}
       if(ch===","&&depth===0){parts.push(cur);cur="";}else cur+=ch;
     }
     if(depth!==0)throw new Error("Unbalanced brackets in column list: "+s+" — check decimal(10,2) / struct<...> types are closed.");
     if(cur.trim())parts.push(cur);
     return parts;
   }
   function mermaidType(raw,colName){
     var t=raw.trim().toLowerCase().replace(/\s+/g," ");
     t=t.replace(/\s+(not null|null|primary key|unique|default\b.*)$/,"");
     if(/^double precision$/.test(t))t="double";
     if(/^timestamp (with|without) time zone$/.test(t))t="timestamp";
     if(/^time (with|without) time zone$/.test(t))t="time";
     if(/^character varying(\(.*\))?$/.test(t)||/^varchar(\(.*\))?$/.test(t))return "varchar";
     var base=t.match(/^([a-z][a-z0-9_]*)(\s*\(.*\)|\s*<.*>|\[\])?$/);
     if(!base)throw new Error("Column \""+colName+"\" has a type Mermaid cannot render: \""+raw+"\" — use a plain type like bigint, varchar(100), decimal(10,2) or struct<...>");
     return base[1];
   }
   var tables={},order=[];
   String(inp||"").split("\n").forEach(function(l){
     if(!l.trim())return;
     var m=l.match(/^\s*([A-Za-z_][\w]*)\s*:\s*(.+)$/);
     if(!m)throw new Error("Cannot parse line: \""+l.trim()+"\" — use one line per table: table_name: col type, col type (names are letters/digits/underscores; quoted names with spaces are not supported).");
     var t=m[1];
     if(tables[t])throw new Error("Table \""+t+"\" is defined twice — merge its columns into one line so nothing is silently overwritten.");
     var cols=splitTop(m[2]).map(function(c){
       var seg=c.trim();
       var cm=seg.match(/^([A-Za-z_][\w]*)(?:\s+(.+))?$/);
       if(!cm)throw new Error("Cannot parse column \""+seg+"\" in table "+t+" — use: column_name type, e.g. qty decimal(10,2).");
       return {name:cm[1],type:mermaidType(cm[2]||"string",cm[1])};
     });
     if(!cols.length)throw new Error("Table \""+t+"\" has no columns — list at least one: "+t+": id bigint");
     var seen={};
     cols.forEach(function(c){
       var k=c.name.toLowerCase();
       if(seen[k])throw new Error("Column \""+c.name+"\" appears twice in table "+t+".");
       seen[k]=1;
     });
     tables[t]=cols;order.push(t);
   });
   if(!order.length)throw new Error("Use one line per table: table_name: col type, col type");
   function isPK(t,c){return c.name.toLowerCase()===singular(t)+"_id"||c.name.toLowerCase()==="id";}
   var out=["erDiagram"],relSeen={};
   order.forEach(function(t){
     tables[t].forEach(function(c){
       if(!/_id$/i.test(c.name)||isPK(t,c))return;
       var base=c.name.slice(0,-3).toLowerCase(),target=null;
       // self-reference: parent_category_id in categories, manager_id in employees
       if(base===singular(t)||new RegExp("^(parent|manager|supervisor|approver|owner)_"+singular(t)+"$").test(base)||
          (/^(parent|manager|supervisor|approver)$/.test(base)&&/^(person|employee|user|staff|member|category|node|account)$/.test(singular(t))))target=t;
       else{
         var cand=[base,plural(base),singular(base)];
         for(var i=0;i<cand.length&&!target;i++)
           for(var j=0;j<order.length;j++)
             if(order[j].toLowerCase()===cand[i]&&order[j]!==t){target=order[j];break;}
       }
       if(target){
         var line="  "+target+" ||--o{ "+t+" : \""+c.name+"\"";
         if(!relSeen[line]){relSeen[line]=1;out.push(line);}
       }
     });
   });
   order.forEach(function(t){
     out.push("  "+t+" {");
     tables[t].forEach(function(c){
       var pk=isPK(t,c)?" PK":(/_id$/i.test(c.name)?" FK":"");
       out.push("    "+c.type+" "+c.name+pk);
     });
     out.push("  }");
   });
   out.push("","-- Paste into any Mermaid live editor or a Markdown file on GitHub. PK/FK tags and relationships are inferred from naming — verify against real constraints before publishing.");
   return out.join("\n");
 }});
