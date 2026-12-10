/* Stackpile tool: json-studio (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("json-studio",{id:"json-studio",cat:"Data & Formats",name:"JSON Studio (Full Workspace)",desc:"The full split-pane JSON workbench: validate live with exact line and column, beautify or minify, explore a searchable collapsible tree, query with JSONPath, generate JSON Schema, and convert to YAML, CSV, TypeScript or SQL — all local.",
 sample:'{"pipeline":"nightly_etl","owner":{"team":"data","oncall":"asha"},"steps":[{"name":"extract","rows":1200},{"name":"load","rows":1180}],"active":true}',
 noInput:true,hideTextUI:true,widget:"jsonstudio",
 extras:'<div class="st-bar"><label class="f" for="jsFile" style="margin:0">Open JSON</label><input type="file" id="jsFile" accept=".json,application/json,text/plain"><button type="button" class="act2" id="jsBeautify">Beautify</button><button type="button" class="act2" id="jsMinify">Minify</button><button type="button" class="act2" id="jsSortKeys">Sort keys</button><button type="button" class="act2" id="jsSchema">JSON Schema</button><button type="button" class="act2" id="jsSampleBtn">Sample</button><span class="sp"></span><span class="st-note" id="jsValid" style="font-weight:700"></span></div>'
 +'<div class="studio-split"><div class="studio-stage">'
 +'<label class="f" for="jsInput" style="margin-top:0">JSON Editor (live validation)</label>'
 +'<textarea id="jsInput" spellcheck="false" style="min-height:240px"></textarea>'
 +'<div class="st-bar"><b style="font-size:.86rem">Convert:</b><button type="button" class="act2" id="jsToYaml">YAML</button><button type="button" class="act2" id="jsToCsv">CSV</button><button type="button" class="act2" id="jsToTs">TypeScript</button><button type="button" class="act2" id="jsToSql">SQL</button><span class="sp"></span><button type="button" class="act2" id="jsCopyOut">📋 Copy result</button><button type="button" class="act2" id="jsDlOut">⬇ Download</button></div>'
 +'<div id="jsOutWrap" hidden><label class="f" for="jsOutput" id="jsOutLabel">Result</label><textarea id="jsOutput" class="out" readonly spellcheck="false" style="min-height:170px"></textarea></div>'
 +'<div class="st-msg" id="jsMsg"></div>'
 +'</div><div class="studio-insp">'
 +'<label class="f" style="margin-top:0">Tree &amp; JSONPath Explorer</label>'
 +'<div class="st-tree-tools"><input type="text" id="jsPath" placeholder="JSONPath — $.steps[*].name" aria-label="JSONPath query"><button type="button" class="act2" id="jsPathBtn">Query</button></div>'
 +'<div class="st-tree-tools"><input type="text" id="jsSearch" placeholder="Search keys &amp; values…" aria-label="Search tree"><button type="button" class="act2" id="jsExpand">Expand</button><button type="button" class="act2" id="jsCollapse">Collapse</button></div>'
 +'<div id="jsonTree" class="md-preview" style="max-height:480px"><p style="margin:0;color:var(--ink-2)">Collapsible tree updates live as you edit.</p></div>'
 +'</div></div>',
 run:function(inp){
   var obj;
   try{obj=JSON.parse(inp);}
   catch(e){var info=jsonErrorInfo(inp,e);throw new Error("Invalid JSON — "+info.message+" (line "+info.line+", column "+info.col+").");}
   var tree=$("jsonTree");if(tree)tree.innerHTML=jsonTreeHtml(obj);
   return JSON.stringify(obj,null,2);
 }});
