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
  done("Done. long-image."+(fmt==="jpg"?"jpg":"png")+" is ready. Tap the green Download button below.");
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
  done("Done. cleaned-scan.pdf is ready. Tap the green Download button below.");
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
  done("Done. document.rtf is ready. Tap the green Download button below.");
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
  done("Done. "+name+".pdf is ready. Tap the green Download button below.");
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
  done("Done. "+name+".pdf is ready. Tap the green Download button below.");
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
  done("Done. "+name+" is ready. Tap the green Download button below.");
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
  done("Done. document-data.csv is ready. Tap the green Download button below.");
}

/* ---------------- wiring ---------------- */
var MODES={longimage:runLongImage,scanclean:runScanClean,pdfrtf:runPdfRtf,odfpdf:runOdfPdf,mdpdf:runMdPdf,replacetext:runReplaceText,docdata:runDocData};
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
{id:"pdf-longimage",cat:"PDF",name:"PDF to Long Image",desc:"Stitch every page of a PDF into one tall image (PNG or JPG) for chat apps, tickets and social posts. Pick the sharpness and a gap between pages; the tool lowers the resolution by itself if the result would be too big for the browser.",
 special:"pdf",pdfMode:"longimage",fileAccept:"application/pdf",
 fileOpts:'<label class="f" for="pxScale">Sharpness</label><select id="pxScale"><option value="1">1\u00d7 (small)</option><option value="1.5" selected>1.5\u00d7 (balanced)</option><option value="2">2\u00d7 (sharp)</option></select><label class="f" for="pxGap">Gap between pages</label><select id="pxGap"><option value="0" selected>None (continuous)</option><option value="12">Thin</option><option value="32">Wide</option></select><label class="f" for="pxFmt">Format</label><select id="pxFmt"><option value="png" selected>PNG</option><option value="jpg">JPG (smaller)</option></select>',sample:""},
{id:"pdf-scanclean",cat:"PDF",name:"Scan Cleaner (Shadows, Contrast, B&W)",desc:"Tidy a phone scan or photographed document: flatten uneven lighting and shadows, whiten the paper and sharpen the ink. Choose clean grey, colour with shadows removed, a colour boost, or crisp black and white. Rebuilt as a new PDF on your device.",
 special:"pdf",pdfMode:"scanclean",fileAccept:"application/pdf",
 fileOpts:'<label class="f" for="pxMode">Clean-up style</label><select id="pxMode"><option value="clean" selected>Clean grey (best for text)</option><option value="shadow">Remove shadows, keep colour</option><option value="boost">Colour boost</option><option value="bw">Black and white</option></select><label class="f" for="pxRes">Resolution</label><select id="pxRes"><option value="1.5">1.5\u00d7 (fast)</option><option value="2" selected>2\u00d7 (balanced)</option><option value="3">3\u00d7 (sharp, slower)</option></select>',sample:""},
{id:"pdf-rtf",cat:"PDF",name:"PDF to RTF",desc:"Turn the text of a PDF into an RTF file that Word, WordPad, Pages and LibreOffice open. Lines are rebuilt from the page, page breaks are kept, and accents and symbols are preserved. Text only: no fonts, tables or images.",
 special:"pdf",pdfMode:"pdfrtf",fileAccept:"application/pdf",sample:""},
{id:"odf-pdf",cat:"PDF",name:"OpenDocument (ODT, ODS, ODP) to PDF",desc:"Convert a LibreOffice or OpenOffice file to PDF without uploading it. Text documents keep headings and lists, spreadsheets become aligned table rows, and presentations get one page per slide. Text only: images, charts and exact fonts are not carried over.",
 special:"pdf",pdfMode:"odfpdf",fileAccept:".odt,.ods,.odp,application/vnd.oasis.opendocument.text,application/vnd.oasis.opendocument.spreadsheet,application/vnd.oasis.opendocument.presentation",sample:""},
{id:"md-pdf",cat:"PDF",name:"Markdown to PDF",desc:"Turn a .md file into a clean A4 PDF with headings, lists, quotes, code blocks and simple tables. Runs on your device. For a live preview while you write, use the Markdown Editor.",
 special:"pdf",pdfMode:"mdpdf",fileAccept:".md,.markdown,.txt,text/markdown,text/plain",sample:""},
{id:"pdf-replace-text",cat:"PDF",name:"Replace Text in PDF",desc:"Find a word, name, date or number in a PDF and put new text in its place. The old text is covered and the new text drawn on top; tick the option to rebuild pages as images so the old text is truly gone. Works on PDFs with a text layer, one line fragment at a time.",
 special:"pdf",pdfMode:"replacetext",fileAccept:"application/pdf",
 fileOpts:'<label class="f" for="pxFind">Find</label><input type="text" id="pxFind" placeholder="Text to find"><label class="f" for="pxRepl">Replace with</label><input type="text" id="pxRepl" placeholder="New text (leave empty to white it out)"><label class="check"><input type="checkbox" id="pxCase"> Match case</label><label class="check"><input type="checkbox" id="pxFlatten"> Rebuild pages as images so the old text is removed</label>',sample:""},
{id:"doc-data-extractor",cat:"PDF",name:"Invoice, Receipt & Statement Data Extractor",desc:"Pull the key fields out of an invoice, receipt or statement (PDF or photo): number, dates, totals, tax, currency, emails, phones, GSTIN or IBAN, and likely line items, as a table and a CSV. Uses the text layer, or OCR for scans. Pattern based, so check every value.",
 special:"pdf",pdfMode:"docdata",fileAccept:"application/pdf,image/*",sample:""}
);
})();
