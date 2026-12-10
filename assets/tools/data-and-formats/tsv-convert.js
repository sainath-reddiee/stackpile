/* Stackpile tool: tsv-convert (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("tsv-convert",{id:"tsv-convert",cat:"Data & Formats",name:"TSV ⇄ CSV Converter",desc:"Convert tab-separated data to CSV, or CSV to TSV — spreadsheet and warehouse exports swap formats here.",
 sample:"id\tname\trole\n1\tAsha\tData Engineer",
 extras:'<label class="check"><input type="checkbox" id="tsvRev"> Input is CSV — convert to TSV instead</label>',
 run:function(inp){
   if($("tsvRev")&&$("tsvRev").checked){return parseCSV(inp).map(function(r){return r.join("\t");}).join("\n");}
   return inp.split("\n").filter(function(l){return l.length;}).map(function(l){return l.split("\t").map(csvEscape).join(",");}).join("\n");
 }});
