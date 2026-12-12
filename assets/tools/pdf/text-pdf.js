/* Stackpile tool: text-pdf (PDF). Loaded on demand by assets/js/tool-lazy.js.
   Parity Batch 6: options, file upload, preview (assets/js/convert-extras.js). */
"use strict";
__lazyFill("text-pdf",{id:"text-pdf",cat:"PDF",name:"Text → PDF",
 desc:"Turn plain text into a clean PDF on this device: paste it or load a .txt file, add a title, and choose font (sans, serif or monospace), font size, line spacing, paper, margins and page numbers. Paragraphs reflow; indented blocks keep their shape as code. A live preview shows the first page before you convert.",
 sample:"Weekly data platform report\n\nAll nightly pipelines completed.\nWarehouse spend is within budget.",
 extras:'<p class="mono" style="font-size:.85rem;margin:8px 0"><strong>How to use:</strong> paste text above or load a .txt file, set the title and layout, check the preview, then run.</p>'
 +'<div class="row"><div><label class="f" for="cvTxtFile">Load a .txt file</label><input type="file" id="cvTxtFile" accept=".txt,.md,text/plain"></div>'
 +'<div><label class="f" for="cvTxtTitle">Title (optional)</label><input type="text" id="cvTxtTitle" placeholder="Document title"></div></div>'
 +'<div class="row"><div><label class="f" for="cvTxtFont">Font</label><select id="cvTxtFont"><option value="sans" selected>Sans (Helvetica)</option><option value="serif">Serif (Times)</option><option value="mono">Monospace (Courier, logs/code)</option></select></div>'
 +'<div><label class="f" for="cvTxtSpacing">Line spacing</label><select id="cvTxtSpacing"><option value="1.15">Compact 1.15</option><option value="1.45" selected>Normal 1.45</option><option value="1.7">Relaxed 1.7</option><option value="2">Double 2.0</option></select></div>'
 +'<div><label class="f" for="cvTxtSize">Font size</label><select id="cvTxtSize"><option value="10">10 pt</option><option value="11" selected>11 pt</option><option value="12.5">12.5 pt</option><option value="14">14 pt — large print</option></select></div>'
 +'<div><label class="f" for="cvTxtPaper">Paper</label><select id="cvTxtPaper"><option value="a4" selected>A4</option><option value="letter">US Letter</option><option value="a5">A5</option></select></div>'
 +'<div><label class="f" for="cvTxtMargin">Margins</label><select id="cvTxtMargin"><option value="42">Narrow</option><option value="56" selected>Normal</option><option value="72">Wide</option></select></div>'
 +'<div><label class="f">Options</label><label style="display:block;padding:4px 0"><input type="checkbox" id="cvTxtNums" checked> Page numbers</label></div></div>'
 +'<div><label class="f">Preview</label><div id="cvTxtPreview" style="border:1px solid var(--border,#e3d5bd);border-radius:8px;padding:12px;max-height:240px;overflow:auto;background:var(--surface,#fffdf7);white-space:pre-wrap;font-size:.9rem"></div></div>'
 +'<script>(function(){var f=document.getElementById("cvTxtFile");if(f&&!f.__cv){f.__cv=1;f.addEventListener("change",function(){var file=f.files[0];if(!file)return;file.text().then(function(t){var ta=document.getElementById("toolInput");if(ta){ta.value=t;ta.dispatchEvent(new Event("input"));}});});}'
 +'var ta=document.getElementById("toolInput"),pv=document.getElementById("cvTxtPreview");function upd(){if(pv&&ta){pv.textContent=(ta.value||"").slice(0,4000)||"Your text preview appears here.";var f=document.getElementById("cvTxtFont"),sp=document.getElementById("cvTxtSpacing");pv.style.fontFamily=f&&f.value==="serif"?"Georgia,serif":f&&f.value==="mono"?"ui-monospace,monospace":"system-ui,sans-serif";pv.style.lineHeight=sp?sp.value:"1.45";}}if(ta&&!ta.__cvTxt){ta.__cvTxt=1;ta.addEventListener("input",upd);}["cvTxtFont","cvTxtSpacing"].forEach(function(id){var e=document.getElementById(id);if(e)e.addEventListener("change",upd);});upd();})();<\/script>',
 run:function(inp){
   if(!inp.trim())throw new Error("Enter some text first, or load a .txt file.");
   if(typeof CVX==="undefined"||!CVX.textToPdf)throw new Error("The PDF engine didn't load — reload the page.");
   var g=function(id,d){var e=document.getElementById(id);return e?e.value:d;};
   var title=g("cvTxtTitle","").trim();
   return CVX.textToPdf(inp,{title:title,baseSize:parseFloat(g("cvTxtSize","11")),
     paper:g("cvTxtPaper","a4"),margin:parseInt(g("cvTxtMargin","56"),10),
     pageNumbers:!!(document.getElementById("cvTxtNums")||{}).checked,
     font:g("cvTxtFont","sans"),lineLead:parseFloat(g("cvTxtSpacing","1.45"))}).then(function(out){
     var name=(title.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,60)||"document")+".pdf";
     dlBlob(new Blob([out.bytes],{type:"application/pdf"}),name);
     return "Built "+name+" — "+out.pages+" page(s). Tap the Download button below to save it. Characters outside Latin-1 become “?”.";
   });
 }});
