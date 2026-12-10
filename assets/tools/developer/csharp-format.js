/* Stackpile tool: csharp-format (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("csharp-format",{id:"csharp-format",cat:"Developer",name:"C# Formatter (clang-format)",desc:"Real C# formatting with clang-format 23.1.6 — the LLVM formatter compiled to WebAssembly (@wasm-fmt build; clang-format is Apache-2.0 with the LLVM exception) — with the Microsoft style preset (Allman braces, the Visual Studio look) or LLVM/Google bases, and your choice of indent width. Honest scope: clang-format genuinely parses and formats C#, but it is not CSharpier — a project pinned to CSharpier's exact output should treat this as a close approximation. The first Run downloads the engine (~2.6 MB, shared with the Java Formatter) from the jsDelivr CDN; after that it runs entirely in this tab.",
 sample:"using System;\nclass Program {\nstatic void Main() {\ndouble total = 0;\ndouble[] items = { 10.5, 20.0, 3.25 };\nforeach (double item in items) { total += item; }\nConsole.WriteLine(total);\n}\n}",
 engineDl:"clang-format engine (~2.6 MB)",
 extras:'<div class="row"><div><label class="f" for="csStyle">Base style</label><select id="csStyle"><option value="Microsoft">Microsoft (Allman braces)</option><option value="LLVM">LLVM</option><option value="Google">Google</option></select></div><div><label class="f" for="csIndent">Indent width</label><select id="csIndent"><option value="4">4 spaces</option><option value="2">2 spaces</option><option value="8">8 spaces</option></select></div></div>',
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some C# first.");
   var base=($("csStyle")&&$("csStyle").value)||"Microsoft";
   var iw=($("csIndent")&&$("csIndent").value)||"4";
   return fmtClangRun(inp,"Program.cs","{BasedOnStyle: "+base+", IndentWidth: "+iw+"}");
 }});
