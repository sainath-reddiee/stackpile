/* Stackpile tool: html-to-pdf (Developer). Loaded on demand by assets/js/tool-lazy.js.
   Parity Batch 6: file input, live preview, page settings.
   Batch B10: fetch-by-URL with network disclosure (assets/js/convert-extras.js). */
"use strict";
__lazyFill("html-to-pdf",{id:"html-to-pdf",cat:"Developer",name:"HTML to PDF",
 desc:"Turn HTML into a clean PDF on this device: paste markup, load an .html file, or fetch a web address (your browser contacts that site directly — see the note in the tool), preview it live, and choose theme, paper, margins and page numbers. Headings, paragraphs, lists, tables, links and embedded images are laid out properly. Honest limit: this is a clean re-layout, not a browser print — floats, flex/grid positioning and web fonts do not carry over, and most sites block cross-site fetching (CORS), so URL fetch often needs the save-and-load workaround.",
 sample:"<h1>Release notes</h1><p>Version 2.4 ships the new loader.</p><ul><li>Retry logic for the API source</li><li>dbt 1.9 support</li></ul><p>See <a href='https://example.com/docs'>the docs</a> for details.</p>",
 extras:'<p class="mono" style="font-size:.85rem;margin:8px 0"><strong>How to use:</strong> paste HTML above, load an .html file, or fetch a web address below; check the live preview, then run. Scripts are stripped before conversion.</p>'
 +'<div class="row"><div style="flex:2"><label class="f" for="cvHtmlUrl">Fetch a web address (optional)</label><input type="url" id="cvHtmlUrl" placeholder="https://example.com/article" autocomplete="off" spellcheck="false"></div>'
 +'<div><label class="f">&nbsp;</label><button type="button" id="cvHtmlFetch" class="btn">Fetch page</button></div></div>'
 +'<p class="mono" style="font-size:.82rem;margin:6px 0">Network disclosure: fetching makes <strong>your browser contact that site directly</strong> — the site sees your IP address, as if you visited it. No cookies or login are sent, nothing goes through Stackpile, and the fetched markup lands in the box above for you to review before converting. Most sites block cross-site reading (CORS); when that happens the tool says so and the save-the-page workaround applies.</p>'
 +'<p class="mono" id="cvHtmlFetchMsg" style="font-size:.85rem;margin:6px 0" role="status"></p>'
 +'<div class="row"><div><label class="f" for="cvHtmlFile">Load an .html file</label><input type="file" id="cvHtmlFile" accept=".html,.htm,text/html"></div>'
 +'<div><label class="f" for="cvHtmlTheme2">Theme</label><select id="cvHtmlTheme2"><option value="clean" selected>Clean</option><option value="cream">Cream</option><option value="ocean">Ocean</option><option value="mono">Typewriter</option><option value="dark">Dark page</option></select></div>'
 +'<div><label class="f" for="cvHtmlPaper">Paper</label><select id="cvHtmlPaper"><option value="a4" selected>A4</option><option value="letter">US Letter</option><option value="a5">A5</option></select></div>'
 +'<div><label class="f" for="cvHtmlMargin">Margins</label><select id="cvHtmlMargin"><option value="34">Narrow</option><option value="56" selected>Normal</option><option value="80">Wide</option></select></div>'
 +'<div><label class="f" for="cvHtmlOrient">Orientation</label><select id="cvHtmlOrient"><option value="portrait" selected>Portrait</option><option value="landscape">Landscape</option></select></div>'
 +'<div><label class="f">Options</label><label style="display:block;padding:4px 0"><input type="checkbox" id="cvHtmlNums" checked> Page numbers</label></div></div>'
 +'<div><label class="f">Live preview</label><iframe id="cvHtmlPreview" sandbox="" title="HTML preview" style="width:100%;height:260px;border:1px solid var(--border,#e3d5bd);border-radius:8px;background:#fff"></iframe></div>'
 +'<script>(function(){var f=document.getElementById("cvHtmlFile");if(f&&!f.__cv){f.__cv=1;f.addEventListener("change",function(){var file=f.files[0];if(!file)return;file.text().then(function(t){var ta=document.getElementById("toolInput");if(ta){ta.value=t;ta.dispatchEvent(new Event("input"));}});});}'
 +'var ta=document.getElementById("toolInput"),fr=document.getElementById("cvHtmlPreview");function upd(){if(fr&&ta)fr.srcdoc=(ta.value||"").replace(/<script[\\s\\S]*?<\\/script>/gi,"");}if(ta&&!ta.__cvHtml){ta.__cvHtml=1;ta.addEventListener("input",upd);}upd();'
 +'var btn=document.getElementById("cvHtmlFetch"),urlIn=document.getElementById("cvHtmlUrl"),msg=document.getElementById("cvHtmlFetchMsg");'
 +'if(btn&&!btn.__cv){btn.__cv=1;btn.addEventListener("click",function(){'
 +'if(typeof CVX==="undefined"||!CVX.fetchPageHtml){msg.textContent="The fetch engine did not load — reload the page.";return;}'
 +'btn.disabled=true;msg.textContent="Fetching — your browser is contacting that site directly…";'
 +'CVX.fetchPageHtml(urlIn.value).then(function(r){btn.disabled=false;'
 +'var ta2=document.getElementById("toolInput");if(ta2){ta2.value=r.html;ta2.dispatchEvent(new Event("input"));}'
 +'msg.textContent="Fetched "+Math.round(r.bytes/1024)+" KB from "+r.url+" — review the markup and preview above, then run. Relative links were made absolute; images embed only if their host allows cross-site fetching.";'
 +'}).catch(function(e){btn.disabled=false;msg.textContent=e.message||String(e);});});}'
 +'if(urlIn&&!urlIn.__cv){urlIn.__cv=1;urlIn.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();btn.click();}});}})();<\/script>',
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some HTML first, load an .html file, or fetch a web address.");
   if(typeof CVX==="undefined"||!CVX.htmlSnippetToPdf)throw new Error("The PDF engine didn't load — reload the page.");
   var g=function(id,d){var e=document.getElementById(id);return e?e.value:d;};
   return CVX.htmlSnippetToPdf(inp,{theme:g("cvHtmlTheme2","clean"),paper:g("cvHtmlPaper","a4"),
     margin:parseInt(g("cvHtmlMargin","56"),10),landscape:g("cvHtmlOrient","portrait")==="landscape",
     pageNumbers:!!(document.getElementById("cvHtmlNums")||{}).checked}).then(function(out){
     var name=(out.title.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,60)||"html-document")+".pdf";
     dlBlob(new Blob([out.bytes],{type:"application/pdf"}),name);
     return "Built "+name+" — "+out.pages+" page(s), "+out.stats.tables+" table(s), "+out.stats.images+" image(s) embedded"+
       (out.imagesFailed?", "+out.imagesFailed+" image(s) could not be embedded and are labelled in place":"")+
       ". Tap the Download button below. Clean re-layout: floats, flex/grid and web fonts do not carry over.";
   });
 }});
