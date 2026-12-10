/* Stackpile tool: md-toc (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("md-toc",{id:"md-toc",cat:"Text",name:"Markdown TOC Generator",desc:"Build a linked table of contents from a Markdown document's headings.",
 sample:"# Guide\n\n## Install\n\n## Configure\n\n### Advanced options",
 run:function(inp){
   var out=[];
   inp.split("\n").forEach(function(l){var m=l.match(/^(#{1,6})\s+(.+)/);if(m){var slug=m[2].toLowerCase().replace(/[^a-z0-9\s-]/g,"").trim().replace(/\s+/g,"-");out.push(new Array(m[1].length).join("  ")+"- ["+m[2].trim()+"](#"+slug+")");}});
   return out.length?out.join("\n"):"No headings found — Markdown headings start with #.";
 }});
