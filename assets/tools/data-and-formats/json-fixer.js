/* Stackpile tool: json-fixer (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("json-fixer",{id:"json-fixer",cat:"Data & Formats",name:"JSON Fixer",desc:"Repair the JSON that arrives broken from logs, emails and hand edits: strip a BOM and // comments, single quotes → double, unquoted keys quoted, Python's True / False / None → true / false / null, trailing commas removed. Each fix applied is listed; if the result still will not parse, the real parse error is reported instead of a silent mangling.",
 sample:"{'name': 'nightly', 'active': True, 'tags': ['etl',], /* note */ 'owner': None}",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste the broken JSON first.");
   var fixes=[],s=inp.replace(/^\ufeff/,"");
   if(s!==inp)fixes.push("byte-order mark stripped");
   var t=s.replace(/'(?:\\.|[^'\\])*'/g,function(m){
     fixes.push("single-quoted strings converted");
     var inner=m.slice(1,-1).replace(/\\'/g,"'").replace(/"/g,'\\"');
     return '"'+inner+'"';
   });
   t=t.replace(/\/\/[^\n]*/g,function(){fixes.push("line comments removed");return "";});
   t=t.replace(/\/\*[\s\S]*?\*\//g,function(){fixes.push("block comments removed");return "";});
   t=t.replace(/([{,]\s*)([A-Za-z_$][A-Za-z0-9_$]*)(\s*:)/g,function(m,p1,k,p3){fixes.push("unquoted keys quoted");return p1+'"'+k+'"'+p3;});
   t=t.replace(/\bTrue\b/g,function(){fixes.push("Python True → true");return "true";});
   t=t.replace(/\bFalse\b/g,function(){fixes.push("Python False → false");return "false";});
   t=t.replace(/\bNone\b/g,function(){fixes.push("Python None → null");return "null";});
   t=t.replace(/,\s*([}\]])/g,function(m,p){fixes.push("trailing commas removed");return p;});
   var obj;
   try{obj=JSON.parse(t);}
   catch(e){throw new Error("Could not fix this into valid JSON. After the automatic repairs, the parser says: "+e.message+" — the damage is structural (a missing bracket or comma), which no honest auto-fix should guess at.");}
   var uniq=[];fixes.forEach(function(f){if(uniq.indexOf(f)<0)uniq.push(f);});
   return JSON.stringify(obj,null,2)+"\n\n— Fixes applied —\n"+(uniq.length?uniq.map(function(x){return "• "+x;}).join("\n"):"• none needed; it parsed as-is");
 }});
