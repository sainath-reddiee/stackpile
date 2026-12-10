/* Stackpile tool: seeded-test-data (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("seeded-test-data",{id:"seeded-test-data",cat:"Data Engineering",name:"Seeded Test-Data Generator (from CREATE TABLE)",desc:"Paste a CREATE TABLE and get test rows that are reproducible — the same seed always makes the same data, so a failing test fails the same way tomorrow — with an edge-case mode that deliberately adds the rows that break pipelines: apostrophes, emoji and RTL text, maximum-length strings, NULLs in nullable columns, leap-day and year-boundary dates, and numeric extremes. Output as INSERT statements for your dialect or as CSV.",
 sample:"CREATE TABLE orders (\n  order_id BIGINT PRIMARY KEY,\n  customer_name VARCHAR(80) NOT NULL,\n  email VARCHAR(120),\n  total DECIMAL(10,2) NOT NULL,\n  quantity INT,\n  is_paid BOOLEAN,\n  placed_on DATE,\n  created_at TIMESTAMP\n);",
 extras:'<div class="row"><div><label class="f" for="tdRows">Rows</label><input type="number" id="tdRows" value="10" min="1" max="500"></div><div><label class="f" for="tdSeed">Seed</label><input type="text" id="tdSeed" value="stackpile-42"></div><div><label class="f" for="tdOut">Output</label><select id="tdOut"><option value="insert">INSERT statements</option><option value="csv">CSV</option></select></div><div><label class="f" for="tdDialect">Dialect (INSERT quoting)</label><select id="tdDialect"><option value="ansi">ANSI / Snowflake / Postgres</option><option value="mysql">MySQL (backticks)</option><option value="bigquery">BigQuery</option></select></div></div><label class="check"><input type="checkbox" id="tdEdge" checked> Include edge-case rows (apostrophes, emoji, extremes, NULLs, leap days)</label>',
 run:function(inp){
   var model=p1ParseSchemaText(inp,"sql");
   var t=model.tables[0];
   var n=Math.min(500,Math.max(1,parseInt(($("tdRows")&&$("tdRows").value)||"10",10)||10));
   var seedStr=($("tdSeed")&&$("tdSeed").value)||"seed";
   var outFmt=($("tdOut")&&$("tdOut").value)||"insert";
   var dialect=($("tdDialect")&&$("tdDialect").value)||"ansi";
   var edge=$("tdEdge")&&$("tdEdge").checked;
   var h=2166136261;for(var si=0;si<seedStr.length;si++){h^=seedStr.charCodeAt(si);h=Math.imul(h,16777619);}
   var state=h>>>0;
   function rnd(){state|=0;state=state+0x6D2B79F5|0;var x=Math.imul(state^state>>>15,1|state);x=x+Math.imul(x^x>>>7,61|x)^x;return ((x^x>>>14)>>>0)/4294967296;}
   function ri(a,b){return a+Math.floor(rnd()*(b-a+1));}
   function pick(arr){return arr[Math.floor(rnd()*arr.length)];}
   var firstNames=["Asha","Ravi","Meera","Kiran","Divya","Arjun","Priya","Vikram","Sneha","Rahul","Liam","Noah","Emma","Yuki","Fatima","Olga","Chen","Zara"];
   var lastNames=["Reddy","Sharma","Iyer","Khan","Patel","Nair","Gupta","Rao","Smith","Tanaka","Haddad","Novak","Wei","Ali"];
   var words=["orders","pipeline","warehouse","nightly","extract","transform","load","quality","report","billing","etl","mart","staging","delta","snapshot","audit"];
   var cities=["Hyderabad","Bengaluru","Chennai","Pune","Mumbai","Delhi","Austin","Berlin","Oslo","Toronto"];
   function varcharLen(type){var m=/\((\d+)\)/.exec(type);return m?Math.min(+m[1],200):40;}
   function genValue(col,rowIdx,isEdge){
     var type=(col.type||"").toLowerCase(),name=col.name.toLowerCase();
     if(isEdge&&!col.notNull&&!col.pk&&rowIdx%3===0)return null;
     if(/bool/.test(type))return rnd()<0.7;
     if(/^(big)?int|integer|smallint|tinyint|serial/.test(type)){
       if(isEdge)return pick([0,-1,2147483647,1]);
       if(/id$|_id/.test(name))return 1000+rowIdx;
       return ri(1,1000);
     }
     if(/decimal|numeric/.test(type)){var dm=/\((\d+),\s*(\d+)\)/.exec(type);var sc=dm?+dm[2]:2;if(isEdge)return pick([0,-0.01,99999999.99,0.01]);return Math.round((rnd()*990+10)*Math.pow(10,sc))/Math.pow(10,sc);}
     if(/double|float|real|number/.test(type)){if(isEdge)return pick([0,-1.5,3.4028235e38,1e-9]);return Math.round(rnd()*100000)/100;}
     if(/timestamp|datetime/.test(type)){if(isEdge)return pick(["2024-02-29 23:59:59","2026-01-01 00:00:00","2026-12-31 23:59:59","1970-01-01 00:00:00"]);var d=new Date(Date.UTC(2026,ri(0,11),ri(1,28),ri(0,23),ri(0,59),ri(0,59)));return d.toISOString().replace("T"," ").replace(/\..*/,"");}
     if(/^date/.test(type)){if(isEdge)return pick(["2024-02-29","2026-01-01","2026-12-31","2000-02-29"]);var d2=new Date(Date.UTC(2026,ri(0,11),ri(1,28)));return d2.toISOString().slice(0,10);}
     if(/uuid/.test(type)||/uuid/.test(name))return "00000000-0000-4000-8000-"+String(100000000000+rowIdx).slice(-12);
     if(/json|variant|object|array/.test(type))return JSON.stringify({seed:seedStr,row:rowIdx});
     var maxLen=varcharLen(type);
     if(/email/.test(name)){var fn=pick(firstNames).toLowerCase(),ln=pick(lastNames).toLowerCase();return fn+"."+ln+rowIdx+"@example.com";}
     if(/phone|mobile/.test(name))return "+91 98"+String(10000000+ri(0,89999999));
     if(/city/.test(name))return pick(cities);
     if(/country/.test(name))return pick(["IN","US","DE","JP","BR","GB"]);
     if(/status/.test(name))return pick(["paid","pending","shipped","failed","refunded"]);
     if(/name/.test(name)){if(isEdge)return pick(["O'Brien","Zoë 🚀","naïve café","Москва","line\nbreak".replace("\n"," "),"A".repeat(Math.min(maxLen,60))]);return pick(firstNames)+" "+pick(lastNames);}
     if(/code$|_code/.test(name))return (pick(words).slice(0,3).toUpperCase())+"-"+ri(100,999);
     if(isEdge)return pick(["O'Brien's \"quoted\" value","emoji 🚀 test","ünïcödé","trailing space ","  leading space","%s %d {0}"]);
     var w=pick(words)+" "+pick(words);return w.length>maxLen?w.slice(0,maxLen):w;
   }
   var rowsOut=[];
   for(var r=0;r<n;r++){
     var isEdge=edge&&(r===n-1||(n>=5&&r===n-2));
     var row=t.cols.map(function(c){return genValue(c,r,isEdge);});
     rowsOut.push(row);
   }
   function lit(v,col){
     if(v===null)return "NULL";
     if(typeof v==="boolean")return dialect==="mysql"?(v?"1":"0"):(v?"TRUE":"FALSE");
     if(typeof v==="number")return String(v);
     return "'"+String(v).replace(/'/g,"''")+"'";
   }
   var q=dialect==="mysql"?"`":"\"";
   if(outFmt==="csv"){
     var lines=[t.cols.map(function(c){return csvEscape(c.name);}).join(",")];
     rowsOut.forEach(function(row){lines.push(row.map(function(v){return v===null?"":csvEscape(typeof v==="boolean"?(v?"true":"false"):v);}).join(","));});
     return lines.join("\n")+"\n\n-- "+n+" rows · seed “"+seedStr+"” · table "+t.name+(edge?" · last rows carry the edge cases":"");
   }
   var colList=t.cols.map(function(c){return q+c.name+q;}).join(", ");
   var stmts=rowsOut.map(function(row){return "INSERT INTO "+q+t.name+q+" ("+colList+") VALUES ("+row.map(function(v,i){return lit(v,t.cols[i]);}).join(", ")+");";});
   return stmts.join("\n")+"\n\n-- "+n+" rows · seed “"+seedStr+"” — rerun with the same seed for identical data."+(edge?"\n-- The final rows are deliberate edge cases (extremes, unicode, NULLs where nullable, leap days).":"");
 }});
