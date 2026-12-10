/* Stackpile tool: swift-format (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("swift-format",{id:"swift-format",cat:"Developer",name:"Swift Formatter (swift-format)",desc:"The real swift-format — Apple's Swift formatter compiled to WebAssembly (the @scalar/swift-fmt build; swift-format is Apache-2.0) — with its own Configuration: line length, space indentation and switch-case label indentation behave exactly as a .swift-format file drives them. Be aware before the first Run: this engine is the full Swift toolchain runtime — a ~13 MB download from the jsDelivr CDN that expands to ~52 MB in memory — so it is happiest on a desktop browser; on a phone it can be slow or the browser may refuse it. After the download it runs entirely in this tab.",
 sample:"func totalByTeam(_ rows: [(String, Int)]) -> [String: Int] { var out: [String: Int] = [:]\nfor (team, credits) in rows { out[team, default: 0] += credits }\nreturn out }",
 engineDl:"swift-format engine (~13 MB download, ~52 MB in memory)",
 extras:'<div class="row"><div><label class="f" for="swLen">Line length</label><select id="swLen"><option value="80">80</option><option value="100" selected>100 (swift-format default)</option><option value="120">120</option></select></div><div><label class="f" for="swIndent">Indentation</label><select id="swIndent"><option value="2">2 spaces (swift-format default)</option><option value="4">4 spaces</option></select></div><div><label class="f" for="swCase">Switch cases</label><select id="swCase"><option value="no">Case labels flush with switch (default)</option><option value="yes">Indent case labels</option></select></div></div>',
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some Swift first.");
   var cfg={lineLength:parseInt(($("swLen")&&$("swLen").value)||"100",10),indentation:{spaces:parseInt(($("swIndent")&&$("swIndent").value)||"2",10)},indentSwitchCaseLabels:($("swCase")&&$("swCase").value)==="yes"};
   return fmtSwiftRun(inp,cfg);
 }});
