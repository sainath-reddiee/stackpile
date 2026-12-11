/* Stackpile tool: workflow-builder (Productivity). Loaded on demand.
   A visual step chain over engines already on this page: pdf-lib for PDF
   steps, PDF.js for text/render steps, canvas for image steps. Files are
   processed on this device; nothing is uploaded. Workflows save only when
   the user presses Save (this browser's local storage) or Export (a JSON
   file they keep). Translate/summarise steps are deliberately not here:
   the on-device/BYOK AI tools own those engines and chaining them needs
   their consent flow, so this builder says so instead of faking it. */
"use strict";
(function(){
var DESC="Chain tools into one repeatable recipe: build a sequence of steps (24 step types — rotate, flip, watermark, page numbers, headers, metadata, flatten, compress, extract or delete pages, reverse, resize, merge, split, PDF to images, extract text, and image resize, convert, greyscale, rotate, flip, watermark, border and metadata strip), set each step's options, then run the whole chain over one file or a batch. Start from a preset, reorder steps, and save the workflow in this browser or export it as JSON to share or re-import later. Every step reports success or failure in the run log, one bad file never stops the batch, and results download individually or as one ZIP. Everything runs on this device. AI translate and summarise are not steps here — those live in the AI tools with their own model download and key consent.";
function el(id){return document.getElementById(id);}
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
function fmtB(n){return (typeof fmtBytes==="function")?fmtBytes(n):Math.max(1,Math.round(n/1024))+" KB";}
function base(name){return String(name||"file").replace(/\.[^.]*$/,"")||"file";}
function hexRgb(h){var m=/^#?([0-9a-f]{6})$/i.exec(String(h||""));if(!m)return[0.15,0.1,0.05];var n=parseInt(m[1],16);return[((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255];}
function parseRange(spec,count){
  spec=String(spec||"").trim();if(!spec||/^all$/i.test(spec))return null;
  var out=[],seen={};
  spec.split(",").forEach(function(part){
    var m=/^\s*(\d+)\s*(?:-\s*(\d+))?\s*$/.exec(part);
    if(!m)throw new Error("page range \""+spec+"\" is not understood — use forms like 1,3-5");
    var a=+m[1],b=m[2]?+m[2]:a;if(b<a){var t=a;a=b;b=t;}
    for(var p=a;p<=b;p++){if(p<1||p>count)throw new Error("page "+p+" is outside this file's "+count+" pages");if(!seen[p]){seen[p]=1;out.push(p-1);}}
  });
  return out.sort(function(x,y){return x-y;});
}
function scopePages(scope,range,count){
  if(scope==="odd"||scope==="even"){var o=[];for(var i=0;i<count;i++)if((i%2===0)===(scope==="odd"))o.push(i);return o;}
  if(scope==="range"){var r=parseRange(range,count);if(!r||!r.length)throw new Error("choose a page range like 2,4-6, or switch Pages back to All");return r;}
  var all=[];for(var j=0;j<count;j++)all.push(j);return all;
}
var SCOPE_OPTS=[{k:"scope",label:"Pages",kind:"select",def:"all",options:[["all","All pages"],["odd","Odd pages"],["even","Even pages"],["range","Page range"]]},
 {k:"range",label:"Range (e.g. 2,4-6)",kind:"text",def:""}];

async function loadPdf(bytes){
  if(typeof PDFLib==="undefined")throw new Error("the PDF library did not load — reload the page and try again");
  try{return await PDFLib.PDFDocument.load(bytes.slice(0),{ignoreEncryption:true});}
  catch(e){throw new Error("this file could not be opened as a PDF ("+(e&&e.message||e)+")");}
}
async function savePdf(doc,opts){return await doc.save(Object.assign({useObjectStreams:true},opts||{}));}
function pdfOut(bytes,name,suffix){return{kind:"pdf",bytes:bytes,name:base(name)+suffix+".pdf",mime:"application/pdf"};}

var STEPS={
 "pdf-merge":{label:"Merge all input PDFs into one",group:"PDF pages",inn:"pdf",out:"pdf",batch:true,opts:[],
   hint:"Batch step: must be first. Combines every input PDF, in list order, then later steps run once on the merged file."},
 "pdf-rotate":{label:"Rotate pages",group:"PDF pages",inn:"pdf",out:"pdf",
   opts:[{k:"angle",label:"Turn",kind:"select",def:"90",options:[["90","90° right"],["180","180°"],["270","90° left"]]}].concat(SCOPE_OPTS),
   run:async function(c,o){var d=await loadPdf(c.bytes),idx=scopePages(o.scope,o.range,d.getPageCount());
     idx.forEach(function(i){var p=d.getPage(i);p.setRotation(PDFLib.degrees(((p.getRotation().angle+ +o.angle)%360+360)%360));});
     return pdfOut(await savePdf(d),c.name,"-rotated");}},
 "pdf-flip":{label:"Flip / mirror pages",group:"PDF pages",inn:"pdf",out:"pdf",
   opts:[{k:"kind",label:"Flip",kind:"select",def:"horizontal",options:[["horizontal","Horizontal (mirror left–right)"],["vertical","Vertical (mirror top–bottom)"],["both","Both"]]}].concat(SCOPE_OPTS),
   run:async function(c,o){var src=await loadPdf(c.bytes),idx=scopePages(o.scope,o.range,src.getPageCount()),set={};idx.forEach(function(i){set[i]=1;});
     var d=await PDFLib.PDFDocument.create();
     for(var i=0;i<src.getPageCount();i++){var sp=src.getPage(i),sz=sp.getSize(),emb=await d.embedPage(sp),pg=d.addPage([sz.width,sz.height]);
       if(!set[i]){pg.drawPage(emb,{x:0,y:0});}
       else if(o.kind==="horizontal"){pg.drawPage(emb,{x:sz.width,y:0,xScale:-1});}
       else if(o.kind==="vertical"){pg.drawPage(emb,{x:0,y:sz.height,yScale:-1});}
       else{pg.drawPage(emb,{x:sz.width,y:sz.height,xScale:-1,yScale:-1});}}
     return pdfOut(await savePdf(d),c.name,"-flipped");}},
 "pdf-extract-pages":{label:"Keep only chosen pages",group:"PDF pages",inn:"pdf",out:"pdf",
   opts:[{k:"range",label:"Pages to keep (e.g. 1,3-5)",kind:"text",def:"1"}],
   run:async function(c,o){var src=await loadPdf(c.bytes),idx=parseRange(o.range,src.getPageCount());
     if(!idx||!idx.length)throw new Error("name at least one page to keep, like 1,3-5");
     var d=await PDFLib.PDFDocument.create(),pages=await d.copyPages(src,idx);
     pages.forEach(function(p){d.addPage(p);});return pdfOut(await savePdf(d),c.name,"-pages");}},
 "pdf-delete-pages":{label:"Delete chosen pages",group:"PDF pages",inn:"pdf",out:"pdf",
   opts:[{k:"range",label:"Pages to delete (e.g. 2,4-6)",kind:"text",def:"1"}],
   run:async function(c,o){var src=await loadPdf(c.bytes),del=parseRange(o.range,src.getPageCount());
     if(!del||!del.length)throw new Error("name at least one page to delete, like 2,4-6");
     if(del.length>=src.getPageCount())throw new Error("that would delete every page — keep at least one");
     var set={},keep=[];del.forEach(function(i){set[i]=1;});
     for(var i=0;i<src.getPageCount();i++)if(!set[i])keep.push(i);
     var d=await PDFLib.PDFDocument.create(),pages=await d.copyPages(src,keep);
     pages.forEach(function(p){d.addPage(p);});return pdfOut(await savePdf(d),c.name,"-trimmed");}},
 "pdf-reverse":{label:"Reverse page order",group:"PDF pages",inn:"pdf",out:"pdf",opts:[],
   run:async function(c){var src=await loadPdf(c.bytes),idx=[];for(var i=src.getPageCount()-1;i>=0;i--)idx.push(i);
     var d=await PDFLib.PDFDocument.create(),pages=await d.copyPages(src,idx);
     pages.forEach(function(p){d.addPage(p);});return pdfOut(await savePdf(d),c.name,"-reversed");}},
 "pdf-resize":{label:"Resize pages (scale)",group:"PDF pages",inn:"pdf",out:"pdf",
   opts:[{k:"scale",label:"Scale % (50–200)",kind:"number",def:100,min:10,max:400}],
   run:async function(c,o){var s=Math.min(400,Math.max(10,+o.scale||100))/100,src=await loadPdf(c.bytes),d=await PDFLib.PDFDocument.create();
     for(var i=0;i<src.getPageCount();i++){var sp=src.getPage(i),sz=sp.getSize(),emb=await d.embedPage(sp);
       var pg=d.addPage([sz.width*s,sz.height*s]);pg.drawPage(emb,{x:0,y:0,xScale:s,yScale:s});}
     return pdfOut(await savePdf(d),c.name,"-resized");}},
 "pdf-watermark":{label:"Watermark (text)",group:"PDF stamps",inn:"pdf",out:"pdf",
   opts:[{k:"text",label:"Watermark text",kind:"text",def:"DRAFT"},{k:"opacity",label:"Opacity %",kind:"number",def:18,min:3,max:90},
     {k:"color",label:"Colour",kind:"color",def:"#b45309"}].concat(SCOPE_OPTS),
   run:async function(c,o){var d=await loadPdf(c.bytes),font=await d.embedFont(PDFLib.StandardFonts.HelveticaBold);
     var idx=scopePages(o.scope,o.range,d.getPageCount()),rgb=hexRgb(o.color),txt=String(o.text||"").trim()||"DRAFT";
     idx.forEach(function(i){var p=d.getPage(i),sz=p.getSize(),size=Math.max(18,Math.min(90,sz.width*0.11));
       var w=font.widthOfTextAtSize(txt,size);
       p.drawText(txt,{x:(sz.width-w*Math.SQRT1_2)/2,y:(sz.height-w*Math.SQRT1_2)/2,size:size,font:font,
         color:PDFLib.rgb(rgb[0],rgb[1],rgb[2]),opacity:Math.min(90,Math.max(3,+o.opacity||18))/100,rotate:PDFLib.degrees(45)});});
     return pdfOut(await savePdf(d),c.name,"-watermarked");}},
 "pdf-pagenum":{label:"Page numbers",group:"PDF stamps",inn:"pdf",out:"pdf",
   opts:[{k:"pos",label:"Position",kind:"select",def:"bottom-center",options:[["bottom-center","Bottom centre"],["bottom-right","Bottom right"],["bottom-left","Bottom left"],["top-center","Top centre"],["top-right","Top right"],["top-left","Top left"]]},
     {k:"template",label:"Format",kind:"select",def:"n",options:[["n","3"],["of","3 of 12"],["page","Page 3"]]},
     {k:"start",label:"Start at",kind:"number",def:1,min:0,max:9999},{k:"skipFirst",label:"Skip first page (cover)",kind:"check",def:false}],
   run:async function(c,o){var d=await loadPdf(c.bytes),font=await d.embedFont(PDFLib.StandardFonts.Helvetica),total=d.getPageCount();
     for(var i=0;i<total;i++){if(o.skipFirst&&i===0)continue;var p=d.getPage(i),sz=p.getSize(),n=(+o.start||1)+i-(o.skipFirst?1:0);
       var txt=o.template==="of"?n+" of "+total:o.template==="page"?"Page "+n:String(n),w=font.widthOfTextAtSize(txt,10);
       var x=o.pos.indexOf("left")>=0?36:o.pos.indexOf("right")>=0?sz.width-36-w:(sz.width-w)/2;
       var y=o.pos.indexOf("top")===0?sz.height-30:24;
       p.drawText(txt,{x:x,y:y,size:10,font:font,color:PDFLib.rgb(0.25,0.2,0.15)});}
     return pdfOut(await savePdf(d),c.name,"-numbered");}},
 "pdf-header":{label:"Header / footer text",group:"PDF stamps",inn:"pdf",out:"pdf",
   opts:[{k:"header",label:"Header (tokens {date} {file})",kind:"text",def:""},{k:"footer",label:"Footer (tokens {date} {file})",kind:"text",def:""},
     {k:"align",label:"Alignment",kind:"select",def:"center",options:[["left","Left"],["center","Centre"],["right","Right"]]}],
   run:async function(c,o){var d=await loadPdf(c.bytes),font=await d.embedFont(PDFLib.StandardFonts.Helvetica);
     function fill(t){return String(t||"").replace(/\{date\}/g,new Date().toLocaleDateString("en-IN")).replace(/\{file\}/g,base(c.name));}
     var head=fill(o.header),foot=fill(o.footer);
     if(!head.trim()&&!foot.trim())throw new Error("type a header, a footer, or both — both are empty");
     for(var i=0;i<d.getPageCount();i++){var p=d.getPage(i),sz=p.getSize();
       [[head,sz.height-28],[foot,20]].forEach(function(pair){if(!pair[0].trim())return;
         var w=font.widthOfTextAtSize(pair[0],10),x=o.align==="left"?36:o.align==="right"?sz.width-36-w:(sz.width-w)/2;
         p.drawText(pair[0],{x:x,y:pair[1],size:10,font:font,color:PDFLib.rgb(0.25,0.2,0.15)});});}
     return pdfOut(await savePdf(d),c.name,"-headed");}},
 "pdf-metadata":{label:"Set / clear metadata",group:"PDF finish",inn:"pdf",out:"pdf",
   opts:[{k:"title",label:"Title (blank = keep)",kind:"text",def:""},{k:"author",label:"Author (blank = keep)",kind:"text",def:""},
     {k:"clear",label:"Clear title, author, subject, keywords, creator, producer",kind:"check",def:false}],
   run:async function(c,o){var d=await loadPdf(c.bytes);
     if(o.clear){["setTitle","setAuthor","setSubject","setCreator","setProducer"].forEach(function(m){try{d[m]("");}catch(e){}});try{d.setKeywords([]);}catch(e){}}
     if(String(o.title||"").trim())d.setTitle(String(o.title).trim());
     if(String(o.author||"").trim())d.setAuthor(String(o.author).trim());
     d.setModificationDate(new Date());
     return pdfOut(await savePdf(d),c.name,"-metadata");}},
 "pdf-flatten":{label:"Flatten (bake form fields)",group:"PDF finish",inn:"pdf",out:"pdf",opts:[],
   hint:"Bakes AcroForm field values into the pages where the file has a form; files without one are re-saved unchanged in content.",
   run:async function(c){var d=await loadPdf(c.bytes);
     try{var form=d.getForm();if(form&&form.getFields().length)form.flatten();}catch(e){}
     return pdfOut(await savePdf(d),c.name,"-flattened");}},
 "pdf-compress":{label:"Compress (re-save, object streams)",group:"PDF finish",inn:"pdf",out:"pdf",opts:[],
   hint:"Lossless re-save only — it never re-renders pages or downsamples images, so scanned PDFs may barely shrink. Use Compress PDF for image recompression.",
   run:async function(c){var d=await loadPdf(c.bytes);return pdfOut(await savePdf(d),c.name,"-compressed");}},
 "pdf-split":{label:"Split into parts (final step)",group:"PDF output",inn:"pdf",out:"multi",terminal:true,
   opts:[{k:"every",label:"Pages per part",kind:"number",def:1,min:1,max:500}],
   run:async function(c,o){var src=await loadPdf(c.bytes),every=Math.max(1,+o.every||1),outs=[];
     for(var s=0;s<src.getPageCount();s+=every){var idx=[];for(var i=s;i<Math.min(src.getPageCount(),s+every);i++)idx.push(i);
       var d=await PDFLib.PDFDocument.create(),pages=await d.copyPages(src,idx);
       pages.forEach(function(p){d.addPage(p);});
       outs.push({kind:"pdf",bytes:await savePdf(d),mime:"application/pdf",
         name:base(c.name)+"-part-"+(outs.length+1)+".pdf"});}
     return{outputs:outs};}},
 "pdf-to-images":{label:"Pages to images (final step)",group:"PDF output",inn:"pdf",out:"multi",terminal:true,
   opts:[{k:"format",label:"Format",kind:"select",def:"png",options:[["png","PNG"],["jpeg","JPEG"]]},
     {k:"scale",label:"Render scale (1–3)",kind:"number",def:2,min:1,max:3}],
   run:async function(c,o){if(typeof pdfjsLib==="undefined")throw new Error("the PDF reader did not load — reload the page and try again");
     var pdf=await pdfjsLib.getDocument({data:c.bytes.slice(0)}).promise,outs=[];
     try{for(var p=1;p<=pdf.numPages;p++){var pg=await pdf.getPage(p),vp=pg.getViewport({scale:Math.min(3,Math.max(1,+o.scale||2))});
       var cv=document.createElement("canvas");cv.width=vp.width;cv.height=vp.height;
       var x=cv.getContext("2d");x.fillStyle="#ffffff";x.fillRect(0,0,cv.width,cv.height);
       await pg.render({canvasContext:x,viewport:vp}).promise;
       var blob=await new Promise(function(r){cv.toBlob(r,"image/"+o.format,0.92);});
       outs.push({kind:"image",bytes:new Uint8Array(await blob.arrayBuffer()),mime:"image/"+o.format,
         name:base(c.name)+"-page-"+p+"."+(o.format==="jpeg"?"jpg":"png")});}}
     finally{try{pdf.destroy();}catch(e){}}
     return{outputs:outs};}},
 "pdf-extract-text":{label:"Extract text (final step)",group:"PDF output",inn:"pdf",out:"text",terminal:true,
   opts:[{k:"markers",label:"Add page markers",kind:"check",def:true}],
   run:async function(c,o){if(typeof pdfjsLib==="undefined")throw new Error("the PDF reader did not load — reload the page and try again");
     var pdf=await pdfjsLib.getDocument({data:c.bytes.slice(0)}).promise,parts=[];
     try{for(var p=1;p<=pdf.numPages;p++){var pg=await pdf.getPage(p),tc=await pg.getTextContent(),line="",lines=[];
       tc.items.forEach(function(it){line+=it.str;if(it.hasEOL){lines.push(line);line="";}else line+=" ";});
       if(line.trim())lines.push(line);
       parts.push((o.markers?"--- Page "+p+" ---\n":"")+lines.join("\n"));}}
     finally{try{pdf.destroy();}catch(e){}}
     var txt=parts.join("\n\n");
     if(!txt.replace(/--- Page \d+ ---/g,"").trim())throw new Error("no selectable text in this PDF — it is probably scanned; run OCR first");
     return{kind:"text",bytes:new TextEncoder().encode(txt),mime:"text/plain;charset=utf-8",name:base(c.name)+".txt"};}},
 "img-resize":{label:"Resize image",group:"Image",inn:"image",out:"image",
   opts:[{k:"maxw",label:"Max width px (0 = keep)",kind:"number",def:1600,min:0,max:12000},{k:"maxh",label:"Max height px (0 = keep)",kind:"number",def:0,min:0,max:12000}],
   run:function(c,o){return imgStep(c,function(cv){var s=1;
     if(+o.maxw>0)s=Math.min(s,+o.maxw/cv.width);if(+o.maxh>0)s=Math.min(s,+o.maxh/cv.height);
     if(s>=1)return cv;return scaleCanvas(cv,Math.round(cv.width*s),Math.round(cv.height*s));},"-resized");}},
 "img-convert":{label:"Convert image format",group:"Image",inn:"image",out:"image",
   opts:[{k:"format",label:"Format",kind:"select",def:"jpeg",options:[["jpeg","JPEG"],["png","PNG"],["webp","WebP"]]},
     {k:"quality",label:"Quality % (JPEG/WebP)",kind:"number",def:85,min:10,max:100}],
   run:function(c,o){return imgStep(c,function(cv){return cv;},"",{format:o.format,quality:(+o.quality||85)/100});}},
 "img-grayscale":{label:"Greyscale image",group:"Image",inn:"image",out:"image",opts:[],
   run:function(c){return imgStep(c,function(cv){var x=cv.getContext("2d"),d=x.getImageData(0,0,cv.width,cv.height),a=d.data;
     for(var i=0;i<a.length;i+=4){var g=Math.round(0.299*a[i]+0.587*a[i+1]+0.114*a[i+2]);a[i]=a[i+1]=a[i+2]=g;}
     x.putImageData(d,0,0);return cv;},"-grey");}},
 "img-rotate":{label:"Rotate image",group:"Image",inn:"image",out:"image",
   opts:[{k:"angle",label:"Turn",kind:"select",def:"90",options:[["90","90° right"],["180","180°"],["270","90° left"]]}],
   run:function(c,o){return imgStep(c,function(cv){var a=+o.angle,swap=a!==180;
     var out=mkCanvas(swap?cv.height:cv.width,swap?cv.width:cv.height),x=out.getContext("2d");
     x.translate(out.width/2,out.height/2);x.rotate(a*Math.PI/180);x.drawImage(cv,-cv.width/2,-cv.height/2);return out;},"-rotated");}},
 "img-flip":{label:"Flip image",group:"Image",inn:"image",out:"image",
   opts:[{k:"kind",label:"Flip",kind:"select",def:"horizontal",options:[["horizontal","Horizontal"],["vertical","Vertical"],["both","Both"]]}],
   run:function(c,o){return imgStep(c,function(cv){var out=mkCanvas(cv.width,cv.height),x=out.getContext("2d");
     x.translate(o.kind!=="vertical"?cv.width:0,o.kind!=="horizontal"?cv.height:0);
     x.scale(o.kind!=="vertical"?-1:1,o.kind!=="horizontal"?-1:1);x.drawImage(cv,0,0);return out;},"-flipped");}},
 "img-watermark":{label:"Watermark image (text)",group:"Image",inn:"image",out:"image",
   opts:[{k:"text",label:"Watermark text",kind:"text",def:"DRAFT"},{k:"opacity",label:"Opacity %",kind:"number",def:25,min:3,max:90},
     {k:"color",label:"Colour",kind:"color",def:"#ffffff"}],
   run:function(c,o){return imgStep(c,function(cv){var x=cv.getContext("2d"),txt=String(o.text||"").trim()||"DRAFT";
     var size=Math.max(16,Math.round(cv.width*0.07));x.save();x.globalAlpha=Math.min(90,Math.max(3,+o.opacity||25))/100;
     x.fillStyle=o.color||"#ffffff";x.font="900 "+size+"px sans-serif";x.textAlign="center";x.textBaseline="middle";
     x.translate(cv.width/2,cv.height/2);x.rotate(-Math.PI/6);x.fillText(txt,0,0);x.restore();return cv;},"-watermarked");}},
 "img-border":{label:"Add border / pad",group:"Image",inn:"image",out:"image",
   opts:[{k:"pad",label:"Border px",kind:"number",def:24,min:0,max:500},{k:"color",label:"Colour",kind:"color",def:"#ffffff"}],
   run:function(c,o){return imgStep(c,function(cv){var pad=Math.min(500,Math.max(0,+o.pad||0));
     var out=mkCanvas(cv.width+pad*2,cv.height+pad*2),x=out.getContext("2d");
     x.fillStyle=o.color||"#ffffff";x.fillRect(0,0,out.width,out.height);x.drawImage(cv,pad,pad);return out;},"-bordered");}},
 "img-stripmeta":{label:"Strip image metadata (re-encode)",group:"Image",inn:"image",out:"image",opts:[],
   hint:"Re-encoding through canvas drops EXIF/GPS and other embedded metadata. Output is PNG unless a later convert step changes it.",
   run:function(c){return imgStep(c,function(cv){return cv;},"-clean",{format:"png"});}}
};
function mkCanvas(w,h){var c=document.createElement("canvas");c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;}
function scaleCanvas(cv,w,h){var out=mkCanvas(w,h);out.getContext("2d").drawImage(cv,0,0,w,h);return out;}
async function imgStep(c,fn,suffix,enc){
  var blob=new Blob([c.bytes],{type:c.mime||"image/png"}),url=URL.createObjectURL(blob);
  try{var im=await new Promise(function(res,rej){var i=new Image();i.onload=function(){res(i);};
      i.onerror=function(){rej(new Error("this file could not be read as an image"));};i.src=url;});
    var cv=mkCanvas(im.naturalWidth||im.width,im.naturalHeight||im.height);
    cv.getContext("2d").drawImage(im,0,0);
    var out=fn(cv),format=(enc&&enc.format)||(c.mime==="image/jpeg"?"jpeg":c.mime==="image/webp"?"webp":"png");
    var ob=await new Promise(function(r){out.toBlob(r,"image/"+format,(enc&&enc.quality)||0.92);});
    if(!ob)throw new Error("the browser could not encode this image as "+format.toUpperCase());
    return{kind:"image",bytes:new Uint8Array(await ob.arrayBuffer()),mime:"image/"+format,
      name:base(c.name)+suffix+"."+(format==="jpeg"?"jpg":format)};
  }finally{URL.revokeObjectURL(url);}
}

var PRESETS=[
 {name:"Share-ready PDF",desc:"Clear metadata, watermark, number pages, re-save smaller.",
  steps:[{type:"pdf-metadata",opts:{clear:true}},{type:"pdf-watermark",opts:{text:"DRAFT",opacity:14}},
   {type:"pdf-pagenum",opts:{template:"of",skipFirst:true}},{type:"pdf-compress",opts:{}}]},
 {name:"Number & stamp pack",desc:"Header with date, page numbers, flatten form fields.",
  steps:[{type:"pdf-header",opts:{header:"{file} · {date}"}},{type:"pdf-pagenum",opts:{template:"page"}},
   {type:"pdf-flatten",opts:{}}]},
 {name:"Merge then finish",desc:"Combine every input PDF, number the result, clear metadata.",
  steps:[{type:"pdf-merge",opts:{}},{type:"pdf-pagenum",opts:{template:"of"}},{type:"pdf-metadata",opts:{clear:true}}]},
 {name:"Web images",desc:"Cap width, strip metadata, convert to WebP.",
  steps:[{type:"img-resize",opts:{maxw:1600}},{type:"img-stripmeta",opts:{}},
   {type:"img-convert",opts:{format:"webp",quality:82}}]},
 {name:"Thumbnail prep",desc:"Resize, white border, light watermark.",
  steps:[{type:"img-resize",opts:{maxw:1280,maxh:720}},{type:"img-border",opts:{pad:16,color:"#ffffff"}},
   {type:"img-watermark",opts:{text:"PREVIEW",opacity:18}}]},
 {name:"Extract text pack",desc:"Pull selectable text out of every PDF in the batch.",
  steps:[{type:"pdf-extract-text",opts:{markers:true}}]}
];

function defaultOpts(type){var o={};(STEPS[type].opts||[]).forEach(function(f){o[f.k]=f.def;});return o;}
function normaliseSteps(raw){
  if(!Array.isArray(raw))throw new Error("workflow JSON has no steps list");
  return raw.map(function(s,i){
    if(!s||!STEPS[s.type])throw new Error("step "+(i+1)+" has unknown type \""+(s&&s.type)+"\" — it was not imported");
    var o=defaultOpts(s.type);Object.keys(s.opts||{}).forEach(function(k){if(k in o)o[k]=s.opts[k];});
    return{type:s.type,opts:o};
  });
}
function validate(steps){
  var errs=[];
  if(!steps.length)errs.push("Add at least one step.");
  var kind=null;
  steps.forEach(function(s,i){var d=STEPS[s.type];
    if(d.batch&&i!==0)errs.push("\""+d.label+"\" must be the first step.");
    if(d.terminal&&i!==steps.length-1)errs.push("\""+d.label+"\" produces final files, so it must be the last step.");
    if(kind&&d.inn!==kind)errs.push("Step "+(i+1)+" ("+d.label+") needs "+d.inn+" input but the previous step produces "+kind+".");
    kind=d.out==="multi"?"multi":d.out;
  });
  return errs;
}
function kindOfFile(name,mime){
  if(mime==="application/pdf"||/\.pdf$/i.test(name))return"pdf";
  if(/^image\//.test(mime||"")||/\.(png|jpe?g|webp|gif|bmp)$/i.test(name))return"image";
  return"other";
}
async function runChain(input,steps,log){
  var cur={kind:input.kind,bytes:input.bytes,name:input.name,mime:input.mime};
  for(var i=0;i<steps.length;i++){var s=steps[i],d=STEPS[s.type];
    if(d.batch){log.push({file:input.name,step:d.label,ok:true,note:"merged at batch level"});continue;}
    if(cur.kind!==d.inn)throw new Error("step \""+d.label+"\" needs a "+d.inn+" but got "+cur.kind+" — check the chain order");
    try{var res=await d.run(cur,s.opts);
      if(res.outputs){log.push({file:input.name,step:d.label,ok:true,note:res.outputs.length+" file(s) out"});
        return{outputs:res.outputs};}
      log.push({file:input.name,step:d.label,ok:true,note:fmtB(cur.bytes.length)+" → "+fmtB(res.bytes.length)});
      cur=res;
    }catch(e){log.push({file:input.name,step:d.label,ok:false,note:String(e&&e.message||e)});
      throw new Error(d.label+": "+(e&&e.message||e));}
  }
  return{outputs:[cur]};
}
async function runBatch(inputs,steps,log){
  var outs=[],failures=[];
  var work=inputs;
  if(steps.length&&STEPS[steps[0].type].batch){
    var pdfs=inputs.filter(function(f){return f.kind==="pdf";});
    var others=inputs.filter(function(f){return f.kind!=="pdf";});
    others.forEach(function(f){failures.push({file:f.name,error:"merge step needs PDFs — this file was skipped"});
      log.push({file:f.name,step:STEPS[steps[0].type].label,ok:false,note:"not a PDF, skipped"});});
    if(!pdfs.length)throw new Error("the merge step needs at least one PDF input");
    var d=await PDFLib.PDFDocument.create();
    for(var i=0;i<pdfs.length;i++){var src=await loadPdf(pdfs[i].bytes);
      var pages=await d.copyPages(src,src.getPageIndices());pages.forEach(function(p){d.addPage(p);});
      log.push({file:pdfs[i].name,step:STEPS[steps[0].type].label,ok:true,note:src.getPageCount()+" page(s) merged"});}
    work=[{kind:"pdf",bytes:await savePdf(d),name:"merged.pdf",mime:"application/pdf"}];
  }
  for(var j=0;j<work.length;j++){
    try{var r=await runChain(work[j],steps,log);outs=outs.concat(r.outputs);}
    catch(e){failures.push({file:work[j].name,error:String(e&&e.message||e)});}
  }
  return{outputs:outs,failures:failures};
}
function serialize(name,steps){return JSON.stringify({app:"stackpile-workflow",version:1,name:name||"My workflow",steps:steps},null,2);}
function parseWorkflow(text){
  var j;try{j=JSON.parse(text);}catch(e){throw new Error("that file is not valid JSON");}
  if(!j||j.app!=="stackpile-workflow")throw new Error("that JSON is not a Stackpile workflow (missing app marker)");
  return{name:String(j.name||"Imported workflow"),steps:normaliseSteps(j.steps)};
}

/* ---------- UI ---------- */
var steps=[],files=[],results=[],busy=false,dead=false;
var CSS=".wf-wrap{box-sizing:border-box;max-width:100%;color:var(--ink,#26190e)}.wf-wrap *{box-sizing:border-box}"
+".wf-card{background:var(--panel,#fffdf7);border:var(--border,2px solid #26190e);border-radius:18px;padding:16px 18px;margin-top:14px;max-width:100%}"
+".wf-card h3{margin:0 0 8px;font-size:1.08rem;font-weight:900}.wf-note{font-size:.9rem;line-height:1.55;color:var(--ink-2,#6b5b48);margin:6px 0}"
+".wf-step{border:2px solid var(--ink,#26190e);border-radius:14px;padding:12px;margin-top:10px;background:var(--panel-2,#f6ecda)}"
+".wf-step h4{margin:0 0 4px;font-size:.98rem}.wf-grid{display:flex;flex-wrap:wrap;gap:10px}.wf-grid>div{flex:1 1 150px;min-width:0}"
+".wf-wrap select,.wf-wrap input[type=text],.wf-wrap input[type=number]{width:100%;background:var(--panel,#fffdf7);color:var(--ink,#26190e);border:2px solid var(--ink,#26190e);border-radius:12px;padding:9px 11px;font:inherit;font-size:.95rem;min-height:2.75rem}"
+".wf-wrap input[type=color]{width:100%;height:2.75rem;padding:2px 4px;background:var(--panel,#fffdf7);border:2px solid var(--ink,#26190e);border-radius:12px}"
+".wf-check{display:inline-flex;gap:8px;align-items:center;font-weight:700;min-height:2.75rem}"
+".wf-log{font-family:ui-monospace,monospace;font-size:.83rem;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere;max-height:16rem;overflow:auto}"
+".wf-result{border:var(--border,2px solid #26190e);border-radius:16px;background:var(--panel,#fffdf7);padding:14px;margin-top:14px;box-shadow:3px 3px 0 var(--ink,#26190e)}"
+".wf-presets{display:flex;flex-wrap:wrap;gap:8px}.wf-arrow{text-align:center;font-weight:900;margin:2px 0}"
+"@media (max-width:480px){.wf-card{padding:14px}}";
function say(t,cls){var m=el("wfStatus");if(m){m.textContent=t;m.className="msg"+(cls?" "+cls:"");}}
function download(blob,name){if(typeof dlBlob==="function"){dlBlob(blob,name);return;}
  var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;a.click();
  setTimeout(function(){URL.revokeObjectURL(a.href);},4000);}
function optField(si,f,val){
  var id="wfOpt-"+si+"-"+f.k,lab='<label class="f" for="'+id+'">'+esc(f.label)+"</label>";
  if(f.kind==="select")return "<div>"+lab+'<select id="'+id+'" data-step="'+si+'" data-key="'+f.k+'">'
    +f.options.map(function(o){return '<option value="'+esc(o[0])+'"'+(String(val)===String(o[0])?" selected":"")+">"+esc(o[1])+"</option>";}).join("")+"</select></div>";
  if(f.kind==="check")return '<div><label class="wf-check"><input type="checkbox" id="'+id+'" data-step="'+si+'" data-key="'+f.k+'"'+(val?" checked":"")+"> "+esc(f.label)+"</label></div>";
  if(f.kind==="color")return "<div>"+lab+'<input type="color" id="'+id+'" data-step="'+si+'" data-key="'+f.k+'" value="'+esc(val||"#000000")+'"></div>';
  if(f.kind==="number")return "<div>"+lab+'<input type="number" id="'+id+'" data-step="'+si+'" data-key="'+f.k+'" value="'+esc(val)+'"'
    +(f.min!=null?' min="'+f.min+'"':"")+(f.max!=null?' max="'+f.max+'"':"")+"></div>";
  return "<div>"+lab+'<input type="text" id="'+id+'" data-step="'+si+'" data-key="'+f.k+'" value="'+esc(val)+'" autocomplete="off"></div>';
}
function renderSteps(){
  var host=el("wfSteps");if(!host)return;
  if(!steps.length){host.innerHTML='<p class="wf-note">No steps yet — pick a preset above or add a step below. A workflow needs at least one step before it can run.</p>';}
  else host.innerHTML=steps.map(function(s,i){var d=STEPS[s.type];
    return (i?'<div class="wf-arrow" aria-hidden="true">↓</div>':"")
    +'<div class="wf-step"><h4>'+(i+1)+". "+esc(d.label)+' <span class="wf-note">('+esc(d.group)+" · "+d.inn+" → "+d.out+")</span></h4>"
    +(d.hint?'<p class="wf-note">'+esc(d.hint)+"</p>":"")
    +'<div class="wf-grid">'+(d.opts||[]).map(function(f){return optField(i,f,s.opts[f.k]);}).join("")+"</div>"
    +'<div class="w-row"><button type="button" class="act2" data-move="-1" data-i="'+i+'"'+(i===0?" disabled":"")+'>↑ Move up</button>'
    +'<button type="button" class="act2" data-move="1" data-i="'+i+'"'+(i===steps.length-1?" disabled":"")+'>↓ Move down</button>'
    +'<button type="button" class="act2" data-dup="'+i+'">Duplicate</button>'
    +'<button type="button" class="act2" data-del="'+i+'">Remove step</button></div></div>';
  }).join("");
  host.querySelectorAll("[data-key]").forEach(function(inp){
    inp.addEventListener("change",function(){var s=steps[+inp.getAttribute("data-step")],k=inp.getAttribute("data-key");
      s.opts[k]=inp.type==="checkbox"?inp.checked:inp.type==="number"?(+inp.value):inp.value;syncUi();});
    inp.addEventListener("input",function(){var s=steps[+inp.getAttribute("data-step")],k=inp.getAttribute("data-key");
      if(inp.type!=="checkbox")s.opts[k]=inp.type==="number"?(+inp.value):inp.value;});
  });
  host.querySelectorAll("[data-move]").forEach(function(b){b.onclick=function(){var i=+b.getAttribute("data-i"),j=i+ +b.getAttribute("data-move");
    var t=steps[i];steps[i]=steps[j];steps[j]=t;renderSteps();syncUi();};});
  host.querySelectorAll("[data-dup]").forEach(function(b){b.onclick=function(){var i=+b.getAttribute("data-dup");
    steps.splice(i+1,0,JSON.parse(JSON.stringify(steps[i])));renderSteps();syncUi();};});
  host.querySelectorAll("[data-del]").forEach(function(b){b.onclick=function(){steps.splice(+b.getAttribute("data-del"),1);
    renderSteps();syncUi();};});
  syncUi();
}
function savedList(){try{return JSON.parse(localStorage.getItem("spWorkflows")||"[]");}catch(e){return[];}}
function renderSaved(){
  var host=el("wfSaved");if(!host)return;var list=savedList();
  host.innerHTML=list.length?list.map(function(w,i){return '<div class="w-row"><b>'+esc(w.name)+'</b> <span class="wf-note">'
    +w.steps.length+' step(s)</span><button type="button" class="act2" data-load="'+i+'">Load</button>'
    +'<button type="button" class="act2" data-forget="'+i+'">Delete saved</button></div>';}).join("")
    :'<p class="wf-note">No saved workflows in this browser yet. Saving is explicit: nothing is stored until you press Save workflow.</p>';
  host.querySelectorAll("[data-load]").forEach(function(b){b.onclick=function(){var w=savedList()[+b.getAttribute("data-load")];
    try{steps=normaliseSteps(w.steps);el("wfName").value=w.name;renderSteps();say("Loaded \""+w.name+"\". Add files and run.");}
    catch(e){say("Could not load that workflow: "+e.message);}};});
  host.querySelectorAll("[data-forget]").forEach(function(b){b.onclick=function(){var list=savedList();
    list.splice(+b.getAttribute("data-forget"),1);localStorage.setItem("spWorkflows",JSON.stringify(list));renderSaved();};});
}
function syncUi(){
  var errs=validate(steps),run=el("wfRun");
  if(run){run.disabled=busy||!!errs.length||!files.length;
    run.textContent=busy?"Running…":errs.length?"Fix the chain to run":!files.length?"Add files to run":
      "Run workflow on "+files.length+" file(s)";}
  var v=el("wfValidate");
  if(v)v.innerHTML=errs.length?'<p class="wf-note" role="alert"><b>Chain problem:</b> '+esc(errs.join(" "))+"</p>"
    :(steps.length?'<p class="wf-note">Chain is valid: '+steps.length+" step(s), "+(STEPS[steps[0].type].inn)+" in → "
      +STEPS[steps[steps.length-1].type].out+" out.</p>":"");
  var fl=el("wfFileList");
  if(fl)fl.innerHTML=files.length?files.map(function(f,i){return '<div class="w-row"><span>'+esc(f.name)+" · "+fmtB(f.bytes.length)
    +" · "+f.kind+'</span><button type="button" class="act2" data-rmfile="'+i+'">Remove</button></div>';}).join("")
    :'<p class="wf-note">No files yet.</p>';
  if(fl)fl.querySelectorAll("[data-rmfile]").forEach(function(b){b.onclick=function(){files.splice(+b.getAttribute("data-rmfile"),1);syncUi();};});
}
async function addFiles(list){
  var arr=Array.prototype.slice.call(list||[]);
  for(var i=0;i<arr.length;i++){var f=arr[i];
    files.push({name:f.name,mime:f.type,kind:kindOfFile(f.name,f.type),bytes:new Uint8Array(await f.arrayBuffer())});}
  if(arr.length)say(files.length+" file(s) ready. "+(steps.length?"Press Run workflow.":"Add steps, then run."));
  syncUi();
}
async function runAll(){
  if(busy)return;var errs=validate(steps);
  if(errs.length){say("Chain problem: "+errs.join(" "));return;}
  if(!files.length){say("Add at least one PDF or image file first.");return;}
  busy=true;results=[];syncUi();
  var log=[];say("Running "+steps.length+" step(s) over "+files.length+" file(s) on this device…");
  try{
    var r=await runBatch(files,steps,log);results=r.outputs;
    var host=el("wfResults");
    host.hidden=false;
    host.innerHTML='<div class="wf-result"><h4>Results — '+results.length+" file(s)"
      +(r.failures.length?", "+r.failures.length+" failure(s)":"")+"</h4>"
      +results.map(function(o,i){return '<div class="w-row"><span>'+esc(o.name)+" · "+fmtB(o.bytes.length)
        +'</span><button type="button" class="act2" data-dl="'+i+'">Download</button></div>';}).join("")
      +(results.length>1?'<div class="w-row"><button type="button" class="act" id="wfZip">Download all as ZIP</button></div>':"")
      +(r.failures.length?'<p class="wf-note"><b>Failed:</b> '+r.failures.map(function(f){return esc(f.file)+" — "+esc(f.error);}).join("<br>")+"</p>":"")
      +"</div>";
    host.querySelectorAll("[data-dl]").forEach(function(b){b.onclick=function(){var o=results[+b.getAttribute("data-dl")];
      download(new Blob([o.bytes],{type:o.mime}),o.name);};});
    var zipBtn=el("wfZip");
    if(zipBtn)zipBtn.onclick=async function(){
      if(typeof JSZip==="undefined"){say("The ZIP library did not load — download files individually.");return;}
      var zip=new JSZip();results.forEach(function(o){zip.file(o.name,o.bytes);});
      download(await zip.generateAsync({type:"blob"}),"workflow-results.zip");};
    say(results.length?("Done: "+results.length+" result file(s)"+(r.failures.length?"; "+r.failures.length+" file(s) failed — see the log":"")+".")
      :"No results — every file failed; the log names the step and reason for each.");
  }catch(e){say("Workflow stopped: "+(e&&e.message||e));}
  var logHost=el("wfLog");
  if(logHost){logHost.hidden=false;logHost.innerHTML='<div class="wf-result"><h4>Run log</h4><div class="wf-log">'
    +log.map(function(l){return esc((l.ok?"✓ ":"✗ ")+l.file+" — "+l.step+": "+l.note);}).join("\n")+"</div></div>";}
  busy=false;syncUi();
}
function init(){
  var root=el("workflowRoot");if(!root)return;
  dead=false;steps=[];files=[];results=[];busy=false;
  var groups={};Object.keys(STEPS).forEach(function(k){(groups[STEPS[k].group]=groups[STEPS[k].group]||[]).push(k);});
  root.innerHTML="<style>"+CSS+"</style><div class=\"wf-wrap\">"
  +'<div class="wf-card"><h3>How to use</h3><p class="wf-note">1. Start from a preset or add steps. '
  +"2. Set each step's options and order. 3. Add one file or a batch, then run — every step reports in the log, "
  +"and one bad file never stops the rest. Save the recipe in this browser or export it as JSON to reuse. "
  +"Files never leave this device. AI translate/summarise are not steps here: those engines live in the AI tools "
  +"with their own model-download and key consent, so chain them there instead.</p>"
  +'<h3>Presets</h3><div class="wf-presets">'+PRESETS.map(function(p,i){
      return '<button type="button" class="act2" data-preset="'+i+'" title="'+esc(p.desc)+'">'+esc(p.name)+"</button>";}).join("")+"</div>"
  +'<p class="wf-note" id="wfPresetDesc"></p></div>'
  +'<div class="wf-card"><h3>1. Build the chain ('+Object.keys(STEPS).length+' step types)</h3><div id="wfSteps"></div><div id="wfValidate"></div>'
  +'<div class="wf-grid" style="margin-top:12px"><div style="flex:2 1 220px"><label class="f" for="wfAddSel">Add a step</label>'
  +'<select id="wfAddSel">'+Object.keys(groups).map(function(g){return '<optgroup label="'+esc(g)+'">'
      +groups[g].map(function(k){return '<option value="'+k+'">'+esc(STEPS[k].label)+"</option>";}).join("")+"</optgroup>";}).join("")
  +'</select></div><div><label class="f" aria-hidden="true">&nbsp;</label><button type="button" class="act" id="wfAdd">Add step</button></div></div></div>'
  +'<div class="wf-card"><h3>2. Save, export, import</h3>'
  +'<div class="wf-grid"><div style="flex:2 1 220px"><label class="f" for="wfName">Workflow name</label>'
  +'<input type="text" id="wfName" value="My workflow" autocomplete="off"></div></div>'
  +'<div class="w-row"><button type="button" class="act2" id="wfSave">Save in this browser</button>'
  +'<button type="button" class="act2" id="wfExport">Export JSON</button>'
  +'<label class="act2" for="wfImport" style="display:inline-flex;align-items:center;cursor:pointer">Import JSON</label>'
  +'<input type="file" id="wfImport" accept="application/json,.json" hidden></div><div id="wfSaved"></div></div>'
  +'<div class="wf-card"><h3>3. Add files and run</h3>'
  +'<label class="f" for="wfFiles">PDFs or images (batch)</label>'
  +'<input type="file" id="wfFiles" accept="application/pdf,image/*" multiple><div id="wfFileList"></div>'
  +'<div class="w-row"><button type="button" class="act" id="wfRun" disabled>Add files to run</button></div>'
  +'<p class="msg" id="wfStatus" role="status" aria-live="polite">Pick a preset or add a step to start.</p>'
  +'<div id="wfResults" hidden></div><div id="wfLog" hidden></div></div></div>';
  root.querySelectorAll("[data-preset]").forEach(function(b){b.onclick=function(){var p=PRESETS[+b.getAttribute("data-preset")];
    steps=normaliseSteps(JSON.parse(JSON.stringify(p.steps)));el("wfName").value=p.name;
    el("wfPresetDesc").textContent=p.name+": "+p.desc;renderSteps();
    say("Preset \""+p.name+"\" loaded ("+steps.length+" steps). Add files and run, or tweak any step first.");};});
  el("wfAdd").onclick=function(){var t=el("wfAddSel").value;
    steps.push({type:t,opts:defaultOpts(t)});renderSteps();};
  el("wfSave").onclick=function(){if(!steps.length){say("Add at least one step before saving.");return;}
    var list=savedList(),name=el("wfName").value.trim()||"My workflow";
    list=list.filter(function(w){return w.name!==name;});list.push({name:name,steps:steps});
    try{localStorage.setItem("spWorkflows",JSON.stringify(list));renderSaved();
      say("Saved \""+name+"\" in this browser ("+steps.length+" steps). It is stored only here; export JSON to move it.");}
    catch(e){say("Saving failed: this browser refused local storage ("+e.message+"). Export JSON instead.");}};
  el("wfExport").onclick=function(){if(!steps.length){say("Add at least one step before exporting.");return;}
    var name=el("wfName").value.trim()||"My workflow";
    download(new Blob([serialize(name,steps)],{type:"application/json"}),base(name).replace(/[^\w-]+/g,"-")+".workflow.json");
    say("Exported \""+name+"\" as JSON — import it here any time to rebuild the chain.");};
  el("wfImport").addEventListener("change",async function(){var f=this.files&&this.files[0];this.value="";if(!f)return;
    try{var w=parseWorkflow(await f.text());steps=w.steps;el("wfName").value=w.name;renderSteps();
      say("Imported \""+w.name+"\" ("+steps.length+" steps). Add files and run.");}
    catch(e){say("Import failed: "+e.message);}});
  el("wfFiles").addEventListener("change",function(){addFiles(this.files);this.value="";});
  el("wfRun").onclick=runAll;
  renderSteps();renderSaved();syncUi();
  if(typeof WIDGET!=="undefined"&&WIDGET.stops)WIDGET.stops.push(function(){dead=true;files=[];results=[];});
}
if(typeof SELF_CONTAINED_WIDGETS!=="undefined")SELF_CONTAINED_WIDGETS["workflow-builder"]=1;
window.__widgetInit=window.__widgetInit||{};
window.__widgetInit["workflow-builder"]=init;
window.__workflowTest={STEPS:STEPS,PRESETS:PRESETS,validate:validate,serialize:serialize,
  parseWorkflow:parseWorkflow,normaliseSteps:normaliseSteps,runBatch:runBatch,runChain:runChain,kindOfFile:kindOfFile};
__lazyFill("workflow-builder",{id:"workflow-builder",cat:"Productivity",name:"Workflow Builder",desc:DESC,
 widget:"workflow-builder",noInput:true,
 extras:'<div id="workflowRoot"><p class="msg" aria-live="polite">Loading workflow builder…</p></div>',
 run:function(){return "Use the panel above: pick a preset or add steps, set each step's options, add files, and run. "
   +"Save the recipe in this browser or export/import it as JSON. Everything runs on this device.";}});
})();
