/* Stackpile tool: sort-lines (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("sort-lines",{id:"sort-lines",cat:"Text",name:"Sort Lines",desc:"Sort lines alphabetically (or reverse) — column lists, imports, tags.",
 sample:"zebra\napple\nmango",
 extras:'<label class="check"><input type="checkbox" id="slRev"> Reverse (Z → A)</label>',
 run:function(inp){var lines=inp.split("\n").filter(function(l){return l.trim()!=="";});lines.sort(function(a,b){return a.localeCompare(b);});if($("slRev")&&$("slRev").checked)lines.reverse();return lines.join("\n");}});
