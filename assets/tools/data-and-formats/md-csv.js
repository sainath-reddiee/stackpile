/* Stackpile tool: md-csv (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("md-csv",{id:"md-csv",cat:"Data & Formats",name:"Markdown Table → CSV",desc:"Extract a Markdown table back into CSV — for the table someone pasted into a doc or a README that you now need in a spreadsheet or a warehouse.",
 sample:"| id | name | role |\n| --- | --- | --- |\n| 1 | Asha | Data Engineer |\n| 2 | Ravi | Architect |",
 run:function(inp){
  var lines=(inp||"").split("\n").map(function(l){return l.trim();}).filter(function(l){return l.indexOf("|")>=0;});
  if(lines.length<2)throw new Error("No Markdown table found — expected pipe-delimited lines with a | --- | separator row.");
  function cells(l){l=l.replace(/^\||\|$/g,"");return l.split("|").map(function(c){return c.trim().replace(/\\\|/g,"|");});}
  var sep=lines.findIndex(function(l){return /^\|?[\s:|-]+\|?$/.test(l)&&l.indexOf("-")>=0;});
  if(sep<0)throw new Error("No separator row (| --- |) found — that is what makes it a Markdown table.");
  var rows=lines.filter(function(_,i){return i!==sep;}).map(cells);
  return rows.map(function(r){return r.map(csvEscape).join(",");}).join("\n");
 }});
