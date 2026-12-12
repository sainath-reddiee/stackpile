/* Stackpile tool: sql-in (SQL & Databases). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("sql-in",{id:"sql-in",cat:"SQL & Databases",name:"SQL IN-List Builder",desc:"Paste values — one per line, or comma-separated — and get a ready-to-paste SQL IN (...) list: strings quoted with '' escaping, numbers left bare in Auto mode, duplicates removed and counted, wrapped over lines so long lists stay readable. The daily fix for 'I have 300 IDs in a spreadsheet and need them in a WHERE clause'.",
 sample:"CUST-1001\nCUST-1002\nO'Brien-77\nCUST-1002\n1042\n1043",
 extras:'<div class="row"><div><label class="f" for="inlMode">Value type</label><select id="inlMode"><option value="auto" selected>Auto — numbers bare, rest quoted</option><option value="string">Quote everything as strings</option><option value="number">Numbers — no quotes (errors on text)</option></select></div><div><label class="f" for="inlPer">Values per line</label><input type="number" id="inlPer" value="5" min="1" max="50"></div></div>',
 run:function(inp){
   var mode=($("inlMode")&&$("inlMode").value)||"auto";
   var per=Math.min(50,Math.max(1,parseInt(($("inlPer")&&$("inlPer").value)||"5",10)||5));
   var raw=inp.split(/\r?\n/).map(function(s){return s.trim();}).filter(Boolean);
   if(raw.length===1)raw=raw[0].split(/[,;]/).map(function(s){return s.trim();}).filter(Boolean);
   else raw=raw.map(function(s){return s.replace(/,$/,"");});
   if(!raw.length)throw new Error("Paste at least one value — one per line, or comma-separated.");
   var seen={},vals=[],dups=0;
   raw.forEach(function(v){if(seen[v]){dups++;return;}seen[v]=1;vals.push(v);});
   var isNum=function(v){return /^-?(0|[1-9]\d*)(\.\d+)?$/.test(v);};
   var fmt=vals.map(function(v){
     if(mode==="number"){if(!/^-?\d+(\.\d+)?$/.test(v))throw new Error("\""+v+"\" is not a number — switch Value type to Auto or Strings.");return v;}
     if(mode==="auto"&&isNum(v))return v;
     return "'"+v.replace(/'/g,"''")+"'";
   });
   var lines=[];for(var i=0;i<fmt.length;i+=per)lines.push("  "+fmt.slice(i,i+per).join(", "));
   var body="IN (\n"+lines.join(",\n")+"\n)";
   return [vals.length+" value(s)"+(dups?" · "+dups+" duplicate(s) removed":"")+" · mode: "+mode,"",body,"","-- Ready to paste into a WHERE clause:","WHERE your_column "+body].join("\n");
 }});
