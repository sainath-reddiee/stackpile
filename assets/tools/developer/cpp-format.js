/* Stackpile tool: cpp-format (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("cpp-format",{id:"cpp-format",cat:"Developer",name:"C / C++ Formatter (clang-format)",desc:"Real C and C++ formatting with clang-format 23.1.6 — the LLVM formatter compiled to WebAssembly (@wasm-fmt build; clang-format is Apache-2.0 with the LLVM exception) — the same engine the Java and C# formatters here already run, pointed at C/C++ with its LLVM, Google, Chromium, Mozilla and WebKit presets, your indent width, and a column limit you can set or switch off. The first Run downloads the engine (~2.6 MB, shared with the Java and C# formatters) from the jsDelivr CDN; after that it runs entirely in this tab.",
 sample:"#include <vector>\n#include <numeric>\nint total(const std::vector<int>& xs) {\nint sum = 0;\nfor (int x : xs) { sum += x; }\nreturn sum;\n}",
 engineDl:"clang-format engine (~2.6 MB)",
 extras:'<div class="row"><div><label class="f" for="cppStyle">Base style</label><select id="cppStyle"><option value="LLVM">LLVM</option><option value="Google">Google</option><option value="Chromium">Chromium</option><option value="Mozilla">Mozilla</option><option value="WebKit">WebKit</option></select></div><div><label class="f" for="cppIndent">Indent width</label><select id="cppIndent"><option value="2">2 spaces</option><option value="4">4 spaces</option><option value="8">8 spaces</option></select></div><div><label class="f" for="cppWidth">Column limit (0 = off)</label><input type="number" id="cppWidth" value="80" min="0" max="200"></div></div>',
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some C or C++ first.");
   var base=($("cppStyle")&&$("cppStyle").value)||"LLVM";
   var iw=($("cppIndent")&&$("cppIndent").value)||"2";
   var w=parseInt(($("cppWidth")&&$("cppWidth").value)||"80",10);if(isNaN(w))w=80;
   return fmtClangRun(inp,"main.cpp","{BasedOnStyle: "+base+", IndentWidth: "+iw+", ColumnLimit: "+w+"}");
 }});
