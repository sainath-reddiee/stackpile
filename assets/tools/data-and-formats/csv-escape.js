/* Stackpile tool: csv-escape (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("csv-escape",{id:"csv-escape",cat:"Data & Formats",name:"CSV Escape / Unescape",desc:"The field-level CSV rules, isolated: escape one field per line into its quoted CSV form (quotes doubled, fields wrapped when they contain commas, quotes or newlines), unescape a CSV record back to plain fields, or wrap a whole block as a single field. What the converters do internally, visible.",
 sample:"He said \"hello, world\"\nplain field\ntrailing space ",
 extras:'<label class="f" for="ceMode">Action</label><select id="ceMode"><option value="escape">Escape — one field per line</option><option value="unescape">Unescape — parse one record into fields</option><option value="field">Escape the whole input as ONE field</option></select>',
 run:function(inp){
   var mode=($("ceMode")&&$("ceMode").value)||"escape";
   if(mode==="field")return csvEscape(inp);
   if(mode==="unescape"){
     var rows=parseCSV(inp);
     if(!rows.length)return "";
     return rows[0].map(function(f,i){return "Field "+(i+1)+": "+f;}).join("\n");
   }
   return inp.split("\n").map(function(l){return csvEscape(l);}).join("\n");
 }});
