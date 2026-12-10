/* Stackpile tool: extract-numbers (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("extract-numbers",{id:"extract-numbers",cat:"Text",name:"Extract Numbers",desc:"Pull every number (integers, decimals, negatives) out of a text — one per line, with a count and a sum.",sample:"Invoice 1042: 3 items at 499.50, tax 89.91, total 1588.41. Discount -50 applied.",
 run:function(inp){var m=inp.match(/-?\d[\d,]*(?:\.\d+)?/g)||[];var vals=m.map(function(x){return parseFloat(x.replace(/,/g,""));});var sum=vals.reduce(function(a,b){return a+b;},0);return "Found "+m.length+" number(s), sum = "+(Math.round(sum*100)/100).toLocaleString()+":\n"+m.join("\n");}});
