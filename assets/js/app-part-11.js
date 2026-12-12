"use strict";
function spOcrFailed(f,detail){
  spResultShow({warn:true,title:"OCR couldn't run — nothing was converted",
    lines:[esc(detail||"The OCR engine didn't load."),
           "The OCR engine downloads on first use, so it needs a connection the first time. Check your connection, then try again — your file is still chosen and nothing was uploaded. If it keeps failing, reload the page and run it once more."],
    next:[],againLabel:"Try OCR again",keep:true,onAgain:function(){runOcrSearchPdf(f);}});
  fileMsg("OCR couldn't run — nothing was converted. Check your connection and try again (your file is still chosen).",false);
}
async function runOcrSearchPdf(f){
  if(typeof Tesseract==="undefined"){spOcrFailed(f,"The OCR engine didn't load.");return;}
  if(typeof PDFLib==="undefined"){spOcrFailed(f,"The PDF library didn't load.");return;}
  var CAP=(window.SPB4&&window.SPB4.OCR_CAP)||20;
  fileMsg("Building your searchable PDF — OCR runs on-device; allow 10–60 seconds per page, up to "+CAP+" pages…",true);
  try{
    /* Batch B4: collect every page's words first, then build one
       invisible Unicode text layer (ToUnicode-mapped, rendering mode 3)
       so non-Latin scripts search and copy as themselves. Helvetica
       remains only as a fallback if the layer cannot be built. */
    var collected=[],totalPagesOcr=0;
    async function collectPage(cv,pageW,pageH){
      var jpg=await new Promise(function(res){cv.toBlob(res,"image/jpeg",0.92);});
      if(!jpg)throw new Error("Could not encode a page image.");
      var res=await Tesseract.recognize(cv,"eng");
      var words=((res&&res.data&&res.data.words)||[]).filter(function(w){
        return w&&String(w.text||"").trim()&&w.bbox;});
      collected.push({jpg:jpg,pageW:pageW,pageH:pageH,cvW:cv.width,cvH:cv.height,words:words});
    }
    if(f.type==="application/pdf"){
      if(typeof pdfjsLib==="undefined")throw new Error("PDF.js didn't load — check your connection and reload.");
      if(!pdfjsLib.GlobalWorkerOptions.workerSrc)pdfjsLib.GlobalWorkerOptions.workerSrc="/assets/vendor/pdf.worker.min.js"+(window.__SPV?"?v="+window.__SPV:"");
      var pdf=await pdfjsLib.getDocument({data:(await f.arrayBuffer()).slice(0)}).promise;
      totalPagesOcr=pdf.numPages;
      try{
        var n=Math.min(CAP,pdf.numPages);
        for(var p=1;p<=n;p++){
          fileMsg("Searchable PDF: recognising page "+p+" of "+n+"…",true);
          var pg=await pdf.getPage(p);var vp1=pg.getViewport({scale:1});var vp2=pg.getViewport({scale:2});
          var cv=document.createElement("canvas");cv.width=vp2.width;cv.height=vp2.height;
          var sctx=cv.getContext("2d");sctx.fillStyle="#ffffff";sctx.fillRect(0,0,cv.width,cv.height);
          await pg.render({canvasContext:sctx,viewport:vp2}).promise;
          await collectPage(cv,vp1.width,vp1.height);
          cv.width=cv.height=1;
        }
      }finally{try{pdf.destroy();}catch(e){}}
    }else{
      var loaded=await aiLoadImageFile(f);
      var im=loaded.im;
      var cv2=document.createElement("canvas");cv2.width=im.width;cv2.height=im.height;
      cv2.getContext("2d").drawImage(im,0,0);
      var sc=Math.min(595/im.width,842/im.height);
      await collectPage(cv2,Math.round(im.width*sc),Math.round(im.height*sc));
      URL.revokeObjectURL(loaded.url);
    }
    var doc=await PDFLib.PDFDocument.create();
    var allWords=[];collected.forEach(function(c){allWords=allWords.concat(c.words);});
    var layer=(window.SPB4&&window.SPB4.unicodeLayer)?window.SPB4.unicodeLayer(doc,allWords):null;
    var font=layer?null:await doc.embedFont(PDFLib.StandardFonts.Helvetica);
    var totalWords=0,pagesDone=0;
    for(var ci=0;ci<collected.length;ci++){
      var c=collected[ci];
      var img=await doc.embedJpg(await c.jpg.arrayBuffer());
      var page=doc.addPage([c.pageW,c.pageH]);
      page.drawImage(img,{x:0,y:0,width:c.pageW,height:c.pageH});
      if(layer){
        totalWords+=layer.draw(page,c.words,{x:0,y:0,w:c.pageW,h:c.pageH},c.cvW,c.cvH);
      }else{
        var sx=c.pageW/c.cvW,sy=c.pageH/c.cvH;
        c.words.forEach(function(w){
          var t=pdfSafeText(w.text||"").trim();if(!t)return;
          var fs=Math.max(4,(w.bbox.y1-w.bbox.y0)*sy);
          try{page.drawText(t,{x:w.bbox.x0*sx,y:c.pageH-w.bbox.y1*sy,size:fs,font:font,color:PDFLib.rgb(1,1,1),opacity:0});totalWords++;}catch(e){}
        });
      }
      pagesDone++;
    }
    var bytes=verifyPdfBytes(await doc.save());
    var ocrName=spBaseName(f.name)+"-searchable.pdf";
    var ocrBlob=new Blob([bytes],{type:"application/pdf"});
    dlBlob(ocrBlob,ocrName);
    var ocrLines=[spPageWord(pagesDone)+" · "+totalWords+" word(s) placed in an invisible text layer over the page images · "+fmtBytes(ocrBlob.size)+". Find, selection and copy now work"+(layer?", in the page's own script":"")+"; OCR mistakes become searchable mistakes, so proofread critical documents."];
    if(totalPagesOcr>pagesDone)ocrLines.push("Only the first "+pagesDone+" of "+totalPagesOcr+" pages were OCR'd — this tool reads the first "+CAP+" pages of a PDF (10–60 seconds each). Split the PDF to OCR the rest in batches.");
    if(!totalWords)ocrLines.push("No words were recognised — the pages may be too faint, rotated, or in a different language than the one picked above. The PDF still contains the page images.");
    spResultShow({warn:!totalWords||totalPagesOcr>pagesDone,title:"Searchable PDF ready: "+ocrName,lines:ocrLines,carryBlob:ocrBlob,carryName:ocrName});
    $("fileResult").innerHTML='<p class="mono" style="font-size:.9rem">'+esc(ocrName)+' is ready — tap the Download button below to save it. '+pagesDone+' page(s), '+totalWords+' word(s) placed in an invisible text layer over the page images. Find, selection and copy now work; the words are exactly what OCR read, errors included, and the visible pages are rendered images, not the original file\'s content.</p>';
    fileMsg("Done — searchable PDF built on your device.",true);
  }catch(e){spOcrFailed(f,"OCR stopped before finishing ("+String((e&&e.message)||e).slice(0,160)+").");}
}
function xmlText(s){return s.replace(/<[^>]+>/g,"").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,"&");}
function runDocx(f){
  if(typeof JSZip==="undefined"){fileMsg("The ZIP library didn't load — check your connection and reload the page.",false);return;}
  fileMsg(tStr("dzWorking"),true);
  f.arrayBuffer().then(function(b){return JSZip.loadAsync(b);}).then(function(zip){
    var df=zip.file("word/document.xml"); if(!df)throw new Error("No word/document.xml inside — is this a real .docx file?");
    return df.async("string");
  }).then(function(xml){
    var text=xml.replace(/<w:tab[^>]*\/>/g,"\t").replace(/<w:br[^>]*\/>/g,"\n").replace(/<\/w:p>/g,"\n").replace(/<[^>]+>/g,"");
    text=xmlText(text).replace(/\n{3,}/g,"\n\n").trim();
    $("fileResult").innerHTML='<label class="f">Extracted text</label><textarea class="out" readonly style="min-height:260px">'+esc(text)+'</textarea>';
    fileMsg("Done — text extracted locally. Formatting and images are not part of plain text.",true);
  }).catch(function(e){fileMsg(e.message||String(e),false);});
}

/* XLSX sheet XML -> CSV rows. Cell references (r="C5") place sparse cells in
   their real column; booleans become TRUE/FALSE; date-formatted serials
   (styles.xml number formats) become ISO dates instead of raw serials. */
function xlsxSheetToCsv(sheet,shared,stylesXml){
  var dateStyles={};
  if(stylesXml){
    var custom={};var nfRe=/<numFmt\b[^>]*numFmtId="(\d+)"[^>]*formatCode="([^"]*)"/g,nfm;
    while((nfm=nfRe.exec(stylesXml))!==null)custom[nfm[1]]=nfm[2];
    var builtinDate={14:1,15:1,16:1,17:1,18:1,19:1,20:1,21:1,22:1,27:1,28:1,29:1,30:1,31:1,32:1,33:1,34:1,35:1,36:1,45:1,46:1,47:1,50:1,57:1};
    function isDateFmt(code){
      var c=String(code||"").replace(/"[^"]*"/g,"").replace(/\[[^\]]*\]/g,"").toLowerCase();
      return /[ymdh]/.test(c)&&/[mdy]/.test(c)||/(^|[^a-z])s([^a-z]|$)/.test(c)&&/[hm]/.test(c);
    }
    var xfsM=/<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/.exec(stylesXml);
    if(xfsM){
      var xfRe=/<xf\b([^>]*?)(?:\/>|>[\s\S]*?<\/xf>)/g,xfm,idx=0;
      while((xfm=xfRe.exec(xfsM[1]))!==null){
        var idM=/numFmtId="(\d+)"/.exec(xfm[1]);var id=idM?idM[1]:"0";
        if(builtinDate[id]||(custom[id]&&isDateFmt(custom[id])))dateStyles[idx]=1;
        idx++;
      }
    }
  }
  function colIndex(ref){
    var m=/^([A-Z]+)\d+$/i.exec(ref||"");if(!m)return -1;
    var n=0;for(var i=0;i<m[1].length;i++)n=n*26+(m[1].toUpperCase().charCodeAt(i)-64);
    return n-1;
  }
  function serialToIso(v){
    var n=parseFloat(v);if(isNaN(n))return v;
    var ms=Math.round((n-25569)*86400000); /* Excel epoch 1899-12-30 */
    var d=new Date(ms);
    if(isNaN(d.getTime()))return v;
    return (n%1===0)?d.toISOString().slice(0,10):d.toISOString().replace(/\.000Z$/,"Z");
  }
  var rowsOut=[],maxCol=0,rowM;var rowRe=/<row\b[^>]*(?:\/>|>([\s\S]*?)<\/row>)/g;
  while((rowM=rowRe.exec(sheet))!==null){
    var cells=[],nextCol=0,cM;var cRe=/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
    while((cM=cRe.exec(rowM[1]||""))!==null){
      var attrs=cM[1],inner=cM[2]||"";
      var refM=/\br="([A-Z]+\d+)"/i.exec(attrs);
      var ci=refM?colIndex(refM[1]):nextCol;
      if(ci<0)ci=nextCol;
      nextCol=ci+1;
      var ctypeM=attrs.match(/\st="(\w+)"/),ctype=ctypeM?ctypeM[1]:"";
      var styleM=attrs.match(/\ss="(\d+)"/),styleIx=styleM?+styleM[1]:-1;
      var vm=inner.match(/<v>([\s\S]*?)<\/v>/),val="";
      if(ctype==="s"&&vm)val=shared[parseInt(vm[1],10)]||"";
      else if(ctype==="inlineStr"){var itp=[],itm;var itRe=/<t[^>]*>([\s\S]*?)<\/t>/g;while((itm=itRe.exec(inner))!==null)itp.push(xmlText(itm[1]));val=itp.join("");}
      else if(ctype==="b"&&vm)val=(vm[1].trim()==="1"||/^true$/i.test(vm[1].trim()))?"TRUE":"FALSE";
      else if(vm){val=xmlText(vm[1]);if(dateStyles[styleIx]&&/^-?\d+(\.\d+)?$/.test(val.trim()))val=serialToIso(val.trim());}
      cells[ci]=val;
      if(ci+1>maxCol)maxCol=ci+1;
    }
    rowsOut.push(cells);
  }
  return rowsOut.map(function(cells){
    var out=[];for(var i=0;i<maxCol;i++)out.push(csvEscape(cells[i]===undefined?"":cells[i]));
    return out.join(",");
  });
}

function runXlsx(f){
  if(typeof JSZip==="undefined"){fileMsg("The ZIP library didn't load — check your connection and reload the page.",false);return;}
  fileMsg(tStr("dzWorking"),true);
  f.arrayBuffer().then(function(b){return JSZip.loadAsync(b);}).then(async function(zip){
    var shared=[];
    var ssf=zip.file("xl/sharedStrings.xml");
    if(ssf){var ss=await ssf.async("string");var sim;var siRe=/<si>([\s\S]*?)<\/si>/g;while((sim=siRe.exec(ss))!==null){var parts=[],tm;var tRe=/<t[^>]*>([\s\S]*?)<\/t>/g;while((tm=tRe.exec(sim[1]))!==null)parts.push(xmlText(tm[1]));shared.push(parts.join(""));}}
    var sheetFile=zip.file("xl/worksheets/sheet1.xml");
    if(!sheetFile){var names=Object.keys(zip.files).filter(function(n){return /^xl\/worksheets\/sheet\d+\.xml$/.test(n);});if(!names.length)throw new Error("No worksheet found inside this .xlsx.");sheetFile=zip.file(names.sort()[0]);}
    var sheet=await sheetFile.async("string");
    var stylesFile=zip.file("xl/styles.xml");
    var stylesXml=stylesFile?await stylesFile.async("string"):"";
    var rowsOut=xlsxSheetToCsv(sheet,shared,stylesXml);
    if(!rowsOut.length)throw new Error("The first worksheet appears to be empty.");
    var csv=rowsOut.join("\n");
    $("fileResult").innerHTML='<label class="f">First worksheet as CSV ('+rowsOut.length+' rows)</label><textarea class="out" readonly style="min-height:260px">'+esc(csv)+'</textarea><div class="actions"><button type="button" class="act2" id="xlsxDl">Download CSV</button></div>';
    var db=$("xlsxDl"); if(db)db.addEventListener("click",function(){dlBlob(new Blob([csv],{type:"text/csv"}),"sheet.csv");});
    fileMsg("Done — values extracted locally (formulas are shown as their cached values; date cells become ISO dates, booleans TRUE/FALSE, empty cells keep their column).",true);
  }).catch(function(e){fileMsg(e.message||String(e),false);});
}
function runPdfSig(f){
  fileMsg(tStr("dzWorking"),true);
  fileBusy(true);
  f.arrayBuffer().then(async function(buf){
    var bytes=new Uint8Array(buf);
    var raw="";var CH=65536;
    for(var i=0;i<bytes.length;i+=CH)raw+=String.fromCharCode.apply(null,bytes.subarray(i,i+CH));
    /* First: is this even a readable PDF? A corrupt file must never
       get the same verdict as a valid unsigned one. */
    var head=raw.slice(0,1024),tail=raw.slice(-1024);
    var looksPdf=head.indexOf("%PDF-")>=0&&tail.indexOf("%%EOF")>=0;
    var pages=0,readable=false;
    if(looksPdf){
      try{
        var sdoc=await PDFLib.PDFDocument.load(bytes.slice(),{updateMetadata:false,ignoreEncryption:true});
        pages=sdoc.getPageCount();readable=pages>0;
      }catch(eSig){readable=false;}
    }
    if(!readable){
      $("fileResult").innerHTML="";
      spResultShow({warn:true,title:"Couldn't read this file as a PDF",
        lines:["Checked "+esc(f.name)+" ("+fmtBytes(f.size)+"): it "+(looksPdf?"starts like a PDF but its insides could not be read — it is probably damaged or truncated.":"does not have a PDF header and ending, so it is not a readable PDF at all."),
               "No signature verdict is possible on a file that cannot be read — this is not the same as “unsigned”. Try Repair PDF for a damaged file, or ask the sender for a fresh copy."],
        next:[["pdf-repair","Try Repair PDF",f,f.name]],
        againLabel:"Choose another file",keep:true});
      fileMsg("Couldn't read this file as a PDF — no signature verdict is possible. See the card above.",true);
      return;
    }
    var lines=["PDF signature check — "+f.name+" ("+fmtBytes(f.size)+" · "+spPageWord(pages)+")",""];
    var sigCount=(raw.match(/\/Type\s*\/Sig(?![a-zA-Z])/g)||[]).length;
    var fieldCount=(raw.match(/\/FT\s*\/Sig(?![a-zA-Z])/g)||[]).length;
    var ranges=[];var m;var re=/\/ByteRange\s*\[\s*(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s*\]/g;
    while((m=re.exec(raw))!==null)ranges.push([+m[1],+m[2],+m[3],+m[4]]);
    var names=[];var nre=/\/Name\s*\(([^)]{1,80})\)/g;var nm;
    while((nm=nre.exec(raw))!==null&&names.length<8)names.push(nm[1]);
    var filters=[];var fre=/\/Filter\s*\/([A-Za-z0-9.]+)/g;var fm;
    while((fm=fre.exec(raw))!==null)if(filters.indexOf(fm[1])<0)filters.push(fm[1]);
    var verdict;
    if(!sigCount&&!ranges.length){
      verdict="No digital signature found";
      lines.push("✗ No digital signature found in this file. The file itself is a readable PDF ("+spPageWord(pages)+") — it simply was never digitally signed.");
      lines.push("Signature form fields present: "+fieldCount+" (an unsigned signature field is just an empty box — it proves nothing).");
      lines.push("If someone signed this on paper and scanned it, that is an image of a signature, not a digital signature — it cannot be checked this way.");
    }else{
      verdict="Digital signature found";
      lines.push("✓ Digital signature dictionaries found: "+sigCount);
      lines.push("Signature form fields: "+fieldCount);
      if(filters.length)lines.push("Signature handler(s): "+filters.join(", "));
      if(names.length)lines.push("Signer name(s) recorded: "+names.join(" · "));
      ranges.forEach(function(r,idx){
        var coveredEnd=r[2]+r[3];
        lines.push("");
        lines.push("Signature "+(idx+1)+": byte range covers bytes 0–"+r[1]+" and "+r[2]+"–"+coveredEnd+" of "+bytes.length+".");
        if(coveredEnd>=bytes.length)lines.push("→ The signature covers the whole file as it stands. Nothing was appended after this signature.");
        else lines.push("→ "+(bytes.length-coveredEnd)+" bytes were appended AFTER this signature was applied (an incremental update). That can be legitimate — a second signature, a form fill, a timestamp — or it can be an alteration. The signed portion itself is unchanged; only a reader that verifies the signature cryptographically (Acrobat, or your PDF viewer's signature panel) can tell you whether the certificate is trusted.");
      });
    }
    lines.push("");
    lines.push("What this check is: a structural look at the signature dictionaries inside the file, done locally. What it is not: cryptographic verification of the certificate, the chain of trust, or legal validity — open the file in a full PDF reader's signature panel for that.");
    $("fileResult").innerHTML='<pre class="mono" style="white-space:pre-wrap;font-size:.88rem;background:var(--code-bg);border-radius:10px;padding:14px">'+esc(lines.join("\n"))+"</pre>";
    spResultShow({warn:!sigCount&&!ranges.length,title:verdict+" — "+f.name,
      lines:[spPageWord(pages)+" · "+fmtBytes(f.size)+". "+(!sigCount&&!ranges.length?"The file is a readable PDF; it just carries no digital signature. Full detail below.":"Signature structure found; whether anything was appended after signing is detailed below. This is not a cryptographic trust check.")],
      carryBlob:f,carryName:f.name});
    fileMsg("Done — checked locally. "+verdict+". Details below.",true);
  }).catch(function(e){
    fileMsg("Could not read that file — try a different copy.",false);
  }).then(function(){fileBusy(false);});
}
function runPptx(f){
  if(typeof JSZip==="undefined"){fileMsg("The ZIP library didn't load — check your connection and reload the page.",false);return;}
  fileMsg(tStr("dzWorking"),true);
  f.arrayBuffer().then(function(b){return JSZip.loadAsync(b);}).then(async function(zip){
    var names=Object.keys(zip.files).filter(function(n){return /^ppt\/slides\/slide\d+\.xml$/.test(n);}).sort(function(a,b){return parseInt(a.replace(/\D/g,""),10)-parseInt(b.replace(/\D/g,""),10);});
    if(!names.length)throw new Error("No slides found inside — is this a real .pptx file?");
    var out=[],totalWords=0;
    for(var i=0;i<names.length;i++){
      var xml=await zip.file(names[i]).async("string");
      var paras=[];
      xml.split(/<\/a:p>/).forEach(function(p){
        var runs=[],m;var re=/<a:t>([\s\S]*?)<\/a:t>/g;
        while((m=re.exec(p))!==null)runs.push(xmlText(m[1]));
        var line=runs.join("").trim();
        if(line)paras.push(line);
      });
      out.push("—— Slide "+(i+1)+" ——");
      if(paras.length){out.push.apply(out,paras);totalWords+=paras.join(" ").split(/\s+/).filter(Boolean).length;}
      else out.push("(no text on this slide — image, chart or blank)");
      out.push("");
    }
    var noteNames=Object.keys(zip.files).filter(function(n){return /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(n);}).sort(function(a,b){return parseInt(a.replace(/\D/g,""),10)-parseInt(b.replace(/\D/g,""),10);});
    if(noteNames.length){
      out.push("—— Speaker notes ——","");
      for(var j=0;j<noteNames.length;j++){
        var nxml=await zip.file(noteNames[j]).async("string");
        var nruns=[],nm;var nre=/<a:t>([\s\S]*?)<\/a:t>/g;
        while((nm=nre.exec(nxml))!==null)nruns.push(xmlText(nm[1]));
        var ntext=nruns.join(" ").replace(/\s+/g," ").trim();
        if(ntext)out.push("Notes "+(j+1)+": "+ntext,"");
      }
    }
    var text=out.join("\n").trim();
    $("fileResult").innerHTML='<label class="f">Slide text ('+names.length+' slides, ~'+totalWords+' words)</label><textarea class="out" readonly style="min-height:260px">'+esc(text)+'</textarea><div class="actions"><button type="button" class="act2" id="pptxDl">Download .txt</button><button type="button" class="act2" id="pptxPdf">Download as PDF (text)</button></div>';
    var db=$("pptxDl");if(db)db.addEventListener("click",function(){dlBlob(new Blob([text],{type:"text/plain"}),"slides.txt");});
    var pb=$("pptxPdf");if(pb)pb.addEventListener("click",function(){
      pb.disabled=true;
      textLinesToPdf(text.split("\n").map(function(l){return pdfSafeText(l);}),"Slide text").then(function(bytes){dlBlob(new Blob([bytes],{type:"application/pdf"}),"slides-text.pdf");pb.disabled=false;}).catch(function(e){fileMsg(e.message||String(e),false);pb.disabled=false;});
    });
    fileMsg("Done — slide text extracted locally. Layout, images and charts are not part of plain text, and the PDF is the text only.",true);
  }).catch(function(e){fileMsg(e.message||String(e),false);});
}
function pdfSafeText(s){
  var t=String(s==null?"":s)
    .replace(/[\u00A0\u202F\u2009\u2007\u2002\u2003\u200B\uFEFF]/g," ")
    .replace(/[‘’‚‛]/g,"'").replace(/[“”„‟]/g,'"').replace(/[–—−]/g,"-")
    .replace(/…/g,"...").replace(/[•·▪▫●○]/g,"-")
    .replace(/₹/g,"Rs.").replace(/€/g,"EUR").replace(/£/g,"GBP").replace(/¥/g,"JPY")
    .replace(/[✓✔☑]/g,"[v]").replace(/[✗✘☒]/g,"[x]")
    .replace(/×/g,"x").replace(/÷/g,"/").replace(/±/g,"+/-")
    .replace(/→/g,"->").replace(/←/g,"<-").replace(/↔/g,"<->")
    .replace(/≤/g,"<=").replace(/≥/g,">=").replace(/≠/g,"!=").replace(/≈/g,"~")
    .replace(/™/g,"(TM)").replace(/©/g,"(c)").replace(/®/g,"(R)");
  return typeof pdfWinAnsiSafe==="function"?pdfWinAnsiSafe(t):t.replace(/[^\x20-\x7E\xA0-\xFF]/g,"");
}
function xmlSafeText(s){
  return String(s==null?"":s)
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]/g,"")
    .replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")
    .replace(/"/g,"&quot;").replace(/'/g,"&apos;");
}
function verifyPdfBytes(bytes){
  var u8=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes||0);
  if(u8.length<64)throw new Error("Generated PDF output is empty or truncated ("+u8.length+" bytes).");
  var head="";for(var i=0;i<Math.min(16,u8.length);i++)head+=String.fromCharCode(u8[i]);
  if(head.indexOf("%PDF-")<0)throw new Error("Generated PDF output is missing a valid %PDF- header.");
  var tailStart=Math.max(0,u8.length-1024),tail="";
  for(var j=tailStart;j<u8.length;j++)tail+=String.fromCharCode(u8[j]);
  if(tail.indexOf("%%EOF")<0)throw new Error("Generated PDF output is missing its %%EOF trailer.");
  return u8;
}
function pdfBytesHasEncrypt(u8){
  var n=u8.length;
  function scanRange(start,end){
    var s="";
    for(var i=start;i<end;i+=32768)s+=String.fromCharCode.apply(null,u8.subarray(i,Math.min(end,i+32768)));
    return /\/Encrypt(?![A-Za-z0-9_])/.test(s);
  }
  if(n<=262144)return scanRange(0,n);
  return scanRange(n-131072,n)||scanRange(0,65536);
}
async function loadPdfDocSafe(fileOrBytes,opts){
  if(typeof PDFLib==="undefined")throw new Error("The PDF library didn't load — check your connection and reload.");
  var rawBuf=(fileOrBytes&&typeof fileOrBytes.arrayBuffer==="function")?await fileOrBytes.arrayBuffer():fileOrBytes;
  var u8=rawBuf instanceof Uint8Array?rawBuf.slice():new Uint8Array(rawBuf.slice(0));
  var loadOpts=Object.assign({updateFieldAppearances:false},opts||{});
  var encrypted=pdfBytesHasEncrypt(u8);
  if(encrypted&&typeof qpdfRun==="function"){
    try{
      var dec=await qpdfRun(["--password=","/in.pdf","--decrypt","/out.pdf"],u8,[""]);
      return await PDFLib.PDFDocument.load(dec,loadOpts);
    }catch(qe){
      if(qe&&qe.qpdfExit!==undefined&&/password/i.test(qe.qpdfDetail||"")){
        throw new Error("This PDF requires an open password. Run 'Unlock PDF' with the password first, then use this tool on the unlocked copy.");
      }
    }
  }
  try{
    return await PDFLib.PDFDocument.load(u8,loadOpts);
  }catch(e1){
    if(/encrypt|password/i.test(String(e1&&e1.message||e1))){
      if(typeof qpdfRun==="function"){
        try{
          var dec2=await qpdfRun(["--password=","/in.pdf","--decrypt","/out.pdf"],u8,[""]);
          return await PDFLib.PDFDocument.load(dec2,loadOpts);
        }catch(qe2){
          if(qe2&&qe2.qpdfExit!==undefined&&/password/i.test(qe2.qpdfDetail||"")){
            throw new Error("This PDF requires an open password. Run 'Unlock PDF' with the password first, then use this tool on the unlocked copy.");
          }
        }
      }
      throw new Error("This PDF is encrypted and cannot be edited directly. Run 'Unlock PDF' first, then try again.");
    }
    if(typeof qpdfRun==="function"){
      try{
        var fixed=await qpdfRun(["/in.pdf","/out.pdf"],u8,[]);
        return await PDFLib.PDFDocument.load(fixed,loadOpts);
      }catch(qe3){}
    }
    if(!encrypted){
      try{return await PDFLib.PDFDocument.load(u8,Object.assign({},loadOpts,{ignoreEncryption:true}));}catch(e2){}
    }
    throw new Error("This PDF could not be opened cleanly ("+(e1&&e1.message?e1.message:String(e1))+"). If it is password-protected, unlock it first; if it is damaged, try Repair PDF.");
  }
}
async function buildDocxBlob(paras){
  if(typeof JSZip==="undefined")throw new Error("The ZIP library didn't load — a .docx is a ZIP package, so check your connection and reload.");
  var clean=(paras||[]).filter(function(p,i,arr){
    if(p===null)return i>0&&i<arr.length-1&&arr[i-1]!==null;
    return true;
  });
  if(!clean.length)clean=["(No extractable text was found in this PDF — it may contain scanned images only. Try OCR first.)"];
  var bodyXml=clean.map(function(p){
    if(p===null)return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
    return '<w:p><w:r><w:t xml:space="preserve">'+xmlSafeText(p)+"</w:t></w:r></w:p>";
  }).join("");
  var docXml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+bodyXml+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr></w:body></w:document>';
  var stylesXml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="22"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>';
  var ctXml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>';
  var relsXml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>';
  var docRelsXml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>';
  var zipD=new JSZip();
  zipD.file("[Content_Types].xml",ctXml);
  zipD.file("_rels/.rels",relsXml);
  zipD.file("word/_rels/document.xml.rels",docRelsXml);
  zipD.file("word/styles.xml",stylesXml);
  zipD.file("word/document.xml",docXml);
  return await zipD.generateAsync({type:"blob",mimeType:"application/vnd.openxmlformats-officedocument.wordprocessingml.document"});
}
async function textLinesToPdf(lines,title){
  var doc=await PDFLib.PDFDocument.create();
  var font=await doc.embedFont(PDFLib.StandardFonts.Helvetica);
  var W=595,H=842,M=54,fontSize=11,leading=15.5;
  var maxCh=92,perPage=Math.floor((H-2*M)/leading);
  var wrapped=[];
  lines.forEach(function(p){
    var safe=pdfSafeText(p);
    if(!safe){wrapped.push("");return;}
    var t=safe;
    while(t.length>maxCh){
      var cut=t.lastIndexOf(" ",maxCh);if(cut<30)cut=maxCh;
      wrapped.push(t.slice(0,cut));t=t.slice(cut).replace(/^\s+/,"");
    }
    wrapped.push(t);
  });
  if(!wrapped.length)wrapped=["(no text found)"];
  for(var i=0;i<wrapped.length;i+=perPage){
    var page=doc.addPage([W,H]);
    var y=H-M;
    wrapped.slice(i,i+perPage).forEach(function(l){
      if(l)page.drawText(pdfSafeText(l),{x:M,y:y,size:fontSize,font:font,color:PDFLib.rgb(0.1,0.1,0.1)});
      y-=leading;
    });
  }
  if(title)doc.setTitle(pdfSafeText(title));
  return verifyPdfBytes(await doc.save());
}
function runDocxPdf(f){
  if(typeof JSZip==="undefined"){fileMsg("The ZIP library didn't load — check your connection and reload the page.",false);return;}
  if(typeof PDFLib==="undefined"){fileMsg("The PDF library didn't load — check your connection and reload the page.",false);return;}
  fileMsg(tStr("dzWorking"),true);fileBusy(true);
  var notDocx="“"+f.name+"” isn't a readable Word (.docx) file — it may be renamed, damaged, or an older .doc. Choose a real .docx file (the kind Word and Google Docs save) and try again.";
  f.arrayBuffer().then(function(b){return JSZip.loadAsync(b).catch(function(){throw new Error(notDocx);});}).then(function(zip){
    var df=zip.file("word/document.xml"); if(!df)throw new Error(notDocx);
    return df.async("string");
  }).then(function(xml){
    var paras=xml.split(/<\/w:p>/).map(function(p){
      var parts=[],tm;var tRe=/<w:t[^>]*>([\s\S]*?)<\/w:t>/g;
      while((tm=tRe.exec(p))!==null)parts.push(xmlText(tm[1]));
      return pdfSafeText(parts.join(""));
    });
    window.__docxParas=paras.filter(function(x){return x&&x.trim();}).length;
    return textLinesToPdf(paras,spBaseName(f.name));
  }).then(function(bytes){
    var outName=spBaseName(f.name)+".pdf";
    var outBlob=new Blob([bytes],{type:"application/pdf"});
    dlBlob(outBlob,outName);
    spResultShow({title:"Converted to "+outName,
      lines:[(window.__docxParas||0)+" paragraph(s) from "+esc(f.name)+" · "+fmtBytes(outBlob.size)+". Text only: fonts, tables, images and exact layout are not preserved, and characters outside Latin-1 are dropped."],
      carryBlob:outBlob,carryName:outName});
    fileMsg("Done — "+outName+" is ready — tap the Download button below to save it. Text only: fonts, tables, images and exact layout are not preserved.",true);
  }).catch(function(e){fileMsg((e&&e.message)||notDocx,false);}).then(function(){fileBusy(false);});
}
async function xlsxFirstSheetRows(zip){
  var shared=[];
  var ssf=zip.file("xl/sharedStrings.xml");
  if(ssf){var ss=await ssf.async("string");var sim;var siRe=/<si>([\s\S]*?)<\/si>/g;while((sim=siRe.exec(ss))!==null){var parts=[],tm;var tRe=/<t[^>]*>([\s\S]*?)<\/t>/g;while((tm=tRe.exec(sim[1]))!==null)parts.push(xmlText(tm[1]));shared.push(parts.join(""));}}
  var sheetFile=zip.file("xl/worksheets/sheet1.xml");
  if(!sheetFile){var names=Object.keys(zip.files).filter(function(n){return /^xl\/worksheets\/sheet\d+\.xml$/.test(n);});if(!names.length)throw new Error("No worksheet found inside this .xlsx.");sheetFile=zip.file(names.sort()[0]);}
  var sheet=await sheetFile.async("string");
  var rows=[],rowM;var rowRe=/<row[^>]*>([\s\S]*?)<\/row>/g;
  while((rowM=rowRe.exec(sheet))!==null){
    var cells=[],cM;var cRe=/<c\b([^>]*)>([\s\S]*?)<\/c>/g;
    while((cM=cRe.exec(rowM[1]))!==null){
      var ctypeM=cM[1].match(/\st="(\w+)"/),ctype=ctypeM?ctypeM[1]:"";
      var inner=cM[2],vm=inner.match(/<v>([\s\S]*?)<\/v>/),val="";
      if(ctype==="s"&&vm)val=shared[parseInt(vm[1],10)]||"";
      else if(ctype==="inlineStr"){var itp=[],itm;var itRe=/<t[^>]*>([\s\S]*?)<\/t>/g;while((itm=itRe.exec(inner))!==null)itp.push(xmlText(itm[1]));val=itp.join("");}
      else if(vm)val=xmlText(vm[1]);
      cells.push(val);
    }
    rows.push(cells);
  }
  return rows;
}
function runXlsxPdf(f){
  if(typeof JSZip==="undefined"){fileMsg("The ZIP library didn't load — check your connection and reload the page.",false);return;}
  if(typeof PDFLib==="undefined"){fileMsg("The PDF library didn't load — check your connection and reload the page.",false);return;}
  fileMsg(tStr("dzWorking"),true);fileBusy(true);
  f.arrayBuffer().then(function(b){return JSZip.loadAsync(b);}).then(function(zip){return xlsxFirstSheetRows(zip);}).then(async function(rows){
    if(!rows.length)throw new Error("The first worksheet appears to be empty.");
    var ncols=0;rows.forEach(function(r){if(r.length>ncols)ncols=r.length;});
    var maxLen=[];for(var c=0;c<ncols;c++)maxLen.push(3);
    rows.forEach(function(r){for(var c=0;c<ncols;c++){var l=(r[c]||"").length;if(l>maxLen[c])maxLen[c]=l;}});
    var doc=await PDFLib.PDFDocument.create();
    var font=await doc.embedFont(PDFLib.StandardFonts.Helvetica);
    var bold=await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
    var W=842,H=595,M=36,fs=8.5,rowH=13;
    var avail=W-2*M,totalW=maxLen.reduce(function(a,b){return a+b;},0);
    var widths=maxLen.map(function(l){return Math.max(28,avail*(l/totalW));});
    var perPage=Math.floor((H-2*M)/rowH)-1;
    for(var start=0;start<rows.length;start+=perPage){
      var page=doc.addPage([W,H]);
      var drawRow=function(r,y,isHead){
        var x=M;
        for(var c=0;c<ncols;c++){
          var txt=pdfSafeText(r[c]||"");
          var maxCh=Math.max(3,Math.floor((widths[c]-6)/(fs*0.52)));
          if(txt.length>maxCh)txt=txt.slice(0,maxCh-1)+"…".replace("…","~");
          page.drawText(txt,{x:x+3,y:y,size:fs,font:isHead?bold:font,color:PDFLib.rgb(0.1,0.1,0.1)});
          x+=widths[c];
        }
        page.drawLine({start:{x:M,y:y-3.5},end:{x:W-M,y:y-3.5},thickness:0.4,color:PDFLib.rgb(0.75,0.72,0.68)});
      };
      var y=H-M;
      drawRow(rows[0],y,true);y-=rowH;
      rows.slice(start===0?1:start,start+perPage).forEach(function(r){drawRow(r,y,false);y-=rowH;});
    }
    doc.setTitle(pdfSafeText(f.name.replace(/\.xlsx$/i,"")));
    var bytes=verifyPdfBytes(await doc.save());
    dlBlob(new Blob([bytes],{type:"application/pdf"}),f.name.replace(/\.xlsx$/i,"")+".pdf");
    fileMsg("Done — PDF table built locally from the first worksheet ("+rows.length+" rows, "+ncols+" columns). Values only: formatting, charts and merged cells are not preserved.",true);
  }).catch(function(e){fileMsg(e.message||String(e),false);}).then(function(){fileBusy(false);});
}
function runVideoFrame(f){
  var secs=parseFloat(($("fpSecs")&&$("fpSecs").value)||"1"); if(isNaN(secs)||secs<0)secs=1;
  fileMsg("Loading video…",true);
  var url=URL.createObjectURL(f),v=document.createElement("video");
  v.muted=true; v.playsInline=true; v.preload="auto"; v.src=url;
  v.addEventListener("loadedmetadata",function(){v.currentTime=Math.min(secs,Math.max(0,(v.duration||1)-0.05));});
  v.addEventListener("seeked",function(){
    var cv=document.createElement("canvas");cv.width=v.videoWidth;cv.height=v.videoHeight;
    if(!cv.width){fileMsg("Could not read a frame from that video in this browser.",false);return;}
    cv.getContext("2d").drawImage(v,0,0);
    cv.toBlob(function(b){
      var out=URL.createObjectURL(b);
      $("fileResult").innerHTML='<p class="mono" style="font-size:.9rem">Frame at '+secs+'s · '+cv.width+'×'+cv.height+'</p><img src="'+out+'" alt="Frame captured from your video" style="max-width:100%;border-radius:10px;border:1px solid var(--line)"><div class="actions"><a class="act" style="text-decoration:none;display:inline-block" href="'+out+'" download="frame.jpg">Download frame (JPG)</a></div>';
      fileMsg("Done — frame captured locally.",true);
    },"image/jpeg",0.92);
  });
  v.addEventListener("error",function(){fileMsg("That video could not be played by this browser (codec not supported).",false);});
}
function runFileInfo(f){
  var lines=["Name: "+f.name,"Size: "+(f.size/1024).toFixed(1)+" KB ("+f.size.toLocaleString()+" bytes)","Type: "+(f.type||"unknown"),"Modified: "+(f.lastModified?new Date(f.lastModified).toLocaleString():"—")];
  f.arrayBuffer().then(function(buf){
    return crypto.subtle.digest("SHA-256",buf).then(function(h){
      var hex=Array.from(new Uint8Array(h)).map(function(b){return b.toString(16).padStart(2,"0");}).join("");
      lines.push("SHA-256: "+hex);
      if(f.type.indexOf("image/")===0){
        var u=URL.createObjectURL(f),im=new Image();
        im.onload=function(){lines.push("Dimensions: "+im.width+" × "+im.height+" px");show();URL.revokeObjectURL(u);};
        im.onerror=show; im.src=u;
      } else if(f.type.indexOf("video/")===0||f.type.indexOf("audio/")===0){
        var u2=URL.createObjectURL(f),el=document.createElement(f.type.indexOf("video/")===0?"video":"audio");
        el.onloadedmetadata=function(){lines.push("Duration: "+Math.round(el.duration)+" seconds");show();URL.revokeObjectURL(u2);};
        el.onerror=show; el.src=u2;
      } else show();
      function show(){$("fileResult").innerHTML='<pre class="mono" style="white-space:pre-wrap;font-size:.88rem;background:var(--code-bg);border-radius:10px;padding:14px">'+esc(lines.join("\n"))+"</pre>";fileMsg("Done.",true);}
    });
  }).catch(function(e){fileMsg(e.message||String(e),false);});
}
var ORT_LIB=null, AI_MODELS={};
function aiOrt(){
  if(ORT_LIB)return ORT_LIB;
  ORT_LIB=new Promise(function(res,rej){
    if(window.ort){res(window.ort);return;}
    var s=document.createElement("script");
    s.src="https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/ort.min.js";
    s.onload=function(){
      if(window.ort){try{window.ort.env.wasm.wasmPaths="https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/";}catch(e){} res(window.ort);}
      else rej(new Error("The AI runtime loaded but did not initialise — reload the page and try again."));
    };
    s.onerror=function(){rej(new Error("The AI runtime could not be downloaded — check your connection and try again."));};
    document.head.appendChild(s);
  });
  return ORT_LIB;
}
function aiSetMsg(where,text,ownerId){if(ownerId&&(!activeTool||activeTool.id!==ownerId))return;var el=$(where);if(el){el.textContent=text;el.className="msg";}}
function aiFetch(url,where,label){
  var ownerId=activeTool?activeTool.id:null;
  return fetch(url).then(function(r){
    if(!r.ok)throw new Error("Download failed (HTTP "+r.status+") for "+label+".");
    var total=parseInt(r.headers.get("Content-Length")||"0",10),loaded=0;
    if(!r.body||!r.body.getReader)return r.arrayBuffer();
    var reader=r.body.getReader(),chunks=[];
    function pump(){
      return reader.read().then(function(res){
        if(res.done){var buf=new Uint8Array(loaded),off=0;chunks.forEach(function(c){buf.set(c,off);off+=c.length;});return buf.buffer;}
        chunks.push(res.value);loaded+=res.value.length;
        aiSetMsg(where,"Downloading "+label+" — "+(loaded/1048576).toFixed(1)+(total?" / "+(total/1048576).toFixed(1):"")+" MB (one-time; your browser caches it for next time)",ownerId);
        return pump();
      });
    }
    return pump();
  });
}
function aiWordPiece(vocabText,lower){
  var vocab={};
  vocabText.split(/\r?\n/).forEach(function(tok,i){if(tok)vocab[tok]=i;});
  function tokenize(text){
    var chars=[],offs=[],i,ch,proc,j;
    for(i=0;i<text.length;i++){
      ch=text[i];
      if(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(ch))continue;
      proc=lower?ch.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase():ch;
      for(j=0;j<proc.length;j++){chars.push(proc[j]);offs.push(i);}
    }
    var words=[],cur="",curStart=0,curEnd=0,k,c;
    function flush(){if(cur){words.push({w:cur,start:curStart,end:curEnd});cur="";}}
    for(k=0;k<chars.length;k++){
      c=chars[k];
      if(/\s/.test(c))flush();
      else if(/[^\p{L}\p{N}_]/u.test(c)){flush();words.push({w:c,start:offs[k],end:offs[k]+1});}
      else{if(!cur)curStart=offs[k];cur+=c;curEnd=offs[k]+1;}
    }
    flush();
    var out=[];
    words.forEach(function(wd){
      if(wd.w.length>100){out.push({id:vocab["[UNK]"],text:"[UNK]",start:wd.start,end:wd.end});return;}
      var start=0,subs=[],failed=false;
      while(start<wd.w.length){
        var end=wd.w.length,hit=null,hitEnd=0;
        while(end>start){
          var sub=(start>0?"##":"")+wd.w.slice(start,end);
          if(vocab[sub]!==undefined){hit={id:vocab[sub],text:sub,start:wd.start+start,end:wd.start+end};hitEnd=end;break;}
          end--;
        }
        if(!hit){failed=true;break;}
        subs.push(hit);start=hitEnd;
      }
      if(failed)out.push({id:vocab["[UNK]"],text:"[UNK]",start:wd.start,end:wd.end});
      else subs.forEach(function(s){out.push(s);});
    });
    return out;
  }
  return {vocab:vocab,tokenize:tokenize};
}
function aiEncode(tok,textA,textB,maxLen){
  var a=tok.tokenize(textA),b=textB?tok.tokenize(textB):null;
  var ids=[tok.vocab["[CLS]"]],types=[0],toks=[{text:"[CLS]",start:0,end:0}];
  a.forEach(function(t){ids.push(t.id);types.push(0);toks.push(t);});
  ids.push(tok.vocab["[SEP]"]);types.push(0);toks.push({text:"[SEP]",start:0,end:0});
  if(b){b.forEach(function(t){ids.push(t.id);types.push(1);toks.push(t);});ids.push(tok.vocab["[SEP]"]);types.push(1);toks.push({text:"[SEP]",start:0,end:0});}
  if(ids.length>maxLen){ids=ids.slice(0,maxLen);types=types.slice(0,maxLen);toks=toks.slice(0,maxLen);}
  return {ids:ids,types:types,mask:ids.map(function(){return 1;}),toks:toks};
}
function aiFeeds(ort,session,enc){
  var feeds={},names=session.inputNames;
  function t(data){return new ort.Tensor("int64",BigInt64Array.from(data.map(function(x){return BigInt(x);})),[1,data.length]);}
  if(names.indexOf("input_ids")>=0)feeds.input_ids=t(enc.ids);
  if(names.indexOf("attention_mask")>=0)feeds.attention_mask=t(enc.mask);
  if(names.indexOf("token_type_ids")>=0)feeds.token_type_ids=t(enc.types);
  return feeds;
}
function aiBert(repo,where,lower){
  if(AI_MODELS[repo])return AI_MODELS[repo];
  var base="https://huggingface.co/"+repo+"/resolve/main/";
  AI_MODELS[repo]=aiOrt().then(function(ort){
    aiSetMsg(where,"Downloading the model (one-time)…");
    return Promise.all([
      aiFetch(base+"vocab.txt",where,"tokenizer vocabulary").then(function(b){return new TextDecoder().decode(b);}),
      aiFetch(base+"config.json",where,"model config").then(function(b){return JSON.parse(new TextDecoder().decode(b));}).catch(function(){return {};})
    ]).then(function(parts){
      return aiFetch(base+"onnx/model_quantized.onnx",where,repo.split("/").pop()+" model").then(function(buf){
        aiSetMsg(where,"Loading the model into your browser…");
        return ort.InferenceSession.create(buf).then(function(session){
          return {ort:ort,session:session,tok:aiWordPiece(parts[0],lower),config:parts[1]};
        });
      });
    });
  }).catch(function(e){delete AI_MODELS[repo];throw e;});
  return AI_MODELS[repo];
}
function aiYolosModel(where){
  var repo="Xenova/yolos-tiny";
  if(AI_MODELS[repo])return AI_MODELS[repo];
  var base="https://huggingface.co/"+repo+"/resolve/main/";
  AI_MODELS[repo]=aiOrt().then(function(ort){
    aiSetMsg(where,"Downloading YOLOS-tiny (one-time)…");
    return Promise.all([
      aiFetch(base+"config.json",where,"model config").then(function(b){return JSON.parse(new TextDecoder().decode(b));}).catch(function(){return {};})
    , aiFetch(base+"preprocessor_config.json",where,"image config").then(function(b){return JSON.parse(new TextDecoder().decode(b));}).catch(function(){return {};})
    ]).then(function(parts){
      return aiFetch(base+"onnx/model_quantized.onnx",where,"YOLOS-tiny model").then(function(buf){
        return ort.InferenceSession.create(buf).then(function(session){
          return {ort:ort,session:session,config:parts[0],pre:parts[1]};
        });
      });
    });
  }).catch(function(e){delete AI_MODELS[repo];throw e;});
  return AI_MODELS[repo];
}
function runAiImage(f){
  var url=URL.createObjectURL(f);
  aiYolosModel("fileMsg").then(function(m){
    return new Promise(function(res,rej){
      var im=new Image();
      im.onload=function(){res(im);};
      im.onerror=function(){rej(new Error("That file could not be read as an image."));};
      im.src=url;
    }).then(function(im){
      var size=(m.pre&&m.pre.size)||{};
      var mean=(m.pre&&m.pre.image_mean)||[0.485,0.456,0.406],std=(m.pre&&m.pre.image_std)||[0.229,0.224,0.225];
      var tw,th;
      if(size.height&&size.width){tw=size.width;th=size.height;}
      else{var se=size.shortest_edge||512,sc=se/Math.min(im.width,im.height);if(size.longest_edge&&Math.max(im.width,im.height)*sc>size.longest_edge)sc=size.longest_edge/Math.max(im.width,im.height);tw=Math.max(1,Math.round(im.width*sc));th=Math.max(1,Math.round(im.height*sc));}
      var cv=document.createElement("canvas");cv.width=tw;cv.height=th;
      var cx0=cv.getContext("2d");cx0.drawImage(im,0,0,tw,th);
      var px=cx0.getImageData(0,0,tw,th).data;
      var input=new Float32Array(3*tw*th);
      for(var i=0;i<tw*th;i++){
        input[i]=(px[i*4]/255-mean[0])/std[0];
        input[tw*th+i]=(px[i*4+1]/255-mean[1])/std[1];
        input[2*tw*th+i]=(px[i*4+2]/255-mean[2])/std[2];
      }
      var feeds={};feeds[m.session.inputNames[0]]=new m.ort.Tensor("float32",input,[1,3,th,tw]);
      aiSetMsg("fileMsg","Detecting objects on your device…");
      return m.session.run(feeds).then(function(out){
        var logits=out.logits||out[m.session.outputNames[0]];
        var boxes=out.pred_boxes||out[m.session.outputNames[1]];
        var L=logits.dims,ld=logits.data,NQ=L[1],NC=L[2],bd=boxes.data;
        var id2=(m.config&&m.config.id2label)||{};
        var labelCount=Object.keys(id2).length||(NC-1);
        var dets=[];
        for(var q=0;q<NQ;q++){
          var bv=-Infinity,s=0,exps=[];
          for(var cix=0;cix<NC;cix++){var v=ld[q*NC+cix];if(v>bv)bv=v;}
          for(var c2=0;c2<NC;c2++){var e2=Math.exp(ld[q*NC+c2]-bv);exps.push(e2);s+=e2;}
          var bp=-1,bi=-1;
          for(var c4=0;c4<NC;c4++){var p4=exps[c4]/s;if(c4<labelCount&&p4>bp){bp=p4;bi=c4;}}
          if(bi>=0&&bp>=0.5){
            var cxp=bd[q*4],cyp=bd[q*4+1],bw=bd[q*4+2],bh=bd[q*4+3];
            dets.push({label:id2[String(bi)]||("class "+bi),score:bp,
              xmin:Math.max(0,(cxp-bw/2)*im.width),ymin:Math.max(0,(cyp-bh/2)*im.height),
              xmax:Math.min(im.width,(cxp+bw/2)*im.width),ymax:Math.min(im.height,(cyp+bh/2)*im.height)});
          }
        }
        dets.sort(function(a,b){return b.score-a.score;});
        var cv2=document.createElement("canvas");cv2.width=im.width;cv2.height=im.height;
        var cx=cv2.getContext("2d");cx.drawImage(im,0,0);
        var fs2=Math.max(13,Math.round(im.width/42));
        cx.lineWidth=Math.max(2,Math.round(im.width/320));cx.font="600 "+fs2+"px Inter, sans-serif";
        var lines=[];
        dets.forEach(function(o,i){
          var hue=(i*67)%360,col="hsl("+hue+",75%,42%)";
          cx.strokeStyle=col;cx.strokeRect(o.xmin,o.ymin,o.xmax-o.xmin,o.ymax-o.ymin);
          var label=o.label+" "+Math.round(o.score*100)+"%";
          var twd=cx.measureText(label).width;
          cx.fillStyle=col;cx.fillRect(o.xmin,Math.max(0,o.ymin-fs2-7),twd+9,fs2+6);
          cx.fillStyle="#ffffff";cx.fillText(label,o.xmin+4,Math.max(fs2,o.ymin-5));
          lines.push("  "+label+" — box ["+Math.round(o.xmin)+", "+Math.round(o.ymin)+"] to ["+Math.round(o.xmax)+", "+Math.round(o.ymax)+"]");
        });
        cv2.style.maxWidth="100%";cv2.style.border="1px solid var(--line)";cv2.style.borderRadius="10px";
        var res=$("fileResult");
        res.innerHTML='<pre class="mono" style="white-space:pre-wrap;font-size:.88rem;background:var(--code-bg);border-radius:10px;padding:14px">'+esc(dets.length?dets.length+" object(s) found:\n"+lines.join("\n"):"No objects detected above 50% confidence — try a clearer photo.")+'</pre>';
        res.appendChild(cv2);
        fileMsg("Done — detection ran on your device (YOLOS-tiny, Apache-2.0, via ONNX Runtime Web). Nothing was uploaded.",true);
        URL.revokeObjectURL(url);
      });
    });
  }).catch(function(e){fileMsg(e.message||String(e),false);});
}
var AI_BYTE_MAPS=null;
function aiByteMaps(){
  if(AI_BYTE_MAPS)return AI_BYTE_MAPS;
  var bs=[],cs=[],i,n=0;
  for(i=33;i<=126;i++){bs.push(i);cs.push(i);}
  for(i=161;i<=172;i++){bs.push(i);cs.push(i);}
  for(i=174;i<=255;i++){bs.push(i);cs.push(i);}
  var inSet={}; bs.forEach(function(b){inSet[b]=1;});
  for(i=0;i<256;i++){if(!inSet[i]){bs.push(i);cs.push(256+n);n++;}}
  var b2c={},c2b={};
  bs.forEach(function(b,ix){var ch=String.fromCodePoint(cs[ix]);b2c[b]=ch;c2b[ch]=b;});
  AI_BYTE_MAPS={b2c:b2c,c2b:c2b};
  return AI_BYTE_MAPS;
}
function aiBytesToStr(bytes){var m=aiByteMaps(),s="";for(var i=0;i<bytes.length;i++)s+=m.b2c[bytes[i]];return s;}
function aiStrToBytes(str){
  var m=aiByteMaps(),arr=[];
  for(var i=0;i<str.length;i++){var b=m.c2b[str[i]];if(b===undefined){var cp=str.codePointAt(i);if(cp>0xFFFF)i++;var enc=unescape(encodeURIComponent(String.fromCodePoint(cp)));for(var j=0;j<enc.length;j++)arr.push(enc.charCodeAt(j));}else arr.push(b);}
  return arr;
}
function aiUtf8Encode(str){var enc=unescape(encodeURIComponent(str)),a=new Uint8Array(enc.length);for(var i=0;i<enc.length;i++)a[i]=enc.charCodeAt(i);return a;}
function aiUtf8Decode(bytes){var s="";for(var i=0;i<bytes.length;i++)s+=String.fromCharCode(bytes[i]);try{return decodeURIComponent(escape(s));}catch(e){return s;}}
function aiBpe(tj){
  var model=tj.model||{};
  var vocab=model.vocab||{};
  var idToTok={}; Object.keys(vocab).forEach(function(k){idToTok[vocab[k]]=k;});
  var added={}; (tj.added_tokens||[]).forEach(function(t){added[t.content]=t.id;idToTok[t.id]=t.content;});
  var specialIds={}; (tj.added_tokens||[]).forEach(function(t){if(t.special)specialIds[t.id]=1;});
  var ranks={};
  (model.merges||[]).forEach(function(mg,ix){
    var a,b;
    if(Array.isArray(mg)){a=mg[0];b=mg[1];}
    else{var sp=mg.indexOf(" ");a=mg.slice(0,sp);b=mg.slice(sp+1);}
    ranks[a+"\u0001"+b]=ix;
  });
  var suffix=model.end_of_word_suffix||"";
  var unkId=(model.unk_token&&added[model.unk_token]!==undefined)?added[model.unk_token]:(model.unk_token? vocab[model.unk_token]:undefined);
  /* normaliser: support Lowercase + whitespace collapse (CLIP) and NFC */
  var lower=false;
  function scanNorm(n){
    if(!n)return;
    if(n.type==="Lowercase")lower=true;
    if(n.type==="Sequence")(n.normalizers||[]).forEach(scanNorm);
  }
  scanNorm(tj.normalizer);
  /* pre-tokeniser pattern */
  var pattern=null;
  function scanPre(n){
    if(!n||pattern)return;
    if(n.type==="Split"&&n.pattern&&n.pattern.Regex)pattern=n.pattern.Regex;
    if(n.type==="Sequence")(n.pretokenizers||[]).forEach(scanPre);
  }
  scanPre(tj.pre_tokenizer);
  var regex;
  if(pattern){
    var ci=pattern.indexOf("(?i:")>=0;
    var p2=pattern.replace(/\(\?i:/g,"(?:");
    try{regex=new RegExp(p2,"gu"+(ci?"i":""));}
    catch(e){regex=null;}
  }
  if(!regex)regex=/'s|'t|'re|'ve|'m|'ll|'d| ?\p{L}+| ?\p{N}+| ?[^\s\p{L}\p{N}]+|\s+(?!\S)|\s+/gu;
  var specialNames=Object.keys(added).filter(function(s){return s.length>1;}).sort(function(a,b){return b.length-a.length;});
  function bpeWord(word){
    var bytes=aiUtf8Encode(word);
    var syms=[]; for(var i=0;i<bytes.length;i++)syms.push(aiByteMaps().b2c[bytes[i]]);
    if(suffix&&syms.length)syms[syms.length-1]+=suffix;
    if(!syms.length)return [];
    while(syms.length>1){
      var bestRank=Infinity,bestIx=-1;
      for(var j=0;j<syms.length-1;j++){
        var r=ranks[syms[j]+"\u0001"+syms[j+1]];
        if(r!==undefined&&r<bestRank){bestRank=r;bestIx=j;}
      }
      if(bestIx<0)break;
      var merged=syms[bestIx]+syms[bestIx+1];
      var out=[],k=0;
      while(k<syms.length){
        if(k<syms.length-1&&syms[k]===syms[bestIx]&&syms[k+1]===syms[bestIx+1]&&ranks[syms[k]+"\u0001"+syms[k+1]]===bestRank){out.push(merged);k+=2;}
        else{out.push(syms[k]);k++;}
      }
      syms=out;
    }
    return syms.map(function(s){
      if(vocab[s]!==undefined)return vocab[s];
      if(unkId!==undefined)return unkId;
      return -1;
    }).filter(function(x){return x>=0;});
  }
  function encodePlain(text){
    var ids=[];
    var pieces=text.match(regex)||[];
    pieces.forEach(function(p){bpeWord(p).forEach(function(id){ids.push(id);});});
    return ids;
  }
  function encode(text){
    var t=String(text);
    try{t=t.normalize("NFC");}catch(e){}
    if(lower)t=t.toLowerCase().replace(/\s+/g," ");
    if(!specialNames.length)return encodePlain(t);
    var ids=[],rest=t;
    while(rest.length){
      var hitIx=-1,hitTok=null;
      specialNames.forEach(function(sn){
        var ix=rest.indexOf(sn);
        if(ix>=0&&(hitIx<0||ix<hitIx||(ix===hitIx&&sn.length>hitTok.length))){hitIx=ix;hitTok=sn;}
      });
      if(hitIx<0){encodePlain(rest).forEach(function(id){ids.push(id);});break;}
      if(hitIx>0)encodePlain(rest.slice(0,hitIx)).forEach(function(id){ids.push(id);});
      ids.push(added[hitTok]);
      rest=rest.slice(hitIx+hitTok.length);
    }
    return ids;
  }
  function decode(ids,skipSpecial){
    var toks=[];
    ids.forEach(function(id){
      if(skipSpecial&&specialIds[id])return;
      var t=idToTok[id]; if(t!==undefined)toks.push(t);
    });
    var bytes=[];
    toks.forEach(function(t){
      if(added[t]!==undefined&&specialIds[added[t]]){var enc=aiUtf8Encode(t);for(var i=0;i<enc.length;i++)bytes.push(enc[i]);return;}
      var bs=aiStrToBytes(t);for(var i=0;i<bs.length;i++)bytes.push(bs[i]);
    });
    var s=aiUtf8Decode(bytes);
    if(suffix)s=s.split(suffix).join(" ").replace(/\s+$/,"");
    return s;
  }
  return {encode:encode,decode:decode,vocab:vocab,idToTok:idToTok,added:added};
}
function aiUnigram(tj){
  var model=tj.model||{};
  var vocabList=model.vocab||[];
  var vocab={},idToTok={},scores=[],maxLen=0,minScore=Infinity;
  vocabList.forEach(function(pair,ix){
    vocab[pair[0]]={id:ix,score:pair[1]};idToTok[ix]=pair[0];scores[ix]=pair[1];
    if(pair[0].length>maxLen)maxLen=pair[0].length;
    if(pair[1]<minScore)minScore=pair[1];
  });
  var unkId=vocab["<unk>"]?vocab["<unk>"].id:1;
  var unkPenalty=minScore-10;
  function encodeWord(w){
    var n=w.length;
    var best=new Float64Array(n+1).fill(-Infinity),prev=new Int32Array(n+1).fill(-1),prevTok=new Array(n+1).fill(null);
    best[0]=0;
    for(var i=0;i<n;i++){
      if(best[i]===-Infinity)continue;
      var maxJ=Math.min(n,i+maxLen);
      var hit=false;
      for(var j=i+1;j<=maxJ;j++){
        var piece=w.slice(i,j);
        var e=vocab[piece];
        if(e){hit=true;var cand=best[i]+e.score;if(cand>best[j]){best[j]=cand;prev[j]=i;prevTok[j]={id:e.id,unk:false};}}
      }
      if(!hit||true){
        var cand2=best[i]+unkPenalty;
        if(cand2>best[i+1]&&!(vocab[w[i]])){if(cand2>best[i+1]){best[i+1]=cand2;prev[i+1]=i;prevTok[i+1]={id:unkId,unk:true};}}
      }
    }
    var ids=[],pos=n;
    while(pos>0){
      var pt=prevTok[pos];
      if(!pt){ids.unshift(unkId);pos--;}
      else{ids.unshift(pt.id);pos=prev[pos];}
    }
    return ids;
  }
  function encode(text){
    var ids=[];
    String(text).split(/\s+/).forEach(function(word){
      if(!word)return;
      encodeWord("\u2581"+word).forEach(function(id){ids.push(id);});
    });
    ids.push(0); /* post-processor appends </s> */
    return ids;
  }
  function decode(ids,skipSpecial){
    var parts=[];
    ids.forEach(function(id){
      if(id===0||id===65000)return;
      var t=idToTok[id]; if(t!==undefined)parts.push(t);
    });
    return parts.join("").replace(/\u2581/g," ").replace(/^\s+/,"");
  }
  return {encode:encode,decode:decode,vocab:vocab,idToTok:idToTok};
}
function aiFftRadix2(re,im,invert){
  var n=re.length,i,j,k;
  for(i=1,j=0;i<n;i++){
    var bit=n>>1;
    for(;j&bit;bit>>=1)j^=bit;
    j^=bit;
    if(i<j){var tr=re[i];re[i]=re[j];re[j]=tr;var ti=im[i];im[i]=im[j];im[j]=ti;}
  }
  for(var len=2;len<=n;len<<=1){
    var ang=(invert?2:-2)*Math.PI/len;
    var wr=Math.cos(ang),wi=Math.sin(ang);
    for(i=0;i<n;i+=len){
      var cwr=1,cwi=0;
      for(k=0;k<len/2;k++){
        var ur=re[i+k],ui=im[i+k];
        var vr=re[i+k+len/2]*cwr-im[i+k+len/2]*cwi;
        var vi=re[i+k+len/2]*cwi+im[i+k+len/2]*cwr;
        re[i+k]=ur+vr;im[i+k]=ui+vi;
        re[i+k+len/2]=ur-vr;im[i+k+len/2]=ui-vi;
        var nwr=cwr*wr-cwi*wi;cwi=cwr*wi+cwi*wr;cwr=nwr;
      }
    }
  }
  if(invert){for(i=0;i<n;i++){re[i]/=n;im[i]/=n;}}
}
var AI_BLUESTEIN={};
function aiDft(re,im){
  var n=re.length;
  if(n&&(n&(n-1))===0){aiFftRadix2(re,im,false);return;}
  var kern=AI_BLUESTEIN[n];
  if(!kern){
    var m=1;while(m<2*n-1)m<<=1;
    var chirpR=new Float64Array(n),chirpI=new Float64Array(n);
    for(var i=0;i<n;i++){var a=-Math.PI*(i*i)/n;chirpR[i]=Math.cos(a);chirpI[i]=Math.sin(a);}
    var faR=new Float64Array(m),faI=new Float64Array(m);
    faR[0]=1;
    for(i=1;i<n;i++){faR[i]=chirpR[i];faI[i]=-chirpI[i];faR[m-i]=chirpR[i];faI[m-i]=-chirpI[i];}
    aiFftRadix2(faR,faI,false);
    kern={m:m,chirpR:chirpR,chirpI:chirpI,faR:faR,faI:faI};
    AI_BLUESTEIN[n]=kern;
  }
  var m2=kern.m;
  var gR=new Float64Array(m2),gI=new Float64Array(m2);
  for(i=0;i<n;i++){gR[i]=re[i]*kern.chirpR[i]-im[i]*kern.chirpI[i];gI[i]=re[i]*kern.chirpI[i]+im[i]*kern.chirpR[i];}
  aiFftRadix2(gR,gI,false);
  for(i=0;i<m2;i++){var hr=gR[i]*kern.faR[i]-gI[i]*kern.faI[i];var hi=gR[i]*kern.faI[i]+gI[i]*kern.faR[i];gR[i]=hr;gI[i]=hi;}
  aiFftRadix2(gR,gI,true);
  for(i=0;i<n;i++){var xr=gR[i]*kern.chirpR[i]-gI[i]*kern.chirpI[i];var xi=gR[i]*kern.chirpI[i]+gI[i]*kern.chirpR[i];re[i]=xr;im[i]=xi;}
}
function aiPowerSpectrum(frame,n){
  var re=new Float64Array(n),im=new Float64Array(n);
  for(var i=0;i<frame.length&&i<n;i++)re[i]=frame[i];
  aiDft(re,im);
  var out=new Float32Array(n/2+1);
  for(var k=0;k<=n/2;k++)out[k]=re[k]*re[k]+im[k]*im[k];
  return out;
}
function aiHzToMel(f,scale){
  if(scale==="kaldi")return 1127*Math.log(1+f/700);
  if(scale==="slaney")return f<1000?f*3/200:15+Math.log(f/1000)/(Math.log(6.4)/27);
  return 2595*Math.log10(1+f/700);
}
function aiMelToHz(m,scale){
  if(scale==="kaldi")return 700*(Math.exp(m/1127)-1);
  if(scale==="slaney")return m<15?m*200/3:1000*Math.exp((Math.log(6.4)/27)*(m-15));
  return 700*(Math.pow(10,m/2595)-1);
}
function aiMelBank(nbins,nmel,fmin,fmax,sr,scale,norm,triMel){
  var melMin=aiHzToMel(fmin,scale),melMax=aiHzToMel(fmax,scale);
  var melFreqs=[],filterFreqs=[],i,j;
  for(i=0;i<nmel+2;i++)melFreqs.push(melMin+(melMax-melMin)*i/(nmel+1));
  for(i=0;i<nmel+2;i++)filterFreqs.push(aiMelToHz(melFreqs[i],scale));
  var fftFreqs=[];
  if(triMel){
    var bw=sr/((nbins-1)*2);
    for(i=0;i<nbins;i++)fftFreqs.push(aiHzToMel(i*bw,scale));
    filterFreqs=melFreqs;
  }else{
    for(i=0;i<nbins;i++)fftFreqs.push(i*(sr/2)/(nbins-1));
  }
  var diff=[];for(i=0;i<filterFreqs.length-1;i++)diff.push(filterFreqs[i+1]-filterFreqs[i]);
  var bank=[];
  for(var f=0;f<nmel;f++){
    var row=new Float32Array(nbins);
    for(j=0;j<nbins;j++){
      var slope=filterFreqs[f]-fftFreqs[j];
      var slopeUp=filterFreqs[f+2]-fftFreqs[j];
      var down=-slope/diff[f],up=slopeUp/diff[f+1];
      row[j]=Math.max(0,Math.min(down,up));
    }
    if(norm==="slaney"){
      var enorm=2/(filterFreqs[f+2]-filterFreqs[f]);
      for(j=0;j<nbins;j++)row[j]*=enorm;
    }
    bank.push(row);
  }
  return bank;
}
function aiPadReflect(a,left,right){
  var out=new Float32Array(a.length+left+right),w=a.length-1,i;
  for(i=0;i<a.length;i++)out[left+i]=a[i];
  for(i=0;i<left;i++)out[i]=a[Math.min(left-i,w)];
  for(i=0;i<right;i++)out[left+a.length+i]=a[Math.max(w-1-i,0)];
  return out;
}
function aiHann(n,periodic){
  var w=new Float64Array(n);
  for(var i=0;i<n;i++)w[i]=0.5-0.5*Math.cos(2*Math.PI*i/(periodic?n:n-1));
  return w;
}
function aiWhisperMel(wave){
  var N=480000,padded=new Float32Array(N);
  padded.set(wave.subarray(0,Math.min(wave.length,N)));
  var refl=aiPadReflect(padded,200,200);
  var win=aiHann(400,true);
  var bank=aiMelBank(201,80,0,8000,16000,"slaney","slaney",false);
  var frames=3000,out=new Float32Array(80*frames);
  var frame=new Float64Array(400);
  var gmax=-Infinity;
  for(var f=0;f<frames;f++){
    var off=f*160;
    for(var j=0;j<400;j++)frame[j]=refl[off+j]*win[j];
    var spec=aiPowerSpectrum(frame,400);
    for(var mel=0;mel<80;mel++){
      var row=bank[mel],s=0;
      for(var b=0;b<201;b++)s+=row[b]*spec[b];
      var v=Math.log10(Math.max(s,1e-10));
      out[mel*frames+f]=v; if(v>gmax)gmax=v;
    }
  }
  var thr=gmax-8;
  for(var i=0;i<out.length;i++)out[i]=(Math.max(out[i],thr)+4)/4;
  return out;
}
function aiAstFbank(wave,mean,std){
  var bank=aiMelBank(257,128,20,8000,16000,"kaldi",null,true);
  var win=aiHann(400,false);
  var frames=1024,out=new Float32Array(frames*128);
  var floorLog=Math.log(1.192092955078125e-7);
  var nAvail=Math.max(0,Math.min(frames,1+Math.floor((wave.length-400)/160)));
  if(wave.length>0&&nAvail===0)nAvail=1;
  var frame=new Float64Array(512);
  for(var f=0;f<frames;f++){
    var base=f*128,mel;
    if(f>=nAvail){for(mel=0;mel<128;mel++)out[base+mel]=(floorLog-mean)/(std*2);continue;}
    var off=f*160,size=Math.min(wave.length-off,400);
    if(size<0)size=0;
    frame.fill(0);
    var j,sum=0;
    for(j=0;j<size;j++){frame[j]=wave[off+j];sum+=frame[j];}
    var dc=size>0?sum/size:0;
    for(j=0;j<size;j++)frame[j]-=dc;
    for(j=size-1;j>=1;j--)frame[j]-=0.97*frame[j-1];
    if(size>0)frame[0]*=(1-0.97);
    for(j=0;j<400;j++)frame[j]*=win[j];
    var spec=aiPowerSpectrum(frame,512);
    for(mel=0;mel<128;mel++){
      var row=bank[mel],s=0;
      for(var b=0;b<257;b++)s+=row[b]*spec[b];
      out[base+mel]=(Math.log(Math.max(s,1.192092955078125e-7))-mean)/(std*2);
    }
  }
  return out;
}
function aiAudio16k(file){
  return file.arrayBuffer().then(function(buf){
    var AC=window.AudioContext||window.webkitAudioContext;
    var ctx=new AC();
    return ctx.decodeAudioData(buf).then(function(decoded){
      var off=new OfflineAudioContext(1,Math.max(1,Math.ceil(decoded.duration*16000)),16000);
      var src=off.createBufferSource();src.buffer=decoded;src.connect(off.destination);src.start();
      return off.startRendering().then(function(rendered){
        if(ctx.close)ctx.close();
        return rendered.getChannelData(0);
      });
    });
  });
}
var AI_IMGMODELS={};
function aiImgModel(key,url,where,label){
  if(AI_IMGMODELS[key])return AI_IMGMODELS[key];
  AI_IMGMODELS[key]=aiOrt().then(function(ort){
    return aiFetch(url,where,label).then(function(buf){
      aiSetMsg(where,"Loading the model into your browser…");
      return ort.InferenceSession.create(buf).then(function(session){return {ort:ort,session:session};});
    });
  }).catch(function(e){delete AI_IMGMODELS[key];throw e;});
  return AI_IMGMODELS[key];
}
function aiLoadImageFile(file){
  return new Promise(function(res,rej){
    var url=URL.createObjectURL(file),im=new Image();
    im.onload=function(){res({im:im,url:url});};
    im.onerror=function(){URL.revokeObjectURL(url);rej(new Error("That file could not be read as an image."));};
    im.src=url;
  });
}
function aiCanvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c;}
function aiShowResult(html,canvas,label){
  var res=$("fileResult");
  res.innerHTML=html||"";
  if(canvas){
    canvas.style.maxWidth="100%";canvas.style.border="1px solid var(--line)";canvas.style.borderRadius="10px";
    res.appendChild(canvas);
    canvas.toBlob(function(blob){
      if(!blob)return;
      var a=document.createElement("a");
      a.href=URL.createObjectURL(blob);a.download=label||"ai-result.png";a.textContent="Download result image";
      a.className="act";a.style.cssText="text-decoration:none;display:inline-block;margin-top:10px";
      res.appendChild(document.createElement("br"));res.appendChild(a);
    },"image/png");
  }
}
function aiPre(html){return '<pre class="mono" style="white-space:pre-wrap;font-size:.88rem;background:var(--code-bg);border-radius:10px;padding:14px">'+html+'</pre>';}
var AI_S2S={};
function aiSeq2Seq(repo,where){
  if(AI_S2S[repo])return AI_S2S[repo];
  var base="https://huggingface.co/"+repo+"/resolve/main/";
  AI_S2S[repo]=aiOrt().then(function(ort){
    aiSetMsg(where,"Downloading tokenizer + configs (one-time)…");
    return Promise.all([
      aiFetch(base+"tokenizer.json",where,"tokenizer").then(function(b){return JSON.parse(new TextDecoder().decode(b));}),
      aiFetch(base+"config.json",where,"model config").then(function(b){return JSON.parse(new TextDecoder().decode(b));}).catch(function(){return {};}),
      aiFetch(base+"generation_config.json",where,"generation config").then(function(b){return JSON.parse(new TextDecoder().decode(b));}).catch(function(){return {};})
    ]).then(function(parts){
      var tj=parts[0];
      var tok=(tj.model&&tj.model.type==="Unigram")?aiUnigram(tj):aiBpe(tj);
      return aiFetch(base+"onnx/encoder_model_quantized.onnx",where,repo.split("/").pop()+" encoder").then(function(ebuf){
        return aiFetch(base+"onnx/decoder_model_quantized.onnx",where,repo.split("/").pop()+" decoder").then(function(dbuf){
          aiSetMsg(where,"Loading the models into your browser…");
          return ort.InferenceSession.create(ebuf).then(function(encS){
            return ort.InferenceSession.create(dbuf).then(function(decS){
              return {ort:ort,encS:encS,decS:decS,tok:tok,cfg:parts[1],gen:parts[2]};
            });
          });
        });
      });
    });
  }).catch(function(e){delete AI_S2S[repo];throw e;});
  return AI_S2S[repo];
}
function aiI64(ort,arr,dims){return new ort.Tensor("int64",BigInt64Array.from(arr.map(function(x){return BigInt(x);})),dims);}
function aiS2SEncode(m,srcIds){
  var feeds={},names=m.encS.inputNames;
  if(names.indexOf("input_ids")>=0)feeds.input_ids=aiI64(m.ort,srcIds,[1,srcIds.length]);
  if(names.indexOf("attention_mask")>=0)feeds.attention_mask=aiI64(m.ort,srcIds.map(function(){return 1;}),[1,srcIds.length]);
  return m.encS.run(feeds).then(function(out){
    return {hidden:out[m.encS.outputNames[0]],mask:feeds.attention_mask||null,srcLen:srcIds.length};
  });
}
function aiS2SDecode(m,enc,opts){
  /* opts: startId, eosIds[], maxNew, forcedFirst (id|null), suppress {id:1}, minNew */
  var seq=[opts.startId],generated=[];
  var names=m.decS.inputNames;
  function step(){
    if(generated.length>=(opts.maxNew||100))return Promise.resolve(generated);
    var feeds={};
    if(names.indexOf("input_ids")>=0)feeds.input_ids=aiI64(m.ort,seq,[1,seq.length]);
    if(names.indexOf("encoder_hidden_states")>=0)feeds.encoder_hidden_states=enc.hidden;
    if(names.indexOf("encoder_attention_mask")>=0&&enc.mask)feeds.encoder_attention_mask=enc.mask;
    if(names.indexOf("attention_mask")>=0)feeds.attention_mask=aiI64(m.ort,seq.map(function(){return 1;}),[1,seq.length]);
    return m.decS.run(feeds).then(function(out){
      var t=out.logits||out[m.decS.outputNames[0]];
      var V=t.dims[2],data=t.data,base=(seq.length-1)*V;
      var nxt;
      if(generated.length===0&&opts.forcedFirst!==null&&opts.forcedFirst!==undefined)nxt=opts.forcedFirst;
      else{
        var best=-Infinity,bi=-1;
        for(var i=0;i<V;i++){
          if(opts.suppress&&opts.suppress[i])continue;
          if(generated.length<(opts.minNew||0)&&opts.eosIds.indexOf(i)>=0)continue;
          var v=data[base+i];
          if(v>best){best=v;bi=i;}
        }
        nxt=bi;
      }
      if(nxt<0)return generated;
      if(opts.eosIds.indexOf(nxt)>=0)return generated;
      generated.push(nxt);seq.push(nxt);
      return step();
    });
  }
  return step();
}
var AI_LLM={};
function aiLLM(repo,where){
  if(AI_LLM[repo])return AI_LLM[repo];
  var base="https://huggingface.co/"+repo+"/resolve/main/";
  AI_LLM[repo]=aiOrt().then(function(ort){
    aiSetMsg(where,"Downloading tokenizer + config (one-time)…");
    return Promise.all([
      aiFetch(base+"tokenizer.json",where,"tokenizer").then(function(b){return JSON.parse(new TextDecoder().decode(b));}),
      aiFetch(base+"config.json",where,"model config").then(function(b){return JSON.parse(new TextDecoder().decode(b));})
    ]).then(function(parts){
      return aiFetch(base+"onnx/model_quantized.onnx",where,repo.split("/").pop()+" model").then(function(buf){
        aiSetMsg(where,"Loading the model into your browser…");
        return ort.InferenceSession.create(buf).then(function(session){
          return {ort:ort,session:session,tok:aiBpe(parts[0]),cfg:parts[1]};
        });
      });
    });
  }).catch(function(e){delete AI_LLM[repo];throw e;});
  return AI_LLM[repo];
}
function aiLLMGenerate(m,promptIds,opts){
  var sess=m.session,cfg=m.cfg,names=sess.inputNames;
  var layers=cfg.num_hidden_layers||24;
  var kvHeads=cfg.num_key_value_heads||cfg.num_attention_heads||2;
  var headDim=(cfg.hidden_size&&cfg.num_attention_heads)?Math.round(cfg.hidden_size/cfg.num_attention_heads):64;
  var past={},pastNames=[];
  names.forEach(function(nm){if(nm.indexOf("past_key_values")===0)pastNames.push(nm);});
  pastNames.forEach(function(nm){past[nm]=new m.ort.Tensor("float32",new Float32Array(0),[1,kvHeads,0,headDim]);});
  var seqLen=0,generated=[],cur=promptIds.slice();
  var eosIds=opts.eosIds||[151645,151643];
  function sample(logits,base,V){
    var temp=opts.temperature||0;
    if(temp<=0){
      var best=-Infinity,bi=-1;
      for(var i=0;i<V;i++){var v=logits[base+i];if(v>best){best=v;bi=i;}}
      return bi;
    }
    var mx=-Infinity,i2;
    for(i2=0;i2<V;i2++)if(logits[base+i2]>mx)mx=logits[base+i2];
    var probs=[],sum=0;
    for(i2=0;i2<V;i2++){var p=Math.exp((logits[base+i2]-mx)/temp);probs.push([i2,p]);sum+=p;}
    probs.sort(function(a,b){return b[1]-a[1];});
    var topP=opts.topP||0.9,cum=0,cut=probs.length;
    for(i2=0;i2<probs.length;i2++){cum+=probs[i2][1]/sum;if(cum>=topP){cut=i2+1;break;}}
    var r=Math.random()*cum*sum,acc=0;
    for(i2=0;i2<cut;i2++){acc+=probs[i2][1];if(r<=acc)return probs[i2][0];}
    return probs[0][0];
  }
  function step(){
    if(generated.length>=(opts.maxNew||200))return Promise.resolve(generated);
    var feeds={};
    feeds.input_ids=aiI64(m.ort,cur,[1,cur.length]);
    var totalLen=seqLen+cur.length;
    if(names.indexOf("attention_mask")>=0)feeds.attention_mask=aiI64(m.ort,new Array(totalLen).fill(1),[1,totalLen]);
    if(names.indexOf("position_ids")>=0){var pos=[];for(var p=0;p<cur.length;p++)pos.push(seqLen+p);feeds.position_ids=aiI64(m.ort,pos,[1,cur.length]);}
    pastNames.forEach(function(nm){feeds[nm]=past[nm];});
    return sess.run(feeds).then(function(out){
      var t=out.logits||out[sess.outputNames[0]];
      var V=t.dims[2],base=(cur.length-1)*V;
      var nxt=sample(t.data,base,V);
      seqLen=totalLen;
      var newPast={};
      sess.outputNames.forEach(function(nm){
        if(nm.indexOf("present.")===0)newPast["past_key_values."+nm.slice(8)]=out[nm];
        else if(nm.indexOf("past_key_values.")===0)newPast[nm]=out[nm];
      });
      if(Object.keys(newPast).length)past=newPast;
      if(eosIds.indexOf(nxt)>=0)return generated;
      generated.push(nxt);cur=[nxt];
      if(opts.onProgress&&generated.length%8===0)opts.onProgress(generated.length);
      return step();
    });
  }
  return step();
}
var AI_CHAT_HIST=[];
function aiIsMobileClass(){
  var ua=navigator.userAgent||"";
  if(/Android|iPhone|iPad|iPod/i.test(ua))return true;
  if(navigator.deviceMemory&&navigator.deviceMemory<4)return true;
  return false;
}
var AI_DESKTOP_GATE="This tool runs a large language model entirely on your device. On phones it would be very slow and risks the browser killing the tab, so it is desktop-first by design: open this page on a desktop or laptop browser to use it. Nothing is uploaded either way — the model downloads once (about 490–610 MB) and then runs locally.";
function runAiImageTool(f){
  var mode=activeTool.aiMode||"detect";
  if(mode==="detect"){runAiImage(f);return;}
  if(mode==="faceblur")return runAiFaceBlur(f);
  if(mode==="bgremove")return runAiSegment(f,"u2netp");
  if(mode==="personseg")return runAiSegment(f,"humanseg");
  if(mode==="upscale")return runAiUpscale(f);
  if(mode==="caption")return runAiCaption(f);
  if(mode==="clip")return runAiClip(f);
  fileMsg("Unknown AI mode.",false);
}
function runAiFaceBlur(f){
  aiSetMsg("fileMsg","Downloading the face detector (one-time, 1.3 MB)…");
  var modelP=aiImgModel("ultraface","https://media.githubusercontent.com/media/onnx/models/main/validated/vision/body_analysis/ultraface/models/version-RFB-320.onnx","fileMsg","UltraFace model");
  return Promise.all([modelP,aiLoadImageFile(f)]).then(function(parts){
    var m=parts[0],im=parts[1].im;
    var cv=aiCanvas(320,240),cx=cv.getContext("2d");
    cx.drawImage(im,0,0,320,240);
    var px=cx.getImageData(0,0,320,240).data;
    var input=new Float32Array(3*320*240);
    for(var i=0;i<320*240;i++){
      input[i]=(px[i*4]-127)/128;
      input[320*240+i]=(px[i*4+1]-127)/128;
      input[2*320*240+i]=(px[i*4+2]-127)/128;
    }
    var feeds={};feeds[m.session.inputNames[0]]=new m.ort.Tensor("float32",input,[1,3,240,320]);
    aiSetMsg("fileMsg","Detecting faces on your device…");
    return m.session.run(feeds).then(function(out){
      var scores=out.scores||out[m.session.outputNames[0]];
      var boxesT=out.boxes||out[m.session.outputNames[1]];
      var sd=scores.data,bd=boxesT.data,N=scores.dims[1];
      var cands=[];
      for(var q=0;q<N;q++){
        var p=sd[q*2+1];
        if(p>0.7)cands.push({x1:bd[q*4],y1:bd[q*4+1],x2:bd[q*4+2],y2:bd[q*4+3],p:p});
      }
      cands.sort(function(a,b){return b.p-a.p;});
      function iou(a,b){
        var x1=Math.max(a.x1,b.x1),y1=Math.max(a.y1,b.y1),x2=Math.min(a.x2,b.x2),y2=Math.min(a.y2,b.y2);
        var inter=Math.max(0,x2-x1)*Math.max(0,y2-y1);
        var areaA=(a.x2-a.x1)*(a.y2-a.y1),areaB=(b.x2-b.x1)*(b.y2-b.y1);
        return inter/(areaA+areaB-inter+1e-5);
      }
      var picked=[];
      cands.slice(0,200).forEach(function(c){
        var keep=true;
        for(var k=0;k<picked.length;k++)if(iou(c,picked[k])>0.5){keep=false;break;}
        if(keep)picked.push(c);
      });
      var out2=aiCanvas(im.width,im.height),ox=out2.getContext("2d");
      ox.drawImage(im,0,0);
      picked.forEach(function(b){
        var x=Math.max(0,(b.x1-0.03)*im.width),y=Math.max(0,(b.y1-0.03)*im.height);
        var w=Math.min(im.width-x,(b.x2-b.x1+0.06)*im.width),h=Math.min(im.height-y,(b.y2-b.y1+0.06)*im.height);
        if(w<4||h<4)return;
        var tiny=aiCanvas(Math.max(2,Math.round(w/14)),Math.max(2,Math.round(h/14)));
        var tc=tiny.getContext("2d");
        tc.drawImage(out2,x,y,w,h,0,0,tiny.width,tiny.height);
        ox.imageSmoothingEnabled=true;
        ox.drawImage(tiny,0,0,tiny.width,tiny.height,x,y,w,h);
      });
      aiShowResult(aiPre(esc(picked.length?picked.length+" face(s) found and blurred (UltraFace RFB-320, ONNX Model Zoo, MIT). Detection and blurring ran on your device — the photo was never uploaded.":"No faces found above the 70% confidence threshold — try a clearer, front-facing photo.")),picked.length?out2:null,"faces-blurred.png");
      fileMsg("Done — face detection ran on your device.",true);
      URL.revokeObjectURL(parts[1].url);
    });
  }).catch(function(e){fileMsg(e.message||String(e),false);});
}
function runAiSegment(f,which){
  var isHuman=which==="humanseg";
  var url=isHuman?"https://huggingface.co/jellybox/u2net-human-seg/resolve/main/u2net-human-seg_320.onnx":"https://huggingface.co/BritishWerewolf/U-2-Netp/resolve/main/onnx/model.onnx";
  var label=isHuman?"U²-Net human segmentation model (176 MB)":"U²-Net-lite model (4.6 MB)";
  aiSetMsg("fileMsg","Downloading the segmentation model (one-time)…");
  return Promise.all([aiImgModel(which,url,"fileMsg",label),aiLoadImageFile(f)]).then(function(parts){
    var m=parts[0],im=parts[1].im;
    var cv=aiCanvas(320,320),cx=cv.getContext("2d");
    cx.drawImage(im,0,0,320,320);
    var px=cx.getImageData(0,0,320,320).data;
    var mx=0,i;
    for(i=0;i<px.length;i+=4){if(px[i]>mx)mx=px[i];if(px[i+1]>mx)mx=px[i+1];if(px[i+2]>mx)mx=px[i+2];}
    mx=Math.max(mx,1);
    var mean=[0.485,0.456,0.406],std=[0.229,0.224,0.225];
    var input=new Float32Array(3*320*320);
    for(i=0;i<320*320;i++){
      input[i]=((px[i*4]/mx)-mean[0])/std[0];
      input[320*320+i]=((px[i*4+1]/mx)-mean[1])/std[1];
      input[2*320*320+i]=((px[i*4+2]/mx)-mean[2])/std[2];
    }
    var feeds={};feeds[m.session.inputNames[0]]=new m.ort.Tensor("float32",input,[1,3,320,320]);
    aiSetMsg("fileMsg","Segmenting on your device…");
    return m.session.run(feeds).then(function(out){
      var t=out[m.session.outputNames[0]],d=t.data;
      var mn=Infinity,mx2=-Infinity;
      for(i=0;i<d.length;i++){if(d[i]<mn)mn=d[i];if(d[i]>mx2)mx2=d[i];}
      var rng=(mx2-mn)||1;
      var maskCv=aiCanvas(320,320),mcx=maskCv.getContext("2d");
      var mid=mcx.createImageData(320,320);
      for(i=0;i<320*320;i++){var a=Math.round(((d[i]-mn)/rng)*255);mid.data[i*4]=a;mid.data[i*4+1]=a;mid.data[i*4+2]=a;mid.data[i*4+3]=255;}
      mcx.putImageData(mid,0,0);
      /* person/foreground layer at original resolution */
      var W=im.width,H=im.height;
      var maskBig=aiCanvas(W,H),mbx=maskBig.getContext("2d");
      mbx.imageSmoothingEnabled=true;mbx.drawImage(maskCv,0,0,W,H);
      var maskData=mbx.getImageData(0,0,W,H).data;
      var fg=aiCanvas(W,H),fx=fg.getContext("2d");
      fx.drawImage(im,0,0);
      var fdata=fx.getImageData(0,0,W,H);
      for(i=0;i<W*H;i++)fdata.data[i*4+3]=maskData[i*4];
      fx.putImageData(fdata,0,0);
      var result,note;
      if(!isHuman){
        result=fg;note="Background removed with U²-Net-lite (Apache-2.0) via ONNX Runtime Web, on your device — the photo was never uploaded. Edges are only as clean as a 4.6 MB model can make them: hair and fur will fringe.";
      }else{
        var effect=(($("segEffect")&&$("segEffect").value)||"blur");
        result=aiCanvas(W,H);var rx=result.getContext("2d");
        if(effect==="cutout"){rx.drawImage(fg,0,0);note="Person cut out (transparent background).";}
        else if(effect==="colour"){
          rx.fillStyle=(($("segColour")&&$("segColour").value)||"#3b5998");rx.fillRect(0,0,W,H);rx.drawImage(fg,0,0);
          note="Background replaced with a solid colour.";
        }else{
          try{rx.filter="blur(14px)";}catch(e){}
          rx.drawImage(im,0,0);try{rx.filter="none";}catch(e){}
          rx.drawImage(fg,0,0);note="Background blurred, person kept sharp (portrait-mode effect).";
        }
        note+=" Segmentation by U²-Net human-seg (Apache-2.0) via ONNX Runtime Web, on your device — the photo was never uploaded.";
      }
      aiShowResult(aiPre(esc(note)),result,isHuman?"person-segmented.png":"no-background.png");
      fileMsg("Done — segmentation ran on your device.",true);
      URL.revokeObjectURL(parts[1].url);
    });
  }).catch(function(e){fileMsg(e.message||String(e),false);});
}
function runAiUpscale(f){
  aiSetMsg("fileMsg","Downloading Real-ESRGAN x4v3 (one-time, 4.6 MB)…");
  return Promise.all([aiImgModel("x4v3","https://huggingface.co/CoderViking/realesr-general-x4v3-onnx/resolve/main/realesr-general-x4v3.onnx","fileMsg","Real-ESRGAN x4v3 model"),aiLoadImageFile(f)]).then(function(parts){
    var m=parts[0],im=parts[1].im;
    var maxDim=768,sc=Math.min(1,maxDim/Math.max(im.width,im.height));
    var W=Math.max(1,Math.round(im.width*sc)),H=Math.max(1,Math.round(im.height*sc));
    var src=aiCanvas(W,H),sx=src.getContext("2d");
    sx.drawImage(im,0,0,W,H);
    var srcData=sx.getImageData(0,0,W,H).data;
    var out=aiCanvas(W*4,H*4),ox=out.getContext("2d");
    var tile=128,overlap=16;
    var jobs=[];
    function runTile(tx,ty,tw,th){
      var input=new Float32Array(3*tw*th);
      for(var y=0;y<th;y++)for(var x=0;x<tw;x++){
        var si=((ty+y)*W+(tx+x))*4,di=y*tw+x;
        input[di]=srcData[si]/255;input[tw*th+di]=srcData[si+1]/255;input[2*tw*th+di]=srcData[si+2]/255;
      }
      var feeds={};feeds[m.session.inputNames[0]]=new m.ort.Tensor("float32",input,[1,3,th,tw]);
      return m.session.run(feeds).then(function(res){
        var t=res[m.session.outputNames[0]],d=t.data,ow=tw*4,oh=th*4;
        var tc=aiCanvas(ow,oh),tcx=tc.getContext("2d"),imgd=tcx.createImageData(ow,oh);
        for(var i=0;i<ow*oh;i++){
          imgd.data[i*4]=Math.max(0,Math.min(255,Math.round(d[i]*255)));
          imgd.data[i*4+1]=Math.max(0,Math.min(255,Math.round(d[ow*oh+i]*255)));
          imgd.data[i*4+2]=Math.max(0,Math.min(255,Math.round(d[2*ow*oh+i]*255)));
          imgd.data[i*4+3]=255;
        }
        tcx.putImageData(imgd,0,0);
        /* paste, cropping the overlap margin except at image edges */
        var cx0=tx===0?0:overlap,cyy=ty===0?0:overlap;
        var cx1=tx+tw>=W?tw:tw-overlap,cyy1=ty+th>=H?th:th-overlap;
        ox.drawImage(tc,cx0*4,cyy*4,(cx1-cx0)*4,(cyy1-cyy)*4,(tx+cx0)*4,(ty+cyy)*4,(cx1-cx0)*4,(cyy1-cyy)*4);
      });
    }
    for(var ty=0;ty<H;ty+=tile-overlap){
      for(var tx=0;tx<W;tx+=tile-overlap){
        (function(tx2,ty2){
          var tw=Math.min(tile,W-tx2),th=Math.min(tile,H-ty2);
          jobs.push(function(){return runTile(tx2,ty2,tw,th);});
        })(tx,ty);
        if(tx+tile>=W)break;
      }
      if(ty+tile>=H)break;
    }
    aiSetMsg("fileMsg","Upscaling on your device — "+jobs.length+" tile(s), this can take a while…");
    return jobs.reduce(function(p,job){return p.then(job);},Promise.resolve()).then(function(){
      var note="Upscaled 4× with Real-ESRGAN General x4v3 (BSD-3-Clause) via ONNX Runtime Web, on your device — the photo was never uploaded. Output: "+(W*4)+"×"+(H*4)+".";
      if(sc<1)note+=" The original was larger than 768 px on its longest side, so it was resized to "+W+"×"+H+" first (browser memory limit) and upscaled from there.";
      aiShowResult(aiPre(esc(note)),out,"upscaled-4x.png");
      fileMsg("Done — upscaling ran on your device.",true);
      URL.revokeObjectURL(parts[1].url);
    });
  }).catch(function(e){fileMsg(e.message||String(e),false);});
}
function runAiCaption(f){
  aiSetMsg("fileMsg","Downloading the captioning model (one-time, ~235 MB)…");
  return Promise.all([aiSeq2Seq("Xenova/vit-gpt2-image-captioning","fileMsg"),aiLoadImageFile(f)]).then(function(parts){
    var m=parts[0],im=parts[1].im;
    var cv=aiCanvas(224,224),cx=cv.getContext("2d");
    cx.drawImage(im,0,0,224,224);
    var px=cx.getImageData(0,0,224,224).data;
    var input=new Float32Array(3*224*224);
    for(var i=0;i<224*224;i++){
      input[i]=(px[i*4]/255-0.5)/0.5;
      input[224*224+i]=(px[i*4+1]/255-0.5)/0.5;
      input[2*224*224+i]=(px[i*4+2]/255-0.5)/0.5;
    }
    var feeds={};feeds[m.encS.inputNames[0]]=new m.ort.Tensor("float32",input,[1,3,224,224]);
    aiSetMsg("fileMsg","Looking at the photo on your device…");
    return m.encS.run(feeds).then(function(out){
      var enc={hidden:out[m.encS.outputNames[0]],mask:null,srcLen:0};
      return aiS2SDecode(m,enc,{startId:50256,eosIds:[50256],maxNew:32}).then(function(ids){
        var caption=m.tok.decode(ids,true).trim();
        aiShowResult(aiPre(esc("Caption: "+caption+"\n\nGenerated on your device by ViT-GPT2 (MIT) via ONNX Runtime Web — the photo was never uploaded. It describes the most obvious content; small objects, text in the image and counts are often wrong.")),null);
        fileMsg("Done — caption generated on your device.",true);
        URL.revokeObjectURL(parts[1].url);
      });
    });
  }).catch(function(e){fileMsg(e.message||String(e),false);});
}
function runAiClip(f){
  var labelsInp=(($("clipLabels")&&$("clipLabels").value)||"").split("\n").map(function(s){return s.trim();}).filter(Boolean);
  if(labelsInp.length<2){fileMsg("Enter at least 2 labels (one per line) in the labels box first.",false);return;}
  var repo="Xenova/clip-vit-base-patch32",base="https://huggingface.co/"+repo+"/resolve/main/";
  aiSetMsg("fileMsg","Downloading CLIP (one-time, ~147 MB)…");
  var loadP=aiOrt().then(function(ort){
    if(AI_LLM["clip::cache"])return AI_LLM["clip::cache"];
    return Promise.all([
      aiFetch(base+"tokenizer.json","fileMsg","CLIP tokenizer").then(function(b){return JSON.parse(new TextDecoder().decode(b));}),
      aiFetch(base+"onnx/vision_model_quantized.onnx","fileMsg","CLIP vision model").then(function(b){return ort.InferenceSession.create(b);}),
      aiFetch(base+"onnx/text_model_quantized.onnx","fileMsg","CLIP text model").then(function(b){return ort.InferenceSession.create(b);})
    ]).then(function(parts){
      var bundle={ort:ort,tok:aiBpe(parts[0]),visS:parts[1],txtS:parts[2]};
      AI_LLM["clip::cache"]=bundle;return bundle;
    });
  });
  return Promise.all([loadP,aiLoadImageFile(f)]).then(function(parts){
    var m=parts[0],im=parts[1].im;
    /* image: resize shortest edge to 224, centre-crop, CLIP normalisation */
    var sc=224/Math.min(im.width,im.height);
    var rw=Math.round(im.width*sc),rh=Math.round(im.height*sc);
    var cv=aiCanvas(rw,rh),cx=cv.getContext("2d");
    cx.drawImage(im,0,0,rw,rh);
    var crop=aiCanvas(224,224),ccx=crop.getContext("2d");
    ccx.drawImage(cv,(rw-224)/2,(rh-224)/2,224,224,0,0,224,224);
    var px=ccx.getImageData(0,0,224,224).data;
    var mean=[0.48145466,0.4578275,0.40821073],std=[0.26862954,0.26130258,0.27577711];
    var input=new Float32Array(3*224*224);
    for(var i=0;i<224*224;i++)for(var c=0;c<3;c++)input[c*224*224+i]=(px[i*4+c]/255-mean[c])/std[c];
    var feeds={};feeds[m.visS.inputNames[0]]=new m.ort.Tensor("float32",input,[1,3,224,224]);
    aiSetMsg("fileMsg","Classifying on your device…");
    return m.visS.run(feeds).then(function(vout){
      var ie=vout[m.visS.outputNames[0]].data;
      var norm=0,i;for(i=0;i<ie.length;i++)norm+=ie[i]*ie[i];norm=Math.sqrt(norm)||1;
      var imgEmb=[];for(i=0;i<ie.length;i++)imgEmb.push(ie[i]/norm);
      var results=[];
      return labelsInp.reduce(function(p,lab){
        return p.then(function(){
          var ids=m.tok.encode(lab);
          while(ids.length<77)ids.push(49407);
          ids=ids.slice(0,77);
          var tf={};tf[m.txtS.inputNames[0]]=aiI64(m.ort,ids,[1,ids.length]);
          return m.txtS.run(tf).then(function(tout){
            var te=tout[m.txtS.outputNames[0]].data;
            var n2=0;for(var j=0;j<te.length;j++)n2+=te[j]*te[j];n2=Math.sqrt(n2)||1;
            var sim=0;for(j=0;j<te.length;j++)sim+=imgEmb[j]*(te[j]/n2);
            results.push({label:lab,sim:sim});
          });
        });
      },Promise.resolve()).then(function(){
        var mx=-Infinity;results.forEach(function(r){if(r.sim*100>mx)mx=r.sim*100;});
        var sum=0;results.forEach(function(r){r.p=Math.exp(r.sim*100-mx);sum+=r.p;});
        results.forEach(function(r){r.p=r.p/sum;});
        results.sort(function(a,b){return b.p-a.p;});
        var lines=results.map(function(r,i){return "  "+(i+1)+". "+r.label+" — "+(r.p*100).toFixed(1)+"%  (cosine "+r.sim.toFixed(3)+")";});
        aiShowResult(aiPre(esc("Zero-shot classification (CLIP ViT-B/32, MIT) via ONNX Runtime Web, on your device — the photo was never uploaded:\n\n"+lines.join("\n")+"\n\nCLIP scores how well each label's text matches the image; it can only rank the labels you gave it.")),null);
        fileMsg("Done — classification ran on your device.",true);
        URL.revokeObjectURL(parts[1].url);
      });
    });
  }).catch(function(e){fileMsg(e.message||String(e),false);});
}
function runAiAudioTool(f){
  if(activeTool.aiMode==="ast")return runAiAst(f);
  return runAiWhisper(f);
}
function runAiWhisper(f){
  aiSetMsg("fileMsg","Downloading Whisper-tiny (one-time, ~39 MB)…");
  return Promise.all([aiSeq2Seq("Xenova/whisper-tiny.en","fileMsg"),aiAudio16k(f)]).then(function(parts){
    var m=parts[0],wave=parts[1];
    if(wave.length>480000)aiSetMsg("fileMsg","Note: only the first 30 seconds are transcribed (Whisper's window).");
    aiSetMsg("fileMsg","Computing the audio spectrogram on your device…");
    return new Promise(function(res){setTimeout(res,30);}).then(function(){
      var mel=aiWhisperMel(wave);
      var feeds={};feeds[m.encS.inputNames[0]]=new m.ort.Tensor("float32",mel,[1,80,3000]);
      aiSetMsg("fileMsg","Transcribing on your device…");
      return m.encS.run(feeds).then(function(out){
        var enc={hidden:out[m.encS.outputNames[0]],mask:null,srcLen:1500};
        var suppress={};
        ((m.gen&&m.gen.suppress_tokens)||[]).forEach(function(id){suppress[id]=1;});
        /* first generated token is forced to <|notimestamps|> (50362) by the
           model's generation config; start the sequence with it instead. */
        return aiS2SDecode(m,enc,{startId:50257,eosIds:[50256],maxNew:220,suppress:suppress,forcedFirst:50362}).then(function(ids){
          var text=m.tok.decode(ids,true).trim();
          aiShowResult(aiPre(esc("Transcript:\n\n"+text+"\n\nTranscribed on your device by Whisper-tiny.en (MIT) via ONNX Runtime Web — the audio was never uploaded, and the Web Speech API (which sends audio to Google) is deliberately not used. English only in this build; mumbling, music and heavy accents will produce errors.")),null);
          var tpBtn=document.createElement("button");tpBtn.type="button";tpBtn.className="act";tpBtn.style.marginTop="10px";tpBtn.textContent="Download transcript as PDF";
          tpBtn.addEventListener("click",function(){tpBtn.disabled=true;textLinesToPdf(text.split("\n"),"Audio transcript").then(function(b){dlBlob(new Blob([b],{type:"application/pdf"}),"transcript.pdf");tpBtn.disabled=false;}).catch(function(e2){fileMsg(e2.message||String(e2),false);tpBtn.disabled=false;});});
          $("fileResult").appendChild(document.createElement("br"));$("fileResult").appendChild(tpBtn);
          fileMsg("Done — transcription ran on your device.",true);
        });
      });
    });
  }).catch(function(e){fileMsg(e.message||String(e),false);});
}
function runAiAst(f){
  var repo="Xenova/ast-finetuned-audioset-10-10-0.4593",base="https://huggingface.co/"+repo+"/resolve/main/";
  aiSetMsg("fileMsg","Downloading the audio classifier (one-time, ~87 MB)…");
  var loadP=aiOrt().then(function(ort){
    if(AI_LLM["ast::cache"])return AI_LLM["ast::cache"];
    return Promise.all([
      aiFetch(base+"config.json","fileMsg","model config").then(function(b){return JSON.parse(new TextDecoder().decode(b));}),
      aiFetch(base+"preprocessor_config.json","fileMsg","audio config").then(function(b){return JSON.parse(new TextDecoder().decode(b));}).catch(function(){return {mean:-4.2677393,std:4.5689974};}),
      aiFetch(base+"onnx/model_quantized.onnx","fileMsg","AST model").then(function(b){return ort.InferenceSession.create(b);})
    ]).then(function(parts){
      var bundle={ort:ort,cfg:parts[0],pre:parts[1],session:parts[2]};
      AI_LLM["ast::cache"]=bundle;return bundle;
    });
  });
  return Promise.all([loadP,aiAudio16k(f)]).then(function(parts){
    var m=parts[0],wave=parts[1];
    aiSetMsg("fileMsg","Analysing the audio on your device…");
    return new Promise(function(res){setTimeout(res,30);}).then(function(){
      var fb=aiAstFbank(wave,m.pre.mean,m.pre.std);
      var feeds={};feeds[m.session.inputNames[0]]=new m.ort.Tensor("float32",fb,[1,1024,128]);
      return m.session.run(feeds).then(function(out){
        var t=out[m.session.outputNames[0]],data=t.data;
        var scored=[];
        for(var i=0;i<data.length;i++)scored.push({i:i,p:1/(1+Math.exp(-data[i]))});
        scored.sort(function(a,b){return b.p-a.p;});
        var id2=(m.cfg&&m.cfg.id2label)||{};
        var lines=scored.slice(0,8).map(function(s,ix){return "  "+(ix+1)+". "+(id2[String(s.i)]||("class "+s.i))+" — "+(s.p*100).toFixed(1)+"%";});
        aiShowResult(aiPre(esc("Top sounds (AST — Audio Spectrogram Transformer, MIT — trained on AudioSet's 527 classes; first ~10 seconds analysed):\n\n"+lines.join("\n")+"\n\nClassified on your device via ONNX Runtime Web — the audio was never uploaded. Scores are independent probabilities per class, not a single-choice softmax, so they need not add to 100%.")),null);
        fileMsg("Done — classification ran on your device.",true);
      });
    });
  }).catch(function(e){fileMsg(e.message||String(e),false);});
}
function runAiPdfChat(f){
  if(aiIsMobileClass()){fileMsg("Desktop only — this tool can't run on a phone; the note below explains why.",false);aiShowResult(aiPre(esc(AI_DESKTOP_GATE)),null);return;}
  var question=(($("pdfQ")&&$("pdfQ").value)||"").trim();
  if(!question){fileMsg("Type your question about the PDF first.",false);return;}
  if(typeof pdfjsLib==="undefined"){fileMsg("PDF.js didn't load — check your connection and reload.",false);return;}
  if(!pdfjsLib.GlobalWorkerOptions.workerSrc)pdfjsLib.GlobalWorkerOptions.workerSrc="/assets/vendor/pdf.worker.min.js"+(window.__SPV?"?v="+window.__SPV:"");
  fileMsg("Reading the PDF locally…",true);
  var npages=0;
  return f.arrayBuffer().then(function(buf){
    return pdfjsLib.getDocument({data:buf.slice(0)}).promise.then(function(pdf){
      var pages=[];
      var chain=Promise.resolve();
      var np=Math.min(pdf.numPages,20);npages=np;
      var _loop=function(p){
        chain=chain.then(function(){
          return pdf.getPage(p).then(function(page){
            return page.getTextContent().then(function(tc){
              pages.push(tc.items.map(function(it){return it.str;}).join(" "));
            });
          });
        });
      };
      for(var p=1;p<=np;p++)_loop(p);
      return chain.then(function(){return pages.join("\n");}).finally(function(){try{pdf.destroy();}catch(e){}});
    });
  }).then(function(text){
    if(!text.trim())throw new Error("No selectable text found in that PDF — scanned-image PDFs need OCR first (use the OCR tool, then Ask a Document).");
    var ctx=text.slice(0,6000);
    return aiLLM("onnx-community/Qwen2.5-0.5B-Instruct","fileMsg").then(function(m){
      var prompt="<|im_start|>system\nAnswer the question using ONLY the document excerpt provided. If the excerpt does not contain the answer, say so plainly.<|im_end|>\n<|im_start|>user\nDocument excerpt:\n"+ctx+"\n\nQuestion: "+question+"<|im_end|>\n<|im_start|>assistant\n";
      var ids=m.tok.encode(prompt);
      aiSetMsg("fileMsg","Thinking on your device…");
      return aiLLMGenerate(m,ids,{maxNew:220,temperature:0.2,topP:0.9,eosIds:[151645,151643]}).then(function(gen){
        var answer=m.tok.decode(gen,true).trim();
        aiShowResult(aiPre(esc("Q: "+question+"\n\nA: "+answer+"\n\nGenerated on your device by Qwen2.5-0.5B (Apache-2.0) reading the PDF's text layer ("+npages+" pages, first ~6,000 characters). Generative answers can be wrong or over-confident — for a verbatim, can't-invent-anything answer use Ask a Document (extractive QA) instead. The PDF never left this device.")),null);
        fileMsg("Done — answered on your device.",true);
      });
    });
  }).catch(function(e){fileMsg(e.message||String(e),false);});
}