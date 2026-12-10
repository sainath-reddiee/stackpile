"use strict";
/* Doc Studio: an in-browser word processor. Opens .docx .odt .html .md .txt .rtf, edits on an A4-style page
   (headings, lists, tables, images, links, colours), saves as .docx .pdf (print) .html .md .txt.
   .docx import uses Mammoth; .docx export is the from-scratch writer in office-core.js. */
(function(root){
var OFFICE=root.OFFICE,UI=OFFICE&&OFFICE.ui;if(!UI)return;
var DRAFT_KEY="stackpile_doc_draft_v1";

function sanitize(html){
  var d=new DOMParser().parseFromString("<body>"+html+"</body>","text/html");
  d.querySelectorAll("script,style,iframe,object,embed,link,meta,base,form,input,button,textarea,select,svg,math").forEach(function(n){n.remove();});
  d.querySelectorAll("*").forEach(function(n){
    Array.prototype.slice.call(n.attributes).forEach(function(a){
      var nm=a.name.toLowerCase(),v=a.value;
      if(nm.indexOf("on")===0||nm==="srcdoc"||nm==="formaction")n.removeAttribute(a.name);
      else if((nm==="href"||nm==="src"||nm==="xlink:href")&&/^\s*(javascript|vbscript|data:text\/html)/i.test(v))n.removeAttribute(a.name);
    });
  });
  return d.body.innerHTML;
}
OFFICE.sanitizeHtml=sanitize;
function rtfToText(rtf){
  var out="",depth=0,skip=[],i=0,n=rtf.length,ucSkip=1;
  while(i<n){
    var ch=rtf[i];
    if(ch==="{"){depth++;i++;if(rtf.slice(i,i+3)==="\\*\\"||/^\\(fonttbl|colortbl|stylesheet|info|pict|header|footer)/.test(rtf.slice(i,i+14)))skip.push(depth);continue;}
    if(ch==="}"){if(skip.length&&skip[skip.length-1]===depth)skip.pop();depth--;i++;continue;}
    if(ch==="\\"){
      var m=/^\\([a-zA-Z]+)(-?\d+)? ?/.exec(rtf.slice(i,i+40));
      if(m){
        var w=m[1],a=m[2];i+=m[0].length;
        if(skip.length)continue;
        if(w==="par"||w==="line")out+="\n";else if(w==="tab")out+="\t";
        else if(w==="u"&&a){var code=parseInt(a,10);if(code<0)code+=65536;out+=String.fromCharCode(code);i+=ucSkip;}
        else if(w==="uc"&&a)ucSkip=parseInt(a,10);
        continue;
      }
      var h=/^\\'([0-9a-fA-F]{2})/.exec(rtf.slice(i,i+4));
      if(h){if(!skip.length)out+=String.fromCharCode(parseInt(h[1],16));i+=4;continue;}
      if(!skip.length&&/[\\{}]/.test(rtf[i+1]))out+=rtf[i+1];
      i+=2;continue;
    }
    if(!skip.length&&ch!=="\r"&&ch!=="\n")out+=ch;
    i++;
  }
  return out.trim();
}

function mount(el){
  var $=function(id){return el.querySelector("#"+id);};
  el.innerHTML=
   '<div class="of-drop" id="dcDrop"><b>Open a document or start writing</b><div class="of-note">Word (.docx), OpenDocument (.odt), HTML, Markdown, text or RTF. Everything stays in this tab. Your work is autosaved in this browser so a refresh does not lose it.</div>'
   +'<div style="margin-top:8px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><label class="of-btn pri" style="cursor:pointer">Open file<input type="file" id="dcFile" hidden accept=".docx,.odt,.html,.htm,.md,.markdown,.txt,.rtf"></label><button type="button" class="of-btn" id="dcNew">Blank page</button><button type="button" class="of-btn" id="dcRestore" hidden>Restore autosaved draft</button></div></div>'
   +'<div class="of-bar dc-toolbar" id="dcBar"></div>'
   +'<div class="of-bar" id="dcTbl" hidden><b style="font-size:.8rem">Table</b></div>'
   +'<div id="dcFind" class="of-bar" hidden><input class="of-in" id="dcFindQ" placeholder="Find" aria-label="Find"><input class="of-in" id="dcFindR" placeholder="Replace with" aria-label="Replace with"><button type="button" class="of-btn" id="dcFindGo">Find next</button><button type="button" class="of-btn" id="dcReplAll">Replace all</button><span class="of-note" id="dcFindMsg"></span></div>'
   +'<div class="dc-stage" id="dcStage"><div id="dcHdr" hidden></div><div class="dc-paper" id="dcPaper" contenteditable="true" spellcheck="true" role="textbox" aria-multiline="true" aria-label="Document body"><h1>Untitled document</h1><p>Start typing, paste from Word, or open a file. Use the toolbar for headings, lists, tables, images and links.</p></div><div id="dcFtr" hidden></div></div>'
   +'<div class="of-status"><span id="dcCount">0 words</span><span id="dcMsg"></span></div>';
  var paper=$("dcPaper"),bar=$("dcBar"),fileName="document",dirty=false,saveT=0;
  function msg(t,bad){var m=$("dcMsg");m.textContent=t||"";m.style.color=bad?"#b3261e":"";}
  function exec(cmd,v){paper.focus({preventScroll:true});try{if(document.execCommand)document.execCommand(cmd,false,v==null?null:v);}catch(e){}changed();}
  function changed(){
    dirty=true;count();clearTimeout(saveT);
    saveT=setTimeout(function(){try{var h=paper.innerHTML;if(h.length<4000000)localStorage.setItem(DRAFT_KEY,JSON.stringify({html:h,name:fileName,at:Date.now(),hf:hf}));}catch(e){}},900);
  }
  function count(){
    var t=paper.innerText||paper.textContent||"",w=(t.trim().match(/\S+/g)||[]).length;
    $("dcCount").textContent=w.toLocaleString()+" word"+(w===1?"":"s")+", "+t.replace(/\s/g,"").length.toLocaleString()+" characters, about "+Math.max(1,Math.round(w/200))+" min read";
  }
  /* Header and footer text from an imported .docx: shown as read-only bands around the page and written back on export. */
  var hf={header:null,footer:null};
  var BAND="margin:0 auto;width:794px;max-width:100%;box-sizing:border-box;padding:8px 72px;background:#f4f0e6;color:#555;font:9pt Calibri,Carlito,Arial,sans-serif;line-height:1.4;user-select:none;position:relative;";
  function bandHtml(paras,label){
    var h=paras.map(function(p){
      var al=p.jc==="both"?"justify":(p.jc||"left");
      return '<div style="text-align:'+al+';min-height:1em;white-space:pre-wrap">'+(p.runs||[]).map(function(r){
        var st=[];if(r.b)st.push("font-weight:bold");if(r.i)st.push("font-style:italic");if(r.u)st.push("text-decoration:underline");if(r.color)st.push("color:#"+r.color);if(r.sz)st.push("font-size:"+(r.sz/2)+"pt");if(r.font)st.push("font-family:"+String(r.font).replace(/[^\w ,-]/g,""));
        return '<span style="'+st.join(";")+'">'+UI.esc(String(r.t||"").replace(/\{(PAGE|NUMPAGES)\}/g,"1").replace(/\t/g,"    "))+"</span>";}).join("")+"</div>";}).join("");
    return h+'<button type="button" class="of-btn" data-rm="'+label+'" style="position:absolute;right:6px;top:4px;font-size:.62rem;padding:0 6px;min-height:0;height:18px;opacity:.7" title="Remove this '+label+' from the document">Remove '+label+"</button>";
  }
  function renderBands(){
    var hd=$("dcHdr"),ft=$("dcFtr");
    [[hd,hf.header,"header","border-bottom:1px dashed #cdbf9f;margin-bottom:6px;"],[ft,hf.footer,"footer","border-top:1px dashed #cdbf9f;margin-top:6px;"]].forEach(function(x){
      var el=x[0],m=x[1];el.hidden=!(m&&m.length);
      if(el.hidden){el.innerHTML="";return;}
      el.setAttribute("contenteditable","false");el.setAttribute("role","note");el.setAttribute("aria-label","Document "+x[2]+" (read only)");
      el.style.cssText=BAND+x[3];if(paper.style.zoom)el.style.zoom=paper.style.zoom;
      el.innerHTML=bandHtml(m,x[2]);
    });
  }
  function setHf(h,f){hf.header=h&&h.length?h:null;hf.footer=f&&f.length?f:null;renderBands();}
  $("dcStage").addEventListener("click",function(e){var t=e.target;if(t&&t.getAttribute&&t.getAttribute("data-rm")){hf[t.getAttribute("data-rm")]=null;renderBands();changed();}});
  function setHtml(html,name,bands){paper.innerHTML=sanitize(html)||"<p><br></p>";fileName=UI.baseName(name||"document");dirty=false;setHf(bands&&bands.header,bands&&bands.footer);count();paper.scrollTop=0;$("dcStage").scrollTop=0;}

  /* ---------- toolbar ---------- */
  function btn(label,title,fn,cls){var b=document.createElement("button");b.type="button";b.className="of-btn "+(cls||"");b.innerHTML=label;b.title=title||"";b.setAttribute("aria-label",title||label);
    b.addEventListener("mousedown",function(e){e.preventDefault();});b.addEventListener("click",function(){fn();});bar.appendChild(b);return b;}
  function sep(){var s=document.createElement("span");s.className="sep";bar.appendChild(s);}
  function sel(opts,title,fn,width){var s=document.createElement("select");s.className="of-sel";s.title=title;s.setAttribute("aria-label",title);if(width)s.style.width=width;
    opts.forEach(function(o){var op=document.createElement("option");op.value=o[0];op.textContent=o[1];s.appendChild(op);});
    s.addEventListener("change",function(){fn(s.value);s.selectedIndex=0;});bar.appendChild(s);return s;}
  var saved=null;
  function keepSel(){var s=window.getSelection();if(s&&s.rangeCount&&paper.contains(s.anchorNode))saved=s.getRangeAt(0).cloneRange();}
  function restoreSel(){if(!saved)return;var s=window.getSelection();s.removeAllRanges();s.addRange(saved);}
  document.addEventListener("selectionchange",keepSelWrap);function keepSelWrap(){if(document.getElementById("dcPaper"))keepSel();}
  UI.stop(function(){document.removeEventListener("selectionchange",keepSelWrap);});

  var openLbl=document.createElement("label");openLbl.className="of-btn pri";openLbl.style.cursor="pointer";openLbl.innerHTML='Open<input type="file" hidden accept=".docx,.odt,.html,.htm,.md,.markdown,.txt,.rtf">';
  bar.appendChild(openLbl);UI.dropzone(null,openLbl.querySelector("input"),openFiles);
  bar.appendChild(UI.menu("Save as",[["Word (.docx)",function(){saveAs("docx");}],["PDF (print dialog)",function(){saveAs("pdf");}],["HTML",function(){saveAs("html");}],["Markdown (.md)",function(){saveAs("md");}],["Plain text (.txt)",function(){saveAs("txt");}]],"pri"));
  sep();
  btn("Undo","Undo (Ctrl+Z)",function(){exec("undo");});btn("Redo","Redo (Ctrl+Y)",function(){exec("redo");});sep();
  sel([["","Style"],["p","Normal"],["h1","Heading 1"],["h2","Heading 2"],["h3","Heading 3"],["h4","Heading 4"],["blockquote","Quote"],["pre","Code block"]],"Paragraph style",function(v){if(v)exec("formatBlock",v);},"92px");
  sel([["","Font"],["Calibri","Calibri"],["Arial","Arial"],["Georgia","Georgia"],["Times New Roman","Times New Roman"],["Verdana","Verdana"],["Courier New","Courier New"],["Trebuchet MS","Trebuchet MS"]],"Font family",function(v){if(v)exec("fontName",v);},"84px");
  sel([["","Size"],["10","10"],["11","11"],["12","12"],["14","14"],["16","16"],["18","18"],["24","24"],["32","32"],["48","48"]],"Font size in points",function(v){
    if(!v)return;exec("fontSize","7");paper.querySelectorAll('font[size="7"]').forEach(function(f){var s=document.createElement("span");s.style.fontSize=v+"pt";while(f.firstChild)s.appendChild(f.firstChild);f.replaceWith(s);});changed();},"64px");sep();
  btn("<b>B</b>","Bold (Ctrl+B)",function(){exec("bold");});btn("<i>I</i>","Italic (Ctrl+I)",function(){exec("italic");});btn("<u>U</u>","Underline (Ctrl+U)",function(){exec("underline");});btn("<s>S</s>","Strikethrough",function(){exec("strikeThrough");});
  var col=document.createElement("input");col.type="color";col.value="#c00000";col.title="Text colour";col.className="of-in";col.style.cssText="width:34px;padding:1px;height:30px";col.setAttribute("aria-label","Text colour");col.addEventListener("input",function(){restoreSel();exec("foreColor",col.value);});bar.appendChild(col);
  var hl=document.createElement("input");hl.type="color";hl.value="#ffff00";hl.title="Highlight colour";hl.className="of-in";hl.style.cssText="width:34px;padding:1px;height:30px";hl.setAttribute("aria-label","Highlight colour");hl.addEventListener("input",function(){restoreSel();exec("hiliteColor",hl.value);});bar.appendChild(hl);sep();
  btn("&#8676;","Align left",function(){exec("justifyLeft");});btn("&#8596;","Centre",function(){exec("justifyCenter");});btn("&#8677;","Align right",function(){exec("justifyRight");});btn("&#8801;","Justify",function(){exec("justifyFull");});sep();
  btn("&bull; List","Bulleted list",function(){exec("insertUnorderedList");});btn("1. List","Numbered list",function(){exec("insertOrderedList");});btn("&rarr;","Indent",function(){exec("indent");});btn("&larr;","Outdent",function(){exec("outdent");});sep();
  btn("Link","Insert link",function(){restoreSel();var u=prompt("Link address (https://...)","https://");if(u&&/^(https?:\/\/|mailto:)/i.test(u))exec("createLink",u);else if(u)msg("Links must start with http://, https:// or mailto:",true);});
  var imgIn=document.createElement("input");imgIn.type="file";imgIn.accept="image/png,image/jpeg,image/gif";imgIn.hidden=true;bar.appendChild(imgIn);
  btn("Image","Insert image",function(){keepSel();imgIn.click();});
  imgIn.addEventListener("change",function(){var f=imgIn.files[0];imgIn.value="";if(!f)return;if(f.size>8*1048576){msg("Images over 8 MB are too large to embed.",true);return;}UI.fileToDataUrl(f).then(function(u){restoreSel();exec("insertImage",u);});});
  btn("Table","Insert table",function(){
    var s=prompt("Table size as rows x columns","3x3"),m=/^\s*(\d{1,2})\s*[x,*]\s*(\d{1,2})\s*$/i.exec(s||"");if(!m)return;
    var r=+m[1],c=+m[2],h="<table>";for(var i=0;i<r;i++){h+="<tr>";for(var j=0;j<c;j++)h+=(i===0?"<th>Heading</th>":"<td><br></td>");h+="</tr>";}h+="</table><p><br></p>";restoreSel();exec("insertHTML",h);});
  btn("Line","Horizontal line",function(){exec("insertHorizontalRule");});btn("Clear","Clear formatting",function(){exec("removeFormat");exec("formatBlock","p");});sep();
  btn("Find","Find and replace (Ctrl+F)",function(){var f=$("dcFind");f.hidden=!f.hidden;if(!f.hidden)$("dcFindQ").focus();});
  var zoom=sel([["100","Zoom 100%"],["75","75%"],["90","90%"],["110","110%"],["125","125%"]],"Zoom",function(v){paper.style.zoom=(+v/100);$("dcHdr").style.zoom=$("dcFtr").style.zoom=(+v/100);},"92px");

  /* ---------- table editing ---------- */
  var tb=$("dcTbl");
  function cellOf(){var s=window.getSelection();var n=s&&s.anchorNode;while(n&&n!==paper){if(n.nodeType===1&&/^(TD|TH)$/.test(n.tagName))return n;n=n.parentNode;}return null;}
  function tbtn(label,fn){var b=document.createElement("button");b.type="button";b.className="of-btn";b.textContent=label;b.addEventListener("mousedown",function(e){e.preventDefault();});b.addEventListener("click",function(){var c=cellOf();if(!c){msg("Click inside a table cell first.",true);return;}fn(c,c.parentNode,c.closest("table"));changed();});tb.appendChild(b);}
  tbtn("Row below",function(c,r){var n=r.cloneNode(true);Array.prototype.forEach.call(n.children,function(x){x.innerHTML="<br>";if(x.tagName==="TH"){var td=document.createElement("td");td.innerHTML="<br>";x.replaceWith(td);}});r.after(n);});
  tbtn("Row above",function(c,r){var n=r.cloneNode(true);Array.prototype.forEach.call(n.children,function(x){x.innerHTML="<br>";});r.before(n);});
  tbtn("Column right",function(c,r,t){var i=Array.prototype.indexOf.call(r.children,c);t.querySelectorAll("tr").forEach(function(tr){var ref=tr.children[i],n=document.createElement(ref&&ref.tagName==="TH"?"th":"td");n.innerHTML="<br>";if(ref)ref.after(n);else tr.appendChild(n);});});
  tbtn("Column left",function(c,r,t){var i=Array.prototype.indexOf.call(r.children,c);t.querySelectorAll("tr").forEach(function(tr){var ref=tr.children[i],n=document.createElement(ref&&ref.tagName==="TH"?"th":"td");n.innerHTML="<br>";if(ref)ref.before(n);else tr.appendChild(n);});});
  tbtn("Delete row",function(c,r,t){if(t.rows.length<=1)t.remove();else r.remove();});
  tbtn("Delete column",function(c,r,t){var i=Array.prototype.indexOf.call(r.children,c);if(r.children.length<=1){t.remove();return;}t.querySelectorAll("tr").forEach(function(tr){if(tr.children[i])tr.children[i].remove();});});
  tbtn("Delete table",function(c,r,t){t.remove();});
  document.addEventListener("selectionchange",tblWatch);function tblWatch(){var p=document.getElementById("dcPaper");if(!p){return;}tb.hidden=!cellOf();}
  UI.stop(function(){document.removeEventListener("selectionchange",tblWatch);});

  /* ---------- find / replace ---------- */
  function clearMarks(){paper.querySelectorAll("mark.find").forEach(function(m){m.replaceWith(document.createTextNode(m.textContent));});paper.normalize();}
  var findIdx=0;
  function findNext(){
    var q=$("dcFindQ").value;clearMarks();if(!q){$("dcFindMsg").textContent="";return;}
    var w=document.createTreeWalker(paper,NodeFilter.SHOW_TEXT),hits=[],n;
    while((n=w.nextNode())){var t=n.nodeValue.toLowerCase(),k=t.indexOf(q.toLowerCase());while(k>=0){hits.push([n,k]);k=t.indexOf(q.toLowerCase(),k+q.length);}}
    if(!hits.length){$("dcFindMsg").textContent="No match.";return;}
    findIdx=findIdx%hits.length;var h=hits[findIdx];findIdx++;
    var r=document.createRange();r.setStart(h[0],h[1]);r.setEnd(h[0],h[1]+q.length);var m=document.createElement("mark");m.className="find";try{r.surroundContents(m);}catch(e){}
    if(m.scrollIntoView)m.scrollIntoView({block:"center"});$("dcFindMsg").textContent="Match "+(findIdx)+" of "+hits.length;
  }
  function replaceAll(){
    var q=$("dcFindQ").value,rep=$("dcFindR").value;if(!q)return;clearMarks();var re=new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"gi"),w=document.createTreeWalker(paper,NodeFilter.SHOW_TEXT),nodes=[],n,c=0;
    while((n=w.nextNode()))nodes.push(n);nodes.forEach(function(x){if(re.test(x.nodeValue)){re.lastIndex=0;x.nodeValue=x.nodeValue.replace(re,function(){c++;return rep;});}re.lastIndex=0;});
    $("dcFindMsg").textContent="Replaced "+c+".";changed();
  }
  $("dcFindGo").addEventListener("click",findNext);$("dcReplAll").addEventListener("click",replaceAll);
  $("dcFindQ").addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();findNext();}});
  $("dcFindQ").addEventListener("input",function(){findIdx=0;});

  /* ---------- files ---------- */
  function openFiles(files){
    var f=files[0];if(!f)return;var ext=UI.ext(f.name);
    if(f.size>40*1048576){msg("That file is over 40 MB.",true);return;}
    msg("Opening "+f.name+"...");
    var p;
    if(ext==="docx")p=UI.readBuffer(f).then(OFFICE.docxToHtml).then(function(r){return {html:r.html,header:r.header,footer:r.footer,note:(r.header||r.footer?" (header and footer shown as read-only bands)":"")+(r.messages.length?" ("+r.messages.length+" formatting notes, some styles were simplified)":"")};});
    else if(ext==="odt")p=UI.readBuffer(f).then(OFFICE.odtToHtml).then(function(h){return {html:h};});
    else if(ext==="md"||ext==="markdown")p=UI.readText(f).then(function(t){return {html:OFFICE.mdToHtml(t)};});
    else if(ext==="html"||ext==="htm")p=UI.readText(f).then(function(t){var m=/<body[^>]*>([\s\S]*)<\/body>/i.exec(t);return {html:m?m[1]:t};});
    else if(ext==="rtf")p=UI.readText(f).then(function(t){return {html:OFFICE.textToHtml(rtfToText(t))};});
    else if(ext==="doc")p=Promise.reject(new Error("Old .doc files are not supported. Open it in Word or LibreOffice and save as .docx first."));
    else p=UI.readText(f).then(function(t){return {html:OFFICE.textToHtml(t)};});
    p.then(function(r){setHtml(r.html,f.name,r);msg("Opened "+f.name+(r.note||"")+".");changed();dirty=false;}).catch(function(e){msg("Could not open that file: "+(e&&e.message||e),true);});
  }
  function saveAs(fmt){
    clearMarks();var html=paper.innerHTML;msg("Preparing "+fmt.toUpperCase()+"...");
    function done(blob,ext){UI.download(blob,fileName+"."+ext);dirty=false;msg("Saved "+fileName+"."+ext+" ("+UI.fmtBytes(blob.size)+").");}
    if(fmt==="docx"){OFFICE.htmlToDocx(html,{title:fileName,header:hf.header,footer:hf.footer}).then(function(b){done(b,"docx");}).catch(function(e){msg("Could not build the .docx: "+(e&&e.message||e),true);});}
    else if(fmt==="html"){done(new Blob(['<!doctype html><html><head><meta charset="utf-8"><title>'+UI.esc(fileName)+'</title><style>body{font-family:Calibri,Arial,sans-serif;max-width:800px;margin:2em auto;line-height:1.5}table{border-collapse:collapse}td,th{border:1px solid #999;padding:4px 8px}img{max-width:100%}</style></head><body>'+html+"</body></html>"],{type:"text/html"}),"html");}
    else if(fmt==="md"){done(new Blob([OFFICE.htmlToMd(html)],{type:"text/markdown"}),"md");}
    else if(fmt==="txt"){done(new Blob([OFFICE.htmlToText(html)],{type:"text/plain"}),"txt");}
    else if(fmt==="pdf"){printDoc(html);}
  }
  function printDoc(html){
    var fr=document.createElement("iframe");fr.style.cssText="position:fixed;right:0;bottom:0;width:0;height:0;border:0";document.body.appendChild(fr);
    var d=fr.contentWindow.document;d.open();
    d.write('<!doctype html><html><head><meta charset="utf-8"><title>'+UI.esc(fileName)+'</title><style>@page{size:A4;margin:20mm}body{font-family:Calibri,Carlito,Arial,sans-serif;font-size:11pt;line-height:1.5;color:#000}h1{font-size:22pt;color:#1f3864}h2{font-size:17pt;color:#2f5496}h3{font-size:14pt;color:#2f5496}table{border-collapse:collapse;width:100%}td,th{border:1px solid #888;padding:4px 8px;vertical-align:top}th{background:#f2f2f2}img{max-width:100%}pre{background:#f2f2f2;padding:6px;white-space:pre-wrap}blockquote{border-left:4px solid #bbb;margin-left:0;padding-left:12px;color:#444}tr,img{page-break-inside:avoid}h1,h2,h3{page-break-after:avoid}</style></head><body>'+sanitize(html)+"</body></html>");d.close();
    msg("In the print dialog choose Save as PDF as the destination.");
    setTimeout(function(){try{fr.contentWindow.focus();fr.contentWindow.print();}catch(e){msg("Printing was blocked by the browser.",true);}setTimeout(function(){fr.remove();},60000);},350);
  }

  paper.addEventListener("input",changed);
  paper.addEventListener("keydown",function(e){if((e.ctrlKey||e.metaKey)&&(e.key==="f"||e.key==="F")){e.preventDefault();$("dcFind").hidden=false;$("dcFindQ").focus();}});
  paper.addEventListener("paste",function(e){ /* keep rich paste but strip scripts and handlers */
    var h=e.clipboardData&&e.clipboardData.getData("text/html");if(!h)return;e.preventDefault();
    var m=/<body[^>]*>([\s\S]*)<\/body>/i.exec(h);h=sanitize((m?m[1]:h).replace(/<!--[\s\S]*?-->/g,"").replace(/<\/?o:p>/g,""));
    h=h.replace(/\sclass="Mso[^"]*"/g,"").replace(/\sstyle="[^"]*mso-[^"]*"/g,"");
    try{document.execCommand("insertHTML",false,h);}catch(err){}changed();
  });
  $("dcNew").addEventListener("click",function(){if(dirty&&!confirm("Discard the current document?"))return;setHtml("<p><br></p>","document");paper.focus();});
  UI.dropzone($("dcDrop"),$("dcFile"),openFiles);UI.dropzone($("dcStage"),null,openFiles);
  try{var dr=JSON.parse(localStorage.getItem(DRAFT_KEY)||"null");if(dr&&dr.html){var rb=$("dcRestore");rb.hidden=false;rb.textContent="Restore autosaved draft ("+new Date(dr.at).toLocaleString()+")";rb.addEventListener("click",function(){setHtml(dr.html,dr.name,dr.hf);rb.hidden=true;msg("Draft restored.");});}}catch(e){}
  var guard=function(e){if(dirty&&document.getElementById("dcPaper")){e.preventDefault();e.returnValue="";}};
  window.addEventListener("beforeunload",guard);UI.stop(function(){window.removeEventListener("beforeunload",guard);});
  count();
  el.__doc={paper:paper,setHtml:setHtml,hf:hf,setHf:setHf,saveAs:saveAs,openFiles:openFiles,findNext:findNext,replaceAll:replaceAll,html:function(){return paper.innerHTML;}};
}

UI.register({id:"doc-studio",name:"Doc Studio: Online Word Editor",widget:"docstudio",mount:mount,
  desc:"Open and edit Word (.docx), ODT, HTML, Markdown, RTF and text files on a page-style editor with headings, fonts, colours, lists, tables, images, links, find and replace and autosave. Save as DOCX, PDF, HTML, Markdown or text. Free, no sign-up, nothing is uploaded."});
OFFICE.rtfToText=rtfToText;
})(typeof window!=="undefined"?window:globalThis);
