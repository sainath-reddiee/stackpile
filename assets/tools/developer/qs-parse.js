/* Stackpile tool: qs-parse (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("qs-parse",{id:"qs-parse",cat:"Developer",name:"Query String Parser",desc:"Parse a URL or bare query string into a readable parameter table and a JSON object — repeated keys become arrays, percent-encoding is decoded. The companion to the Query String Builder.",
 sample:"https://api.example.com/search?q=snowflake+cost&page=2&tag=etl&tag=nightly&empty=",
 run:function(inp){
   var s=inp.trim();if(!s)throw new Error("Paste a URL or a query string first.");
   var qs=s.indexOf("?")>=0?s.slice(s.indexOf("?")+1):s;
   qs=qs.split("#")[0];
   var params=new URLSearchParams(qs),obj={},lines=[],count=0;
   params.forEach(function(v,k){
     count++;
     lines.push(k+" = "+(v===""?"(empty)":v));
     if(obj[k]===undefined)obj[k]=v;else if(Array.isArray(obj[k]))obj[k].push(v);else obj[k]=[obj[k],v];
   });
   if(!count)throw new Error("No parameters found — expected something like ?a=1&b=2.");
   return count+" parameter(s):\n\n"+lines.join("\n")+"\n\nAs JSON:\n"+JSON.stringify(obj,null,2);
 }});
