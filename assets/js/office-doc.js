"use strict";
/* Doc Studio: an in-browser word processor. Opens .docx .odt .html .md .txt .rtf, edits on an A4-style page
   (headings, lists, tables, images, links, colours), saves as .docx .pdf (print) .html .md .txt.
   .docx import uses Mammoth; .docx export is the from-scratch writer in office-core.js. */
(function(root){
var OFFICE=root.OFFICE=root.OFFICE||{};
/*SPB3-PURE-START*/
/* Create-PDF page settings (Batch B3): size, orientation, margins,
   page background. One pure mapping drives the on-screen page, the
   print stylesheet and the direct-PDF export, so they cannot drift. */
OFFICE.docPageSettings=function(page){
  page=page||{};
  var sizes={a4:{label:"A4",css:"A4",w:794,h:1123,paper:"a4"},
             letter:{label:"US Letter",css:"Letter",w:816,h:1056,paper:"letter"},
             a5:{label:"A5",css:"A5",w:559,h:794,paper:"a5"},
             legal:{label:"Legal",css:"Legal",w:816,h:1344,paper:"legal"}};
  var margins={narrow:{label:"Narrow",mm:12,px:36,pt:34},
               normal:{label:"Normal",mm:20,px:72,pt:56},
               wide:{label:"Wide",mm:28,px:108,pt:80}};
  var size=sizes[page.size]||sizes.a4;
  var margin=margins[page.margin]||margins.normal;
  var landscape=page.orient==="landscape";
  var bg=/^#[0-9a-f]{6}$/i.test(page.bg||"")?page.bg.toLowerCase():"#ffffff";
  var lum=(0.2126*parseInt(bg.slice(1,3),16)+0.7152*parseInt(bg.slice(3,5),16)+0.0722*parseInt(bg.slice(5,7),16))/255;
  return {size:page.size&&sizes[page.size]?page.size:"a4",
          orient:landscape?"landscape":"portrait",
          margin:page.margin&&margins[page.margin]?page.margin:"normal",
          bg:bg,darkBg:lum<0.45,
          pageCss:"@page{size:"+size.css+(landscape?" landscape":"")+";margin:"+margin.mm+"mm}",
          width:landscape?size.h:size.w,padding:margin.px,
          paper:size.paper,landscape:landscape,marginPt:margin.pt};
};
/*SPB3-PURE-END*/
var UI=OFFICE.ui;if(!UI)return;
var DRAFT_KEY="stackpile_doc_draft_v1";

/* Allowlist scrubber for imported/pasted HTML. Imported files are untrusted: nothing in the result may
   run script, submit a form, or load a remote resource (the hub is local-only, so a remote <img> or a
   style url() in a document someone was handed must not phone home). Embedded data:image pictures —
   what .docx/.odt import and the Insert-image button produce — are kept; remote/relative image sources
   are dropped (alt text stays). Links survive only as http/https/mailto/tel, fragments or relative paths.
   Unknown benign tags are unwrapped so their text survives; active/foreign-content tags are removed
   with their contents (also closes mXSS via svg/math/template/noscript re-parsing). */
var SAN_DROP={script:1,style:1,iframe:1,object:1,embed:1,link:1,meta:1,base:1,form:1,input:1,button:1,
  textarea:1,select:1,option:1,optgroup:1,svg:1,math:1,video:1,audio:1,source:1,track:1,canvas:1,
  template:1,noscript:1,title:1,head:1,frame:1,frameset:1,applet:1,portal:1,map:1,area:1,dialog:1};
var SAN_TAGS={a:1,abbr:1,b:1,blockquote:1,br:1,caption:1,cite:1,code:1,col:1,colgroup:1,dd:1,del:1,
  div:1,dl:1,dt:1,em:1,figcaption:1,figure:1,font:1,h1:1,h2:1,h3:1,h4:1,h5:1,h6:1,hr:1,i:1,img:1,
  ins:1,kbd:1,li:1,mark:1,ol:1,p:1,pre:1,q:1,s:1,small:1,span:1,strong:1,sub:1,sup:1,table:1,
  tbody:1,td:1,tfoot:1,th:1,thead:1,tr:1,u:1,ul:1};
var SAN_CSS={color:1,"background-color":1,background:1,"font-family":1,"font-size":1,"font-weight":1,
  "font-style":1,"font-variant":1,"text-align":1,"text-decoration":1,"text-decoration-line":1,
  "text-decoration-color":1,"text-decoration-style":1,"text-indent":1,"line-height":1,
  "letter-spacing":1,"word-spacing":1,"text-transform":1,"white-space":1,"vertical-align":1,
  margin:1,"margin-top":1,"margin-right":1,"margin-bottom":1,"margin-left":1,padding:1,
  "padding-top":1,"padding-right":1,"padding-bottom":1,"padding-left":1,width:1,height:1,
  "max-width":1,"min-width":1,border:1,"border-top":1,"border-right":1,"border-bottom":1,
  "border-left":1,"border-width":1,"border-style":1,"border-color":1,"border-collapse":1,
  "border-spacing":1,"list-style-type":1,"list-style-position":1,float:1,clear:1,direction:1};
function sanCss(style){
  var out=[];
  String(style).split(";").forEach(function(decl){
    var i=decl.indexOf(":");if(i<0)return;
    var prop=decl.slice(0,i).trim().toLowerCase(),val=decl.slice(i+1).trim();
    if(!SAN_CSS[prop]||!val)return;
    /* No url()/expression()/script schemes, no escapes or comments to smuggle them past the check,
       and no var()/attr()/image-set() indirection. position/z-index/transform are not allowlisted,
       so imported content cannot overlay the app UI. */
    if(/url\s*\(|expression\s*\(|javascript:|vbscript:|behavior|-moz-binding|@import|var\s*\(|attr\s*\(|image-set\s*\(|cross-fade\s*\(|element\s*\(|paint\s*\(|[\\<>]|\/\*/i.test(val))return;
    out.push(prop+":"+val);
  });
  return out.join(";");
}
function sanUrl(v,img){
  var s=String(v).replace(/[\t\r\n]/g,"").trim();
  if(img)return /^data:image\/(png|jpe?g|gif|webp|bmp|avif|x-icon|svg\+xml)\s*;/i.test(s)?s:null;
  if(/^(https?:\/\/|mailto:|tel:)/i.test(s))return s;
  if(/^\/\//.test(s))return "https:"+s;
  if(/^[a-z][a-z0-9+.-]*:/i.test(s))return null; /* javascript:, data:, file:, blob:, ... */
  return s; /* fragment or relative path: only navigates if the user clicks it */
}
function sanAttrs(n,tag){
  Array.prototype.slice.call(n.attributes).forEach(function(a){
    var nm=a.name.toLowerCase(),v=a.value,keep=null;
    if(nm==="style"){keep=sanCss(v)||null;}
    else if(nm==="class"){ /* keep only Doc Studio's own doc-* classes; site classes could restyle/spoof UI */
      keep=v.split(/\s+/).filter(function(c){return /^doc-[a-z0-9-]+$/i.test(c);}).join(" ")||null;}
    else if(nm==="title"||nm==="lang"||nm==="dir")keep=v;
    else if(tag==="a"&&nm==="href")keep=sanUrl(v,false);
    else if(tag==="img"&&nm==="src")keep=sanUrl(v,true);
    else if(tag==="img"&&(nm==="alt"))keep=v;
    else if((tag==="img"||tag==="col")&&(nm==="width"||nm==="height")&&/^\d{1,5}%?$/.test(v.trim()))keep=v.trim();
    else if((tag==="td"||tag==="th")&&(nm==="colspan"||nm==="rowspan")&&/^\d{1,3}$/.test(v.trim()))keep=v.trim();
    else if(tag==="th"&&nm==="scope"&&/^(row|col|rowgroup|colgroup)$/i.test(v.trim()))keep=v.trim();
    else if(tag==="col"&&nm==="span"&&/^\d{1,3}$/.test(v.trim()))keep=v.trim();
    else if(tag==="ol"&&nm==="start"&&/^-?\d{1,6}$/.test(v.trim()))keep=v.trim();
    else if(tag==="ol"&&nm==="type"&&/^[1aAiI]$/.test(v.trim()))keep=v.trim();
    else if(tag==="li"&&nm==="value"&&/^-?\d{1,6}$/.test(v.trim()))keep=v.trim();
    else if(tag==="font"&&nm==="color"&&/^(#[0-9a-f]{3,8}|[a-z]+)$/i.test(v.trim()))keep=v.trim();
    else if(tag==="font"&&nm==="face"&&/^[\w ,'"-]+$/.test(v.trim()))keep=v.trim();
    else if(tag==="font"&&nm==="size"&&/^[+-]?[1-7]$/.test(v.trim()))keep=v.trim();
    else if((tag==="p"||tag==="div"||tag==="td"||tag==="th"||tag==="tr")&&nm==="align"&&/^(left|right|center|justify)$/i.test(v.trim()))keep=v.trim();
    else if(tag==="blockquote"&&nm==="cite")keep=sanUrl(v,false);
    /* everything else — on*, id, srcset, formaction, xlink:href, data-*, contenteditable — is dropped */
    if(keep==null)n.removeAttribute(a.name);else if(keep!==v)n.setAttribute(a.name,keep);
  });
}
function sanWalk(node){
  Array.prototype.slice.call(node.childNodes).forEach(function(n){
    if(n.nodeType===8){n.remove();return;} /* comments */
    if(n.nodeType!==1)return;
    var tag=n.tagName.toLowerCase();
    if(SAN_DROP[tag]){n.remove();return;}
    sanWalk(n);
    if(!SAN_TAGS[tag]){ /* unwrap: keep the (already scrubbed) children, drop the unknown wrapper */
      while(n.firstChild)node.insertBefore(n.firstChild,n);
      n.remove();return;
    }
    sanAttrs(n,tag);
  });
}
function sanitize(html){
  var d=new DOMParser().parseFromString("<body>"+html+"</body>","text/html");
  sanWalk(d.body);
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
   +'<div class="of-bar" id="dcPageBar" aria-label="Page settings"><b style="font-size:.8rem">Page</b>'
   +'<label style="font-size:.8rem">Size <select class="of-sel" id="dcPageSize"><option value="a4">A4</option><option value="letter">US Letter</option><option value="a5">A5</option><option value="legal">Legal</option></select></label>'
   +'<label style="font-size:.8rem">Orientation <select class="of-sel" id="dcPageOrient"><option value="portrait">Portrait</option><option value="landscape">Landscape</option></select></label>'
   +'<label style="font-size:.8rem">Margins <select class="of-sel" id="dcPageMargin"><option value="narrow">Narrow</option><option value="normal" selected>Normal</option><option value="wide">Wide</option></select></label>'
   +'<label style="font-size:.8rem">Background <input type="color" id="dcPageBg" value="#ffffff" class="of-in" style="width:38px;padding:1px;height:30px;vertical-align:middle" aria-label="Page background colour"></label>'
   +'<span class="of-note">Applies to the page, print/PDF and direct PDF download.</span></div>'
   +'<div class="of-bar" id="dcTbl" hidden><b style="font-size:.8rem">Table</b></div>'
   +'<div id="dcFind" class="of-bar" hidden><input class="of-in" id="dcFindQ" placeholder="Find" aria-label="Find"><input class="of-in" id="dcFindR" placeholder="Replace with" aria-label="Replace with"><button type="button" class="of-btn" id="dcFindGo">Find next</button><button type="button" class="of-btn" id="dcReplAll">Replace all</button><span class="of-note" id="dcFindMsg"></span></div>'
   +'<div class="dc-stage" id="dcStage"><div id="dcHdr" hidden></div><div class="dc-paper" id="dcPaper" contenteditable="true" spellcheck="true" role="textbox" aria-multiline="true" aria-label="Document body"><h1>Untitled document</h1><p>Start typing, paste from Word, or open a file. Use the toolbar for headings, lists, tables, images and links.</p></div><div id="dcFtr" hidden></div></div>'
   +'<div class="of-status"><span id="dcCount">0 words</span><span id="dcMsg"></span></div>';
  var paper=$("dcPaper"),bar=$("dcBar"),fileName="document",dirty=false,saveT=0;
  var PAGE_KEY="stackpile_doc_page_v1";
  var page={size:"a4",orient:"portrait",margin:"normal",bg:"#ffffff"};
  try{var savedPage=JSON.parse(localStorage.getItem(PAGE_KEY)||"null");
    if(savedPage)page=Object.assign(page,savedPage);}catch(e){}
  function applyPage(){
    var ps=OFFICE.docPageSettings(page);page={size:ps.size,orient:ps.orient,margin:ps.margin,bg:ps.bg};
    paper.style.width=ps.width+"px";paper.style.maxWidth="100%";
    paper.style.padding=(window.innerWidth&&window.innerWidth<=700?Math.min(28,ps.padding):ps.padding)+"px";paper.style.background=ps.bg;
    paper.style.color=ps.darkBg?"#f3ead9":"";paper.classList.toggle("dc-dark",ps.darkBg);
    $("dcPageSize").value=ps.size;$("dcPageOrient").value=ps.orient;
    $("dcPageMargin").value=ps.margin;$("dcPageBg").value=ps.bg;
    try{localStorage.setItem(PAGE_KEY,JSON.stringify(page));}catch(e){}
    return ps;
  }
  ["dcPageSize","dcPageOrient","dcPageMargin","dcPageBg"].forEach(function(id){
    $(id).addEventListener("change",function(){
      page={size:$("dcPageSize").value,orient:$("dcPageOrient").value,
            margin:$("dcPageMargin").value,bg:$("dcPageBg").value};
      applyPage();changed();
    });});
  function msg(t,bad){var m=$("dcMsg");m.textContent=t||"";m.style.color=bad?"#b3261e":"";}
  function exec(cmd,v){paper.focus({preventScroll:true});try{if(document.execCommand)document.execCommand(cmd,false,v==null?null:v);}catch(e){}changed();}
  function changed(){
    dirty=true;count();clearTimeout(saveT);
    saveT=setTimeout(function(){try{var h=paper.innerHTML;if(h.length<4000000)localStorage.setItem(DRAFT_KEY,JSON.stringify({html:h,name:fileName,at:Date.now(),hf:hf,page:page}));}catch(e){}},900);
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
  bar.appendChild(UI.menu("Save as",[["Word (.docx)",function(){saveAs("docx");}],["PDF (direct download)",function(){saveAs("pdf-direct");}],["PDF (print dialog)",function(){saveAs("pdf");}],["HTML",function(){saveAs("html");}],["Markdown (.md)",function(){saveAs("md");}],["Plain text (.txt)",function(){saveAs("txt");}]],"pri"));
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
    else if(fmt==="pdf-direct"){
      var ps=applyPage();
      if(typeof CVX==="undefined"||!CVX.htmlToPdf){msg("Direct PDF engine did not load; use PDF (print dialog) instead.",true);return;}
      CVX.htmlToPdf(sanitize(html),{theme:ps.darkBg?"dark":"clean",paper:ps.paper,
        landscape:ps.landscape,margin:ps.marginPt,bg:ps.bg,pageNumbers:true,docTitle:fileName})
        .then(function(out){done(new Blob([out.bytes],{type:"application/pdf"}),"pdf");})
        .catch(function(e){msg("Could not build the PDF: "+(e&&e.message||e)+". The print dialog path still works.",true);});
    }
  }
  function printDoc(html){
    var fr=document.createElement("iframe");fr.style.cssText="position:fixed;right:0;bottom:0;width:0;height:0;border:0";document.body.appendChild(fr);
    var d=fr.contentWindow.document;d.open();
    var ps=applyPage();
    d.write('<!doctype html><html><head><meta charset="utf-8"><title>'+UI.esc(fileName)+'</title><style>'+ps.pageCss+'body{font-family:Calibri,Carlito,Arial,sans-serif;font-size:11pt;line-height:1.5;color:'+(ps.darkBg?"#f3ead9":"#000")+';background:'+ps.bg+';-webkit-print-color-adjust:exact;print-color-adjust:exact}h1{font-size:22pt;color:#1f3864}h2{font-size:17pt;color:#2f5496}h3{font-size:14pt;color:#2f5496}table{border-collapse:collapse;width:100%}td,th{border:1px solid #888;padding:4px 8px;vertical-align:top}th{background:#f2f2f2}img{max-width:100%}pre{background:#f2f2f2;padding:6px;white-space:pre-wrap}blockquote{border-left:4px solid #bbb;margin-left:0;padding-left:12px;color:#444}tr,img{page-break-inside:avoid}h1,h2,h3{page-break-after:avoid}</style></head><body>'+sanitize(html)+"</body></html>");d.close();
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
  try{var dr=JSON.parse(localStorage.getItem(DRAFT_KEY)||"null");if(dr&&dr.html){var rb=$("dcRestore");rb.hidden=false;rb.textContent="Restore autosaved draft ("+new Date(dr.at).toLocaleString()+")";rb.addEventListener("click",function(){setHtml(dr.html,dr.name,dr.hf);if(dr.page){page=Object.assign(page,dr.page);applyPage();}rb.hidden=true;msg("Draft restored.");});}}catch(e){}
  var guard=function(e){if(dirty&&document.getElementById("dcPaper")){e.preventDefault();e.returnValue="";}};
  window.addEventListener("beforeunload",guard);UI.stop(function(){window.removeEventListener("beforeunload",guard);});
  applyPage();count();
  el.__doc={paper:paper,setHtml:setHtml,hf:hf,setHf:setHf,saveAs:saveAs,openFiles:openFiles,findNext:findNext,replaceAll:replaceAll,html:function(){return paper.innerHTML;},
    page:function(){return Object.assign({},page);},applyPage:applyPage};
}

UI.register({id:"doc-studio",name:"Doc Studio: Online Word Editor",widget:"docstudio",mount:mount,
  desc:"Create and edit documents on a page-style editor: open Word (.docx), ODT, HTML, Markdown, RTF and text files, with headings, fonts, colours, lists, tables, images, links, find and replace, word count and autosave. Page settings cover size (A4, Letter, A5, Legal), orientation, margins and page background. Save as DOCX, direct-download PDF, print-to-PDF, HTML, Markdown or text. Free, no sign-up, nothing is uploaded."});
OFFICE.rtfToText=rtfToText;
})(typeof window!=="undefined"?window:globalThis);
