/* Stackpile tool: random-picker (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("random-picker",{id:"random-picker",cat:"Utilities",name:"Random Picker",desc:"Pick winners from a list — one name per line — with cryptographic randomness, no repeats.",sample:"Asha\nRavi\nMeena\nKiran\nDivya",
 extras:'<div class="row"><div><label class="f" for="rpkN">How many to pick</label><input type="number" id="rpkN" value="2"></div></div>',
 run:function(inp){var items=inp.split(/\n/).map(function(s){return s.trim();}).filter(Boolean);if(!items.length)throw new Error("Paste a list first.");var n=Math.min(items.length,Math.max(1,parseInt($("rpkN").value,10)||1));var buf=new Uint32Array(items.length);crypto.getRandomValues(buf);var idx=items.map(function(_,i){return i;}).sort(function(a,b){return buf[a]-buf[b];});return "Picked "+n+" of "+items.length+":\n"+idx.slice(0,n).map(function(i){return "  • "+items[i];}).join("\n");}});
