/* Stackpile tool: dedupe-lines (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("dedupe-lines",{id:"dedupe-lines",cat:"Text",name:"Remove Duplicate Lines",desc:"Drop repeated lines, keeping first-seen order — lists, keys, log extracts.",
 sample:"apple\nbanana\napple\ncherry\nbanana",
 run:function(inp){var seen=Object.create(null),out=[];inp.split("\n").forEach(function(l){if(!seen[l]){seen[l]=1;out.push(l);}});return out.join("\n")+"\n\n-- "+out.length+" unique line(s) kept";}});
