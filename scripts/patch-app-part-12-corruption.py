"""Apply PDF output integrity fixes to app-part-12.js (safe on huge embedded worker lines)."""
from pathlib import Path

p = Path(__file__).resolve().parents[1] / "assets" / "js" / "app-part-12.js"
s = p.read_text(encoding="utf-8")
orig = s

s = s.replace(
    'async function saveDoc(doc,name){var bytes=await doc.save();dlBlob(new Blob([bytes],{type:"application/pdf"}),name);}',
    'function stagePdf(bytes,name){dlBlob(new Blob([verifyPdfBytes(bytes)],{type:"application/pdf"}),name);}\n'
    '  async function saveDoc(doc,name){stagePdf(await doc.save(),name);}',
)

pdf_stage = [
    ('dlBlob(new Blob([qpdfOut],{type:"application/pdf"}),"unlocked.pdf");', 'stagePdf(qpdfOut,"unlocked.pdf");'),
    ('else dlBlob(new Blob([bytesB],{type:"application/pdf"}),fnameB+".pdf");', 'else stagePdf(bytesB,fnameB+".pdf");'),
    ('dlBlob(new Blob([rbytes],{type:"application/pdf"}),"blacked-out.pdf");', 'stagePdf(rbytes,"blacked-out.pdf");'),
    ('dlBlob(new Blob([bytesML],{type:"application/pdf"}),"email.pdf");', 'stagePdf(bytesML,"email.pdf");'),
    ('dlBlob(new Blob([bytesEP],{type:"application/pdf"}),"book.pdf");', 'stagePdf(bytesEP,"book.pdf");'),
    ('dlBlob(new Blob([bytesL],{type:"application/pdf"}),"compressed.pdf");', 'stagePdf(bytesL,"compressed.pdf");'),
    ('dlBlob(new Blob([bytesC],{type:"application/pdf"}),"compressed.pdf");', 'stagePdf(bytesC,"compressed.pdf");'),
    ('dlBlob(new Blob([bytesSt],{type:"application/pdf"}),"studio.pdf");', 'stagePdf(bytesSt,"studio.pdf");'),
    ('dlBlob(new Blob([bytesH2],{type:"application/pdf"}),"second-half.pdf");', 'stagePdf(bytesH2,"second-half.pdf");'),
    ('dlBlob(new Blob([bC],{type:"application/pdf"}),"part-"+(cI+1)+".pdf");', 'stagePdf(bC,"part-"+(cI+1)+".pdf");'),
    (
        'dlBlob(new Blob([await buildPart(groupsS[gI])],{type:"application/pdf"}),"size-part-"+(gI+1)+".pdf");',
        'stagePdf(await buildPart(groupsS[gI]),"size-part-"+(gI+1)+".pdf");',
    ),
]
for old, new in pdf_stage:
    if old not in s:
        raise SystemExit(f"MISSING pdf stage: {old[:70]}")
    s = s.replace(old, new)

old_word = """      if(mode==="word"){
        var htmlDoc="<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word'><head><meta charset='utf-8'><title>Converted from PDF</title></head><body>"+texts.map(function(t){return "<p>"+esc(t).replace(/\\n/g,"<br>")+"</p>";}).join("")+"</body></html>";
        dlBlob(new Blob(["\\ufeff"+htmlDoc],{type:"application/msword"}),"converted.doc");
        fileMsg("Done — basic .doc is ready — tap the green Download button below to save it: text in reading order only, layout not preserved.",true); return;
      }"""
new_word = """      if(mode==="word"){
        var parasW=[];
        texts.forEach(function(block){
          block.split(/\\n/).forEach(function(ln){
            var t=pdfSafeText(ln.replace(/^----- Page \\d+ -----$/,"").trim());
            if(t)parasW.push(t);
          });
        });
        var docxBlobW=await buildDocxBlob(parasW);
        dlBlob(docxBlobW,"converted.docx");
        fileMsg("Done — converted.docx is ready — tap the green Download button below to save it: text in reading order only, layout not preserved.",true); return;
      }"""
if old_word not in s:
    raise SystemExit("MISSING word export block")
s = s.replace(old_word, new_word)

old_todocx_tail = """      var bodyXml=paras.map(function(p){
        if(p===null)return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
        return '<w:p><w:r><w:t xml:space="preserve">'+escXmlT(p)+"</w:t></w:r></w:p>";
      }).join("");
      var docXml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\\n<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+bodyXml+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr></w:body></w:document>';
      var ctXml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>';
      var relsXml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>';
      var zipD=new JSZip();
      zipD.file("[Content_Types].xml",ctXml);
      zipD.file("_rels/.rels",relsXml);
      zipD.file("word/document.xml",docXml);
      var docxBlob=await zipD.generateAsync({type:"blob",mimeType:"application/vnd.openxmlformats-officedocument.wordprocessingml.document"});"""
new_todocx_tail = """      var docxBlob=await buildDocxBlob(paras);"""
if old_todocx_tail not in s:
    raise SystemExit("MISSING todocx tail")
s = s.replace(old_todocx_tail, new_todocx_tail)
s = s.replace(
    'if(mode==="todocx"){\n      if(typeof JSZip==="undefined")throw new Error("The ZIP library didn\'t load — a .docx is a ZIP package, so check your connection and reload.");\n      function escXmlT(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}\n      var paras=[];',
    'if(mode==="todocx"){\n      var paras=[];',
)

old_img = """    var html="<p class='mono' style='font-size:.9rem'>"+pdf.numPages+" page(s) — rendering first "+Math.min(5,pdf.numPages)+":</p>",res=$("fileResult");res.innerHTML="";
    for(var q=1;q<=Math.min(5,pdf.numPages);q++){
      var pg2=await pdf.getPage(q);var vp=pg2.getViewport({scale:2});var cv=document.createElement("canvas");cv.width=vp.width;cv.height=vp.height;
      await pg2.render({canvasContext:cv.getContext("2d"),viewport:vp}).promise;
      var wrap=document.createElement("div");
      wrap.innerHTML='<p class="mono" style="font-size:.85rem">Page '+q+'</p>';
      cv.style.maxWidth="100%";cv.style.border="1px solid var(--line)";cv.style.borderRadius="10px";
      wrap.appendChild(cv);
      var link=document.createElement("a");link.className="act2";link.textContent="Download page "+q+" as "+(mode==="png"?"PNG":mode==="webp"?"WebP":"JPG");link.style.display="inline-block";link.style.margin="8px 0 16px";link.style.textDecoration="none";
      (function(canvas,linkEl,n){canvas.toBlob(function(b){if(b){linkEl.href=URL.createObjectURL(b);linkEl.download="page-"+n+"."+(mode==="png"?"png":mode==="webp"?"webp":"jpg");}},mode==="png"?"image/png":mode==="webp"?"image/webp":"image/jpeg",0.92);})(cv,link,q);
      wrap.appendChild(link); res.appendChild(wrap);
    }
    fileMsg("Done — rendered locally.",true); return;"""
new_img = """    var imgFmt=mode==="png"?"image/png":mode==="webp"?"image/webp":"image/jpeg";
    var imgExt=mode==="png"?"png":mode==="webp"?"webp":"jpg";
    var zipImg=pdf.numPages>1&&typeof JSZip!=="undefined"?new JSZip():null;
    if(pdf.numPages>1&&typeof JSZip==="undefined")throw new Error("The ZIP library didn't load — needed to bundle multiple pages.");
    var res=$("fileResult");res.innerHTML="<p class='mono' style='font-size:.9rem'>"+pdf.numPages+" page(s) — rendering:</p>";
    var previewCap=Math.min(5,pdf.numPages);
    for(var q=1;q<=pdf.numPages;q++){
      var pg2=await pdf.getPage(q);var vp=pg2.getViewport({scale:2});var cv=document.createElement("canvas");cv.width=vp.width;cv.height=vp.height;
      var ctxImg=cv.getContext("2d");ctxImg.fillStyle="#ffffff";ctxImg.fillRect(0,0,cv.width,cv.height);
      await pg2.render({canvasContext:ctxImg,viewport:vp}).promise;
      var pageBlob=await new Promise(function(resB){cv.toBlob(resB,imgFmt,0.92);});
      if(!pageBlob)throw new Error("Failed to encode page "+q+" as image.");
      var pageName="page-"+String(q).padStart(3,"0")+"."+imgExt;
      if(zipImg)zipImg.file(pageName,await pageBlob.arrayBuffer());
      else dlBlob(pageBlob,pageName);
      if(q<=previewCap){
        var wrap=document.createElement("div");
        wrap.innerHTML='<p class="mono" style="font-size:.85rem">Page '+q+'</p>';
        cv.style.maxWidth="100%";cv.style.border="1px solid var(--line)";cv.style.borderRadius="10px";
        wrap.appendChild(cv);
        var link=document.createElement("a");link.className="act2";link.textContent="Download page "+q+" as "+imgExt.toUpperCase();link.style.display="inline-block";link.style.margin="8px 0 16px";link.style.textDecoration="none";
        link.href=URL.createObjectURL(pageBlob);link.download=pageName;
        wrap.appendChild(link); res.appendChild(wrap);
      }
    }
    if(zipImg){var zbImg=await zipImg.generateAsync({type:"blob"});dlBlob(zbImg,"pages-"+imgExt+".zip");}
    fileMsg("Done — your image file(s) are ready — tap the green Download button below to save.",true); return;"""
if old_img not in s:
    raise SystemExit("MISSING jpg/png/webp block")
s = s.replace(old_img, new_img)

s = s.replace(
    'var pdf2=await pdfjsLib.getDocument({data:await files[1].arrayBuffer()}).promise;',
    'var pdf2=await pdfjsLib.getDocument({data:(await pdfReadBytes(files[1])).slice()}).promise;',
)

old_repair = """  if(mode==="repair"){
    var rawRp=await files[0].arrayBuffer();
    var salvaged=null;
    try{salvaged=await PD.load(rawRp,{ignoreEncryption:true});}
    catch(e1){
      try{salvaged=await PD.load(rawRp,{ignoreEncryption:true,updateFields:false});}
      catch(e2){throw new Error("This PDF could not be opened at all in the browser. Browser repair only fixes mild structural damage (broken cross-reference tables, bad offsets); badly damaged files need a server-grade repair tool.");}
    }"""
new_repair = """  if(mode==="repair"){
    var salvaged=null;
    try{salvaged=await loadPdfForEdit(files[0]);}
    catch(e1){throw new Error("This PDF could not be opened cleanly in the browser. Browser repair only fixes mild structural damage (broken cross-reference tables, bad offsets); badly damaged files need a server-grade repair tool. If it is password-protected, try Unlock PDF first.");}"""
if old_repair not in s:
    raise SystemExit("MISSING repair block")
s = s.replace(old_repair, new_repair)

text_safe = [
    ('var txt=(($("fpText")&&$("fpText").value)||"").trim(); if(!txt)throw new Error("Enter the text first.");',
     'var txt=pdfSafeText((($("fpText")&&$("fpText").value)||"").trim()); if(!txt)throw new Error("Enter the text first.");'),
    ('var txt2=(($("fpText")&&$("fpText").value)||"").trim(); if(mode==="headerfooter"&&!txt2)throw new Error("Enter the header text first.");',
     'var txt2=pdfSafeText((($("fpText")&&$("fpText").value)||"").trim()); if(mode==="headerfooter"&&!txt2)throw new Error("Enter the header text first.");'),
    ('var eTxt=(($("fpText")&&$("fpText").value)||"").trim();',
     'var eTxt=pdfSafeText((($("fpText")&&$("fpText").value)||"").trim());'),
    ('var aTxt=(($("fpText")&&$("fpText").value)||"").trim();',
     'var aTxt=pdfSafeText((($("fpText")&&$("fpText").value)||"").trim());'),
    ('var title2=(($("fpText")&&$("fpText").value)||"").trim(); if(!title2)throw new Error("Enter a new title first.");',
     'var title2=pdfSafeText((($("fpText")&&$("fpText").value)||"").trim()); if(!title2)throw new Error("Enter a new title first.");'),
    ('var stampTxt=(($("fpText")&&$("fpText").value)||"").trim(); if(!stampTxt)throw new Error("Enter the stamp text first.");',
     'var stampTxt=pdfSafeText((($("fpText")&&$("fpText").value)||"").trim()); if(!stampTxt)throw new Error("Enter the stamp text first.");'),
]
for old, new in text_safe:
    if old in s:
        s = s.replace(old, new)

if s == orig:
    raise SystemExit("No changes made")
p.write_text(s, encoding="utf-8")
print("patched", p, "delta", len(s) - len(orig))