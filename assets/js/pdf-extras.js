/* PDF extras: tools added after comparing with other PDF suites.
   Plugs into the existing PDF file tools by wrapping runPdfTool(mode, files):
   our modes are handled here, every other mode goes to the original.
   Everything runs on this device. Pure helpers live on window.PDFX so they can
   be tested without a browser. */
(function(){
"use strict";
var X=window.PDFX={noDone:{}};

/* ---------------- shared helpers ---------------- */
function el(id){return document.getElementById(id);}
function val(id,d){var e=el(id);return e&&e.value!==""?e.value:d;}
function chk(id){var e=el(id);return !!(e&&e.checked);}
function esc2(s){return typeof esc==="function"?esc(s):String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
function say(html){var r=el("fileResult");if(r)r.innerHTML=html;}
function done(msg){if(typeof fileMsg==="function")fileMsg(msg,true);}
async function openPdfJs(file){
  if(typeof pdfjsLib==="undefined")throw new Error("PDF.js didn't load. Check your connection and reload.");
  if(typeof ensurePdfJsWorker==="function")ensurePdfJsWorker();
  var bytes=await pdfReadBytes(file);
  try{return await pdfjsLib.getDocument({data:bytes.slice()}).promise;}
  catch(e){
    if(e&&e.name==="PasswordException")throw new Error("This PDF is password protected. Use Unlock PDF first.");
    throw new Error("This PDF could not be read. Try Repair PDF first.");
  }
}
function canvasOf(w,h){var c=document.createElement("canvas");c.width=Math.max(1,Math.floor(w));c.height=Math.max(1,Math.floor(h));return c;}
function toBlob(c,type,q){return new Promise(function(res){c.toBlob(res,type,q);});}
async function renderPage(pdf,n,scale,bg){
  var page=await pdf.getPage(n),vp=page.getViewport({scale:scale}),c=canvasOf(vp.width,vp.height),g=c.getContext("2d");
  g.fillStyle=bg||"#ffffff";g.fillRect(0,0,c.width,c.height);
  await page.render({canvasContext:g,viewport:vp}).promise;
  return c;
}
function download(blob,name){dlBlob(blob,name);}

/* ---------------- text lines from PDF.js items ---------------- */
X.pageLines=function(items){
  var rows=[];
  items.forEach(function(it){
    if(!it||typeof it.str!=="string"||!it.str.trim())return;
    var y=it.transform[5],x=it.transform[4],row=null;
    for(var i=0;i<rows.length;i++){if(Math.abs(rows[i].y-y)<=2.5){row=rows[i];break;}}
    if(!row){row={y:y,parts:[]};rows.push(row);}
    row.parts.push({x:x,w:it.width||0,s:it.str});
  });
  rows.sort(function(a,b){return b.y-a.y;});
  return rows.map(function(r){
    r.parts.sort(function(a,b){return a.x-b.x;});
    var out="",end=null;
    r.parts.forEach(function(p){
      if(end!==null){var gap=p.x-end;out+=gap>12?"   ":(gap>1?" ":"");}
      out+=p.s;end=p.x+p.w;
    });
    return out.replace(/\s+$/,"");
  });
};
async function pdfText(pdf,maxPages){
  var pages=[],n=Math.min(pdf.numPages,maxPages||pdf.numPages);
  for(var i=1;i<=n;i++){
    var tc=await (await pdf.getPage(i)).getTextContent();
    pages.push(X.pageLines(tc.items));
  }
  return pages;
}

/* ---------------- 1. PDF to long image ---------------- */
X.planLongImage=function(sizes,scale,gap,maxDim,maxArea){
  for(var tries=0;tries<40;tries++){
    var w=0,h=0,offs=[];
    sizes.forEach(function(s,i){offs.push(h);h+=Math.ceil(s.h*scale)+(i<sizes.length-1?gap:0);w=Math.max(w,Math.ceil(s.w*scale));});
    if(h<=maxDim&&w<=maxDim&&w*h<=maxArea)return {scale:scale,w:w,h:h,offs:offs};
    scale*=0.9;
    if(scale<0.15)break;
  }
  throw new Error("This PDF is too long to fit in a single image. Split it into parts first.");
};
async function runLongImage(files){
  var pdf=await openPdfJs(files[0]),scale=parseFloat(val("pxScale","1.5")),gap=parseInt(val("pxGap","0"),10)||0;
  var fmt=val("pxFmt","png"),sizes=[];
  for(var i=1;i<=pdf.numPages;i++){var vp=(await pdf.getPage(i)).getViewport({scale:1});sizes.push({w:vp.width,h:vp.height});}
  var plan=X.planLongImage(sizes,scale,gap,16000,200000000),big=canvasOf(plan.w,plan.h),g=big.getContext("2d");
  g.fillStyle=gap>0?"#e5e7eb":"#ffffff";g.fillRect(0,0,big.width,big.height);
  for(var p=1;p<=pdf.numPages;p++){
    var c=await renderPage(pdf,p,plan.scale);
    g.drawImage(c,Math.round((plan.w-c.width)/2),plan.offs[p-1]);
    c.width=c.height=1;
  }
  var blob=await toBlob(big,fmt==="jpg"?"image/jpeg":"image/png",0.92);
  if(!blob)throw new Error("The browser could not create an image this large. Try a lower resolution.");
  download(blob,"long-image."+(fmt==="jpg"?"jpg":"png"));
  say('<p class="mono" style="font-size:.9rem">'+pdf.numPages+' page(s) stitched into one '+plan.w+' \u00d7 '+plan.h+' px image'+(plan.scale<scale?' (scaled down from '+scale+'\u00d7 to '+plan.scale.toFixed(2)+'\u00d7 to fit browser limits)':'')+'.</p>');
  done("Done. long-image."+(fmt==="jpg"?"jpg":"png")+" is ready. Tap the Download button below.");
}

/* ---------------- 2. Scan cleaner ---------------- */
/* Box blur of a gray plane through an integral image: O(n). */
X.boxBlur=function(gray,w,h,r){
  var W=w+1,I=new Float64Array(W*(h+1)),x,y;
  for(y=1;y<=h;y++){var rs=0;for(x=1;x<=w;x++){rs+=gray[(y-1)*w+(x-1)];I[y*W+x]=I[(y-1)*W+x]+rs;}}
  var out=new Float32Array(w*h);
  for(y=0;y<h;y++){
    var y0=Math.max(0,y-r),y1=Math.min(h,y+r+1);
    for(x=0;x<w;x++){
      var x0=Math.max(0,x-r),x1=Math.min(w,x+r+1);
      var s=I[y1*W+x1]-I[y0*W+x1]-I[y1*W+x0]+I[y0*W+x0];
      out[y*w+x]=s/((x1-x0)*(y1-y0));
    }
  }
  return out;
};
/* mode: clean (grey, flat, crisp) | shadow (keep colour, remove shadow) | bw (black and white) | boost (colour, punchier) */
X.cleanPixels=function(d,w,h,mode){
  var n=w*h,gray=new Float32Array(n),i;
  for(i=0;i<n;i++)gray[i]=0.299*d[i*4]+0.587*d[i*4+1]+0.114*d[i*4+2];
  /* Background estimate: wide blur of a "paper" plane where dark ink is replaced by its local max. */
  var small=Math.max(w,h)>1400?4:2,sw=Math.ceil(w/small),sh=Math.ceil(h/small),sg=new Float32Array(sw*sh),x,y;
  for(y=0;y<sh;y++)for(x=0;x<sw;x++){
    var mx=0;
    for(var yy=y*small;yy<Math.min(h,y*small+small);yy++)for(var xx=x*small;xx<Math.min(w,x*small+small);xx++){var v=gray[yy*w+xx];if(v>mx)mx=v;}
    sg[y*sw+x]=mx;
  }
  var rad=Math.max(3,Math.round(Math.max(sw,sh)/18)),bgS=X.boxBlur(X.boxBlur(sg,sw,sh,rad),sw,sh,rad);
  var gsum=0;for(i=0;i<n;i++)gsum+=gray[i];
  function bgAt(px,py){
    var fx=Math.min(sw-1,Math.floor(px/small)),fy=Math.min(sh-1,Math.floor(py/small));
    var b=bgS[fy*sw+fx];return b<40?40:b;
  }
  var lo=255,hi=0,flat=new Float32Array(n);
  for(y=0;y<h;y++)for(x=0;x<w;x++){
    var k=y*w+x,f=Math.min(255,gray[k]/bgAt(x,y)*255);
    flat[k]=f;
  }
  /* Levels from a histogram of the flattened gray plane. */
  var hist=new Uint32Array(256);
  for(i=0;i<n;i++)hist[Math.min(255,Math.max(0,flat[i]|0))]++;
  var acc=0,t1=n*0.01,t2=n*0.99;
  for(i=0;i<256;i++){acc+=hist[i];if(lo===255&&acc>=t1)lo=i;if(acc>=t2){hi=i;break;}}
  if(hi-lo<30){lo=0;hi=255;}
  for(y=0;y<h;y++)for(x=0;x<w;x++){
    var p=y*w+x,o=p*4,fl=flat[p];
    if(mode==="bw"){
      var v1=fl<(hi*0.72+lo*0.28)?0:255;
      d[o]=d[o+1]=d[o+2]=v1;
    }else if(mode==="clean"){
      var v2=Math.max(0,Math.min(255,(fl-lo)/Math.max(1,hi-lo)*255));
      v2=v2>230?255:v2;
      d[o]=d[o+1]=d[o+2]=v2;
    }else{
      var gain=mode==="boost"?1.08:1,k255=255/bgAt(x,y),lo6=lo*0.6;
      for(var c=0;c<3;c++){
        var s=d[o+c]*k255;
        s=(s-lo6)/Math.max(1,255-lo6)*255*gain;
        d[o+c]=Math.max(0,Math.min(255,s));
      }
    }
    d[o+3]=255;
  }
  return d;
};
async function runScanClean(files){
  var pdf=await openPdfJs(files[0]),mode=val("pxMode","clean"),scale=parseFloat(val("pxRes","2"));
  var out=await PDFLib.PDFDocument.create();
  for(var p=1;p<=pdf.numPages;p++){
    var page=await pdf.getPage(p),vp1=page.getViewport({scale:1}),c=await renderPage(pdf,p,scale),g=c.getContext("2d");
    var img=g.getImageData(0,0,c.width,c.height);
    X.cleanPixels(img.data,c.width,c.height,mode);
    g.putImageData(img,0,0);
    var blob=await toBlob(c,"image/jpeg",mode==="bw"?0.8:0.9);
    var emb=await out.embedJpg(await blob.arrayBuffer());
    var pg=out.addPage([vp1.width,vp1.height]);
    pg.drawImage(emb,{x:0,y:0,width:vp1.width,height:vp1.height});
    c.width=c.height=1;
  }
  download(new Blob([verifyPdfBytes(await out.save())],{type:"application/pdf"}),"cleaned-scan.pdf");
  say('<p class="mono" style="font-size:.9rem">'+pdf.numPages+' page(s) cleaned ('+esc2(mode)+', '+scale+'\u00d7) and rebuilt as cleaned-scan.pdf. Pages are images, so text is not selectable; run OCR \u2192 Searchable PDF afterwards if you need that.</p>');
  done("Done. cleaned-scan.pdf is ready. Tap the Download button below.");
}

/* ---------------- 3. PDF to RTF ---------------- */
X.rtfEscape=function(s){
  var out="";
  for(var i=0;i<s.length;i++){
    var ch=s.charAt(i),c=s.charCodeAt(i);
    if(ch==="\\"||ch==="{"||ch==="}")out+="\\"+ch;
    else if(c>127){out+="\\u"+(c>32767?c-65536:c)+"?";}
    else out+=ch;
  }
  return out;
};
X.toRtf=function(pages){
  var body=pages.map(function(lines){
    return lines.map(function(l){return X.rtfEscape(l)+"\\par";}).join("\n");
  }).join("\n\\page\n");
  return "{\\rtf1\\ansi\\ansicpg1252\\deff0{\\fonttbl{\\f0\\fswiss Arial;}}\\f0\\fs22\n"+body+"\n}";
};
async function runPdfRtf(files){
  var pdf=await openPdfJs(files[0]),pages=await pdfText(pdf),chars=0;
  pages.forEach(function(p){p.forEach(function(l){chars+=l.length;});});
  if(chars<5)throw new Error("No text layer found. This looks like a scan. Run OCR \u2192 Searchable PDF first.");
  download(new Blob([X.toRtf(pages)],{type:"application/rtf"}),"document.rtf");
  say('<p class="mono" style="font-size:.9rem">'+pages.length+' page(s), '+chars+' characters written to document.rtf. Text and page breaks only; fonts, tables and images are not carried over.</p>');
  done("Done. document.rtf is ready. Tap the Download button below.");
}

/* ---------------- shared text-to-PDF layout (ODF and Markdown) ---------------- */
var WIN={"\u2018":"'","\u2019":"'","\u201c":'"',"\u201d":'"',"\u2013":"-","\u2014":"-","\u2026":"...","\u2022":"\u2022","\u00a0":" ","\u2192":"->","\u2190":"<-","\u2713":"v","\u2714":"v"};
X.toWinAnsi=function(s){
  var out="";
  for(var i=0;i<s.length;i++){
    var ch=s.charAt(i),c=s.charCodeAt(i);
    if(WIN[ch]!==undefined)out+=WIN[ch];
    else if(c===9)out+="    ";
    else if(c<32)out+="";
    else if(c<=255)out+=ch;
    else out+="?";
  }
  return out;
};
/* blocks: {t:"h1"|"h2"|"h3"|"p"|"li"|"code"|"quote"|"hr"|"pb", s:text} */
X.wrap=function(text,maxW,widthOf){
  var words=text.split(/\s+/).filter(Boolean),lines=[],cur="";
  words.forEach(function(w){
    var t=cur?cur+" "+w:w;
    if(widthOf(t)<=maxW){cur=t;return;}
    if(cur)lines.push(cur);
    while(widthOf(w)>maxW&&w.length>1){
      var k=w.length;while(k>1&&widthOf(w.slice(0,k))>maxW)k--;
      lines.push(w.slice(0,k));w=w.slice(k);
    }
    cur=w;
  });
  if(cur)lines.push(cur);
  return lines.length?lines:[""];
};
async function layoutPdf(blocks,opts){
  opts=opts||{};
  var doc=await PDFLib.PDFDocument.create(),F=PDFLib.StandardFonts;
  var reg=await doc.embedFont(F.Helvetica),bold=await doc.embedFont(F.HelveticaBold),mono=await doc.embedFont(F.Courier);
  var PW=595.28,PH=841.89,M=56,maxW=PW-2*M,page=doc.addPage([PW,PH]),y=PH-M;
  function newPage(){page=doc.addPage([PW,PH]);y=PH-M;}
  var spec={h1:{f:bold,s:20,lead:1.25,before:14,after:6},h2:{f:bold,s:15,lead:1.25,before:10,after:4},h3:{f:bold,s:12.5,lead:1.25,before:8,after:3},p:{f:reg,s:11,lead:1.4,before:0,after:6},li:{f:reg,s:11,lead:1.4,before:0,after:2,indent:16,bullet:true},code:{f:mono,s:9.5,lead:1.35,before:2,after:6,indent:8},quote:{f:reg,s:11,lead:1.4,before:0,after:6,indent:16},row:{f:mono,s:9,lead:1.3,before:0,after:0}};
  blocks.forEach(function(b){
    if(b.t==="pb"){newPage();return;}
    if(b.t==="hr"){if(y<M+20)newPage();page.drawLine({start:{x:M,y:y-4},end:{x:PW-M,y:y-4},thickness:0.6,color:PDFLib.rgb(0.6,0.6,0.6)});y-=14;return;}
    var sp=spec[b.t]||spec.p,txt=X.toWinAnsi(String(b.s||"")),indent=sp.indent||0;
    var widthOf=function(t){return sp.f.widthOfTextAtSize(t,sp.s);};
    var lines=b.t==="code"||b.t==="row"?txt.split("\n"):X.wrap(txt,maxW-indent-(sp.bullet?10:0),widthOf);
    if(b.t==="code"||b.t==="row"){
      var cw=sp.f.widthOfTextAtSize("M",sp.s),maxc=Math.max(10,Math.floor((maxW-indent)/cw)),cut=[];
      lines.forEach(function(l){while(l.length>maxc){cut.push(l.slice(0,maxc));l=l.slice(maxc);}cut.push(l);});
      lines=cut;
    }
    y-=sp.before;
    lines.forEach(function(l,i){
      var lh=sp.s*sp.lead;
      if(y-lh<M)newPage();
      y-=lh;
      var x=M+indent+(sp.bullet?10:0);
      if(sp.bullet&&i===0)page.drawText("\u2022",{x:M+indent-2,y:y,size:sp.s,font:reg,color:PDFLib.rgb(0.15,0.15,0.15)});
      page.drawText(l,{x:x,y:y,size:sp.s,font:sp.f,color:b.t==="quote"?PDFLib.rgb(0.35,0.35,0.35):PDFLib.rgb(0.1,0.1,0.1)});
    });
    y-=sp.after;
  });
  return doc;
}
X.layoutPdf=layoutPdf;

/* ---------------- 4. ODF (ODT, ODS, ODP) to PDF ---------------- */
X.odfBlocks=function(xml,kind){
  var doc=new DOMParser().parseFromString(xml,"application/xml");
  if(doc.getElementsByTagName("parsererror").length)throw new Error("The document XML could not be read.");
  var blocks=[];
  function txt(node){
    var s="";
    for(var c=node.firstChild;c;c=c.nextSibling){
      if(c.nodeType===3)s+=c.nodeValue;
      else if(c.nodeType===1){
        var n=c.localName;
        if(n==="s"){s+=" ".repeat(parseInt(c.getAttribute("text:c")||"1",10)||1);}
        else if(n==="tab")s+="\t";
        else if(n==="line-break")s+="\n";
        else s+=txt(c);
      }
    }
    return s;
  }
  function walk(node){
    for(var c=node.firstChild;c;c=c.nextSibling){
      if(c.nodeType!==1)continue;
      var n=c.localName;
      if(n==="h"){var lvl=parseInt(c.getAttribute("text:outline-level")||"1",10);blocks.push({t:lvl<=1?"h1":lvl===2?"h2":"h3",s:txt(c)});}
      else if(n==="p"){var t=txt(c);if(t.trim())blocks.push({t:"p",s:t});}
      else if(n==="list-item"){
        var inner=[];for(var k=c.firstChild;k;k=k.nextSibling){if(k.nodeType===1&&k.localName==="p")inner.push(txt(k));}
        if(inner.length)blocks.push({t:"li",s:inner.join(" ")});
        for(var k2=c.firstChild;k2;k2=k2.nextSibling){if(k2.nodeType===1&&k2.localName==="list")walk(k2);}
      }
      else if(n==="table"&&kind==="ods"){
        var name=c.getAttribute("table:name");if(name)blocks.push({t:"h2",s:name});
        var rows=[];
        for(var r=c.getElementsByTagName("table:table-row"),i=0;i<r.length;i++){
          var cells=[];
          for(var cc=r[i].firstChild;cc;cc=cc.nextSibling){
            if(cc.nodeType!==1||cc.localName!=="table-cell")continue;
            var rep=Math.min(20,parseInt(cc.getAttribute("table:number-columns-repeated")||"1",10)||1),tv=txt(cc).replace(/\s+/g," ").trim();
            for(var q=0;q<rep;q++)cells.push(tv);
          }
          while(cells.length&&!cells[cells.length-1])cells.pop();
          if(cells.length)rows.push(cells);
        }
        var cols=0;rows.forEach(function(r2){cols=Math.max(cols,r2.length);});
        var wid=[];for(var ci=0;ci<cols;ci++){wid[ci]=3;rows.forEach(function(r3){wid[ci]=Math.max(wid[ci],Math.min(24,(r3[ci]||"").length));});}
        rows.forEach(function(r4){blocks.push({t:"row",s:wid.map(function(w2,ci2){var v=(r4[ci2]||"");v=v.length>w2?v.slice(0,w2-1)+"~":v;return v+" ".repeat(w2-v.length);}).join(" | ").replace(/\s+$/,"")});});
        blocks.push({t:"p",s:""});
      }
      else if(n==="table"){walk(c);}
      else if(n==="page"&&kind==="odp"){
        var nm=c.getAttribute("draw:name");
        if(blocks.length)blocks.push({t:"pb"});
        if(nm)blocks.push({t:"h2",s:nm});
        walk(c);
      }
      else walk(c);
    }
  }
  walk(doc.documentElement);
  return blocks;
};
async function runOdfPdf(files){
  if(typeof JSZip==="undefined")throw new Error("The ZIP library didn't load. Check your connection and reload.");
  var f=files[0],kind=/\.ods$/i.test(f.name)?"ods":/\.odp$/i.test(f.name)?"odp":"odt";
  var zip=await JSZip.loadAsync(await f.arrayBuffer()),entry=zip.file("content.xml");
  if(!entry)throw new Error("This does not look like an OpenDocument file (no content.xml inside).");
  var blocks=X.odfBlocks(await entry.async("string"),kind);
  if(!blocks.length)throw new Error("No text was found in this document.");
  var doc=await layoutPdf(blocks);
  var name=f.name.replace(/\.[^.]+$/,"")||"document";
  download(new Blob([verifyPdfBytes(await doc.save())],{type:"application/pdf"}),name+".pdf");
  say('<p class="mono" style="font-size:.9rem">'+blocks.length+' blocks from the '+kind.toUpperCase()+' file written to '+esc2(name)+'.pdf. Text, headings, lists and table rows only. Images, charts and exact fonts are not carried over, and characters outside Latin-1 become "?".</p>');
  done("Done. "+name+".pdf is ready. Tap the Download button below.");
}

/* ---------------- 5. Markdown to PDF ---------------- */
X.mdBlocks=function(md){
  var lines=String(md).replace(/\r\n?/g,"\n").split("\n"),blocks=[],i=0,para=[];
  function inline(s){
    return s.replace(/!\[([^\]]*)\]\(([^)]*)\)/g,"[image: $1]").replace(/\[([^\]]+)\]\(([^)]+)\)/g,"$1 ($2)")
      .replace(/`([^`]+)`/g,"$1").replace(/(\*\*|__)(.*?)\1/g,"$2").replace(/(\*|_)(.*?)\1/g,"$2").replace(/~~(.*?)~~/g,"$1");
  }
  function flush(){if(para.length){blocks.push({t:"p",s:inline(para.join(" "))});para=[];}}
  while(i<lines.length){
    var l=lines[i],m;
    if(/^```/.test(l)){flush();var code=[];i++;while(i<lines.length&&!/^```/.test(lines[i])){code.push(lines[i]);i++;}i++;blocks.push({t:"code",s:code.join("\n")});continue;}
    if((m=/^(#{1,6})\s+(.*)$/.exec(l))){flush();blocks.push({t:m[1].length===1?"h1":m[1].length===2?"h2":"h3",s:inline(m[2])});i++;continue;}
    if(/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)){flush();blocks.push({t:"hr"});i++;continue;}
    if((m=/^\s*(?:[-*+]|\d+[.)])\s+(.*)$/.exec(l))){flush();blocks.push({t:"li",s:inline(m[1])});i++;continue;}
    if((m=/^>\s?(.*)$/.exec(l))){flush();blocks.push({t:"quote",s:inline(m[1])});i++;continue;}
    if(/^\s*\|.*\|\s*$/.test(l)){
      flush();var rows=[];
      while(i<lines.length&&/^\s*\|.*\|\s*$/.test(lines[i])){if(!/^\s*\|[\s:|-]+\|\s*$/.test(lines[i]))rows.push(lines[i].trim().replace(/^\||\|$/g,"").split("|").map(function(c){return inline(c.trim());}));i++;}
      var cols=0;rows.forEach(function(r){cols=Math.max(cols,r.length);});
      var wid=[];for(var c=0;c<cols;c++){wid[c]=3;rows.forEach(function(r){wid[c]=Math.max(wid[c],Math.min(22,(r[c]||"").length));});}
      rows.forEach(function(r){blocks.push({t:"row",s:wid.map(function(w,c2){var v=r[c2]||"";v=v.length>w?v.slice(0,w-1)+"~":v;return v+" ".repeat(w-v.length);}).join(" | ").replace(/\s+$/,"")});});
      blocks.push({t:"p",s:""});continue;
    }
    if(!l.trim()){flush();i++;continue;}
    para.push(l.trim());i++;
  }
  flush();
  return blocks.filter(function(b){return b.t!=="p"||b.s!=="";});
};
async function runMdPdf(files){
  var text=await files[0].text();
  if(!text.trim())throw new Error("The file is empty.");
  var blocks=X.mdBlocks(text),doc=await layoutPdf(blocks),name=files[0].name.replace(/\.[^.]+$/,"")||"document";
  download(new Blob([verifyPdfBytes(await doc.save())],{type:"application/pdf"}),name+".pdf");
  say('<p class="mono" style="font-size:.9rem">'+blocks.length+' blocks laid out on A4 as '+esc2(name)+'.pdf (headings, lists, quotes, code, simple tables). Images are replaced by a text note and characters outside Latin-1 become "?".</p>');
  done("Done. "+name+".pdf is ready. Tap the Download button below.");
}

/* ---------------- 6. Replace text in PDF (visual overlay) ---------------- */
X.findMatches=function(items,find,caseSensitive){
  var out=[],needle=caseSensitive?find:find.toLowerCase();
  if(!needle)return out;
  items.forEach(function(it){
    if(!it||typeof it.str!=="string"||!it.str)return;
    var hay=caseSensitive?it.str:it.str.toLowerCase(),from=0,idx;
    var total=it.width||0,len=it.str.length,size=Math.abs(it.transform[3])||it.height||10;
    while((idx=hay.indexOf(needle,from))>=0){
      out.push({x:it.transform[4]+total*(idx/len),y:it.transform[5],w:total*(needle.length/len),size:size});
      from=idx+needle.length;
    }
  });
  return out;
};
async function runReplaceText(files){
  var find=val("pxFind",""),repl=val("pxRepl",""),cs=chk("pxCase"),flat=chk("pxFlatten");
  if(!find)throw new Error("Type the text to find.");
  var bytes=await pdfReadBytes(files[0]),pdf=await openPdfJs(files[0]),doc=await loadPdfForEdit(files[0]);
  var font=await doc.embedFont(PDFLib.StandardFonts.Helvetica),pages=doc.getPages(),total=0,skipped=0;
  for(var p=1;p<=pdf.numPages;p++){
    var tc=await (await pdf.getPage(p)).getTextContent(),ms=X.findMatches(tc.items,find,cs);
    if(!ms.length)continue;
    var pg=pages[p-1];
    if(pg.getRotation().angle%360!==0){skipped+=ms.length;continue;}
    ms.forEach(function(m){
      var safe=X.toWinAnsi(repl),size=m.size,w=safe?font.widthOfTextAtSize(safe,size):0;
      if(w>m.w*1.25&&w>0)size=Math.max(6,size*(m.w*1.25)/w);
      pg.drawRectangle({x:m.x-0.5,y:m.y-m.size*0.22,width:m.w+1,height:m.size*1.18,color:PDFLib.rgb(1,1,1)});
      if(safe)pg.drawText(safe,{x:m.x,y:m.y,size:size,font:font,color:PDFLib.rgb(0,0,0)});
      total++;
    });
  }
  if(!total)throw new Error("\u201c"+find+"\u201d was not found"+(skipped?" on any unrotated page":" in the text layer")+". Scanned pages have no text layer: run OCR first.");
  var outBytes=await doc.save(),name="replaced.pdf",note="";
  if(flat){
    var src=await pdfjsLib.getDocument({data:outBytes.slice()}).promise,rd=await PDFLib.PDFDocument.create();
    for(var q=1;q<=src.numPages;q++){
      var page=await src.getPage(q),vp1=page.getViewport({scale:1}),c=await renderPage(src,q,2),jb=await toBlob(c,"image/jpeg",0.92);
      var emb=await rd.embedJpg(await jb.arrayBuffer()),np=rd.addPage([vp1.width,vp1.height]);
      np.drawImage(emb,{x:0,y:0,width:vp1.width,height:vp1.height});c.width=c.height=1;
    }
    outBytes=await rd.save();name="replaced-flattened.pdf";
    note=" The pages were rebuilt as images, so the old text is gone from the file.";
  }else note=" The old text is only covered, not removed: it can still be copied from the file. Tick \u201cRebuild pages as images\u201d to remove it for good.";
  download(new Blob([verifyPdfBytes(outBytes)],{type:"application/pdf"}),name);
  say('<p class="mono" style="font-size:.9rem">'+total+' replacement(s) made'+(skipped?', '+skipped+' skipped on rotated pages':'')+'. Only matches inside a single line fragment are found; the new text uses Helvetica.'+esc2(note)+'</p>');
  done("Done. "+name+" is ready. Tap the Download button below.");
}

/* ---------------- 7. Document data extractor ---------------- */
var MONTHS="jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec|january|february|march|april|june|july|august|september|october|november|december";
X.parseAmount=function(s){
  s=String(s).replace(/[^\d.,-]/g,"");
  if(!s)return NaN;
  var lastDot=s.lastIndexOf("."),lastCom=s.lastIndexOf(",");
  if(lastDot>-1&&lastCom>-1){
    if(lastCom>lastDot)s=s.replace(/\./g,"").replace(",",".");
    else s=s.replace(/,/g,"");
  }else if(lastCom>-1){
    s=/,\d{2}$/.test(s)&&s.indexOf(",")===lastCom?s.replace(",","."):s.replace(/,/g,"");
  }
  return parseFloat(s);
};
X.extractFields=function(text){
  var lines=String(text).split(/\r?\n/).map(function(l){return l.trim();}).filter(Boolean),res={dates:[],emails:[],phones:[],ids:[],items:[]},m;
  var flat=lines.join("\n");
  var amt="(?:[$\u20ac\u00a3\u20b9]|rs\\.?|inr|usd|eur|gbp)?\\s*(-?\\d[\\d.,]*\\d|\\d)";
  function lastAmount(re){
    var found=null;
    lines.forEach(function(l){
      var mm=re.exec(l);
      if(!mm)return;
      var rest=l.slice(mm.index+mm[0].length),ar=new RegExp(amt+"(?!\\d)(\\s*%)?","ig"),am,last=null;
      while((am=ar.exec(rest))){if(am[2])continue;var v=X.parseAmount(am[1]);if(!isNaN(v))last=v;}
      if(last!==null)found={v:last,line:l};
    });
    return found;
  }
  var tot=null;
  [/(grand\s+total|total\s+due|amount\s+due|balance\s+due|total\s+amount|net\s+payable|amount\s+payable)\b/i,/\btotal\b(?!\s+(?:tax|vat|gst|discount))/i].some(function(re){tot=lastAmount(re);return !!tot;});
  var sub=lastAmount(/\bsub\s*-?\s*total\b/i),tax=lastAmount(/\b(vat|gst|igst|cgst|sgst|sales\s+tax|tax)\b/i),disc=lastAmount(/\bdiscount\b/i);
  if(tot)res.total=tot.v;if(sub)res.subtotal=sub.v;if(tax)res.tax=tax.v;if(disc)res.discount=disc.v;
  var cur=/(\u20b9|\brs\.?\b|\binr\b)/i.test(flat)?"INR":/(\u20ac|\beur\b)/i.test(flat)?"EUR":/(\u00a3|\bgbp\b)/i.test(flat)?"GBP":/(\$|\busd\b)/i.test(flat)?"USD":"";
  if(cur)res.currency=cur;
  if((m=/\b(?:invoice|inv|bill|receipt|order|po|purchase\s+order)\s*(?:no\.?|number|num|#|id)?\s*[:#\-]?\s*([A-Z0-9][A-Z0-9\-\/]{2,})/i.exec(flat))&&/\d/.test(m[1]))res.number=m[1];
  var dre=[/\b(\d{4}-\d{2}-\d{2})\b/g,/\b(\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4})\b/g,new RegExp("\\b(\\d{1,2}(?:st|nd|rd|th)?\\s+(?:"+MONTHS+")\\.?,?\\s+\\d{2,4})\\b","gi"),new RegExp("\\b((?:"+MONTHS+")\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?,?\\s+\\d{2,4})\\b","gi")];
  dre.forEach(function(re){var d;while((d=re.exec(flat))){if(res.dates.indexOf(d[1])<0)res.dates.push(d[1]);}});
  var dueM=/(due\s+date|payment\s+due|due\s+on|pay\s+by)[^\d\w]{0,6}([^\n]{0,24})/i.exec(flat);
  if(dueM){dre.some(function(re){re.lastIndex=0;var d=re.exec(dueM[2]);if(d){res.dueDate=d[1];return true;}return false;});}
  var em=flat.match(/[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}/gi)||[];em.forEach(function(e){if(res.emails.indexOf(e)<0)res.emails.push(e);});
  var ph=flat.match(/(?:\+\d{1,3}[\s-]?)?(?:\(?\d{2,4}\)?[\s-]?)\d{3,4}[\s-]?\d{3,4}/g)||[];
  ph.forEach(function(p){var dg=p.replace(/\D/g,"");if(dg.length>=9&&dg.length<=13&&res.phones.indexOf(p.trim())<0&&!/^\d{4}-\d{2}-\d{2}$/.test(p.trim()))res.phones.push(p.trim());});
  var gst=flat.match(/\b\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]\b/g)||[];gst.forEach(function(g){res.ids.push("GSTIN "+g);});
  var iban=flat.match(/\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b/g)||[];iban.forEach(function(g){res.ids.push("IBAN "+g);});
  var vat=flat.match(/\b(?:VAT|TIN|EIN|PAN)\s*(?:no\.?|number|id)?\s*[:#]?\s*([A-Z0-9\-]{5,})/gi)||[];vat.forEach(function(g){res.ids.push(g.replace(/\s+/g," "));});
  lines.forEach(function(l){
    var im=new RegExp("^(.{3,}?)\\s{1,}(?:[x\u00d7]?\\s*\\d+(?:\\.\\d+)?\\s+)?(?:[$\u20ac\u00a3\u20b9]\\s*)?(-?\\d[\\d.,]*\\d)\\s*$").exec(l);
    if(im&&!/[:@]/.test(im[1])&&(/[.,]\d{2}$/.test(im[2])||/\s{2,}\S+\s*$/.test(l))&&!/\b(total|subtotal|sub total|tax|vat|gst|discount|balance|amount due|paid|change|cash|card)\b/i.test(im[1])&&/[A-Za-z]{3}/.test(im[1])&&!/\d{4}/.test(im[1].slice(-5))){
      var v=X.parseAmount(im[2]);if(!isNaN(v))res.items.push({desc:im[1].replace(/\s+/g," "),amount:v});
    }
  });
  return res;
};
X.fieldsCsv=function(r){
  function q(v){v=String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;}
  var rows=[["field","value"]];
  ["number","currency","subtotal","tax","discount","total","dueDate"].forEach(function(k){if(r[k]!==undefined)rows.push([k,r[k]]);});
  r.dates.forEach(function(d,i){rows.push(["date"+(i+1),d]);});
  r.emails.forEach(function(d,i){rows.push(["email"+(i+1),d]);});
  r.phones.forEach(function(d,i){rows.push(["phone"+(i+1),d]);});
  r.ids.forEach(function(d,i){rows.push(["id"+(i+1),d]);});
  var out=rows.map(function(r2){return r2.map(q).join(",");}).join("\n");
  if(r.items.length)out+="\n\nline item,amount\n"+r.items.map(function(it){return q(it.desc)+","+it.amount;}).join("\n");
  return out;
};
async function runDocData(files){
  var f=files[0],text="",how="";
  if(/^image\//.test(f.type)||/\.(png|jpe?g|webp|bmp)$/i.test(f.name)){
    if(typeof Tesseract==="undefined")throw new Error("The OCR engine didn't load. Check your connection and reload.");
    fileMsg("Reading the image with OCR on this device...",true);
    var r=await Tesseract.recognize(f,"eng");text=r.data.text;how="OCR";
  }else{
    var pdf=await openPdfJs(f),pages=await pdfText(pdf,10);
    text=pages.map(function(p){return p.join("\n");}).join("\n");how="text layer";
    if(text.replace(/\s/g,"").length<30){
      if(typeof Tesseract==="undefined")throw new Error("No text layer found and the OCR engine didn't load.");
      fileMsg("Scanned PDF: reading the first pages with OCR on this device...",true);
      text="";how="OCR";
      for(var p=1;p<=Math.min(3,pdf.numPages);p++){var c=await renderPage(pdf,p,2),rr=await Tesseract.recognize(c,"eng");text+=rr.data.text+"\n";}
    }
  }
  var res=X.extractFields(text);
  var csv=X.fieldsCsv(res);
  download(new Blob([csv],{type:"text/csv"}),"document-data.csv");
  var rows="";
  [["Number",res.number],["Currency",res.currency],["Subtotal",res.subtotal],["Tax",res.tax],["Discount",res.discount],["Total",res.total],["Due date",res.dueDate],["Dates",res.dates.join(", ")],["Emails",res.emails.join(", ")],["Phones",res.phones.join(", ")],["IDs",res.ids.join(", ")]].forEach(function(kv){
    if(kv[1]!==undefined&&kv[1]!=="")rows+="<tr><th style=\"text-align:left;padding:4px 10px 4px 0\">"+kv[0]+"</th><td>"+esc2(kv[1])+"</td></tr>";
  });
  var items=res.items.length?'<p class="mono" style="font-size:.85rem;margin:10px 0 4px">Possible line items</p><table>'+res.items.slice(0,40).map(function(it){return "<tr><td style=\"padding:2px 12px 2px 0\">"+esc2(it.desc)+"</td><td>"+it.amount+"</td></tr>";}).join("")+"</table>":"";
  say('<p class="mono" style="font-size:.85rem">Read from the '+how+'. These are best guesses from patterns, so check each value against the document.</p>'+(rows?'<table style="margin-top:6px">'+rows+'</table>':'<p>No fields were recognised.</p>')+items);
  done("Done. document-data.csv is ready. Tap the Download button below.");
}


/* ---------------- Batch 2: missing convert tools + extract depth ----------------
   PDF to TIFF, CSV to PDF, PDF to EPUB, and a deeper Extract Images.
   Encoders (TIFF incl. LZW and CCITT Group 4, EPUB packaging) are written
   here in-house; no third-party code is copied. Pure helpers hang off
   window.PDFX so they can be unit-tested without a browser. */

/* Page list like "2,4-6" (blank = all). Returns 1-based page numbers. */
X.parsePages=function(str,total){
  str=String(str||"").trim();
  if(!str){var all=[];for(var i=1;i<=total;i++)all.push(i);return all;}
  var out=[],seen={};
  str.split(",").forEach(function(part){
    part=part.trim();if(!part)return;
    var m=/^(\d+)\s*(?:-\s*(\d+))?$/.exec(part);
    if(!m)throw new Error("Page list entry \""+part+"\" is not a page or range. Use something like 2,4-6.");
    var a=parseInt(m[1],10),b=m[2]?parseInt(m[2],10):a;
    if(a<1||b<1||a>total||b>total)throw new Error("Page "+(a<1||a>total?a:b)+" is outside this PDF, which has "+total+" page(s).");
    if(b<a){var t=a;a=b;b=t;}
    for(var p=a;p<=b;p++)if(!seen[p]){seen[p]=1;out.push(p);}
  });
  if(!out.length)throw new Error("The page list is empty. Leave it blank for all pages, or use something like 2,4-6.");
  out.sort(function(x,y){return x-y;});
  return out;
};
function baseName(name){return String(name||"document").replace(/\.[^.]+$/,"")||"document";}
function resultCard(o){if(typeof spResultShow==="function")spResultShow(o);else say('<p class="mono" style="font-size:.9rem">'+esc2(o.title)+'</p>');}

/* ---------- TIFF writer (baseline, strips, multipage) ---------- */
/* Convert RGBA pixels to TIFF samples. mode: color | grey | bw.
   Returns {data, spp, bps, photo} where bw data is packed bits, 1 = black. */
X.tiffPixels=function(rgba,w,h,mode,dither){
  var n=w*h,i,g;
  if(mode==="color"){
    var rgb=new Uint8Array(n*3);
    for(i=0;i<n;i++){rgb[i*3]=rgba[i*4];rgb[i*3+1]=rgba[i*4+1];rgb[i*3+2]=rgba[i*4+2];}
    return {data:rgb,spp:3,bps:8,photo:2,rowBytes:w*3};
  }
  var gray=new Float32Array(n);
  for(i=0;i<n;i++)gray[i]=0.299*rgba[i*4]+0.587*rgba[i*4+1]+0.114*rgba[i*4+2];
  if(mode==="grey"){
    g=new Uint8Array(n);
    for(i=0;i<n;i++)g[i]=Math.max(0,Math.min(255,Math.round(gray[i])));
    return {data:g,spp:1,bps:8,photo:1,rowBytes:w};
  }
  /* bw: threshold, optional Floyd-Steinberg dither for photos */
  var rowBytes=Math.ceil(w/8),bits=new Uint8Array(rowBytes*h);
  var work=dither?Float32Array.from(gray):gray;
  for(var y=0;y<h;y++)for(var x=0;x<w;x++){
    var k=y*w+x,black=work[k]<128;
    if(black)bits[y*rowBytes+(x>>3)]|=0x80>>(x&7);
    if(dither){
      var err=work[k]-(black?0:255);
      if(x+1<w)work[k+1]+=err*7/16;
      if(y+1<h){
        if(x>0)work[k+w-1]+=err*3/16;
        work[k+w]+=err*5/16;
        if(x+1<w)work[k+w+1]+=err/16;
      }
    }
  }
  return {data:bits,spp:1,bps:1,photo:0,rowBytes:rowBytes};
};
/* TIFF LZW: MSB-first codes, early change, clear=256, EOI=257. */
X.lzwEncode=function(bytes){
  var out=[],acc=0,accBits=0;
  function emit(code,width){
    acc=(acc<<width)|code;accBits+=width;
    while(accBits>=8){accBits-=8;out.push((acc>>accBits)&255);}
    acc&=(1<<accBits)-1;
  }
  var dict,next,width;
  function reset(){dict=new Map();next=258;width=9;}
  reset();emit(256,width);
  if(!bytes.length){emit(257,width);if(accBits)out.push((acc<<(8-accBits))&255);return new Uint8Array(out);}
  var prefix=bytes[0];
  for(var i=1;i<bytes.length;i++){
    var b=bytes[i],key=prefix*256+b,hit=dict.get(key);
    if(hit!==undefined){prefix=hit;continue;}
    emit(prefix,width);
    if(next<4096){
      dict.set(key,next++);
      if(next-1>=(1<<width)-1&&width<12)width++;
    }else{
      emit(256,width);reset();
    }
    prefix=b;
  }
  emit(prefix,width);emit(257,width);
  if(accBits)out.push((acc<<(8-accBits))&255);
  return new Uint8Array(out);
};
/* CCITT T.4/T.6 modified Huffman run codes (standard code tables).
   Terminating codes for runs 0-63, makeup codes for 64-1728 in steps of 64.
   Long runs repeat makeup codes, which fax decoders accumulate. */
var MH_W_T=["00110101","000111","0111","1000","1011","1100","1110","1111","10011","10100","00111","01000","001000","000011","110100","110101","101010","101011","0100111","0001100","0001000","0010111","0000011","0000100","0101000","0101011","0010011","0100100","0011000","00000010","00000011","00011010","00011011","00010010","00010011","00010100","00010101","00010110","00010111","00101000","00101001","00101010","00101011","00101100","00101101","00000100","00000101","00001010","00001011","01010010","01010011","01010100","01010101","00100100","00100101","01011000","01011001","01011010","01011011","01001010","01001011","00110010","00110011","00110100"];
var MH_B_T=["0000110111","010","11","10","011","0011","0010","00011","000101","000100","0000100","0000101","0000111","00000100","00000111","000011000","0000010111","0000011000","0000001000","00001100111","00001101000","00001101100","00000110111","00000101000","00000010111","00000011000","000011001010","000011001011","000011001100","000011001101","000001101000","000001101001","000001101010","000001101011","000011010100","000011010101","000011010110","000011010111","000001101100","000001101101","000001101110","000001101111","000011011010","000011011011","000001010100","000001010101","000001010110","000001010111","000001100100","000001100101","000001100110","000001100111","000000101000","000000101001","000000101010","000000101011","000000101100","000000101101","000000101110","000000101111","000001011010","000001011011","000001011100","000001011101"];
var MH_W_M={64:"11011",128:"10010",192:"010111",256:"0110111",320:"00110110",384:"00110111",448:"01100100",512:"01100101",576:"01101000",640:"01101001",704:"01101010",768:"01101011",832:"01101100",896:"01101101",960:"01101110",1024:"01101111",1088:"01010000",1152:"01010001",1216:"01010010",1280:"01010011",1344:"01010100",1408:"01010101",1472:"01010110",1536:"01010111",1600:"01011000",1664:"01011001",1728:"01011010"};
var MH_B_M={64:"0000001111",128:"000011001000",192:"000011001001",256:"000001011011",320:"000000110011",384:"000000110100",448:"000000110101",512:"000000110110",576:"000000110111"};
function mhRun(emit,run,black){
  var makeup=black?MH_B_M:MH_W_M,term=black?MH_B_T:MH_W_T;
  while(run>=64){
    var m=Math.min(576,Math.floor(run/64)*64);
    emit(makeup[m]);run-=m;
  }
  emit(term[run]);
}
/* CCITT Group 4 (T.6) encode packed bilevel rows (1 = black). */
X.ccittG4=function(bits,w,h){
  var out=[],cur=0,curBits=0;
  function emit(code){
    for(var i=0;i<code.length;i++){
      cur=(cur<<1)|(code.charCodeAt(i)-48);curBits++;
      if(curBits===8){out.push(cur);cur=0;curBits=0;}
    }
  }
  function changes(y){
    /* changing-element positions; imaginary element at w ends the line */
    var rowBytes=Math.ceil(w/8),list=[],prev=0;
    for(var x=0;x<w;x++){
      var bit=(bits[y*rowBytes+(x>>3)]>>(7-(x&7)))&1;
      if(bit!==prev){list.push(x);prev=bit;}
    }
    list.push(w);
    return list;
  }
  var ref=[w]; /* imaginary all-white reference line */
  for(var y=0;y<h;y++){
    var line=changes(y),a0=0,a0black=false,first=true;
    var guard=0;
    while(a0<w){
      if(++guard>w*4+100)throw new Error("CCITT encoding failed on this page. Choose LZW compression instead.");
      var a1=w,a2=w,i;
      for(i=0;i<line.length;i++){if(line[i]>a0||(first&&line[i]===a0)){a1=line[i];a2=i+1<line.length?line[i+1]:w;break;}}
      /* b1: first reference change right of a0 starting the opposite colour.
         Reference changes alternate; the run starting at ref[j] is black
         when j is even and the first pixel is black... track colour by
         parity from the first change: run before ref[0] is white, so the
         run starting at ref[j] is black exactly when j is even. The
         imaginary element at w counts as starting the opposite colour. */
      var b1=w,b2=w;
      for(i=0;i<ref.length;i++){
        if(ref[i]<=a0&&!(first&&ref[i]===a0))continue;
        var startsBlack=(i%2===0);
        if(ref[i]===w||startsBlack!==a0black){b1=ref[i];b2=i+1<ref.length?ref[i+1]:w;break;}
      }
      if(b2<a1){
        emit("0001"); /* pass */
        a0=b2;first=false;
      }else if(Math.abs(a1-b1)<=3){
        var d=a1-b1;
        emit(d===0?"1":d===1?"011":d===-1?"010":d===2?"000011":d===-2?"000010":d===3?"0000011":"0000010");
        a0=a1;a0black=!a0black;first=false;
        if(a1>=w)break;
      }else{
        emit("001"); /* horizontal */
        mhRun(emit,a1-a0,a0black);
        mhRun(emit,a2-a1,!a0black);
        a0=a2;first=false;
        if(a2>=w)break;
      }
    }
    ref=line;
  }
  emit("000000000001000000000001"); /* EOFB */
  if(curBits)out.push(cur<<(8-curBits));
  return new Uint8Array(out);
};
async function deflateBytes(bytes){
  if(typeof CompressionStream==="undefined")return null;
  try{
    var stream=new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }catch(e){return null;}
}
/* pages: [{w,h,rgba}] ; opts {mode,dpi,compression: lzw|deflate|none|ccitt,dither}
   Returns {bytes, compressionUsed} - one multipage TIFF. */
X.tiffEncode=async function(pages,opts){
  opts=opts||{};
  var mode=opts.mode||"color",dpi=opts.dpi||300,comp=opts.compression||"lzw";
  if(comp==="ccitt")mode="bw";
  var prepared=[];
  for(var pi=0;pi<pages.length;pi++){
    var pg=pages[pi],px=X.tiffPixels(pg.rgba,pg.w,pg.h,mode,opts.dither);
    var rowsPerStrip=comp==="ccitt"?pg.h:Math.max(1,Math.min(pg.h,Math.floor(1048576/Math.max(1,px.rowBytes))));
    var strips=[],usedComp=comp;
    for(var y0=0;y0<pg.h;y0+=rowsPerStrip){
      var rows=Math.min(rowsPerStrip,pg.h-y0);
      var raw=px.data.subarray(y0*px.rowBytes,(y0+rows)*px.rowBytes);
      var enc;
      if(comp==="none"){enc=raw.slice();}
      else if(comp==="ccitt"){enc=X.ccittG4(raw,pg.w,rows);}
      else{
        var work=raw;
        if(px.bps===8){ /* horizontal predictor, tag 317 = 2 */
          work=new Uint8Array(raw.length);
          for(var r=0;r<rows;r++)for(var c=0;c<px.rowBytes;c++){
            var idx=r*px.rowBytes+c;
            work[idx]=raw[idx]-(c>=px.spp?raw[idx-px.spp]:0);
          }
        }
        if(comp==="lzw")enc=X.lzwEncode(work);
        else{enc=await deflateBytes(work);if(!enc){enc=X.lzwEncode(work);usedComp="lzw";}}
      }
      strips.push(enc);
    }
    prepared.push({w:pg.w,h:pg.h,px:px,rowsPerStrip:rowsPerStrip,strips:strips,usedComp:usedComp});
  }
  var compCode={none:1,ccitt:4,lzw:5,deflate:32946};
  /* Layout: header, then per page strip data, IFD, external tag values. */
  var chunks=[],offset=8;
  function push(bytes){chunks.push(bytes);offset+=bytes.length;if(offset%2){chunks.push(new Uint8Array([0]));offset++;}}
  var header=new Uint8Array(8);
  header[0]=0x49;header[1]=0x49;header[2]=42;header[3]=0;
  chunks.push(header); /* first IFD offset patched below via layout math */
  var pageLayouts=[],cursor=8;
  prepared.forEach(function(p){
    var stripOffsets=[];
    p.strips.forEach(function(s){stripOffsets.push(cursor);cursor+=s.length;if(cursor%2)cursor++;});
    var tagCount=13+(p.px.bps===8?1:0)+(prepared.length>1?1:0);
    var ifdOffset=cursor;cursor+=2+tagCount*12+4;
    var extOffset=cursor;
    var extBytes=(p.px.spp>1?p.px.spp*2:0)+(p.strips.length>1?p.strips.length*8:0)+16;
    cursor+=extBytes;if(cursor%2)cursor++;
    pageLayouts.push({stripOffsets:stripOffsets,ifdOffset:ifdOffset,extOffset:extOffset,tagCount:tagCount,nextCursor:cursor});
  });
  function set32(buf,at,v){buf[at]=v&255;buf[at+1]=(v>>8)&255;buf[at+2]=(v>>16)&255;buf[at+3]=(v>>>24)&255;}
  set32(header,4,pageLayouts[0].ifdOffset);
  prepared.forEach(function(p,idx){
    var lay=pageLayouts[idx];
    p.strips.forEach(function(s){push(s);});
    var ifd=new Uint8Array(2+lay.tagCount*12+4),dv=new DataView(ifd.buffer);
    var ext=new Uint8Array((p.px.spp>1?p.px.spp*2:0)+(p.strips.length>1?p.strips.length*8:0)+16);
    var extPos=0;
    function extAlloc(bytes){var at=lay.extOffset+extPos;ext.set(bytes,extPos);extPos+=bytes.length;return at;}
    var tags=[];
    function tag(id,type,count,value){tags.push([id,type,count,value]);}
    tag(256,4,1,p.w);tag(257,4,1,p.h);
    if(p.px.spp>1){
      var bps=new Uint8Array(p.px.spp*2);
      for(var i=0;i<p.px.spp;i++){bps[i*2]=p.px.bps;}
      tag(258,3,p.px.spp,extAlloc(bps));
    }else tag(258,3,1,p.px.bps);
    tag(259,3,1,compCode[p.usedComp]);
    tag(262,3,1,p.px.photo);
    if(p.strips.length>1){
      var offs=new Uint8Array(p.strips.length*4),cnts=new Uint8Array(p.strips.length*4);
      p.strips.forEach(function(s,i){set32(offs,i*4,lay.stripOffsets[i]);set32(cnts,i*4,s.length);});
      var offAt=extAlloc(offs),cntAt=extAlloc(cnts);
      tag(273,4,p.strips.length,offAt);
      tag(277,3,1,p.px.spp);tag(278,4,1,p.rowsPerStrip);
      tag(279,4,p.strips.length,cntAt);
    }else{
      tag(273,4,1,lay.stripOffsets[0]);
      tag(277,3,1,p.px.spp);tag(278,4,1,p.rowsPerStrip);
      tag(279,4,1,p.strips[0].length);
    }
    var res=new Uint8Array(8);set32(res,0,dpi);set32(res,4,1);
    tag(282,5,1,extAlloc(res));
    tag(283,5,1,extAlloc(res));
    tag(284,3,1,1);
    tag(296,3,1,2);
    if(p.px.bps===8)tag(317,3,1,(p.usedComp==="lzw"||p.usedComp==="deflate")?2:1);
    if(prepared.length>1)tag(297,3,2,idx|(prepared.length<<16));
    tags.sort(function(a,b){return a[0]-b[0];});
    dv.setUint16(0,tags.length,true);
    tags.forEach(function(t,i){
      var at=2+i*12;
      dv.setUint16(at,t[0],true);dv.setUint16(at+2,t[1],true);dv.setUint32(at+4,t[2],true);
      if(t[1]===3&&t[2]===1)dv.setUint16(at+8,t[3],true);
      else if(t[1]===3&&t[2]===2){dv.setUint16(at+8,t[3]&65535,true);dv.setUint16(at+10,(t[3]>>16)&65535,true);}
      else dv.setUint32(at+8,t[3],true);
    });
    dv.setUint32(2+tags.length*12,idx+1<pageLayouts.length?pageLayouts[idx+1].ifdOffset:0,true);
    push(ifd);push(ext);
  });
  var total=0;chunks.forEach(function(c){total+=c.length;});
  var bytes=new Uint8Array(total),pos=0;
  chunks.forEach(function(c){bytes.set(c,pos);pos+=c.length;});
  return {bytes:bytes,compressionUsed:prepared[0].usedComp,mode:mode};
};
async function runPdfTiff(files){
  var f=files[0],mode=val("pxTMode","color"),dpi=parseInt(val("pxTDpi","300"),10)||300;
  var comp=val("pxTComp","lzw"),pack=val("pxTPack","multi"),dither=chk("pxTDither");
  var pdf=await openPdfJs(f);
  var pages=X.parsePages(val("pxTRange",""),pdf.numPages);
  var scale=dpi/72,rendered=[];
  for(var i=0;i<pages.length;i++){
    var page=await pdf.getPage(pages[i]),vp=page.getViewport({scale:scale});
    if(vp.width*vp.height>45000000)throw new Error("Page "+pages[i]+" at "+dpi+" DPI would be "+Math.round(vp.width)+" x "+Math.round(vp.height)+" pixels, too large for this browser tab. Pick a lower DPI or fewer pages.");
    var c=await renderPage(pdf,pages[i],scale),g=c.getContext("2d");
    rendered.push({w:c.width,h:c.height,rgba:g.getImageData(0,0,c.width,c.height).data,page:pages[i]});
    c.width=c.height=1;
    fileMsg("Rendering page "+pages[i]+" of "+pdf.numPages+" at "+dpi+" DPI...",true);
  }
  var base=baseName(f.name),notes=[];
  if(comp==="ccitt"&&mode!=="bw")notes.push("CCITT Group 4 only stores black and white, so the pages were converted to black and white.");
  if(pack==="zip"&&rendered.length>1){
    if(typeof JSZip==="undefined")throw new Error("The ZIP library didn't load. Check your connection and reload.");
    var zip=new JSZip(),totalBytes=0,used=comp;
    for(var j=0;j<rendered.length;j++){
      var one=await X.tiffEncode([rendered[j]],{mode:mode,dpi:dpi,compression:comp,dither:dither});
      used=one.compressionUsed;totalBytes+=one.bytes.length;
      zip.file(base+"-page-"+rendered[j].page+".tiff",one.bytes);
    }
    var zb=await zip.generateAsync({type:"blob"});
    download(zb,base+"-tiff.zip");
    say('<p class="mono" style="font-size:.9rem">'+rendered.length+' TIFF files in '+esc2(base)+'-tiff.zip.</p>');
    resultCard({title:"Converted to "+base+"-tiff.zip",lines:[rendered.length+" page(s) at "+dpi+" DPI, "+(comp==="ccitt"?"black and white":mode)+", "+used.toUpperCase()+" compression. ZIP is "+fmtBytes(zb.size)+"."].concat(notes),next:[["pdf-jpg","JPG or PNG instead"],["pdf-extractimg","Extract embedded images"]],carryBlob:f,carryName:f.name});
    done("Done. "+base+"-tiff.zip is ready. Tap the Download button below.");
    return;
  }
  var out=await X.tiffEncode(rendered,{mode:mode,dpi:dpi,compression:comp,dither:dither});
  var blob=new Blob([out.bytes],{type:"image/tiff"});
  download(blob,base+".tiff");
  say('<p class="mono" style="font-size:.9rem">'+rendered.length+' page(s) written to '+esc2(base)+'.tiff ('+rendered[0].w+' x '+rendered[0].h+' px first page).</p>');
  resultCard({title:"Converted to "+base+".tiff",lines:[rendered.length+" page(s) in one multipage TIFF at "+dpi+" DPI, "+(comp==="ccitt"?"black and white":mode)+", "+out.compressionUsed.toUpperCase()+" compression, "+fmtBytes(blob.size)+"."].concat(notes),next:[["pdf-jpg","JPG or PNG instead"],["pdf-extractimg","Extract embedded images"]],carryBlob:f,carryName:f.name});
  done("Done. "+base+".tiff is ready. Tap the Download button below.");
}

/* ---------- CSV parsing (same quote rules as CSV Studio) ---------- */
X.csvParse=function(text,delim){
  delim=delim||",";
  var rows=[],row=[],cur="",inQ=false,i,c;
  text=String(text).replace(/^\uFEFF/,"");
  for(i=0;i<text.length;i++){
    c=text[i];
    if(inQ){
      if(c==='"'){if(text[i+1]==='"'){cur+='"';i++;}else inQ=false;}
      else cur+=c;
    }else if(c==='"'&&cur==="")inQ=true;
    else if(c===delim){row.push(cur);cur="";}
    else if(c==="\n"||c==="\r"){if(c==="\r"&&text[i+1]==="\n")i++;row.push(cur);cur="";rows.push(row);row=[];}
    else cur+=c;
  }
  if(cur.length||row.length){row.push(cur);rows.push(row);}
  return rows.filter(function(r){return r.length>1||(r.length===1&&r[0].trim()!=="");});
};
X.csvSniff=function(text){
  var candidates=[",",";","\t","|"],best=",",bestScore=-1;
  candidates.forEach(function(d){
    var rows=X.csvParse(String(text).slice(0,65536),d).slice(0,25);
    if(rows.length<1)return;
    var widths=rows.map(function(r){return r.length;});
    var cols=Math.max.apply(null,widths);
    if(cols<2)return;
    var consistent=widths.filter(function(w){return w===cols;}).length/widths.length;
    var score=cols*consistent*consistent;
    if(score>bestScore){bestScore=score;best=d;}
  });
  return best;
};
/*SPB3-PURE-START*/
/* CSV styling palettes (Batch B3): header fill, header text, zebra tint. */
X.csvPalettes={
  navy:{head:[0.16,0.23,0.36],headText:[1,1,1],zebra:[0.94,0.95,0.97],css:"#293b5c"},
  teal:{head:[0.05,0.42,0.42],headText:[1,1,1],zebra:[0.92,0.96,0.96],css:"#0d6b6b"},
  cream:{head:[0.42,0.27,0.14],headText:[1,0.98,0.94],zebra:[0.97,0.94,0.89],css:"#6b4423"},
  slate:{head:[0.28,0.30,0.34],headText:[1,1,1],zebra:[0.94,0.94,0.95],css:"#474d57"},
  plain:{head:[1,1,1],headText:[0.1,0.1,0.1],zebra:[0.96,0.96,0.96],css:"#ffffff"}
};
/* Folder bulk: keep CSV/TSV files from a picked folder, sorted by path. */
X.folderCsv=function(files){
  var keep=[],skipped=0;
  Array.prototype.slice.call(files||[]).forEach(function(f){
    if(/\.(csv|tsv)$/i.test(f.name||""))keep.push(f);else skipped++;
  });
  keep.sort(function(a,b){
    return String(a.webkitRelativePath||a.name).localeCompare(String(b.webkitRelativePath||b.name));});
  return {keep:keep,skipped:skipped};
};
/* Native embedded-image formats beyond JPEG (Batch B3). Returns the
   untouched-stream file type, or null when the stream is raw pixels
   (FlateDecode etc.) that are handed back as lossless PNG instead. */
X.nativeFormat=function(filter){
  var f=String(filter||"");
  if(f.indexOf("DCTDecode")>=0)return {ext:"jpg",mime:"image/jpeg",label:"JPEG (native, untouched)"};
  if(f.indexOf("JPXDecode")>=0)return {ext:"jp2",mime:"image/jp2",label:"JPEG 2000 (native, untouched)"};
  if(f.indexOf("JBIG2Decode")>=0)return {ext:"jb2",mime:"application/octet-stream",label:"JBIG2 (native stream; needs a JBIG2 viewer)"};
  if(f.indexOf("CCITTFaxDecode")>=0)return {ext:"tif",mime:"image/tiff",label:"TIFF (native CCITT stream, wrapped)"};
  return null;
};
/* Wrap a raw CCITT Group 3/4 stream in a minimal one-page TIFF so
   ordinary viewers can open it. k<0 means Group 4, else Group 3. */
X.ccittTiff=function(bytes,w,h,k){
  var g4=k<0,entries=[
    [256,4,1,w],[257,4,1,h],[258,3,1,1],[259,3,1,g4?4:3],
    [262,3,1,0],[273,4,1,0],[277,3,1,1],[278,4,1,h],[279,4,1,bytes.length]];
  var ifdOff=8,dataOff=ifdOff+2+entries.length*12+4;
  entries[5][3]=dataOff;
  var out=new Uint8Array(dataOff+bytes.length),dv=new DataView(out.buffer);
  out[0]=0x49;out[1]=0x49;dv.setUint16(2,42,true);dv.setUint32(4,ifdOff,true);
  dv.setUint16(ifdOff,entries.length,true);
  entries.forEach(function(e,i){
    var o=ifdOff+2+i*12;
    dv.setUint16(o,e[0],true);dv.setUint16(o+2,e[1],true);dv.setUint32(o+4,e[2],true);
    if(e[1]===3)dv.setUint16(o+8,e[3],true);else dv.setUint32(o+8,e[3],true);
  });
  dv.setUint32(ifdOff+2+entries.length*12,0,true);
  out.set(bytes,dataOff);
  return out;
};
/*SPB3-PURE-END*/
function csvOpts(){
  return {
    delim:val("pxCDelim","auto"),header:chk("pxCHeader"),zebra:chk("pxCZebra"),
    fontSize:parseFloat(val("pxCFont","10"))||10,orient:val("pxCOrient","auto"),
    paper:val("pxCPaper","a4"),fit:val("pxCFit","fit"),
    palette:val("pxCPalette","navy"),border:val("pxCBorder","grid"),
    showTitle:el("pxCTitleOn")?chk("pxCTitleOn"):true,titleText:val("pxCTitleText","").trim(),
    pageNums:el("pxCNums")?chk("pxCNums"):true
  };
}
async function csvTablePdf(rows,opts,title){
  var doc=await PDFLib.PDFDocument.create(),F=PDFLib.StandardFonts;
  var reg=await doc.embedFont(F.Helvetica),bold=await doc.embedFont(F.HelveticaBold);
  var cols=0;rows.forEach(function(r){cols=Math.max(cols,r.length);});
  var sizes={a4:[595.28,841.89],letter:[612,792],a3:[841.89,1190.55]};
  var base=sizes[opts.paper]||sizes.a4;
  var landscape=opts.orient==="landscape"||(opts.orient==="auto"&&cols>6);
  var PW=landscape?base[1]:base[0],PH=landscape?base[0]:base[1],M=36,avail=PW-2*M;
  var fs=opts.fontSize,padX=5,padY=3,lineH=fs*1.25;
  /* Column widths from content, capped, then scaled to the page. */
  var want=[];
  for(var c=0;c<cols;c++){
    var maxW=reg.widthOfTextAtSize("MMMM",fs);
    rows.slice(0,400).forEach(function(r){
      var t=X.toWinAnsi(String(r[c]===undefined?"":r[c]));
      var w=(opts.header&&r===rows[0]?bold:reg).widthOfTextAtSize(t.slice(0,80),fs)+padX*2;
      if(w>maxW)maxW=w;
    });
    want.push(Math.min(maxW,avail*0.45));
  }
  var sum=want.reduce(function(a,b){return a+b;},0),widths;
  if(opts.fit==="fit"||sum>avail)widths=want.map(function(w){return w*avail/sum;});
  else widths=want;
  var numeric=[];
  for(c=0;c<cols;c++){
    var seen=0,num=0;
    rows.slice(opts.header?1:0,200).forEach(function(r){
      var v=String(r[c]===undefined?"":r[c]).trim();if(!v)return;seen++;
      if(/^-?[\d,]+(\.\d+)?%?$/.test(v))num++;
    });
    numeric.push(seen>0&&num/seen>=0.8);
  }
  var page=null,y=0,pageNo=0;
  var pal=X.csvPalettes[opts.palette]||X.csvPalettes.navy;
  var headRgb=PDFLib.rgb(pal.head[0],pal.head[1],pal.head[2]);
  var headTextRgb=PDFLib.rgb(pal.headText[0],pal.headText[1],pal.headText[2]);
  var zebraRgb=PDFLib.rgb(pal.zebra[0],pal.zebra[1],pal.zebra[2]);
  var borderRgb=PDFLib.rgb(0.82,0.84,0.88);
  var shownTitle=opts.titleText||title;
  function newPage(){
    page=doc.addPage([PW,PH]);pageNo++;y=PH-M;
    if(opts.showTitle!==false){
      page.drawText(X.toWinAnsi(shownTitle).slice(0,90),{x:M,y:y,size:13,font:bold,color:PDFLib.rgb(0.12,0.12,0.12)});
      y-=20;
    }
  }
  function drawRow(r,isHeader,rowIndex){
    var font=isHeader?bold:reg;
    var cellLines=[];
    for(var c2=0;c2<cols;c2++){
      var t=X.toWinAnsi(String(r[c2]===undefined?"":r[c2]));
      cellLines.push(X.wrap(t,Math.max(12,widths[c2]-padX*2),function(s){return font.widthOfTextAtSize(s,fs);}));
    }
    var lines=Math.max.apply(null,cellLines.map(function(l){return l.length;}));
    var rowH=lines*lineH+padY*2;
    if(y-rowH<M+16){
      newPage();
      if(opts.header&&!isHeader)drawRow(rows[0],true,-1);
    }
    var x=M;
    if(isHeader&&opts.palette!=="plain")page.drawRectangle({x:M,y:y-rowH,width:avail,height:rowH,color:headRgb});
    else if(!isHeader&&opts.zebra&&rowIndex%2===1)page.drawRectangle({x:M,y:y-rowH,width:avail,height:rowH,color:zebraRgb});
    for(c2=0;c2<cols;c2++){
      cellLines[c2].forEach(function(l,li){
        var tw=font.widthOfTextAtSize(l,fs);
        var tx=numeric[c2]&&!isHeader?x+widths[c2]-padX-tw:x+padX;
        page.drawText(l,{x:tx,y:y-padY-fs-li*lineH,size:fs,font:font,color:isHeader?headTextRgb:PDFLib.rgb(0.1,0.1,0.1)});
      });
      if(opts.border==="grid")page.drawLine({start:{x:x,y:y},end:{x:x,y:y-rowH},thickness:0.4,color:borderRgb});
      x+=widths[c2];
    }
    if(opts.border==="grid")page.drawLine({start:{x:M+avail,y:y},end:{x:M+avail,y:y-rowH},thickness:0.4,color:borderRgb});
    if(opts.border!=="none")page.drawLine({start:{x:M,y:y-rowH},end:{x:M+avail,y:y-rowH},thickness:0.4,color:borderRgb});
    y-=rowH;
    return rowH;
  }
  newPage();
  rows.forEach(function(r,i){drawRow(r,opts.header&&i===0,i);});
  var pages=doc.getPages();
  if(opts.pageNums!==false)pages.forEach(function(p,i){
    var label="Page "+(i+1)+" of "+pages.length;
    p.drawText(label,{x:PW-M-reg.widthOfTextAtSize(label,8),y:22,size:8,font:reg,color:PDFLib.rgb(0.45,0.45,0.45)});
  });
  doc.setTitle(shownTitle);
  return {bytes:verifyPdfBytes(await doc.save()),pages:pages.length,cols:cols,landscape:landscape};
}
async function runCsvPdf(files){
  var opts=csvOpts(),made=[],errors=[];
  if(window.__spCsvFolder&&window.__spCsvFolder.length){
    var seen={};files.forEach(function(f){seen[f.name+"|"+f.size]=1;});
    window.__spCsvFolder.forEach(function(f){if(!seen[f.name+"|"+f.size])files.push(f);});
    window.__spCsvFolder=null;
  }
  if(!files.length)throw new Error("Choose a CSV file, several CSVs, or a whole folder of CSVs first.");
  for(var i=0;i<files.length;i++){
    var f=files[i];
    try{
      var text=await f.text();
      if(!text.trim())throw new Error("the file is empty");
      var delim=opts.delim==="auto"?X.csvSniff(text):opts.delim;
      var rows=X.csvParse(text,delim);
      if(!rows.length)throw new Error("no rows could be read");
      var out=await csvTablePdf(rows,opts,baseName(f.name));
      made.push({name:baseName(f.name)+".pdf",bytes:out.bytes,rows:rows.length,cols:out.cols,pages:out.pages,delim:delim,src:f});
    }catch(e){errors.push(f.name+": "+(e.message||e));}
  }
  if(!made.length)throw new Error("No PDF could be made. "+errors.join(" "));
  var delimName={"\t":"tab",",":"comma",";":"semicolon","|":"pipe"};
  if(made.length===1){
    var blob=new Blob([made[0].bytes],{type:"application/pdf"});
    download(blob,made[0].name);
    say('<p class="mono" style="font-size:.9rem">'+made[0].rows+' row(s) x '+made[0].cols+' column(s) laid out over '+made[0].pages+' page(s).</p>');
    resultCard({title:"Converted to "+made[0].name,lines:[made[0].rows+" rows, "+made[0].cols+" columns, delimiter read as "+delimName[made[0].delim]+", "+made[0].pages+" page(s), "+fmtBytes(blob.size)+". The header row repeats on every page."].concat(errors),warn:errors.length>0,next:[["pdf-tables","PDF back to CSV"],["csv-studio","Edit the CSV first"]],carryBlob:blob,carryName:made[0].name});
    done("Done. "+made[0].name+" is ready. Tap the Download button below.");
    return;
  }
  if(typeof JSZip==="undefined")throw new Error("The ZIP library didn't load. Check your connection and reload.");
  var zip=new JSZip(),usedNames={};
  made.forEach(function(m){
    var nm=m.name,k=2;
    while(usedNames[nm.toLowerCase()])nm=m.name.replace(/\.pdf$/i," ("+(k++)+").pdf");
    usedNames[nm.toLowerCase()]=1;m.name=nm;zip.file(nm,m.bytes);});
  var zb=await zip.generateAsync({type:"blob"});
  download(zb,"csv-pdfs.zip");
  say('<p class="mono" style="font-size:.9rem">'+made.length+' PDFs in csv-pdfs.zip.</p>');
  resultCard({title:"Converted "+made.length+" CSV files",lines:[made.map(function(m){return m.name+" ("+m.rows+" rows, "+m.pages+" pages)";}).join("; ")+". ZIP is "+fmtBytes(zb.size)+"."].concat(errors),warn:errors.length>0,next:[["pdf-merge","Merge the PDFs"],["csv-studio","Edit a CSV first"]]});
  done("Done. csv-pdfs.zip is ready. Tap the Download button below.");
}
/* Live preview for CSV to PDF: first queued file, first rows, current style. */
var csvPreviewToken=0;
async function csvPreview(){
  var box=el("pxCPreview");
  if(!box||typeof activeTool==="undefined"||!activeTool||activeTool.id!=="csv-pdf")return;
  var fi=el("fileIn"),files=(window.__FQ&&__FQ.toolId==="csv-pdf"&&__FQ.files.length)?__FQ.files:(fi?Array.prototype.slice.call(fi.files||[]):[]);
  if(!files.length){box.innerHTML='<p class="mono" style="font-size:.85rem;margin:8px 0">Choose a CSV file and a live preview of the table will appear here.</p>';return;}
  var token=++csvPreviewToken,f=files[0];
  try{
    var text=await f.text();
    if(token!==csvPreviewToken)return;
    var opts=csvOpts(),delim=opts.delim==="auto"?X.csvSniff(text):opts.delim;
    var rows=X.csvParse(text,delim);
    if(!rows.length){box.innerHTML='<p class="mono" style="font-size:.85rem;margin:8px 0">'+esc2(f.name)+' has no readable rows.</p>';return;}
    var cols=0;rows.forEach(function(r){cols=Math.max(cols,r.length);});
    var delimName={"\t":"tab",",":"comma",";":"semicolon","|":"pipe"};
    var html='<p class="mono" style="font-size:.85rem;margin:8px 0">Preview of '+esc2(f.name)+' - '+rows.length+' rows x '+cols+' columns, delimiter: '+delimName[delim]+(files.length>1?'. '+(files.length-1)+' more file(s) will each become their own PDF in a ZIP.':'')+'</p>';
    var pal=X.csvPalettes[opts.palette]||X.csvPalettes.navy;
    if(opts.showTitle!==false)html+='<p style="font-weight:700;margin:6px 0">'+esc2(opts.titleText||baseName(f.name))+'</p>';
    html+='<div style="overflow:auto;border:1px solid var(--line);border-radius:10px;max-height:300px"><table style="border-collapse:collapse;width:100%;font-size:'+Math.max(10,opts.fontSize+2)+'px">';
    rows.slice(0,13).forEach(function(r,i){
      var isHead=opts.header&&i===0;
      html+='<tr style="'+(isHead?(opts.palette==="plain"?'font-weight:700':'background:'+pal.css+';color:#fff;font-weight:700'):(opts.zebra&&i%2===1?'background:var(--panel-2)':''))+'">';
      for(var c=0;c<cols;c++)html+='<td style="padding:4px 8px;'+(opts.border==="none"?"":opts.border==="horizontal"?"border-bottom:1px solid var(--line)":"border:1px solid var(--line)")+';white-space:nowrap">'+esc2(r[c]===undefined?"":r[c])+'</td>';
      html+='</tr>';
    });
    html+='</table></div>';
    if(rows.length>13)html+='<p class="mono" style="font-size:.8rem;margin:6px 0">Showing the first 13 rows. All '+rows.length+' rows go into the PDF.</p>';
    box.innerHTML=html;
  }catch(e){
    if(token===csvPreviewToken)box.innerHTML='<p class="mono" style="font-size:.85rem;margin:8px 0">Preview could not read '+esc2(f.name)+': '+esc2(e.message||e)+'</p>';
  }
}

/* ---------- PDF to EPUB ---------- */
/* pages: [{lines:[{text,fs}]}]; marks: [{title,page}] 0-based.
   mode: auto | page | single. Returns [{title,blocks:[{t,s}]}]. */
X.epubChapters=function(pages,marks,mode){
  var allFs=[];
  pages.forEach(function(p){p.lines.forEach(function(l){if(l.text.trim())allFs.push(l.fs);});});
  allFs.sort(function(a,b){return a-b;});
  var med=allFs.length?allFs[Math.floor(allFs.length/2)]:10;
  function blocksFor(pageIdxs){
    var blocks=[],para=[];
    function flush(){if(para.length){blocks.push({t:"p",s:para.join(" ").replace(/\s+/g," ").trim()});para=[];}}
    pageIdxs.forEach(function(pi){
      var lines=pages[pi].lines,maxLen=0;
      lines.forEach(function(l){maxLen=Math.max(maxLen,l.text.trim().length);});
      lines.forEach(function(l){
        var t=l.text.trim();if(!t)return;
        if(l.fs>=med*1.35&&t.length<=90){flush();blocks.push({t:"h",s:t});return;}
        if(para.length&&/-$/.test(para[para.length-1]))para[para.length-1]=para[para.length-1].slice(0,-1)+t;
        else para.push(t);
        if(/[.!?:;"\u201d]$/.test(t)&&t.length<maxLen*0.62)flush();
      });
    });
    flush();
    return blocks.filter(function(b){return b.s;});
  }
  var chapters=[];
  if(mode==="single"){
    chapters.push({title:"Full text",blocks:blocksFor(pages.map(function(_,i){return i;}))});
    return chapters;
  }
  if(mode==="page"){
    pages.forEach(function(_,i){
      var b=blocksFor([i]);
      if(b.length)chapters.push({title:"Page "+(i+1),blocks:b});
    });
    return chapters;
  }
  /* auto: bookmarks first */
  var usable=(marks||[]).filter(function(m){return m.page>=0&&m.page<pages.length;})
    .sort(function(a,b){return a.page-b.page;});
  var dedup=[];
  usable.forEach(function(m){if(!dedup.length||dedup[dedup.length-1].page!==m.page)dedup.push(m);});
  if(dedup.length>=2){
    if(dedup[0].page>0){
      var pre=[];for(var i=0;i<dedup[0].page;i++)pre.push(i);
      var pb=blocksFor(pre);
      if(pb.length)chapters.push({title:"Front matter",blocks:pb});
    }
    dedup.forEach(function(m,i){
      var end=i+1<dedup.length?dedup[i+1].page:pages.length,idxs=[];
      for(var p=m.page;p<end;p++)idxs.push(p);
      var b=blocksFor(idxs);
      chapters.push({title:m.title||("Chapter "+(i+1)),blocks:b.length?b:[{t:"p",s:""}]});
    });
    return chapters;
  }
  /* auto without bookmarks: split at large heading lines */
  var current={title:"Start",blocks:[]},para=[];
  function flushPara(){if(para.length){current.blocks.push({t:"p",s:para.join(" ").replace(/\s+/g," ").trim()});para=[];}}
  pages.forEach(function(p){
    var maxLen=0;p.lines.forEach(function(l){maxLen=Math.max(maxLen,l.text.trim().length);});
    p.lines.forEach(function(l){
      var t=l.text.trim();if(!t)return;
      if(l.fs>=med*1.6&&t.length<=90){
        flushPara();
        if(current.blocks.length)chapters.push(current);
        current={title:t,blocks:[{t:"h",s:t}]};
        return;
      }
      if(l.fs>=med*1.35&&t.length<=90){flushPara();current.blocks.push({t:"h",s:t});return;}
      if(para.length&&/-$/.test(para[para.length-1]))para[para.length-1]=para[para.length-1].slice(0,-1)+t;
      else para.push(t);
      if(/[.!?:;"\u201d]$/.test(t)&&t.length<maxLen*0.62)flushPara();
    });
  });
  flushPara();
  if(current.blocks.length)chapters.push(current);
  if(chapters.length===1&&chapters[0].title==="Start")chapters[0].title="Full text";
  return chapters.filter(function(c){return c.blocks.length;});
};
function xmlEsc(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
X.epubFiles=function(meta,chapters,hasCover){
  var files=[{name:"mimetype",content:"application/epub+zip",store:true}];
  files.push({name:"META-INF/container.xml",content:'<?xml version="1.0" encoding="UTF-8"?>\n<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'});
  var manifest="",spine="",navItems="",ncxItems="";
  if(hasCover){
    manifest+='<item id="cover-img" href="cover.jpg" media-type="image/jpeg" properties="cover-image"/>';
    manifest+='<item id="cover" href="cover.xhtml" media-type="application/xhtml+xml"/>';
    spine+='<itemref idref="cover"/>';
    files.push({name:"OEBPS/cover.xhtml",content:'<?xml version="1.0" encoding="utf-8"?>\n<html xmlns="http://www.w3.org/1999/xhtml"><head><title>Cover</title></head><body><div><img src="cover.jpg" alt="Cover" style="max-width:100%"/></div></body></html>'});
  }
  manifest+='<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>';
  manifest+='<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>';
  manifest+='<item id="css" href="style.css" media-type="text/css"/>';
  chapters.forEach(function(ch,i){
    var id="ch"+(i+1),href=id+".xhtml";
    manifest+='<item id="'+id+'" href="'+href+'" media-type="application/xhtml+xml"/>';
    spine+='<itemref idref="'+id+'"/>';
    navItems+='<li><a href="'+href+'">'+xmlEsc(ch.title)+'</a></li>';
    ncxItems+='<navPoint id="np'+(i+1)+'" playOrder="'+(i+1)+'"><navLabel><text>'+xmlEsc(ch.title)+'</text></navLabel><content src="'+href+'"/></navPoint>';
    var body=ch.blocks.map(function(b){
      return b.t==="h"?'<h2>'+xmlEsc(b.s)+'</h2>':'<p>'+xmlEsc(b.s)+'</p>';
    }).join("\n");
    files.push({name:"OEBPS/"+href,content:'<?xml version="1.0" encoding="utf-8"?>\n<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="'+xmlEsc(meta.language)+'" lang="'+xmlEsc(meta.language)+'"><head><title>'+xmlEsc(ch.title)+'</title><link rel="stylesheet" type="text/css" href="style.css"/></head><body><h1>'+xmlEsc(ch.title)+'</h1>\n'+body+'</body></html>'});
  });
  files.push({name:"OEBPS/style.css",content:"body{font-family:serif;line-height:1.55;margin:5%}h1{font-size:1.5em;line-height:1.25}h2{font-size:1.2em}p{margin:0 0 0.7em;text-align:left}"});
  files.push({name:"OEBPS/nav.xhtml",content:'<?xml version="1.0" encoding="utf-8"?>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="'+xmlEsc(meta.language)+'" lang="'+xmlEsc(meta.language)+'"><head><title>Contents</title></head><body><nav epub:type="toc"><h1>Contents</h1><ol>'+navItems+'</ol></nav></body></html>'});
  files.push({name:"OEBPS/toc.ncx",content:'<?xml version="1.0" encoding="UTF-8"?>\n<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1"><head><meta name="dtb:uid" content="'+xmlEsc(meta.identifier)+'"/></head><docTitle><text>'+xmlEsc(meta.title)+'</text></docTitle><navMap>'+ncxItems+'</navMap></ncx>'});
  var opf='<?xml version="1.0" encoding="UTF-8"?>\n<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid" xml:lang="'+xmlEsc(meta.language)+'">'
    +'<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">'
    +'<dc:identifier id="bookid">'+xmlEsc(meta.identifier)+'</dc:identifier>'
    +'<dc:title>'+xmlEsc(meta.title)+'</dc:title>'
    +'<dc:language>'+xmlEsc(meta.language)+'</dc:language>'
    +(meta.author?'<dc:creator>'+xmlEsc(meta.author)+'</dc:creator>':'')
    +(meta.description?'<dc:description>'+xmlEsc(meta.description)+'</dc:description>':'')
    +'<meta property="dcterms:modified">'+meta.modified+'</meta>'
    +(hasCover?'<meta name="cover" content="cover-img"/>':'')
    +'</metadata><manifest>'+manifest+'</manifest><spine toc="ncx">'+spine+'</spine></package>';
  files.push({name:"OEBPS/content.opf",content:opf});
  return files;
};
async function runPdfEpub(files){
  var f=files[0];
  if(typeof JSZip==="undefined")throw new Error("The ZIP library didn't load. Check your connection and reload.");
  var pdf=await openPdfJs(f);
  var pageIdx=X.parsePages(val("pxERange",""),pdf.numPages);
  var pages=[],totalChars=0,emptyPages=0;
  for(var i=0;i<pageIdx.length;i++){
    var tc=await (await pdf.getPage(pageIdx[i])).getTextContent();
    var rows=[];
    tc.items.forEach(function(it){
      if(!it||typeof it.str!=="string")return;
      var y=it.transform[5],x=it.transform[4],fs=Math.abs(it.transform[3])||Math.abs(it.transform[0])||10,row=null;
      for(var r=0;r<rows.length;r++)if(Math.abs(rows[r].y-y)<=2.5){row=rows[r];break;}
      if(!row){row={y:y,fs:fs,parts:[]};rows.push(row);}
      row.parts.push({x:x,w:it.width||0,s:it.str});
      if(fs>row.fs)row.fs=fs;
    });
    rows.sort(function(a,b){return b.y-a.y;});
    var lines=rows.map(function(r){
      r.parts.sort(function(a,b){return a.x-b.x;});
      var out="",end=null;
      r.parts.forEach(function(p){
        if(end!==null)out+=(p.x-end>12?"   ":(p.x-end>1?" ":""));
        out+=p.s;end=p.x+p.w;
      });
      return {text:out.replace(/\s+$/,""),fs:r.fs};
    });
    var chars=lines.map(function(l){return l.text;}).join("").replace(/\s/g,"").length;
    totalChars+=chars;if(chars<10)emptyPages++;
    pages.push({lines:lines});
  }
  if(totalChars<200){
    resultCard({warn:true,title:"This PDF has almost no text to reflow",
      lines:[esc2(f.name)+" gave "+totalChars+" characters of text over "+pageIdx.length+" page(s). It is probably a scanned or image-only PDF, and an EPUB made from it would be empty, so none was made.",
             "Run OCR to Searchable PDF first, then bring the searchable copy back here."],
      next:[["ocr-search-pdf","OCR it first",f,f.name],["pdf-jpg","Pages as images instead",f,f.name]],
      againLabel:"Choose another PDF",keep:true});
    done("No EPUB was made: this PDF looks scanned. See the card above for the OCR step.");
    return;
  }
  var marks=[];
  try{
    var outline=await pdf.getOutline();
    if(outline)for(var oi=0;oi<outline.length;oi++){
      var dest=outline[oi].dest,pIdx=-1;
      try{
        if(typeof dest==="string")dest=await pdf.getDestination(dest);
        if(Array.isArray(dest)&&dest[0])pIdx=await pdf.getPageIndex(dest[0]);
      }catch(eD){}
      var pos=pageIdx.indexOf(pIdx+1);
      if(pos>=0)marks.push({title:String(outline[oi].title||"").trim(),page:pos});
    }
  }catch(eO){}
  var splitMode=val("pxESplit","auto");
  var chapters=X.epubChapters(pages,marks,splitMode);
  if(!chapters.length)throw new Error("No readable text could be arranged into chapters from "+f.name+".");
  var pdfMeta={};
  try{var md=await pdf.getMetadata();pdfMeta=(md&&md.info)||{};}catch(eM){}
  var title=val("pxETitle","").trim()||String(pdfMeta.Title||"").trim()||baseName(f.name);
  var author=val("pxEAuthor","").trim()||String(pdfMeta.Author||"").trim();
  var language=(val("pxELang","en").trim()||"en").toLowerCase();
  var uuid=(window.crypto&&crypto.randomUUID)?crypto.randomUUID():"xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,function(c){var r=Math.random()*16|0;return (c==="x"?r:(r&3|8)).toString(16);});
  var meta={title:title,author:author,language:language,description:val("pxEDesc","").trim(),
    identifier:"urn:uuid:"+uuid,modified:new Date().toISOString().replace(/\.\d+Z$/,"Z")};
  var coverBlob=null;
  if(chk("pxECover")){
    try{
      var cc=await renderPage(pdf,pageIdx[0],1.6);
      coverBlob=await toBlob(cc,"image/jpeg",0.85);
      cc.width=cc.height=1;
    }catch(eC){coverBlob=null;}
  }
  var zip=new JSZip();
  X.epubFiles(meta,chapters,!!coverBlob).forEach(function(entry){
    zip.file(entry.name,entry.content,entry.store?{compression:"STORE"}:{compression:"DEFLATE"});
  });
  if(coverBlob)zip.file("OEBPS/cover.jpg",coverBlob,{compression:"STORE"});
  var blob=await zip.generateAsync({type:"blob",mimeType:"application/epub+zip"});
  var name=baseName(f.name)+".epub";
  download(blob,name);
  var words=chapters.reduce(function(a,ch){return a+ch.blocks.reduce(function(b,bl){return b+bl.s.split(/\s+/).filter(Boolean).length;},0);},0);
  say('<p class="mono" style="font-size:.9rem">'+chapters.length+' chapter(s), about '+words.toLocaleString()+' words, written to '+esc2(name)+'.</p>');
  var lines=[chapters.length+" chapter(s) ("+(splitMode==="auto"?(marks.length>=2?"split at the PDF bookmarks":"split at large headings"):"split mode: "+splitMode)+"), about "+words.toLocaleString()+" words, "+fmtBytes(blob.size)+(coverBlob?", cover from page "+pageIdx[0]:"")+". Text is reflowed for e-readers; page layout, tables and pictures inside the text do not carry over."];
  if(emptyPages)lines.push(emptyPages+" of "+pageIdx.length+" page(s) had almost no text (scans or pictures) and contribute little or nothing. OCR those pages first if their words matter.");
  resultCard({title:"Converted to "+name,lines:lines,warn:emptyPages>0,next:[["pdf-epub","EPUB back to PDF"],["pdf-text","Plain text instead"]],carryBlob:f,carryName:f.name});
  done("Done. "+name+" is ready. Tap the Download button below.");
}

/* ---------- Extract Images, deeper ---------- */
/* Pure filter/dedupe step, unit-tested: items carry w,h,hash,page. */
X.extractFilter=function(items,opts){
  opts=opts||{};
  var minDim=opts.minDim||0,cap=opts.cap||200,seen={},kept=[],dupes=0,small=0,overCap=0;
  items.forEach(function(it){
    if(Math.min(it.w,it.h)<minDim){small++;return;}
    if(opts.dedupe&&it.hash&&seen[it.hash]){dupes++;return;}
    if(it.hash)seen[it.hash]=1;
    if(kept.length>=cap){overCap++;return;}
    kept.push(it);
  });
  return {kept:kept,dupes:dupes,small:small,overCap:overCap,found:items.length};
};
async function hashBytes(bytes){
  try{
    if(window.crypto&&crypto.subtle){
      var digest=await crypto.subtle.digest("SHA-256",bytes);
      return Array.prototype.map.call(new Uint8Array(digest),function(b){return b.toString(16).padStart(2,"0");}).join("");
    }
  }catch(e){}
  var h1=0x811c9dc5;
  for(var i=0;i<bytes.length;i++){h1^=bytes[i];h1=Math.imul(h1,0x01000193);}
  return "fnv"+(h1>>>0).toString(16)+"-"+bytes.length;
}
/* Native embedded-image streams inside the PDF, keyed "WxH" -> queue of
   {bytes,ext,mime,label}. JPEG, JPEG 2000 and JBIG2 streams are handed
   back byte-for-byte; CCITT fax streams are wrapped in TIFF. Raw-pixel
   streams (FlateDecode) have no native file form, so they fall back to
   lossless PNG at native size. Any failure just means PNG, as before. */
async function nativeImages(file){
  var map={};
  try{
    var bytes=await pdfReadBytes(file);
    var doc=await PDFLib.PDFDocument.load(bytes.slice(),{ignoreEncryption:true,updateMetadata:false});
    var ctx=doc.context;
    ctx.enumerateIndirectObjects().forEach(function(pair){
      try{
        var obj=pair[1];
        if(!obj||typeof obj.dict==="undefined"||!obj.contents)return;
        var d=obj.dict,sub=d.get(PDFLib.PDFName.of("Subtype"));
        if(!sub||sub.toString()!=="/Image")return;
        var filter=d.get(PDFLib.PDFName.of("Filter"));
        var fmt=X.nativeFormat(filter?filter.toString():"");
        if(!fmt)return;
        var wObj=d.get(PDFLib.PDFName.of("Width")),hObj=d.get(PDFLib.PDFName.of("Height"));
        if(!wObj||!hObj)return;
        var w=wObj.asNumber(),h=hObj.asNumber(),data=obj.contents;
        if(fmt.ext==="tif"){
          var k=-1;
          try{
            var dp=d.get(PDFLib.PDFName.of("DecodeParms"))||d.get(PDFLib.PDFName.of("DP"));
            if(dp&&dp.get){var kObj=dp.get(PDFLib.PDFName.of("K"));if(kObj)k=kObj.asNumber();}
          }catch(eK){}
          data=X.ccittTiff(data,w,h,k);
        }
        var key=w+"x"+h;
        (map[key]=map[key]||[]).push({bytes:data,ext:fmt.ext,mime:fmt.mime,label:fmt.label});
      }catch(e){}
    });
  }catch(e){}
  return map;
}
function imageObjToCanvas(obj){
  var w=obj.width,h=obj.height,c=canvasOf(w,h),g=c.getContext("2d");
  if(obj.bitmap){g.drawImage(obj.bitmap,0,0);return c;}
  var img=g.createImageData(w,h),src=obj.data,kind=obj.kind,i;
  if(kind===1){ /* 1-bit grayscale, packed */
    var rowBytes=Math.ceil(w/8);
    for(var y=0;y<h;y++)for(var x=0;x<w;x++){
      var bit=(src[y*rowBytes+(x>>3)]>>(7-(x&7)))&1,v=bit?255:0,o=(y*w+x)*4;
      img.data[o]=img.data[o+1]=img.data[o+2]=v;img.data[o+3]=255;
    }
  }else{
    var comps=kind===3?4:kind===2?3:Math.max(1,Math.round(src.length/(w*h)));
    for(i=0;i<w*h;i++){
      img.data[i*4]=src[i*comps];
      img.data[i*4+1]=comps>1?src[i*comps+1]:src[i*comps];
      img.data[i*4+2]=comps>2?src[i*comps+2]:src[i*comps];
      img.data[i*4+3]=comps>3?src[i*comps+3]:255;
    }
  }
  g.putImageData(img,0,0);
  return c;
}
async function runExtractImages(files){
  var f=files[0];
  var minDim=parseInt(val("pxXMin","0"),10)||0,dedupe=chk("pxXDedupe"),fmt=val("pxXFmt","native");
  var pdf=await openPdfJs(f);
  var pageIdx=X.parsePages(val("pxXRange",""),pdf.numPages);
  say('<p class="mono" style="font-size:.9rem">Scanning '+pageIdx.length+' page(s) for embedded images...</p>');
  var OPS=pdfjsLib.OPS,found=[],unreadable=0;
  for(var pi=0;pi<pageIdx.length;pi++){
    var page=await pdf.getPage(pageIdx[pi]),opl=await page.getOperatorList();
    for(var oi=0;oi<opl.fnArray.length;oi++){
      if(opl.fnArray[oi]!==OPS.paintImageXObject&&opl.fnArray[oi]!==OPS.paintInlineImageXObject)continue;
      var nm=opl.argsArray[oi][0];
      var obj=null;
      if(opl.fnArray[oi]===OPS.paintInlineImageXObject)obj=nm;
      else{
        /* Images shared across pages live in commonObjs (g_ ids), not page.objs. */
        var store=(typeof nm==="string"&&nm.indexOf("g_")===0&&pdf.commonObjs)?pdf.commonObjs:page.objs;
        obj=await Promise.race([new Promise(function(res){try{store.get(nm,function(o){res(o);});}catch(e){res(null);}}),new Promise(function(res){setTimeout(function(){res(null);},8000);})]);
      }
      if(obj&&(obj.bitmap||(obj.data&&obj.width)))found.push({page:pageIdx[pi],obj:obj,w:obj.width,h:obj.height});
      else unreadable++;
    }
  }
  if(!found.length){
    say('<p class="mono" style="font-size:.9rem">No embedded raster images found on the chosen pages. This PDF may use vector graphics, or image formats (JPEG2000 / JBIG2) that PDF.js cannot hand back as pixels. PDF to Image renders whole pages instead.</p>');
    resultCard({warn:true,title:"No extractable images in "+f.name,lines:["Checked "+pageIdx.length+" page(s). Vector art is not an embedded image; use PDF to Image to render pages as pictures."],next:[["pdf-jpg","Render pages as images",f,f.name]],againLabel:"Choose another PDF",keep:true});
    done("Done. No extractable images in this PDF.");
    return;
  }
  fileMsg("Found "+found.length+" embedded image(s). Checking duplicates and sizes...",true);
  for(var hi=0;hi<found.length;hi++){
    var it=found[hi];
    if(it.obj.data)it.hash=await hashBytes(it.obj.data);
    else{
      var hc=imageObjToCanvas(it.obj);
      try{it.hash=await hashBytes(hc.getContext("2d").getImageData(0,0,it.w,it.h).data);}
      catch(eH){it.hash="bitmap-"+it.w+"x"+it.h+"-"+it.page;}
      hc.width=hc.height=1;
    }
  }
  var filtered=X.extractFilter(found,{minDim:minDim,dedupe:dedupe,cap:200});
  var kept=filtered.kept;
  fileMsg("Preparing "+kept.length+" image(s)...",true);
  var natives=fmt==="native"?await nativeImages(f):{};
  var gallery=document.createElement("div");
  var zip=(kept.length>1&&typeof JSZip!=="undefined")?new JSZip():null;
  var nativeCount=0,nativeByLabel={};
  for(var ki=0;ki<kept.length;ki++){
    var item=kept[ki],blob=null,ext="png",how="PNG";
    var key=item.w+"x"+item.h;
    if(fmt==="native"&&natives[key]&&natives[key].length){
      var nat=natives[key].shift();
      blob=new Blob([nat.bytes],{type:nat.mime});ext=nat.ext;how=nat.label;
      nativeCount++;nativeByLabel[nat.label]=(nativeByLabel[nat.label]||0)+1;
    }
    var canvas=imageObjToCanvas(item.obj);
    if(!blob){
      if(fmt==="jpg"){blob=await toBlob(canvas,"image/jpeg",0.92);ext="jpg";how="JPEG";}
      else{blob=await toBlob(canvas,"image/png");ext="png";how="PNG";}
    }
    var fname="image-"+(ki+1)+"-page-"+item.page+"."+ext;
    var wrap=document.createElement("div");
    wrap.innerHTML='<p class="mono" style="font-size:.85rem">Image '+(ki+1)+' - page '+item.page+' - '+item.w+' x '+item.h+' px - '+how+(blob?' - '+fmtBytes(blob.size):'')+'</p>';
    var thumb=canvasOf(Math.min(360,item.w),Math.max(1,Math.round(item.h*Math.min(360,item.w)/item.w)));
    thumb.getContext("2d").drawImage(canvas,0,0,thumb.width,thumb.height);
    thumb.style.maxWidth="100%";thumb.style.border="1px solid var(--line)";thumb.style.borderRadius="10px";
    wrap.appendChild(thumb);
    if(blob){
      var lk=document.createElement("a");
      lk.className="act2";lk.textContent="Download image "+(ki+1)+" ("+ext.toUpperCase()+")";
      lk.style.display="inline-block";lk.style.margin="8px 0 16px";lk.style.textDecoration="none";
      lk.href=URL.createObjectURL(blob);lk.download=fname;
      wrap.appendChild(document.createElement("br"));wrap.appendChild(lk);
      if(zip)zip.file(fname,blob);else download(blob,fname);
    }
    gallery.appendChild(wrap);
    canvas.width=canvas.height=1;
  }
  var res=el("fileResult");
  res.innerHTML="";
  var head=document.createElement("p");
  head.className="mono";head.style.fontSize=".9rem";
  head.textContent=kept.length+" image(s) extracted from "+pageIdx.length+" page(s)"+(zip?" and packed into extracted-images.zip":"")+".";
  res.appendChild(head);res.appendChild(gallery);
  if(zip){var zb=await zip.generateAsync({type:"blob"});download(zb,"extracted-images.zip");}
  var lines=["Found "+filtered.found+" embedded image(s) on "+pageIdx.length+" page(s); kept "+kept.length+"."];
  if(filtered.dupes)lines.push(filtered.dupes+" duplicate(s) removed (same image reused, for example a logo on every page). Untick Remove duplicates to keep every copy.");
  if(filtered.small)lines.push(filtered.small+" image(s) skipped by the minimum-size filter ("+minDim+" px on the shorter side).");
  if(filtered.overCap)lines.push("Only the first 200 kept images are shown; "+filtered.overCap+" more were found. Narrow the page range or raise the minimum size to reach the rest.");
  if(nativeCount)lines.push(nativeCount+" image(s) handed back in their native format ("+
    Object.keys(nativeByLabel).map(function(l){return nativeByLabel[l]+" x "+l;}).join(", ")+
    "). The rest are raw-pixel streams with no native file form, saved as lossless PNG at native pixel size.");
  if(unreadable)lines.push(unreadable+" image(s) could not be read as pixels (JPEG2000 / JBIG2 style encodings).");
  resultCard({title:"Extracted "+kept.length+" image(s)",lines:lines,warn:!!(filtered.overCap||unreadable),next:[["pdf-jpg","Render whole pages instead"],["pdf-size-analyzer","See what takes space"]],carryBlob:f,carryName:f.name});
  done("Done. Images extracted locally. Tap the Download button below for the ZIP, or use the per-image links.");
}
/* CSV preview + CCITT note wiring (delegated; survives tool switches). */
document.addEventListener("change",function(e){
  if(e.target&&e.target.id==="pxCFolder"){
    var picked=X.folderCsv(e.target.files);
    if(!picked.keep.length){
      fileMsg("That folder has no .csv or .tsv files in it.",false);
    }else{
      window.__spCsvFolder=picked.keep;
      var fi=el("fileIn"),injected=false;
      try{
        var dt=new DataTransfer();
        picked.keep.forEach(function(f){dt.items.add(f);});
        fi.files=dt.files;injected=true;
        fi.dispatchEvent(new Event("change",{bubbles:true}));
      }catch(eDt){}
      fileMsg(picked.keep.length+" CSV file(s) picked from the folder"+
        (picked.skipped?", "+picked.skipped+" non-CSV file(s) skipped":"")+
        ". Each becomes its own PDF in one ZIP when you convert.",true);
      if(!injected)setTimeout(csvPreview,60);
    }
    e.target.value="";
  }
  if(e.target&&(e.target.id==="fileIn"))setTimeout(csvPreview,60);
  if(e.target&&/^pxC/.test(e.target.id||""))csvPreview();
  if(e.target&&e.target.id==="pxTComp"){
    var note=el("pxTNote");
    if(note)note.textContent=e.target.value==="ccitt"
      ?"CCITT Group 4 stores black and white only, so colour and grey pages are thresholded to black and white. Best for scanned text; smallest files."
      :"LZW and Deflate are lossless. Deflate usually makes smaller colour files; LZW opens everywhere.";
  }
});
document.addEventListener("input",function(e){
  if(e.target&&/^pxC/.test(e.target.id||""))csvPreview();
});

/* ---------------- wiring ---------------- */
var MODES={longimage:runLongImage,scanclean:runScanClean,pdfrtf:runPdfRtf,odfpdf:runOdfPdf,mdpdf:runMdPdf,replacetext:runReplaceText,docdata:runDocData,pdftiff:runPdfTiff,csvpdf:runCsvPdf,pdfepub2:runPdfEpub,extractimg:runExtractImages};
Object.keys(MODES).forEach(function(k){X.noDone[k]=1;});
if(typeof runPdfTool==="function"){
  var orig=runPdfTool;
  runPdfTool=function(mode,files){
    if(MODES[mode]){
      if(typeof PDFLib==="undefined")return Promise.reject(new Error("The PDF library didn't load. Check your connection and reload."));
      return MODES[mode](files);
    }
    return orig.apply(this,arguments);
  };
}
/* The page's own "Done" message must not overwrite ours. */
X.install=true;

TOOLS.push(
__lt("pdf/pdf-longimage",{id:"pdf-longimage",cat:"PDF",name:"PDF to Long Image",desc:"Stitch every page of a PDF into one tall image (PNG or JPG) for chat apps, tickets and social posts. Pick the sharpness and a gap between pages; the tool lowers the resolution by itself if the result would be too big for the browser."},["special", "pdfMode", "fileAccept", "fileOpts", "sample"]),
__lt("pdf/pdf-scanclean",{id:"pdf-scanclean",cat:"PDF",name:"Scan Cleaner (Shadows, Contrast, B&W)",desc:"Tidy a phone scan or photographed document: flatten uneven lighting and shadows, whiten the paper and sharpen the ink. Choose clean grey, colour with shadows removed, a colour boost, or crisp black and white. Rebuilt as a new PDF on your device."},["special", "pdfMode", "fileAccept", "fileOpts", "sample"]),
__lt("pdf/pdf-rtf",{id:"pdf-rtf",cat:"PDF",name:"PDF to RTF",desc:"Turn the text of a PDF into an RTF file that Word, WordPad, Pages and LibreOffice open. Lines are rebuilt from the page, page breaks are kept, and accents and symbols are preserved. Text only: no fonts, tables or images."},["special", "pdfMode", "fileAccept", "sample"]),
__lt("pdf/odf-pdf",{id:"odf-pdf",cat:"PDF",name:"OpenDocument (ODT, ODS, ODP) to PDF",desc:"Convert a LibreOffice or OpenOffice file to PDF without uploading it. Text documents keep headings and lists, spreadsheets become aligned table rows, and presentations get one page per slide. Text only: images, charts and exact fonts are not carried over."},["special", "pdfMode", "fileAccept", "sample"]),
__lt("pdf/md-pdf",{id:"md-pdf",cat:"PDF",name:"Markdown to PDF",desc:"Turn Markdown into a clean PDF on this device: paste with a split live preview or choose a .md file. GitHub-style tables render as real tables, images embed, LaTeX maths and Mermaid diagrams render for real, and you can add a contents page, heading numbering, themes and custom CSS. Maths/diagram engines (open source) download only when your document uses them; your document never leaves the device, and anything that cannot render stays as readable source."},["special", "pdfMode", "fileAccept", "fileOpts", "sample"]),
__lt("pdf/pdf-replace-text",{id:"pdf-replace-text",cat:"PDF",name:"Replace Text in PDF",desc:"Find a word, name, date or number in a PDF and put new text in its place. The old text is covered and the new text drawn on top; tick the option to rebuild pages as images so the old text is truly gone. Works on PDFs with a text layer, one line fragment at a time."},["special", "pdfMode", "fileAccept", "fileOpts", "sample"]),
__lt("pdf/doc-data-extractor",{id:"doc-data-extractor",cat:"PDF",name:"Invoice, Receipt & Statement Data Extractor",desc:"Pull the key fields out of an invoice, receipt or statement (PDF or photo): number, dates, totals, tax, currency, emails, phones, GSTIN or IBAN, and likely line items, as a table and a CSV. Uses the text layer, or OCR for scans. Pattern based, so check every value."},["special", "pdfMode", "fileAccept", "sample"])
);
/* These 7 tools join the registry after the boot renders in
   app-part-17/app-02, so re-run those renders now: counts, category
   and search listings must read the complete registry (one PDF count
   everywhere), not the pre-extras snapshot. */
try{
  ["statTools","statTools2","statTools3","statTools4","statTools5","mTools"].forEach(function(id){var el=document.getElementById(id);if(el)el.textContent=TOOLS.length;});
  if(typeof renderToolList==="function")renderToolList();
  if(typeof renderChrome==="function")renderChrome();
  if(typeof CATVIEW!=="undefined"&&CATVIEW.cat&&typeof renderCatView==="function")renderCatView();
}catch(e){}

})();
