/* Stackpile tool: env-json (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("env-json",{id:"env-json",cat:"Developer",name:".env → JSON",desc:"Parse a .env file into JSON — keys, values, quotes, comments and duplicate keys handled — for moving config into another tool or checking what a file really sets.",
 sample:"# Nightly pipeline\nAPP_ENV=production\nRETRIES=3\nDEBUG=false\nGREETING=\"hello world\"",
 extras:'<label class="check"><input type="checkbox" id="envTyped"> Convert numbers and true/false to typed JSON values</label>',
 run:function(inp){
  var out={},dups=[],typed=$("envTyped")&&$("envTyped").checked;
  inp.split("\n").forEach(function(raw,ix){
   var line=raw.trim();if(!line||line[0]==="#")return;
   line=line.replace(/^export\s+/,"");
   var eq=line.indexOf("=");if(eq<0)throw new Error("Line "+(ix+1)+" has no KEY=value: "+line);
   var key=line.slice(0,eq).trim();var v=line.slice(eq+1).trim();
   if(v.length>=2&&v[0]==='"'&&v[v.length-1]==='"')v=v.slice(1,-1).replace(/\\n/g,"\n").replace(/\\"/g,'"');
   else if(v.length>=2&&v[0]==="'"&&v[v.length-1]==="'")v=v.slice(1,-1);
   else{var h=v.indexOf(" #");if(h>=0)v=v.slice(0,h).trim();}
   if(Object.prototype.hasOwnProperty.call(out,key))dups.push(key);
   if(typed){if(v==="true")v=true;else if(v==="false")v=false;else if(/^-?\d+(\.\d+)?$/.test(v))v=Number(v);}
   out[key]=v;
  });
  var keys=Object.keys(out);if(!keys.length)throw new Error("No KEY=value lines found.");
  return JSON.stringify(out,null,2)+"\n\n-- "+keys.length+" variable(s)"+(dups.length?"; duplicate keys (last value wins): "+dups.join(", "):"")+".\n.env files often hold secrets — this ran locally, but do not paste real production secrets into any tool you do not control.";
 }});
