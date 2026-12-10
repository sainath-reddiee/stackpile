/* Stackpile tool: java-format (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("java-format",{id:"java-format",cat:"Developer",name:"Java Formatter (clang-format)",desc:"Real Java formatting with clang-format 23.1.6 — the LLVM formatter compiled to WebAssembly (@wasm-fmt build; clang-format is Apache-2.0 with the LLVM exception) — with its Google, LLVM, Chromium, Mozilla and WebKit style presets and your choice of indent width. Honest scope: clang-format is a genuine Java formatter, but it is not google-java-format — if your project pins google-java-format's exact output, treat this as a close, fast approximation. The first Run downloads the engine (~2.6 MB) from the jsDelivr CDN; after that it runs entirely in this tab.",
 sample:"public class InvoiceTotal {\npublic static double total(double[] items) {\ndouble sum = 0;\nfor (double item : items) { sum += item; }\nreturn sum;\n}\n}",
 engineDl:"clang-format engine (~2.6 MB)",
 extras:'<div class="row"><div><label class="f" for="jvStyle">Base style</label><select id="jvStyle"><option value="Google">Google</option><option value="LLVM">LLVM</option><option value="Chromium">Chromium</option><option value="Mozilla">Mozilla</option><option value="WebKit">WebKit</option></select></div><div><label class="f" for="jvIndent">Indent width</label><select id="jvIndent"><option value="2">2 spaces</option><option value="3">3 spaces</option><option value="4">4 spaces</option><option value="8">8 spaces</option></select></div></div>',
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some Java first.");
   var base=($("jvStyle")&&$("jvStyle").value)||"Google";
   var iw=($("jvIndent")&&$("jvIndent").value)||"2";
   return fmtClangRun(inp,"Main.java","{BasedOnStyle: "+base+", IndentWidth: "+iw+"}");
 }});
