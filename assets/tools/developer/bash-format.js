/* Stackpile tool: bash-format (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("bash-format",{id:"bash-format",cat:"Developer",name:"Bash & Shell Formatter (shfmt)",desc:"The real shfmt — mvdan/sh compiled to WebAssembly (@wasm-fmt build, MIT) — the same parser and printer as the shfmt command: it re-indents if/for/while/case blocks, normalises spacing and can simplify or minify, and it reports genuine shell parse errors with positions. Options mirror shfmt's own flags. The first Run downloads the engine (~400 KB) from the jsDelivr CDN; after that it runs entirely in this tab.",
 sample:"#!/bin/bash\n# nightly extract\nif [ -f \"$1\" ];then\necho \"found: $1\"\nfi\nfor f in *.log;do\necho \"processing $f\"\ndone",
 engineDl:"shfmt engine (~400 KB)",
 extras:'<div class="row"><div><label class="f" for="shIndent">Indent</label><select id="shIndent"><option value="0">Tabs (shfmt default)</option><option value="2">2 spaces</option><option value="4">4 spaces</option></select></div><div><label class="f" for="shBinNext">Binary ops start the line</label><select id="shBinNext"><option value="no">No</option><option value="yes">Yes (-bn)</option></select></div><div><label class="f" for="shCaseInd">Indent case bodies</label><select id="shCaseInd"><option value="no">No</option><option value="yes">Yes (-ci)</option></select></div><div><label class="f" for="shSpaceRedir">Space after redirects</label><select id="shSpaceRedir"><option value="no">No</option><option value="yes">Yes (-sr)</option></select></div><div><label class="f" for="shMinify">Minify</label><select id="shMinify"><option value="no">No</option><option value="yes">Yes (-mn)</option></select></div></div>',
 run:function(inp){
   if(!inp.trim())throw new Error("Paste a shell script first.");
   function yn(id){return ($(id)&&$(id).value)==="yes";}
   var opts={indent:parseInt(($("shIndent")&&$("shIndent").value)||"0",10),binaryNextLine:yn("shBinNext"),switchCaseIndent:yn("shCaseInd"),spaceRedirects:yn("shSpaceRedir"),minify:yn("shMinify")};
   return fmtShRun(inp,opts);
 }});
