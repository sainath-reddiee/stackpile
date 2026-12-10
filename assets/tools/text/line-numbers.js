/* Stackpile tool: line-numbers (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("line-numbers",{id:"line-numbers",cat:"Text",name:"Add Line Numbers",desc:"Prefix every line with its number — for code reviews, transcripts and numbered lists.",sample:"select *\nfrom orders\nwhere total > 100",
 extras:'<div class="row"><div><label class="f" for="lnuStart">Start at</label><input type="number" id="lnuStart" value="1"></div><div><label class="f" for="lnuSep">Separator</label><input type="text" id="lnuSep" value=". "></div></div>',
 run:function(inp){var start=parseInt($("lnuStart").value,10)||1,sep=$("lnuSep").value;var lines=inp.split(/\r?\n/);var w=String(start+lines.length-1).length;return lines.map(function(l,i){return String(start+i).padStart(w," ")+sep+l;}).join("\n");}});
