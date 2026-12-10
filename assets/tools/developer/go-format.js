/* Stackpile tool: go-format (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("go-format",{id:"go-format",cat:"Developer",name:"Go Formatter (gofmt)",desc:"The real gofmt — Go's own formatter compiled to WebAssembly (the @wasm-fmt build of Go's format package, MIT) — so the output is byte-for-byte what gofmt on your machine produces, tabs and all. gofmt has no style options by design: one canonical format. Parse errors come back with gofmt's own line and column. The first Run downloads the engine (~270 KB) from the jsDelivr CDN; after that it runs entirely in this tab.",
 sample:"package main\n\nimport \"fmt\"\n\nfunc add(a int,b int)int{return a+b}\nfunc main(){\nresult:=add(2,3)\nfmt.Println(\"total:\",result)\n}",
 engineDl:"gofmt engine (~270 KB)",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some Go first.");
   return fmtGoRun(inp);
 }});
