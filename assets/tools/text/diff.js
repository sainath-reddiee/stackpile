/* Stackpile tool: diff (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("diff",{id:"diff",cat:"Text",name:"Text Diff",desc:"Line-by-line comparison of two texts — config before/after, SQL versions, schema snapshots.",
 sample:"SELECT id, name\nFROM customers\nWHERE active = true",
 extras:'<label class="f" for="optB">Second text (compare against)</label><textarea id="optB">SELECT id, name, email\nFROM customers\nWHERE active = true\nORDER BY name</textarea>',
 run:function(inp){
   var a=inp.split("\n"),b=(($("optB")&&$("optB").value)||"").split("\n"),out=[],max=Math.max(a.length,b.length);
   for(var i=0;i<max;i++){ if(a[i]===b[i])out.push("   "+(a[i]===undefined?"":a[i])); else { if(a[i]!==undefined)out.push("-  "+a[i]); if(b[i]!==undefined)out.push("+  "+b[i]); } }
   return out.join("\n")||"No differences.";
 }});
