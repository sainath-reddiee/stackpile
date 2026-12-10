/* Stackpile tool: md-table-template (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("md-table-template",{id:"md-table-template",cat:"Text",name:"Markdown Table Template Generator",desc:"Generate a blank Markdown table — paste columns x rows, e.g. 3x4, and get a ready table skeleton.",
 sample:"3x4",
 run:function(inp){var m=inp.trim().match(/(\d+)\s*[x×,]\s*(\d+)/);if(!m)throw new Error("Use the form 3x4 (columns x rows).");var c=parseInt(m[1],10),r=parseInt(m[2],10);if(c<1||c>12||r<1||r>50)throw new Error("Keep it sane: 1–12 columns, 1–50 rows.");var head="| "+"Column ".split("").join("");var h=[],s=[],i,j;for(i=1;i<=c;i++)h.push("Column "+i);var lines=["| "+h.join(" | ")+" |","| "+"--- | ".repeat(c).trim()];for(j=0;j<r;j++){var cells=[];for(i=0;i<c;i++)cells.push(" ");lines.push("| "+cells.join(" | ")+" |");}return lines.join("\n");}});
