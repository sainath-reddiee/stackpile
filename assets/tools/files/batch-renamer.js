/* Stackpile tool: batch-renamer (Files). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("batch-renamer",{id:"batch-renamer",cat:"Files",name:"Batch File Renamer — Rename Plan",desc:"Plan a batch rename before touching a file: first line is the pattern (photo-{n}.jpg, {n} = padded number), the rest are current filenames.",
 sample:"pattern: img-{n}.jpg\nIMG_4021.jpg\nIMG_4022.jpg\nIMG_4023.jpg",
 run:function(inp){var lines=inp.split(/\n/).filter(function(l){return l.trim();});if(lines.length<2)throw new Error("First line: pattern: name-{n}.ext, then one filename per line.");var pat=lines[0].replace(/^pattern:\s*/i,"").trim();var start=1;return lines.slice(1).map(function(f,i){var n=String(start+i).padStart(3,"0");return f.trim()+"  →  "+pat.replace("{n}",n);}).join("\n")+"\n\nPlan only — review it, then apply it in your file manager / terminal (mv / rename). Nothing on disk was touched.";}});
