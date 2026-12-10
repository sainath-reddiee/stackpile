"use strict";
/* Office Converter: one engine, many tools. Every file is read into one of three models
   (sheet, document HTML, slides) and written out in the target format. Registers a general converter plus
   a tool per popular pair (CSV to Excel, Word to Markdown, Markdown to PowerPoint, and so on). */
(function(root){
var OFFICE=root.OFFICE,UI=OFFICE&&OFFICE.ui;if(!UI)return;

var KIND={xlsx:"sheet",xlsm:"sheet",xls:"sheet",ods:"sheet",csv:"sheet",tsv:"sheet",json:"sheet",docx:"doc",odt:"doc",rtf:"doc",html:"doc",htm:"doc",md:"doc",markdown:"doc",txt:"doc",pptx:"slides"};
var LABEL={xlsx:"Excel (.xlsx)",xls:"Excel 97 (.xls)",ods:"OpenDocument Spreadsheet (.ods)",csv:"CSV",tsv:"TSV",json:"JSON",docx:"Word (.docx)",html:"HTML",md:"Markdown",txt:"Plain text",pptx:"PowerPoint (.pptx)"};
var MIME={xlsx:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",xls:"application/vnd.ms-excel",ods:"application/vnd.oasis.opendocument.spreadsheet",csv:"text/csv",tsv:"text/tab-separated-values",json:"application/json",docx:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",html:"text/html",md:"text/markdown",txt:"text/plain",pptx:"application/vnd.openxmlformats-officedocument.presentationml.presentation"};
var TEXT_ONLY={md:1,txt:1,html:1,json:1};

function normExt(e){e=String(e||"").toLowerCase();return e==="htm"?"html":e==="markdown"?"md":e==="xlsm"?"xlsx":e;}

/* ---------- readers ---------- */
function read(file){
  var ext=normExt(UI.ext(file.name)),kind=KIND[ext];
  if(ext==="doc"||ext==="ppt"||ext==="xlsb")return Promise.reject(new Error("."+ext+" is an old binary format that browsers cannot read. Re-save it as "+(ext==="doc"?".docx":ext==="ppt"?".pptx":".xlsx")+" and try again."));
  if(!kind)return Promise.reject(new Error("Unsupported file type: ."+(ext||"unknown")));
  var base=UI.baseName(file.name);
  if(kind==="sheet"){
    if(ext==="json")return UI.readText(file).then(function(t){return {kind:kind,base:base,data:OFFICE.jsonToSheets(t)};});
    return UI.readBuffer(file).then(function(b){return OFFICE.readWorkbook(b,file.name);}).then(function(wb){return {kind:kind,base:base,data:wb.sheets};});
  }
  if(kind==="slides")return UI.readBuffer(file).then(OFFICE.readPptx).then(function(d){return {kind:kind,base:base,data:d,warnings:d.warnings};});
  /* documents */
  if(ext==="docx")return UI.readBuffer(file).then(OFFICE.docxToHtml).then(function(r){return {kind:kind,base:base,data:OFFICE.sanitizeHtml(r.html),warnings:r.messages.length?[r.messages.length+" formatting notes, some styles were simplified."]:[]};});
  if(ext==="odt")return UI.readBuffer(file).then(OFFICE.odtToHtml).then(function(h){return {kind:kind,base:base,data:OFFICE.sanitizeHtml(h)};});
  return UI.readText(file).then(function(t){
    var html;
    if(ext==="md")html=OFFICE.mdToHtml(t);
    else if(ext==="html"){var m=/<body[^>]*>([\s\S]*)<\/body>/i.exec(t);html=OFFICE.sanitizeHtml(m?m[1]:t);}
    else if(ext==="rtf")html=OFFICE.textToHtml(OFFICE.rtfToText(t));
    else html=OFFICE.textToHtml(t);
    return {kind:kind,base:base,data:html,textSrc:ext==="txt"||ext==="md"?t:null,srcExt:ext};
  });
}

/* ---------- model bridges ---------- */
function slidesToSheets(deck){
  var rows=[["Slide","Title","Text","Notes"]];
  deck.slides.forEach(function(s,i){
    var title=OFFICE.slideTitle(s,i),ti=null;s.items.forEach(function(it){if(it.t==="text"&&it.text.split("\n")[0].trim()===title&&ti===null)ti=it;});
    var body=s.items.filter(function(it){return it.t==="text"&&it!==ti;}).sort(function(a,b){return a.y-b.y||a.x-b.x;}).map(function(it){return it.text;}).join("\n");
    rows.push([i+1,title,body,s.notes||""]);
  });
  return [{name:"Slides",rows:rows}];
}
function asSheets(src){
  if(src.kind==="sheet")return src.data;
  if(src.kind==="slides")return slidesToSheets(src.data);
  var s=OFFICE.tablesToSheets(src.data);
  if(!s.length)throw new Error("No tables were found in this document, so there is nothing to put in a spreadsheet.");
  return s;
}
function asHtml(src){
  if(src.kind==="doc")return src.data;
  if(src.kind==="sheet")return OFFICE.sheetsToHtml(src.data,false);
  return OFFICE.slidesToHtml(src.data);
}
function asDeck(src){
  if(src.kind==="slides")return src.data;
  if(src.kind==="doc"){
    if(src.textSrc!=null&&(src.srcExt==="md"||src.srcExt==="txt"))return OFFICE.mdToSlides(src.textSrc);
    return OFFICE.htmlToSlides(src.data);
  }
  throw new Error("A spreadsheet cannot be turned into slides directly. Convert it to Word or HTML first, then to PowerPoint.");
}
function wrapHtml(body,title){return '<!doctype html><html><head><meta charset="utf-8"><title>'+UI.esc(title)+'</title><style>body{font-family:Calibri,Arial,sans-serif;max-width:900px;margin:2em auto;line-height:1.5;padding:0 1em}table{border-collapse:collapse;margin:1em 0}td,th{border:1px solid #999;padding:4px 8px}th{background:#f2f2f2}img{max-width:100%}pre{background:#f2f2f2;padding:8px;overflow:auto}</style></head><body>'+body+"</body></html>";}
function textBlob(t,ext){return new Blob([ext==="csv"||ext==="tsv"?"﻿"+t:t],{type:(MIME[ext]||"text/plain")+";charset=utf-8"});}

/* ---------- writers ---------- */
function write(src,to){
  to=normExt(to);var base=src.base,out=function(blob,suffix,ext){return {blob:blob,name:base+(suffix||"")+"."+(ext||to)};};
  if(to==="docx")return OFFICE.htmlToDocx(asHtml(src),{title:base}).then(function(b){return [out(b)];});
  if(to==="html")return Promise.resolve([out(textBlob(wrapHtml(asHtml(src),base),"html"))]);
  if(to==="md"){
    var md=src.kind==="sheet"?OFFICE.sheetsToMd(src.data):src.kind==="slides"?OFFICE.slidesToMd(src.data):OFFICE.htmlToMd(src.data);
    return Promise.resolve([out(textBlob(md,"md"))]);
  }
  if(to==="txt"){
    var tx;
    if(src.kind==="sheet"){var calc=OFFICE.evalSheets(src.data);tx=src.data.map(function(s){return (src.data.length>1?"== "+s.name+" ==\n":"")+OFFICE.computedRows(s,calc).map(function(r){return r.map(OFFICE.showValue).join("\t");}).join("\n");}).join("\n\n");}
    else if(src.kind==="slides")tx=OFFICE.slidesToText(src.data);else tx=OFFICE.htmlToText(src.data);
    return Promise.resolve([out(textBlob(tx,"txt"))]);
  }
  if(to==="pptx"){var deck;try{deck=asDeck(src);}catch(e){return Promise.reject(e);}return OFFICE.writePptx(deck,base).then(function(b){return [out(b)];});}
  if(to==="json"){
    if(src.kind==="doc")return Promise.reject(new Error("JSON output needs a spreadsheet or table data."));
    var sh;try{sh=asSheets(src);}catch(e){return Promise.reject(e);}
    return Promise.resolve([out(textBlob(JSON.stringify(OFFICE.sheetsToJson(sh),null,2),"json"))]);
  }
  if(/^(xlsx|xls|ods)$/.test(to)){
    var s1;try{s1=asSheets(src);}catch(e){return Promise.reject(e);}
    return OFFICE.writeWorkbook(s1,to).then(function(b){return [out(b)];});
  }
  if(to==="csv"||to==="tsv"){
    var s2;try{s2=asSheets(src);}catch(e){return Promise.reject(e);}
    return Promise.all(s2.map(function(s){return OFFICE.writeWorkbook([s],to);})).then(function(blobs){
      return blobs.map(function(b,i){return out(b,s2.length>1?" - "+s2[i].name.replace(/[^\w\- ]+/g,"_"):"");});
    });
  }
  return Promise.reject(new Error("Cannot write ."+to));
}
function targetsFor(ext){
  var k=KIND[normExt(ext)];if(!k)return [];
  var all=["xlsx","xls","ods","csv","tsv","json","docx","html","md","txt","pptx"];
  return all.filter(function(t){
    if(t===normExt(ext))return false;
    if(t==="pptx"&&k==="sheet")return false;
    if(t==="json"&&k==="doc")return false;
    if(/^(xlsx|xls|ods|csv|tsv)$/.test(t)&&k==="doc"&&normExt(ext)!=="html"&&normExt(ext)!=="docx"&&normExt(ext)!=="md"&&normExt(ext)!=="odt")return false;
    return true;
  });
}
OFFICE.convertFile=function(file,to){return read(file).then(function(src){return write(src,to).then(function(r){r.warnings=src.warnings||[];return r;});});};
OFFICE.convertTargets=targetsFor;

/* ---------- UI ---------- */
function mount(el,tool){
  var preset=tool&&tool.officePreset||null,froms=preset?preset.from:null;
  var accept=(froms||Object.keys(KIND)).map(function(e){return "."+e;}).join(",");
  el.innerHTML=
   '<div class="of-drop" id="ocDrop"><b>'+(preset?"Drop your "+preset.fromLabel+" file here":"Drop any Office file here")+'</b><div class="of-note">Converted on your device. Nothing is uploaded. You can add several files at once.</div>'
   +'<div style="margin-top:8px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap;align-items:center"><label class="of-btn pri" style="cursor:pointer">Choose files<input type="file" id="ocFile" multiple hidden accept="'+accept+'"></label>'
   +'<label class="of-note" style="font-weight:800">Convert to <select class="of-sel" id="ocTo" aria-label="Target format"></select></label></div></div>'
   +'<div id="ocList"></div><div class="of-bar" id="ocActions" hidden><button type="button" class="of-btn pri" id="ocGo">Convert</button><button type="button" class="of-btn" id="ocZip" hidden>Download all as ZIP</button><button type="button" class="of-btn" id="ocClear">Clear</button></div>'
   +'<div class="of-status"><span id="ocMsg"></span></div>'
   +'<div class="of-note">Want to edit instead of convert? Open the file in <a href="#" data-oc-go="sheet-studio">Sheet Studio</a>, <a href="#" data-oc-go="doc-studio">Doc Studio</a> or <a href="#" data-oc-go="slide-studio">Slide Studio</a>.</div>';
  var $=function(id){return el.querySelector("#"+id);},files=[],results=[];
  var toSel=$("ocTo");
  function fillTargets(){
    var opts;
    if(preset){opts=[preset.to];}
    else{var exts={};files.forEach(function(f){targetsFor(UI.ext(f.name)).forEach(function(t){exts[t]=1;});});opts=Object.keys(exts);if(!opts.length)opts=["xlsx","docx","pptx","csv","html","md","txt","json"];}
    var keep=toSel.value;toSel.innerHTML=opts.map(function(t){return '<option value="'+t+'">'+(LABEL[t]||t)+"</option>";}).join("");if(opts.indexOf(keep)>=0)toSel.value=keep;toSel.disabled=!!preset;
  }
  function msg(t,bad){var m=$("ocMsg");m.textContent=t||"";m.style.color=bad?"#b3261e":"";}
  function renderList(){
    $("ocList").innerHTML=files.length?'<div class="of-bar" style="flex-direction:column;align-items:stretch;gap:4px">'+files.map(function(f,i){
      var r=results[i];return '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b style="flex:1;min-width:160px;overflow:hidden;text-overflow:ellipsis">'+UI.esc(f.name)+'</b><span class="of-note">'+UI.fmtBytes(f.size)+"</span>"
        +(r?(r.error?'<span class="of-msg err">'+UI.esc(r.error)+"</span>":r.files.map(function(o,j){return '<button type="button" class="of-btn" data-dl="'+i+","+j+'">Download '+UI.esc(o.name)+" ("+UI.fmtBytes(o.blob.size)+")</button>";}).join("")+(r.warnings&&r.warnings.length?'<span class="of-note">'+UI.esc(r.warnings.join(" "))+"</span>":"")):"")+"</div>";}).join("")+"</div>":"";
    $("ocActions").hidden=!files.length;
    var n=0;results.forEach(function(r){if(r&&r.files)n+=r.files.length;});$("ocZip").hidden=n<2;
  }
  function add(list){
    list.forEach(function(f){var ext=normExt(UI.ext(f.name));
      if(!KIND[ext]&&ext!=="doc"&&ext!=="ppt"){msg("Skipped "+f.name+": unsupported type.",true);return;}
      if(froms&&froms.map(normExt).indexOf(ext)<0){msg("Skipped "+f.name+": this tool takes "+preset.fromLabel+" files.",true);return;}
      if(f.size>80*1048576){msg("Skipped "+f.name+": over 80 MB.",true);return;}
      files.push(f);results.push(null);});
    fillTargets();renderList();if(files.length&&!preset)msg("Choose a target format and press Convert.");
    if(files.length&&preset)convertAll();
  }
  function convertAll(){
    var to=toSel.value;msg("Converting...");$("ocGo").disabled=true;
    var chain=Promise.resolve(),okN=0;
    files.forEach(function(f,i){
      chain=chain.then(function(){return OFFICE.convertFile(f,to).then(function(r){results[i]={files:r,warnings:r.warnings};okN++;}).catch(function(e){results[i]={error:(e&&e.message)||String(e)};});});
    });
    chain.then(function(){$("ocGo").disabled=false;renderList();msg(okN+" of "+files.length+" converted. Use the buttons to download.",okN===0);
      if(okN&&files.length===1&&results[0]&&results[0].files&&results[0].files.length===1){UI.download(results[0].files[0].blob,results[0].files[0].name);}});
  }
  $("ocGo").addEventListener("click",convertAll);
  $("ocClear").addEventListener("click",function(){files=[];results=[];renderList();msg("");fillTargets();});
  $("ocList").addEventListener("click",function(e){var b=e.target.closest("[data-dl]");if(!b)return;var p=b.dataset.dl.split(",");var o=results[+p[0]].files[+p[1]];UI.download(o.blob,o.name);});
  $("ocZip").addEventListener("click",function(){
    var Z=OFFICE.needJSZip(),z=new Z(),used={};
    results.forEach(function(r){if(r&&r.files)r.files.forEach(function(o){var n=o.name;if(used[n]){var k=2;while(used[n.replace(/(\.[^.]+)$/," ("+k+")$1")])k++;n=n.replace(/(\.[^.]+)$/," ("+k+")$1");}used[n]=1;z.file(n,o.blob);});});
    z.generateAsync({type:"blob"}).then(function(b){UI.download(b,"converted-files.zip");});
  });
  el.addEventListener("click",function(e){var a=e.target.closest("[data-oc-go]");if(a){e.preventDefault();if(typeof gotoTool==="function")gotoTool(a.dataset.ocGo);}});
  UI.dropzone($("ocDrop"),$("ocFile"),add);
  fillTargets();
  el.__conv={add:add,convertAll:convertAll,results:function(){return results;},toSel:toSel};
}

/* ---------- registration ---------- */
UI.register({id:"office-converter",name:"Office Converter: Excel, Word, PowerPoint, CSV, Markdown",widget:"officeconv",mount:mount,preset:null,
  desc:"Convert between Excel (xlsx, xls, ods), CSV, JSON, Word (docx, odt), HTML, Markdown, plain text and PowerPoint in one place. Drop several files at once, pick the target format, download the results. Runs in your browser, nothing is uploaded."});

var PAIRS=OFFICE.convertPairs=[
 ["csv","xlsx","CSV to Excel (XLSX)","Turn a CSV file into a real Excel workbook. Numbers stay numbers, formulas are kept, and quoted commas and line breaks are handled."],
 ["tsv","xlsx","TSV to Excel (XLSX)","Convert tab-separated text into an Excel workbook."],
 ["csv","xls","CSV to Excel 97 (XLS)","Convert a CSV file to the older .xls format for legacy systems."],
 ["csv","ods","CSV to OpenDocument Spreadsheet (ODS)","Convert CSV to .ods for LibreOffice and OpenOffice."],
 ["xlsx","csv","Excel to CSV (every sheet)","Export every sheet of an Excel workbook as its own CSV file, with formulas turned into their calculated values."],
 ["xlsx","tsv","Excel to TSV (every sheet)","Export every worksheet as tab-separated text."],
 ["xlsx","json","Excel to JSON","Turn each sheet into JSON where the first row becomes the keys."],
 ["json","xlsx","JSON to Excel (XLSX)","Convert an array of JSON objects, or an object of arrays, into an Excel workbook with one column per key."],
 ["xlsx","html","Excel to HTML Table","Export worksheets as clean HTML tables ready to publish or paste."],
 ["xlsx","md","Excel to Markdown Table","Convert each sheet to a Markdown table for READMEs and docs."],
 ["xlsx","docx","Excel to Word Table (DOCX)","Put every worksheet into a Word document as a formatted table."],
 ["csv","docx","CSV to Word Table (DOCX)","Turn a CSV file into a Word document with a bordered table."],
 ["xls","xlsx","XLS to XLSX Converter","Upgrade old Excel 97-2003 files to the modern .xlsx format."],
 ["xlsx","xls","XLSX to XLS Converter","Save a modern workbook as an Excel 97-2003 file."],
 ["xlsx","ods","Excel to ODS Converter","Convert Excel workbooks to OpenDocument spreadsheets."],
 ["ods","xlsx","ODS to Excel (XLSX) Converter","Convert LibreOffice and OpenOffice spreadsheets to Excel."],
 ["ods","csv","ODS to CSV Converter","Export every sheet of an OpenDocument spreadsheet as CSV."],
 ["html","xlsx","HTML Tables to Excel","Pull every table from an HTML file into an Excel workbook, one sheet per table."],
 ["docx","xlsx","Word Tables to Excel","Extract every table in a Word document into an Excel workbook, one sheet per table."],
 ["md","xlsx","Markdown Tables to Excel","Convert Markdown tables into an Excel workbook."],
 ["docx","html","Word (DOCX) to HTML","Convert a Word document to clean HTML with headings, lists, tables and embedded images."],
 ["html","docx","HTML to Word (DOCX)","Turn an HTML file into a real .docx with headings, lists, tables, links and images."],
 ["docx","md","Word (DOCX) to Markdown","Convert a Word document to Markdown, keeping headings, lists, links and tables."],
 ["md","docx","Markdown to Word (DOCX)","Turn Markdown into a formatted Word document with headings, lists, tables and code blocks."],
 ["txt","docx","Text to Word (DOCX)","Convert plain text to a Word document, with blank lines becoming paragraphs."],
 ["odt","docx","ODT to Word (DOCX)","Convert an OpenDocument text file to Word."],
 ["odt","md","ODT to Markdown","Convert an OpenDocument text file to Markdown."],
 ["odt","html","ODT to HTML","Convert an OpenDocument text file to HTML."],
 ["rtf","docx","RTF to Word (DOCX)","Convert an RTF file to a Word document (text and paragraphs; formatting is simplified)."],
 ["docx","pptx","Word (DOCX) to PowerPoint","Turn a Word document into slides: headings become slide titles and the text beneath becomes bullets."],
 ["md","pptx","Markdown to PowerPoint (PPTX)","Write slides as Markdown: # for the title slide, ## for each slide, dashes for bullets, Note: for speaker notes."],
 ["txt","pptx","Text Outline to PowerPoint","Turn a plain text outline into a PowerPoint deck."],
 ["html","pptx","HTML to PowerPoint","Turn the headings and lists of a web page into slides."],
 ["pptx","md","PowerPoint to Markdown","Export the text and speaker notes of a deck as a Markdown outline."],
 ["pptx","docx","PowerPoint to Word Outline (DOCX)","Turn a deck into a Word outline with slide titles as headings and bullets beneath."],
 ["pptx","html","PowerPoint to HTML","Export slide titles, bullets and pictures as an HTML page."],
 ["pptx","xlsx","PowerPoint to Excel (slide text table)","List every slide's title, text and notes in an Excel sheet for review or translation."]
];
var FROMLABEL={xlsx:"Excel (.xlsx)",xls:"Excel (.xls)",ods:"ODS",csv:"CSV",tsv:"TSV",json:"JSON",docx:"Word (.docx)",odt:"ODT",rtf:"RTF",html:"HTML",md:"Markdown",txt:"text",pptx:"PowerPoint (.pptx)"};
PAIRS.forEach(function(p){
  var from=p[0],to=p[1],froms=[from];if(from==="xlsx")froms=["xlsx","xlsm"];if(from==="md")froms=["md","markdown"];if(from==="html")froms=["html","htm"];
  UI.register({id:"oc-"+from+"-"+to,name:p[2],widget:"officeconv",mount:mount,preset:{from:froms,to:to,fromLabel:FROMLABEL[from]},
    desc:p[3]+" Free, runs in your browser, no upload."});
});
})(typeof window!=="undefined"?window:globalThis);
