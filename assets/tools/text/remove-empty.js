/* Stackpile tool: remove-empty (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("remove-empty",{id:"remove-empty",cat:"Text",name:"Remove Empty Lines",desc:"Delete blank and whitespace-only lines, keeping the content — cleaned lists and configs.",
 sample:"first\n\n\nsecond\n   \nthird",
 run:function(inp){var lines=inp.split("\n"),kept=lines.filter(function(l){return l.trim()!=="";});return kept.join("\n")+"\n\n-- removed "+(lines.length-kept.length)+" empty line(s)";}});
