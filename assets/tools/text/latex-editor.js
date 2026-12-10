/* Stackpile tool: latex-editor (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("latex-editor",{id:"latex-editor",cat:"Text",name:"LaTeX Editor (Live Preview)",desc:"Write LaTeX with a live typeset preview: sections, paragraphs and maths ($…$ and \\[…\\]) render as you type via KaTeX, and the .tex source downloads for a full compile. Honest scope: the preview covers structure and maths — a print-perfect PDF still needs a TeX engine (the BusyTeX WASM build is ~100 MB+, so it is not bundled); your .tex is the real deliverable.",
 sample:"\\section{Quarterly Notes}\nWarehouse spend rose in March. The identity $E = mc^2$ is not the cause.\n\n\\subsection{Costs}\nTotal cost follows \\[ C = \\sum_{i=1}^{n} c_i \\cdot h_i \\] where $c_i$ is the credit price.",
 widget:"latex",
 extras:'<div id="texPrev" class="md-preview"></div><div class="actions"><button type="button" class="act2" id="texDl">Download .tex</button></div>',
 run:function(inp){
   if(!inp.trim())throw new Error("Write some LaTeX first.");
   var prev=$("texPrev");if(prev)prev.innerHTML=texPreviewHtml(inp);
   var envs={};var m;var re=/\\begin\{([^}]+)\}/g;while((m=re.exec(inp))!==null)envs[m[1]]=(envs[m[1]]||0)+1;
   var secs=(inp.match(/\\(sub)*section\{/g)||[]).length;
   return ["LaTeX source — "+inp.split("\n").length+" lines · "+inp.split(/\s+/).filter(Boolean).length+" words · "+secs+" section(s).","Environments: "+(Object.keys(envs).length?Object.keys(envs).map(function(k){return k+" ×"+envs[k];}).join(", "):"none (no \\begin blocks)"),"","The live preview above renders structure + maths via KaTeX. Download the .tex for a full TeX compile (pdflatex / Overleaf).","","--- source ---","",inp].join("\n");
 }});
