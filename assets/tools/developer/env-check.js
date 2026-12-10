/* Stackpile tool: env-check (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("env-check",{id:"env-check",cat:"Developer",name:".env File Validator",desc:"Lint a .env file: duplicate keys, invalid identifiers, unclosed quotes, unquoted values with spaces, empty values — the mistakes that make staging behave differently from prod.",
 sample:"DATABASE_URL=postgres://localhost:5432/app\nAPI_KEY = abc123\nAPI_KEY=def456\nEMPTY=\nBAD LINE HERE\nQUOTED=\"never closed",
 run:function(inp){
   var seen={},issues=[],count=0;
   inp.split("\n").forEach(function(raw,i){
     var line=raw.trim(); if(!line||line.indexOf("#")===0)return;
     if(line.indexOf("export ")===0)line=line.slice(7);
     var eq=line.indexOf("=");
     if(eq<0){issues.push("Line "+(i+1)+": no = sign — not a KEY=value line");return;}
     var key=line.slice(0,eq).trim(),val=line.slice(eq+1).trim(); count++;
     if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key))issues.push("Line "+(i+1)+": key \""+key+"\" is not a valid shell identifier");
     if(seen[key])issues.push("Line "+(i+1)+": duplicate key "+key+" (first set on line "+seen[key]+") — most loaders take the LAST value");
     else seen[key]=i+1;
     if(val==="")issues.push("Line "+(i+1)+": "+key+" has an empty value");
     else if(/^["']/.test(val)&&val.length<2)issues.push("Line "+(i+1)+": "+key+" has an unclosed quote");
     else if(/^"/.test(val)&&!/\"$/.test(val))issues.push("Line "+(i+1)+": "+key+" has an unclosed double quote");
     else if(/^'/.test(val)&&!/'$/.test(val))issues.push("Line "+(i+1)+": "+key+" has an unclosed single quote");
     else if(/\s/.test(val)&&!/^["'].*["']$/.test(val))issues.push("Line "+(i+1)+": "+key+" value contains spaces but is not quoted — shells will split it");
   });
   var keys=Object.keys(seen).sort();
   var out=["Parsed "+count+" assignment(s), "+keys.length+" unique key(s).",""];
   if(issues.length){out.push("ISSUES ("+issues.length+"):");issues.forEach(function(x){out.push("  - "+x);});}
   else out.push("No issues found.");
   out.push("","Keys: "+keys.join(", "));
   out.push("","Values are never printed back here on purpose — a validator should not become the place secrets leak from screenshots.");
   return out.join("\n");
 }});
