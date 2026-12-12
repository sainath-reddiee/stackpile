"use strict";
/* Convert engines depth (parity Batch 6): Office->PDF wired to the studio
   engines (Mammoth / SheetJS styles / Slide model), PDF->PPTX engines,
   PDF->Excel table detection, PDF->HTML modes, Markdown/TXT/HTML/eBook
   depth. Own design and copy. Everything runs on this device.
   Pure helpers live on window.CVX so they can be tested headlessly. */
(function(){
var CVX=window.CVX={};
function el(id){return document.getElementById(id);}
function val(id,d){var e=el(id);return e&&e.value!==""?e.value:d;}
function chk(id){var e=el(id);return !!(e&&e.checked);}
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
CVX.esc=esc;
function say(html){var r=el("fileResult");if(r)r.innerHTML=html;}
function msg(t,ok){if(typeof fileMsg==="function")fileMsg(t,ok);}
function busy(on){if(typeof fileBusy==="function")fileBusy(on);}
function fmtB(n){return typeof fmtBytes==="function"?fmtBytes(n):Math.max(1,Math.round(n/1024))+" KB";}
function baseName(name){return String(name||"document").replace(/\.[^.]+$/,"")||"document";}
function resultCard(o){if(typeof spResultShow==="function")spResultShow(o);else say("<p class=\"mono\">"+esc(o.title)+"</p>");}
function currentFiles(){var fi=el("fileIn");if(window.__FQ&&__FQ.files&&__FQ.files.length)return __FQ.files.slice();return fi&&fi.files?Array.prototype.slice.call(fi.files):[];}
var WIN={"\u2018":"'","\u2019":"'","\u201c":'"',"\u201d":'"',"\u2013":"-","\u2014":"-","\u2026":"...","\u00a0":" ","\u2192":"->","\u2190":"<-","\u2713":"v","\u2714":"v","\u2610":"[ ]","\u2611":"[x]","\u2022":"\u2022"};
CVX.toWinAnsi=function(s){var out="";s=String(s==null?"":s);
  for(var i=0;i<s.length;i++){var ch=s.charAt(i),c=s.charCodeAt(i);
    if(WIN[ch]!==undefined)out+=WIN[ch];else if(c===9)out+="    ";else if(c<32)out+="";else if(c<=255)out+=ch;else out+="?";}
  return out;};
CVX.hexRgb=function(hex,dflt){var m=/^#?([0-9a-f]{6})$/i.exec(String(hex||"").trim());
  if(!m)return dflt||[0.1,0.1,0.1];var n=parseInt(m[1],16);return [((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255];};
function rgbOf(hex,dflt){var c=CVX.hexRgb(hex,dflt);return PDFLib.rgb(c[0],c[1],c[2]);}
CVX.PAPERS={a4:[595.28,841.89],letter:[612,792],a5:[419.53,595.28],legal:[612,1008]};
CVX.THEMES={
  cream:{name:"Cream",text:"#26190e",muted:"#6b5b48",accent:"#b3541e",head:"#26190e",codeBg:"#f3e9d7",tableHead:"#f3e9d7",font:"serif"},
  clean:{name:"Clean",text:"#1f2937",muted:"#6b7280",accent:"#6d28d9",head:"#111827",codeBg:"#f3f4f6",tableHead:"#ede9fe",font:"sans"},
  ocean:{name:"Ocean",text:"#12303f",muted:"#4d6b7a",accent:"#0b6e99",head:"#0b3954",codeBg:"#e6f2f8",tableHead:"#d7ecf5",font:"sans"},
  mono:{name:"Typewriter",text:"#171310",muted:"#57534e",accent:"#171310",head:"#171310",codeBg:"#f5f0e8",tableHead:"#ece5d8",font:"mono"},
  dark:{name:"Dark page",text:"#f3ead9",muted:"#c9bda6",accent:"#e0a458",head:"#ffffff",codeBg:"#2a2118",tableHead:"#2a2118",font:"sans",bg:"#1d1712"}
};
/* Custom CSS scope (Batch B3, stated in the tool): colours (--accent/--text/
   --head/--bg/--muted/--code-bg/--table-head or body/a/h1 rules), base size,
   font family keyword, line-height (--leading or body), heading sizes
   (--h1-size/--h2-size or h1/h2 font-size in pt) and paragraph gap
   (--para-gap or p margin-bottom in pt) reach the PDF. Everything else
   styles the live preview only. */
CVX.cssVars=function(css,theme){
  var t=Object.assign({},theme);if(!css)return t;
  function grab(re){var m=re.exec(css);return m?m[1].trim():null;}
  var accent=grab(/--accent\s*:\s*(#[0-9a-f]{3,6})/i)||grab(/(?:^|[;{]\s*)a\s*\{[^}]*color\s*:\s*(#[0-9a-f]{3,6})/i);
  var text=grab(/--text\s*:\s*(#[0-9a-f]{3,6})/i);
  var head=grab(/--head(?:ing)?\s*:\s*(#[0-9a-f]{3,6})/i);
  var bg=grab(/--bg\s*:\s*(#[0-9a-f]{3,6})/i)||grab(/body\s*\{[^}]*background(?:-color)?\s*:\s*(#[0-9a-f]{3,6})/i);
  var size=grab(/--size\s*:\s*([\d.]+)pt/i)||grab(/body\s*\{[^}]*font-size\s*:\s*([\d.]+)pt/i);
  var fam=grab(/font-family\s*:\s*([^;}]+)/i);
  function norm(c){if(c&&c.length===4)return "#"+c[1]+c[1]+c[2]+c[2]+c[3]+c[3];return c;}
  if(accent)t.accent=norm(accent);if(text)t.text=norm(text);if(head)t.head=norm(head);if(bg)t.bg=norm(bg);
  var muted=grab(/--muted\s*:\s*(#[0-9a-f]{3,6})/i);
  var codeBg=grab(/--code-bg\s*:\s*(#[0-9a-f]{3,6})/i)||grab(/pre\s*\{[^}]*background(?:-color)?\s*:\s*(#[0-9a-f]{3,6})/i);
  var tableHead=grab(/--table-head\s*:\s*(#[0-9a-f]{3,6})/i)||grab(/th\s*\{[^}]*background(?:-color)?\s*:\s*(#[0-9a-f]{3,6})/i);
  var h1c=grab(/h1\s*\{[^}]*color\s*:\s*(#[0-9a-f]{3,6})/i);
  if(muted)t.muted=norm(muted);if(codeBg)t.codeBg=norm(codeBg);
  if(tableHead)t.tableHead=norm(tableHead);if(h1c&&!head)t.head=norm(h1c);
  var lead=grab(/--leading\s*:\s*([\d.]+)/i)||grab(/body\s*\{[^}]*line-height\s*:\s*([\d.]+)/i);
  if(lead)t.leading=Math.max(1,Math.min(2.4,parseFloat(lead)));
  var h1s=grab(/--h1-size\s*:\s*([\d.]+)pt/i)||grab(/h1\s*\{[^}]*font-size\s*:\s*([\d.]+)pt/i);
  var h2s=grab(/--h2-size\s*:\s*([\d.]+)pt/i)||grab(/h2\s*\{[^}]*font-size\s*:\s*([\d.]+)pt/i);
  if(h1s)t.h1Size=Math.max(12,Math.min(40,parseFloat(h1s)));
  if(h2s)t.h2Size=Math.max(10,Math.min(32,parseFloat(h2s)));
  var pg=grab(/--para-gap\s*:\s*([\d.]+)(?:pt)?/i)||grab(/(?:^|[;{}\s])p\s*\{[^}]*margin-bottom\s*:\s*([\d.]+)pt/i);
  if(pg)t.paraGap=Math.max(0,Math.min(36,parseFloat(pg)));
  if(size)t.baseSize=Math.max(8,Math.min(18,parseFloat(size)));
  if(fam){if(/mono|courier|consolas/i.test(fam))t.font="mono";else if(/serif|georgia|times|garamond/i.test(fam)&&!/sans/i.test(fam))t.font="serif";else if(/sans|helvetica|arial|inter/i.test(fam))t.font="sans";}
  return t;
};

/* ============================================================ HTML -> PDF
   A small layout engine over parsed HTML: headings, paragraphs with
   bold/italic/code/link runs, lists, tables (real grid, header repeat),
   images (data URIs), quotes, code blocks, rules, page breaks.
   Fidelity limit, stated in the tools: this is a clean re-layout, not a
   browser print — floats, flex/grid positioning and web fonts do not
   carry over. */
function inlineRuns(node,style,out){
  style=style||{};out=out||[];
  Array.prototype.forEach.call(node.childNodes,function(c){
    if(c.nodeType===3){if(c.nodeValue)out.push({s:c.nodeValue,b:!!style.b,i:!!style.i,code:!!style.code,link:style.link||"",u:!!style.u});return;}
    if(c.nodeType!==1)return;
    var t=c.tagName.toLowerCase(),st=Object.assign({},style);
    if(t==="strong"||t==="b")st.b=true;
    else if(t==="em"||t==="i")st.i=true;
    else if(t==="code"||t==="kbd"||t==="samp")st.code=true;
    else if(t==="u"||t==="ins")st.u=true;
    else if(t==="a"){var href=c.getAttribute("href")||"";if(/^https?:|^mailto:/i.test(href))st.link=href;}
    else if(t==="br"){out.push({s:"\n",b:!!st.b,i:!!st.i});return;}
    else if(t==="img"){out.push({img:c.getAttribute("src")||"",alt:c.getAttribute("alt")||"",w:parseFloat(c.getAttribute("data-w")||"")||0});return;}
    else if(t==="script"||t==="style")return;
    inlineRuns(c,st,out);
  });
  return out;
}
CVX.htmlBlocks=function(html){
  var d=new DOMParser().parseFromString("<body>"+html+"</body>","text/html");
  var blocks=[];
  function pushPara(node,kind,extra){
    var runs=inlineRuns(node);
    var text=runs.map(function(r){return r.img?"":r.s;}).join("");
    var imgs=runs.filter(function(r){return r.img;});
    if(text.trim()||imgs.length)blocks.push(Object.assign({t:kind||"p",runs:runs},extra||{}));
  }
  function walk(node,ctx){
    Array.prototype.forEach.call(node.childNodes,function(c){
      if(c.nodeType===3){if(c.nodeValue.trim())blocks.push({t:"p",runs:[{s:c.nodeValue}]});return;}
      if(c.nodeType!==1)return;
      var t=c.tagName.toLowerCase();
      if(/^h[1-6]$/.test(t)){var lv=+t[1];blocks.push({t:"h"+Math.min(3,lv),level:lv,runs:inlineRuns(c)});}
      else if(t==="p"||t==="figcaption"||t==="dt"||t==="dd"||t==="summary")pushPara(c,"p",ctx);
      else if(t==="blockquote"){var before=blocks.length;walk(c,{quote:true});for(var i=before;i<blocks.length;i++)if(blocks[i].t==="p")blocks[i].t="quote";}
      else if(t==="pre")blocks.push({t:"code",s:c.textContent.replace(/\n$/,"")});
      else if(t==="hr")blocks.push({t:"hr"});
      else if(t==="ul"||t==="ol"){
        var n=0;
        Array.prototype.forEach.call(c.children,function(li){
          if(li.tagName.toLowerCase()!=="li")return;n++;
          var clone=li.cloneNode(true);
          Array.prototype.forEach.call(clone.querySelectorAll("ul,ol"),function(x){x.remove();});
          var runs=inlineRuns(clone);
          if(runs.map(function(r){return r.s||"";}).join("").trim())
            blocks.push({t:"li",runs:runs,marker:t==="ol"?n+".":"\u2022",depth:(ctx&&ctx.depth)||0});
          Array.prototype.forEach.call(li.children,function(sub){
            var st=sub.tagName.toLowerCase();
            if(st==="ul"||st==="ol")walk({childNodes:[sub]},{depth:((ctx&&ctx.depth)||0)+1});
          });
        });
      }
      else if(t==="table"){
        var rows=[];
        Array.prototype.forEach.call(c.querySelectorAll("tr"),function(tr){
          var cells=[];
          Array.prototype.forEach.call(tr.children,function(td){
            var tag=td.tagName.toLowerCase();if(tag!=="td"&&tag!=="th")return;
            cells.push({runs:inlineRuns(td),head:tag==="th",
              colspan:Math.max(1,parseInt(td.getAttribute("colspan")||"1",10)||1),
              align:(td.getAttribute("align")||"").toLowerCase()});
          });
          if(cells.length)rows.push(cells);
        });
        if(rows.length)blocks.push({t:"table",rows:rows});
      }
      else if(t==="img"){blocks.push({t:"p",runs:[{img:c.getAttribute("src")||"",alt:c.getAttribute("alt")||""}]});}
      else if(t==="figure"||t==="div"||t==="section"||t==="article"||t==="main"||t==="header"||t==="footer"||t==="body"||t==="html"||t==="dl"||t==="details"||t==="span"||t==="center")walk(c,ctx);
      else if(t==="script"||t==="style"||t==="head"||t==="title"||t==="meta"||t==="link")return;
      else pushPara(c,"p",ctx);
    });
  }
  walk(d.body,{});
  return blocks;
};
CVX.headingList=function(blocks){
  var out=[];
  blocks.forEach(function(b,i){if(/^h[1-6]$/.test(b.t)||b.level)
    out.push({i:i,level:b.level||(+b.t[1]),text:(b.runs||[]).map(function(r){return r.s||"";}).join("").trim()});});
  return out;
};
/* Number headings 1, 1.1, 1.2, 2 ... in place; returns the TOC entries. */
CVX.numberHeadings=function(blocks){
  var counters=[0,0,0,0,0,0],toc=[];
  blocks.forEach(function(b){
    var lv=b.level||(/^h[1-6]$/.test(b.t)?+b.t[1]:0);if(!lv)return;
    counters[lv-1]++;for(var k=lv;k<6;k++)counters[k]=0;
    var num=counters.slice(0,lv).join(".");
    var text=(b.runs||[]).map(function(r){return r.s||"";}).join("").trim();
    b.runs=[{s:num+"  ",b:true}].concat(b.runs||[]);
    toc.push({level:lv,num:num,text:text});
  });
  return toc;
};
async function embedDataImage(doc,src){
  var m=/^data:image\/(png|jpe?g);base64,([A-Za-z0-9+/=]+)$/.exec(src||"");
  if(!m)return null;
  var bin=atob(m[2]),bytes=new Uint8Array(bin.length);
  for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
  try{return m[1]==="png"?await doc.embedPng(bytes):await doc.embedJpg(bytes);}catch(e){return null;}
}
CVX.htmlToPdf=async function(html,opts){
  opts=opts||{};
  if(typeof PDFLib==="undefined")throw new Error("The PDF engine didn't load — reload the page.");
  var theme=CVX.cssVars(opts.customCss||"",CVX.THEMES[opts.theme]||CVX.THEMES.clean);
  if(opts.font&&/^(sans|serif|mono)$/.test(opts.font))theme.font=opts.font;
  if(opts.bg)theme.bg=opts.bg;
  if(opts.lineLead)theme.leading=Math.max(1,Math.min(2.4,opts.lineLead));
  var paper=CVX.PAPERS[opts.paper]||CVX.PAPERS.a4;
  var PW=opts.landscape?paper[1]:paper[0],PH=opts.landscape?paper[0]:paper[1];
  var M=opts.margin!=null?opts.margin:56;
  var base=theme.baseSize||opts.baseSize||11;
  var blocks=typeof html==="string"?CVX.htmlBlocks(html):html;
  var tocEntries=null;
  if(opts.numberHeadings)tocEntries=CVX.numberHeadings(blocks);
  else if(opts.toc)tocEntries=CVX.headingList(blocks).map(function(h){return {level:h.level,num:"",text:h.text};});
  var doc=await PDFLib.PDFDocument.create(),F=PDFLib.StandardFonts;
  var fam={sans:[F.Helvetica,F.HelveticaBold,F.HelveticaOblique,F.HelveticaBoldOblique],
           serif:[F.TimesRoman,F.TimesRomanBold,F.TimesRomanItalic,F.TimesRomanBoldItalic],
           mono:[F.Courier,F.CourierBold,F.CourierOblique,F.CourierBoldOblique]}[theme.font]||null;
  var fonts={reg:await doc.embedFont(fam[0]),bold:await doc.embedFont(fam[1]),
             ital:await doc.embedFont(fam[2]),boldItal:await doc.embedFont(fam[3]),
             mono:await doc.embedFont(F.Courier),monoBold:await doc.embedFont(F.CourierBold)};
  function fontFor(run,bold){
    if(run&&run.code)return bold||run.b?fonts.monoBold:fonts.mono;
    var b=bold||(run&&run.b),i=run&&run.i;
    return b&&i?fonts.boldItal:b?fonts.bold:i?fonts.ital:fonts.reg;
  }
  var maxW=PW-2*M,page=null,y=0,pageNo=0,stats={images:0,imagesSkipped:0,tables:0,links:0};
  function newPage(){
    page=doc.addPage([PW,PH]);pageNo++;y=PH-M;
    if(theme.bg)page.drawRectangle({x:0,y:0,width:PW,height:PH,color:rgbOf(theme.bg)});
    if(opts.headerText&&pageNo>1){var ht=CVX.toWinAnsi(opts.headerText);
      page.drawText(ht,{x:M,y:PH-M+18,size:8.5,font:fonts.reg,color:rgbOf(theme.muted)});}
    if(opts.pageNumbers){var pn=String(pageNo);
      page.drawText(pn,{x:PW/2-fonts.reg.widthOfTextAtSize(pn,9)/2,y:M-24,size:9,font:fonts.reg,color:rgbOf(theme.muted)});}
  }
  newPage();
  function ensure(h){if(y-h<M){newPage();return true;}return false;}
  /* Wrap runs into lines of {run,text,w} tokens. */
  function wrapRuns(runs,size,bold,avail){
    var lines=[],cur=[],curW=0;
    function flush(){lines.push(cur);cur=[];curW=0;}
    (runs||[]).forEach(function(run){
      if(run.img){flush();lines.push([{img:run.img,alt:run.alt,w:run.w||0}]);return;}
      var text=CVX.toWinAnsi(run.s||"");
      text.split("\n").forEach(function(part,pi){
        if(pi>0)flush();
        var words=part.split(/(\s+)/).filter(function(w){return w!=="";});
        words.forEach(function(w){
          var f=fontFor(run,bold),ww=f.widthOfTextAtSize(w,size);
          if(curW+ww>avail&&cur.length&&w.trim()){flush();}
          if(ww>avail&&w.trim()){
            var rest=w;
            while(rest.length>1&&f.widthOfTextAtSize(rest,size)>avail){
              var k=rest.length;while(k>1&&f.widthOfTextAtSize(rest.slice(0,k),size)>avail)k--;
              cur.push({run:run,text:rest.slice(0,k),w:f.widthOfTextAtSize(rest.slice(0,k),size)});flush();
              rest=rest.slice(k);
            }
            if(rest){cur.push({run:run,text:rest,w:f.widthOfTextAtSize(rest,size)});curW+=f.widthOfTextAtSize(rest,size);}
            return;
          }
          if(!cur.length&&!w.trim())return;
          cur.push({run:run,text:w,w:ww});curW+=ww;
        });
      });
    });
    if(cur.length||!lines.length)flush();
    return lines.filter(function(l,i){return l.length||i===0;});
  }
  async function drawLines(lines,size,lead,x0,color,bold,align){
    for(var li=0;li<lines.length;li++){
      var line=lines[li];
      if(line.length===1&&line[0].img){
        var img=await embedDataImage(doc,line[0].img);
        if(img){stats.images++;
          var iw=Math.min(maxW-(x0-M),line[0].w>0?line[0].w:img.width*0.75),ih=img.height*(iw/img.width);
          var maxH=PH-2*M;if(ih>maxH){ih=maxH;iw=img.width*(ih/img.height);}
          ensure(ih+6);y-=ih;
          page.drawImage(img,{x:x0,y:y,width:iw,height:ih});y-=6;
        }else{stats.imagesSkipped++;
          var note=CVX.toWinAnsi("[image"+(line[0].alt?": "+line[0].alt:"")+"]");
          ensure(size*lead);y-=size*lead;
          page.drawText(note,{x:x0,y:y,size:size-1,font:fonts.ital,color:rgbOf(theme.muted)});
        }
        continue;
      }
      ensure(size*lead);y-=size*lead;
      var lineW=line.reduce(function(a,t){return a+(t.w||0);},0);
      var x=x0;if(align==="center")x=x0+Math.max(0,(maxW-(x0-M)-lineW)/2);
      else if(align==="right")x=PW-M-lineW;
      line.forEach(function(tok){
        if(!tok.text)return;
        var f=fontFor(tok.run,bold);
        var col=tok.run&&tok.run.link?rgbOf(theme.accent):color;
        page.drawText(tok.text,{x:x,y:y,size:size,font:f,color:col});
        if(tok.run&&(tok.run.u||tok.run.link))
          page.drawLine({start:{x:x,y:y-1.5},end:{x:x+tok.w,y:y-1.5},thickness:0.5,color:col});
        x+=tok.w;
      });
    }
  }
  async function drawTable(block){
    stats.tables++;
    var rows=block.rows,cols=0;
    rows.forEach(function(r){var n=0;r.forEach(function(c){n+=c.colspan;});cols=Math.max(cols,n);});
    if(!cols)return;
    var size=Math.max(8,base-1.5),pad=5;
    /* column widths from longest cell text, clamped */
    var weights=[];for(var c=0;c<cols;c++)weights[c]=4;
    rows.forEach(function(r){var ci=0;r.forEach(function(cell){
      var len=(cell.runs||[]).map(function(x){return x.s||"";}).join("").length;
      var w=Math.min(42,Math.max(4,len))/cell.colspan;
      for(var k=0;k<cell.colspan;k++)weights[ci+k]=Math.max(weights[ci+k],w);
      ci+=cell.colspan;});});
    var totalW=weights.reduce(function(a,b){return a+b;},0);
    var colW=weights.map(function(w){return Math.max(34,maxW*w/totalW);});
    var scale=maxW/colW.reduce(function(a,b){return a+b;},0);
    colW=colW.map(function(w){return w*scale;});
    var headRow=rows.length&&rows[0].some(function(c){return c.head;})?rows[0]:null;
    async function drawRow(row,isHead){
      var ci=0,cellLines=[],rowH=0;
      row.forEach(function(cell){
        var w=0;for(var k=0;k<cell.colspan;k++)w+=colW[ci+k];
        var lines=wrapRuns(cell.runs,size,isHead||cell.head,w-2*pad);
        cellLines.push({cell:cell,lines:lines,x:M+colW.slice(0,ci).reduce(function(a,b){return a+b;},0),w:w});
        rowH=Math.max(rowH,lines.length*size*1.3+2*pad);
        ci+=cell.colspan;
      });
      if(ensure(rowH)&&headRow&&!isHead){await drawRow(headRow,true);}
      var top=y;y-=rowH;
      cellLines.forEach(function(cl){
        if(isHead||cl.cell.head)
          page.drawRectangle({x:cl.x,y:y,width:cl.w,height:rowH,color:rgbOf(theme.tableHead)});
        page.drawRectangle({x:cl.x,y:y,width:cl.w,height:rowH,borderColor:rgbOf(theme.muted,[0.6,0.6,0.6]),borderWidth:0.5});
        var cy=top-pad;
        cl.lines.forEach(function(line){
          cy-=size*1.3;var x=cl.x+pad;
          var lineW=line.reduce(function(a,t){return a+(t.w||0);},0);
          if(cl.cell.align==="center")x=cl.x+Math.max(pad,(cl.w-lineW)/2);
          else if(cl.cell.align==="right")x=cl.x+cl.w-pad-lineW;
          line.forEach(function(tok){if(!tok.text)return;
            page.drawText(tok.text,{x:x,y:cy,size:size,font:fontFor(tok.run,isHead||cl.cell.head),color:rgbOf(theme.text)});
            x+=tok.w;});
        });
      });
    }
    for(var ri=0;ri<rows.length;ri++)await drawRow(rows[ri],ri===0&&!!headRow);
    y-=8;
  }
  if(opts.title){
    var tLines=wrapRuns([{s:opts.title,b:true}],base+9,true,maxW);
    await drawLines(tLines,base+9,1.25,M,rgbOf(theme.head),true,opts.titleAlign);
    y-=6;
  }
  if(opts.toc&&tocEntries&&tocEntries.length){
    ensure(base*2);y-=base*1.6;
    page.drawText("Contents",{x:M,y:y,size:base+4,font:fonts.bold,color:rgbOf(theme.head)});y-=8;
    for(var ti=0;ti<tocEntries.length;ti++){
      var e=tocEntries[ti];ensure(base*1.5);y-=base*1.5;
      var label=CVX.toWinAnsi((e.num?e.num+"  ":"")+e.text).slice(0,110);
      page.drawText(label,{x:M+(e.level-1)*16,y:y,size:base,font:e.level===1?fonts.bold:fonts.reg,color:rgbOf(theme.text)});
    }
    y-=10;page.drawLine({start:{x:M,y:y},end:{x:PW-M,y:y},thickness:0.6,color:rgbOf(theme.muted)});y-=12;
  }
  var lead=theme.leading||1.45;
  var spec={h1:{s:theme.h1Size||base+9,lead:1.25,before:16,after:7,bold:true,color:theme.head},
            h2:{s:theme.h2Size||base+5,lead:1.25,before:13,after:5,bold:true,color:theme.head},
            h3:{s:base+2.5,lead:1.3,before:10,after:4,bold:true,color:theme.head},
            p:{s:base,lead:lead,before:0,after:theme.paraGap!=null?theme.paraGap:6,color:theme.text},
            quote:{s:base,lead:lead,before:2,after:6,indent:18,color:theme.muted},
            li:{s:base,lead:Math.max(1.15,lead-0.05),before:0,after:2,color:theme.text}};
  for(var bi=0;bi<blocks.length;bi++){
    var b=blocks[bi];
    if(b.t==="pb"){newPage();continue;}
    if(b.t==="hr"){ensure(16);y-=8;page.drawLine({start:{x:M,y:y},end:{x:PW-M,y:y},thickness:0.6,color:rgbOf(theme.muted)});y-=10;continue;}
    if(b.t==="table"){await drawTable(b);continue;}
    if(b.t==="code"){
      var codeLines=String(b.s||"").split("\n"),cs=Math.max(8,base-1.5);
      ensure(cs*1.35+10);y-=4;
      for(var ci2=0;ci2<codeLines.length;ci2++){
        var cl2=CVX.toWinAnsi(codeLines[ci2]);
        var maxc=Math.max(10,Math.floor((maxW-16)/fonts.mono.widthOfTextAtSize("M",cs)));
        var parts=[];while(cl2.length>maxc){parts.push(cl2.slice(0,maxc));cl2=cl2.slice(maxc);}parts.push(cl2);
        for(var pi2=0;pi2<parts.length;pi2++){
          if(ensure(cs*1.35))y-=2;
          page.drawRectangle({x:M,y:y-cs*1.35+2,width:maxW,height:cs*1.35,color:rgbOf(theme.codeBg)});
          y-=cs*1.35;
          if(parts[pi2])page.drawText(parts[pi2],{x:M+8,y:y+2,size:cs,font:fonts.mono,color:rgbOf(theme.text)});
        }
      }
      y-=8;continue;
    }
    var sp=spec[b.t]||spec.p;
    var indent=(sp.indent||0)+(b.t==="li"?18+(b.depth||0)*16:0);
    y-=sp.before;if(y<M+sp.s) {newPage();}
    if(b.t==="li"){
      var marker=CVX.toWinAnsi(b.marker||"\u2022");
      var lines2=wrapRuns(b.runs,sp.s,false,maxW-indent);
      var yBefore=y;
      await drawLines(lines2,sp.s,sp.lead,M+indent,rgbOf(sp.color),false);
      /* marker sits on the first line */
      page.drawText(marker,{x:M+indent-14,y:yBefore-sp.s*sp.lead,size:sp.s,font:fonts.reg,color:rgbOf(theme.accent)});
    }else{
      await drawLines(wrapRuns(b.runs,sp.s,sp.bold,maxW-indent),sp.s,sp.lead,M+indent,rgbOf(sp.color),sp.bold,b.align);
    }
    y-=sp.after;
  }
  if(opts.docTitle)doc.setTitle(CVX.toWinAnsi(opts.docTitle));
  doc.setProducer("Stackpile");
  var bytes=await doc.save();
  if(typeof verifyPdfBytes==="function")bytes=verifyPdfBytes(bytes);
  return {bytes:bytes,pages:pageNo,stats:stats,toc:tocEntries};
};

/* ============================================================ Office -> PDF */
async function zipOf(files,name){
  var zip=new JSZip(),used={};
  for(var i=0;i<files.length;i++){
    var nm=files[i].name;
    if(used[nm]){var k=2;while(used[nm.replace(/(\.[^.]+)$/," ("+k+")$1")])k++;nm=nm.replace(/(\.[^.]+)$/," ("+k+")$1");}
    used[nm]=1;zip.file(nm,await files[i].blob.arrayBuffer());
  }
  var b=await zip.generateAsync({type:"blob"});dlBlob(b,name);return b;
}
async function runDocxPdfBatch(){
  var files=currentFiles();
  if(!files.length){msg("Choose a .docx file first.",false);return;}
  busy(true);msg("Converting "+files.length+" Word file(s) on this device…",true);
  try{
    var outs=[],notes=[];
    for(var i=0;i<files.length;i++){
      var f=files[i];
      if(!/\.docx$/i.test(f.name))throw new Error("“"+f.name+"” is not a .docx file. Old .doc files must be saved as .docx first.");
      var buf=await f.arrayBuffer();
      var head=new Uint8Array(buf.slice(0,2));
      if(head[0]!==0x50||head[1]!==0x4B)throw new Error("“"+f.name+"” does not look like a real .docx (it is not a ZIP package). It may be renamed or damaged.");
      var r=await OFFICE.docxToHtml(buf);
      var out=await CVX.htmlToPdf(r.html,{theme:val("cvDocxTheme","clean"),paper:val("cvDocxPaper","a4"),
        pageNumbers:chk("cvDocxNums"),docTitle:baseName(f.name)});
      outs.push({name:baseName(f.name)+".pdf",blob:new Blob([out.bytes],{type:"application/pdf"}),pages:out.pages,stats:out.stats});
      if(r.messages&&r.messages.length)notes.push(f.name+": "+r.messages.length+" element(s) Mammoth could not map exactly.");
    }
    var totalPages=outs.reduce(function(a,o){return a+o.pages;},0);
    var imgs=outs.reduce(function(a,o){return a+o.stats.images;},0);
    var tables=outs.reduce(function(a,o){return a+o.stats.tables;},0);
    if(outs.length===1)dlBlob(outs[0].blob,outs[0].name);
    else await zipOf(outs,"word-to-pdf.zip");
    resultCard({title:"Converted — "+(outs.length===1?outs[0].name:outs.length+" PDFs in word-to-pdf.zip")+" ready",
      lines:[totalPages+" page(s) from "+files.length+" file(s) · "+tables+" table(s) kept as tables · "+imgs+" image(s) embedded. Headings, lists, bold/italic, links and tables come through the same engine as Doc Studio.",
             "Honest fidelity limit: this is a clean re-layout, not Word itself — exact fonts, floating text boxes, columns and page-for-page breaks can differ. Characters outside Latin-1 become “?”."].concat(notes.map(esc)),
      next:[["pdf-merge","Merge these PDFs"],["pdf-compress","Compress the PDF"]],
      carryBlob:outs[0].blob,carryName:outs[0].name});
    msg("Done — tap the Download button below.",true);
  }catch(e){msg(e.message||String(e),false);}
  busy(false);
}

/* ---- Excel: styles.xml + sheet XML parsed directly for real formatting ---- */
CVX.parseXlsxStyles=function(stylesXml){
  var d=new DOMParser().parseFromString(stylesXml,"application/xml");
  function kids(n,name){return n?Array.prototype.slice.call(n.getElementsByTagName(name)):[];}
  var numFmts={};kids(d,"numFmt").forEach(function(n){numFmts[n.getAttribute("numFmtId")]=n.getAttribute("formatCode");});
  var fonts=kids(d.getElementsByTagName("fonts")[0],"font").map(function(f){
    var color=f.getElementsByTagName("color")[0],sz=f.getElementsByTagName("sz")[0],name=f.getElementsByTagName("name")[0];
    return {bold:!!f.getElementsByTagName("b").length,italic:!!f.getElementsByTagName("i").length,
      size:sz?parseFloat(sz.getAttribute("val")):11,name:name?name.getAttribute("val"):"",
      color:color&&color.getAttribute("rgb")?"#"+color.getAttribute("rgb").slice(-6):""};
  });
  var fills=kids(d.getElementsByTagName("fills")[0],"fill").map(function(f){
    var fg=f.getElementsByTagName("fgColor")[0],pat=f.getElementsByTagName("patternFill")[0];
    var type=pat?pat.getAttribute("patternType"):"";
    return type&&type!=="none"&&fg&&fg.getAttribute("rgb")?"#"+fg.getAttribute("rgb").slice(-6):"";
  });
  var borders=kids(d.getElementsByTagName("borders")[0],"border").map(function(b){
    function side(n){var e=b.getElementsByTagName(n)[0];return !!(e&&e.getAttribute("style"));}
    return {l:side("left"),r:side("right"),t:side("top"),b:side("bottom")};
  });
  var xfs=kids(d.getElementsByTagName("cellXfs")[0],"xf").map(function(xf){
    var al=xf.getElementsByTagName("alignment")[0];
    return {font:fonts[+xf.getAttribute("fontId")]||{},fill:fills[+xf.getAttribute("fillId")]||"",
      border:borders[+xf.getAttribute("borderId")]||{},numFmtId:xf.getAttribute("numFmtId"),
      align:al?al.getAttribute("horizontal")||"":"",wrap:!!(al&&al.getAttribute("wrapText")==="1")};
  });
  var dxfs=kids(d.getElementsByTagName("dxfs")[0],"dxf").map(function(dxf){
    var f=dxf.getElementsByTagName("font")[0],fill=dxf.getElementsByTagName("fill")[0];
    var fc=f&&f.getElementsByTagName("color")[0];
    var bg=fill&&(fill.getElementsByTagName("bgColor")[0]||fill.getElementsByTagName("fgColor")[0]);
    return {bold:!!(f&&f.getElementsByTagName("b").length),
      color:fc&&fc.getAttribute("rgb")?"#"+fc.getAttribute("rgb").slice(-6):"",
      fill:bg&&bg.getAttribute("rgb")?"#"+bg.getAttribute("rgb").slice(-6):""};
  });
  return {numFmts:numFmts,fonts:fonts,fills:fills,xfs:xfs,dxfs:dxfs};
};
CVX.cfApplies=function(rule,value){
  if(typeof value!=="number")return false;
  var f=(rule.formulas||[]).map(function(x){return parseFloat(x);});
  switch(rule.operator){
    case "greaterThan":return value>f[0];
    case "greaterThanOrEqual":return value>=f[0];
    case "lessThan":return value<f[0];
    case "lessThanOrEqual":return value<=f[0];
    case "equal":return value===f[0];
    case "notEqual":return value!==f[0];
    case "between":return value>=f[0]&&value<=f[1];
    case "notBetween":return value<f[0]||value>f[1];
    default:return false;
  }
};
function colIndex(ref){var m=/^([A-Z]+)(\d+)$/.exec(ref);if(!m)return null;
  var c=0;for(var i=0;i<m[1].length;i++)c=c*26+(m[1].charCodeAt(i)-64);
  return {c:c-1,r:+m[2]-1};}
CVX.parseRange=function(ref){
  var parts=String(ref||"").replace(/\$/g,"").split(":");
  var a=colIndex(parts[0]),b=parts[1]?colIndex(parts[1]):a;
  if(!a||!b)return null;
  return {r1:Math.min(a.r,b.r),c1:Math.min(a.c,b.c),r2:Math.max(a.r,b.r),c2:Math.max(a.c,b.c)};
};
async function readXlsxFull(buf){
  await OFFICE.load("xlsx");
  var zip=await JSZip.loadAsync(buf);
  var wbFile=zip.file("xl/workbook.xml");
  if(!wbFile)throw new Error("This does not look like an .xlsx file (xl/workbook.xml is missing). Old .xls files must be saved as .xlsx first.");
  var wbXml=await wbFile.async("string");
  var relsXml=await zip.file("xl/_rels/workbook.xml.rels").async("string");
  var rels={};Array.prototype.forEach.call(new DOMParser().parseFromString(relsXml,"application/xml").getElementsByTagName("Relationship"),
    function(r){rels[r.getAttribute("Id")]=r.getAttribute("Target");});
  var wbDoc=new DOMParser().parseFromString(wbXml,"application/xml");
  var printAreas={};
  Array.prototype.forEach.call(wbDoc.getElementsByTagName("definedName"),function(dn){
    if(dn.getAttribute("name")==="_xlnm.Print_Area")
      printAreas[dn.getAttribute("localSheetId")]=dn.textContent;
  });
  var styles=CVX.parseXlsxStyles(zip.file("xl/styles.xml")?await zip.file("xl/styles.xml").async("string"):"<styleSheet/>");
  var shared=[];
  if(zip.file("xl/sharedStrings.xml")){
    var ss=new DOMParser().parseFromString(await zip.file("xl/sharedStrings.xml").async("string"),"application/xml");
    Array.prototype.forEach.call(ss.getElementsByTagName("si"),function(si){
      shared.push(Array.prototype.map.call(si.getElementsByTagName("t"),function(t){return t.textContent;}).join(""));
    });
  }
  var sheets=[];
  var sheetEls=Array.prototype.slice.call(wbDoc.getElementsByTagName("sheet"));
  for(var si=0;si<sheetEls.length;si++){
    var elx=sheetEls[si],name=elx.getAttribute("name"),rid=elx.getAttribute("r:id");
    var target=rels[rid]||("worksheets/sheet"+(si+1)+".xml");
    var path=target.charAt(0)==="/"?target.slice(1):"xl/"+target.replace(/^\.\//,"");
    var f=zip.file(path);if(!f)continue;
    var doc=new DOMParser().parseFromString(await f.async("string"),"application/xml");
    var merges=[];
    Array.prototype.forEach.call(doc.getElementsByTagName("mergeCell"),function(mc){
      var r=CVX.parseRange(mc.getAttribute("ref"));if(r)merges.push(r);});
    var colWidths={};
    Array.prototype.forEach.call(doc.getElementsByTagName("col"),function(c){
      var min=+c.getAttribute("min")-1,max=+c.getAttribute("max")-1,w=parseFloat(c.getAttribute("width"));
      if(w)for(var k=min;k<=max;k++)colWidths[k]=w;
    });
    var pageSetup=doc.getElementsByTagName("pageSetup")[0];
    var fitToPage=doc.getElementsByTagName("sheetPr")[0]&&doc.getElementsByTagName("pageSetUpPr")[0]&&
      doc.getElementsByTagName("pageSetUpPr")[0].getAttribute("fitToPage")==="1";
    var cfRules=[];
    Array.prototype.forEach.call(doc.getElementsByTagName("conditionalFormatting"),function(cf){
      var ranges=(cf.getAttribute("sqref")||"").split(/\s+/).map(CVX.parseRange).filter(Boolean);
      Array.prototype.forEach.call(cf.getElementsByTagName("cfRule"),function(rule){
        if(rule.getAttribute("type")!=="cellIs")return;
        cfRules.push({ranges:ranges,operator:rule.getAttribute("operator"),
          dxf:styles.dxfs[+rule.getAttribute("dxfId")]||{},
          formulas:Array.prototype.map.call(rule.getElementsByTagName("formula"),function(x){return x.textContent;})});
      });
    });
    var cells={},maxR=0,maxC=0;
    Array.prototype.forEach.call(doc.getElementsByTagName("c"),function(c){
      var pos=colIndex(c.getAttribute("r")||"");if(!pos)return;
      var t=c.getAttribute("t"),vEl=c.getElementsByTagName("v")[0],isEl=c.getElementsByTagName("is")[0];
      var raw=vEl?vEl.textContent:"",value="",num=null;
      if(t==="s")value=shared[+raw]||"";
      else if(t==="inlineStr"&&isEl)value=Array.prototype.map.call(isEl.getElementsByTagName("t"),function(x){return x.textContent;}).join("");
      else if(t==="b")value=raw==="1"?"TRUE":"FALSE";
      else if(t==="e")value=raw;
      else if(raw!==""){num=parseFloat(raw);value=isNaN(num)?raw:num;}
      var xf=styles.xfs[+(c.getAttribute("s")||0)]||{};
      var fmtCode=styles.numFmts[xf.numFmtId]||"";
      var display=value;
      if(typeof value==="number"&&fmtCode&&OFFICE.formatValue){
        var fv=OFFICE.formatValue(value,fmtCode);if(fv&&fv.t)display=fv.t;
      }else if(typeof value==="number"&&xf.numFmtId&&+xf.numFmtId>=14&&+xf.numFmtId<=22&&OFFICE.formatValue){
        var fv2=OFFICE.formatValue(value,"yyyy-mm-dd");if(fv2&&fv2.t)display=fv2.t;
      }
      cells[pos.r+","+pos.c]={r:pos.r,c:pos.c,value:value,display:String(display==null?"":display),xf:xf};
      if(pos.r>maxR)maxR=pos.r;if(pos.c>maxC)maxC=pos.c;
    });
    /* conditional formatting (cellIs rules) */
    var cfApplied=0;
    cfRules.forEach(function(rule){
      Object.keys(cells).forEach(function(k){var cell=cells[k];
        var inside=rule.ranges.some(function(r){return cell.r>=r.r1&&cell.r<=r.r2&&cell.c>=r.c1&&cell.c<=r.c2;});
        if(inside&&CVX.cfApplies(rule,cell.value)){
          cell.cf=rule.dxf;cfApplied++;
        }});
    });
    var pa=printAreas[String(si)]?CVX.parseRange(String(printAreas[String(si)]).split("!").pop().replace(/'/g,"")):null;
    sheets.push({name:name,cells:cells,maxR:maxR,maxC:maxC,merges:merges,colWidths:colWidths,
      printArea:pa,orientation:pageSetup?pageSetup.getAttribute("orientation"):"",
      fitToWidth:pageSetup?+pageSetup.getAttribute("fitToWidth")||0:0,fitToPage:!!fitToPage,cfApplied:cfApplied});
  }
  if(!sheets.length)throw new Error("No worksheets were found in this file.");
  return sheets;
}
CVX.sheetToPdf=async function(sheet,opts){
  opts=opts||{};
  var range=opts.usePrintArea&&sheet.printArea?sheet.printArea:{r1:0,c1:0,r2:sheet.maxR,c2:sheet.maxC};
  var cols=range.c2-range.c1+1,rows=range.r2-range.r1+1;
  var landscape=opts.orientation==="landscape"||(opts.orientation==="auto"&&(cols>6||sheet.orientation==="landscape"));
  var paper=CVX.PAPERS[opts.paper]||CVX.PAPERS.a4;
  var PW=landscape?paper[1]:paper[0],PH=landscape?paper[0]:paper[1],M=36;
  var doc=opts.doc||await PDFLib.PDFDocument.create(),F=PDFLib.StandardFonts;
  var fonts={reg:await doc.embedFont(F.Helvetica),bold:await doc.embedFont(F.HelveticaBold),
             ital:await doc.embedFont(F.HelveticaOblique),boldItal:await doc.embedFont(F.HelveticaBoldOblique)};
  /* column widths in points from Excel character widths */
  var colW=[];for(var c=range.c1;c<=range.c2;c++){
    var wch=sheet.colWidths[c];
    if(!wch){var longest=6;for(var r=range.r1;r<=Math.min(range.r2,range.r1+200);r++){
      var cell=sheet.cells[r+","+c];if(cell)longest=Math.max(longest,Math.min(38,cell.display.length+2));}
      wch=longest;}
    colW.push(Math.max(30,wch*7));
  }
  var avail=PW-2*M,total=colW.reduce(function(a,b){return a+b;},0);
  var fit=opts.fit||"width";
  var scale=1;
  if(fit==="width"||fit==="page")scale=Math.min(1,avail/total);
  if(fit==="natural"&&total>avail)scale=avail/total;
  colW=colW.map(function(w){return w*scale;});
  var fontScale=Math.max(0.55,Math.min(1,scale));
  var mergeMap={},mergedAway={};
  sheet.merges.forEach(function(m){
    if(m.r2<range.r1||m.r1>range.r2||m.c2<range.c1||m.c1>range.c2)return;
    mergeMap[m.r1+","+m.c1]=m;
    for(var r=m.r1;r<=m.r2;r++)for(var c2=m.c1;c2<=m.c2;c2++)
      if(!(r===m.r1&&c2===m.c1))mergedAway[r+","+c2]=1;
  });
  function rowHeight(r){
    var h=15*fontScale+4;
    for(var c=range.c1;c<=range.c2;c++){var cell=sheet.cells[r+","+c];
      if(cell&&cell.xf&&cell.xf.font&&cell.xf.font.size)h=Math.max(h,cell.xf.font.size*fontScale*1.35+4);}
    return h;
  }
  var page=null,y=0,pages=0;
  function newPage(){
    page=doc.addPage([PW,PH]);pages++;y=PH-M;
    if(opts.sheetTitle){page.drawText(CVX.toWinAnsi(sheet.name),{x:M,y:y,size:12,font:fonts.bold,color:rgbOf("#26190e")});y-=20;}
    if(opts.pageNumbers){var pn=String(doc.getPageCount());
      page.drawText(pn,{x:PW/2-4,y:M-18,size:9,font:fonts.reg,color:rgbOf("#6b5b48")});}
  }
  newPage();
  var rowsPerPageFit=fit==="page"?Math.max(1,Math.floor((PH-2*M-24)/Math.max(10,rowHeight(range.r1)))):0;
  for(var r=range.r1;r<=range.r2;r++){
    var rh=rowHeight(r);
    if(fit==="page"&&rows>rowsPerPageFit)rh=Math.max(8,(PH-2*M-24)/rows);
    if(y-rh<M)newPage();
    var x=M;
    for(var c=range.c1;c<=range.c2;c++){
      var w=colW[c-range.c1];
      if(mergedAway[r+","+c]){x+=w;continue;}
      var m=mergeMap[r+","+c],spanW=w,spanH=rh;
      if(m){spanW=0;for(var k=Math.max(m.c1,range.c1);k<=Math.min(m.c2,range.c2);k++)spanW+=colW[k-range.c1];
        spanH=0;for(var k2=r;k2<=Math.min(m.r2,range.r2);k2++)spanH+=rowHeight(k2);}
      var cell=sheet.cells[r+","+c];
      var fill=(cell&&cell.cf&&cell.cf.fill)||(cell&&cell.xf&&cell.xf.fill)||"";
      if(fill)page.drawRectangle({x:x,y:y-spanH,width:spanW,height:spanH,color:rgbOf(fill)});
      page.drawRectangle({x:x,y:y-spanH,width:spanW,height:spanH,borderColor:rgbOf("#c9bda6"),borderWidth:0.4});
      if(cell&&cell.display){
        var xf=cell.xf||{},fo=xf.font||{};
        var bold=fo.bold||(cell.cf&&cell.cf.bold),ital=fo.italic;
        var fnt=bold&&ital?fonts.boldItal:bold?fonts.bold:ital?fonts.ital:fonts.reg;
        var size=Math.max(6,(fo.size||11)*fontScale);
        var color=(cell.cf&&cell.cf.color)||fo.color||"#1f2937";
        var text=CVX.toWinAnsi(cell.display);
        var maxTextW=spanW-6;
        while(text.length>1&&fnt.widthOfTextAtSize(text,size)>maxTextW)text=text.slice(0,-1);
        if(text!==CVX.toWinAnsi(cell.display)&&text.length>1)text=text.slice(0,-1)+"~";
        var tw=fnt.widthOfTextAtSize(text,size);
        var align=xf.align||(typeof cell.value==="number"?"right":"left");
        var tx=align==="center"?x+(spanW-tw)/2:align==="right"?x+spanW-tw-3:x+3;
        page.drawText(text,{x:tx,y:y-spanH+(spanH-size)/2+1,size:size,font:fnt,color:rgbOf(color)});
      }
      x+=w;
    }
    y-=rh;
  }
  return {doc:doc,pages:pages,landscape:landscape};
};
async function runXlsxPdfBatch(){
  var files=currentFiles();
  if(!files.length){msg("Choose an .xlsx file first.",false);return;}
  busy(true);msg("Converting on this device…",true);
  try{
    var outs=[],totalSheets=0,cfTotal=0;
    for(var i=0;i<files.length;i++){
      var f=files[i];
      if(!/\.(xlsx|xlsm)$/i.test(f.name))throw new Error("“"+f.name+"” is not an .xlsx file. Old .xls files must be saved as .xlsx first.");
      var sheets=await readXlsxFull(await f.arrayBuffer());
      var picked=pickedSheets(f,sheets);
      if(!picked.length)throw new Error("No sheets are ticked for “"+f.name+"”. Tick at least one sheet in the list above.");
      var doc=await PDFLib.PDFDocument.create();
      for(var s=0;s<picked.length;s++){
        var sh=sheets[picked[s]];cfTotal+=sh.cfApplied||0;
        await CVX.sheetToPdf(sh,{doc:doc,paper:val("cvXlsxPaper","a4"),orientation:val("cvXlsxOrient","auto"),
          fit:val("cvXlsxFit","width"),usePrintArea:chk("cvXlsxPrintArea"),sheetTitle:picked.length>1,pageNumbers:chk("cvXlsxNums")});
      }
      totalSheets+=picked.length;
      var bytes=await doc.save();if(typeof verifyPdfBytes==="function")bytes=verifyPdfBytes(bytes);
      outs.push({name:baseName(f.name)+".pdf",blob:new Blob([bytes],{type:"application/pdf"}),pages:doc.getPageCount()});
    }
    if(outs.length===1)dlBlob(outs[0].blob,outs[0].name);
    else await zipOf(outs,"excel-to-pdf.zip");
    resultCard({title:"Converted — "+(outs.length===1?outs[0].name:outs.length+" PDFs in excel-to-pdf.zip")+" ready",
      lines:[totalSheets+" sheet(s) · "+outs.reduce(function(a,o){return a+o.pages;},0)+" page(s). Formatted values, bold/colour fills, merged cells, column widths and print areas are honoured"+(cfTotal?" · "+cfTotal+" conditional-formatting highlight(s) applied (cell-value rules)":"")+".",
             "Honest limits: charts, images, pivot tables and exact Excel fonts do not carry over; formulas show their last calculated values."],
      next:[["pdf-merge","Merge these PDFs"],["xlsx-csv","Sheet to CSV instead"]],
      carryBlob:outs[0].blob,carryName:outs[0].name});
    msg("Done — tap the Download button below.",true);
  }catch(e){msg(e.message||String(e),false);}
  busy(false);
}
var sheetPickCache={};
function pickedSheets(file,sheets){
  var boxes=document.querySelectorAll("[data-cv-sheet]");
  if(boxes.length&&sheetPickCache[file.name+"|"+file.size]){
    var out=[];boxes.forEach(function(b){if(b.checked)out.push(+b.getAttribute("data-cv-sheet"));});
    return out;
  }
  return sheets.map(function(_,i){return i;});
}
async function previewXlsxSheets(){
  var box=el("cvXlsxSheets");if(!box)return;
  var files=currentFiles();if(!files.length)return;
  var f=files[0];
  box.innerHTML="<p class=\"mono\" style=\"font-size:.85rem\">Reading sheet names…</p>";
  try{
    var sheets=await readXlsxFull(await f.arrayBuffer());
    sheetPickCache[f.name+"|"+f.size]=sheets.map(function(s){return s.name;});
    box.innerHTML="<label class=\"f\">Sheets to include ("+esc(f.name)+")</label>"+
      sheets.map(function(s,i){
        return "<label style=\"display:block;padding:3px 0\"><input type=\"checkbox\" data-cv-sheet=\""+i+"\" checked> "+
          esc(s.name)+" <span class=\"mono\" style=\"font-size:.8rem\">("+(s.maxR+1)+" rows × "+(s.maxC+1)+" cols"+
          (s.printArea?", print area set":"")+(s.merges.length?", "+s.merges.length+" merged":"")+")</span></label>";
      }).join("")+(files.length>1?"<p class=\"mono\" style=\"font-size:.8rem\">Sheet picks apply to the first file; other files include all their sheets.</p>":"");
  }catch(e){box.innerHTML="<p class=\"msg err\">"+esc(e.message||String(e))+"</p>";}
}

/* ---- PowerPoint -> PDF: positioned slide render, handouts, notes ---- */
CVX.slideToPage=async function(doc,slide,box,fonts){
  /* box: {x,y,w,h} in PDF points, y = top. Slide model is 13.333x7.5 in. */
  var sx=box.w/13.333,sy=box.h/7.5;
  function X(v){return box.x+v*sx;} function Y(v){return box.y-v*sy;}
  page_bg(doc,slide,box);
  function page_bg(d,s,b){
    var pg=d.getPages()[d.getPageCount()-1];
    pg.drawRectangle({x:b.x,y:b.y-b.h,width:b.w,height:b.h,color:rgbOf(s.bg||"#ffffff")});
    pg.drawRectangle({x:b.x,y:b.y-b.h,width:b.w,height:b.h,borderColor:rgbOf("#c9bda6"),borderWidth:0.6});
  }
  var page=doc.getPages()[doc.getPageCount()-1];
  for(var i=0;i<(slide.items||[]).length;i++){
    var it=slide.items[i];
    if(it.t==="shape"){
      var opts={x:X(it.x),y:Y(it.y+it.h),width:it.w*sx,height:it.h*sy,color:rgbOf(it.fill||"#6d28d9")};
      if(it.shape==="ellipse")page.drawEllipse(Object.assign({x:X(it.x+it.w/2),y:Y(it.y+it.h/2),xScale:it.w*sx/2,yScale:it.h*sy/2},opts));
      else page.drawRectangle(opts);
    }else if(it.t==="img"&&it.src){
      var img=await embedDataImage(doc,it.src);
      if(img)page.drawImage(img,{x:X(it.x),y:Y(it.y+it.h),width:it.w*sx,height:it.h*sy});
    }else if(it.t==="text"&&it.text){
      var size=Math.max(5,(it.size||18)*sy*1.0);
      var fnt=it.bold&&it.italic?fonts.boldItal:it.bold?fonts.bold:it.italic?fonts.ital:fonts.reg;
      var lines=String(it.text).split("\n"),ly=Y(it.y)-size;
      for(var li=0;li<lines.length;li++){
        var text=CVX.toWinAnsi((it.bullets&&lines[li].trim()?"\u2022 ":"")+lines[li]);
        var maxW=it.w*sx;
        while(text.length>1&&fnt.widthOfTextAtSize(text,size)>maxW)text=text.slice(0,-1);
        var tw=fnt.widthOfTextAtSize(text,size);
        var tx=it.align==="center"?X(it.x)+(maxW-tw)/2:it.align==="right"?X(it.x)+maxW-tw:X(it.x);
        if(ly>box.y-box.h+2)page.drawText(text,{x:tx,y:ly,size:size,font:fnt,color:rgbOf(it.color||"#1f2937")});
        ly-=size*1.25;
      }
    }
  }
};
async function pptxFonts(doc){var F=PDFLib.StandardFonts;
  return {reg:await doc.embedFont(F.Helvetica),bold:await doc.embedFont(F.HelveticaBold),
          ital:await doc.embedFont(F.HelveticaOblique),boldItal:await doc.embedFont(F.HelveticaBoldOblique)};}
CVX.pptxToPdf=async function(model,layout){
  var doc=await PDFLib.PDFDocument.create(),fonts=await pptxFonts(doc);
  var slides=model.slides;
  if(layout==="slides"){
    for(var i=0;i<slides.length;i++){
      doc.addPage([960,540]);
      await CVX.slideToPage(doc,slides[i],{x:0,y:540,w:960,h:540},fonts);
    }
  }else if(layout==="notes"){
    var PW=595.28,PH=841.89,M=48;
    for(var n=0;n<slides.length;n++){
      doc.addPage([PW,PH]);
      var sw=PW-2*M,sh=sw*7.5/13.333;
      await CVX.slideToPage(doc,slides[n],{x:M,y:PH-M,w:sw,h:sh},fonts);
      var page=doc.getPages()[doc.getPageCount()-1];
      var y=PH-M-sh-28;
      page.drawText("Slide "+(n+1)+" — speaker notes",{x:M,y:y,size:12,font:fonts.bold,color:rgbOf("#26190e")});y-=8;
      var notes=(slides[n].notes||"").trim()||"(no speaker notes on this slide)";
      var words=CVX.toWinAnsi(notes).split(/\s+/),line="",lines=[];
      words.forEach(function(w){if((line+" "+w).length>92){lines.push(line);line=w;}else line=line?line+" "+w:w;});
      if(line)lines.push(line);
      lines.forEach(function(l){y-=16;if(y>M)page.drawText(l,{x:M,y:y,size:11,font:fonts.reg,color:rgbOf("#1f2937")});});
    }
  }else{
    var per={handout2:2,handout3:3,handout4:4,handout6:6}[layout]||3;
    var PW2=595.28,PH2=841.89,M2=42,cols=per===4||per===6?2:1,rows=Math.ceil(per/cols);
    var cellW=(PW2-2*M2-(cols-1)*18)/cols,cellH=(PH2-2*M2-(rows-1)*18)/rows;
    for(var s=0;s<slides.length;s+=per){
      doc.addPage([PW2,PH2]);
      var page2=doc.getPages()[doc.getPageCount()-1];
      for(var k=0;k<per&&s+k<slides.length;k++){
        var col=k%cols,row=Math.floor(k/cols);
        var bx=M2+col*(cellW+18),by=PH2-M2-row*(cellH+18);
        var sw2=cellW,sh2=Math.min(cellH-14,sw2*7.5/13.333);
        if(per===3){sw2=cellW*0.72;sh2=sw2*7.5/13.333;}
        await CVX.slideToPage(doc,slides[s+k],{x:bx,y:by,w:sw2,h:sh2},fonts);
        page2.drawText(String(s+k+1),{x:bx,y:by-sh2-12,size:9,font:fonts.reg,color:rgbOf("#6b5b48")});
        if(per===3){
          for(var ln=0;ln<5;ln++){
            var ly2=by-14-ln*((sh2-20)/4);
            page2.drawLine({start:{x:bx+sw2+16,y:ly2},end:{x:bx+cellW,y:ly2},thickness:0.5,color:rgbOf("#c9bda6")});
          }
        }
      }
    }
  }
  var bytes=await doc.save();if(typeof verifyPdfBytes==="function")bytes=verifyPdfBytes(bytes);
  return {bytes:bytes,pages:doc.getPageCount()};
};
async function runPptxPdfBatch(){
  var files=currentFiles();
  if(!files.length){msg("Choose a .pptx file first.",false);return;}
  busy(true);msg("Converting on this device…",true);
  try{
    var layout=val("cvPptxLayout","slides"),outs=[],slideTotal=0,warnTotal=[];
    for(var i=0;i<files.length;i++){
      var f=files[i];
      if(!/\.pptx$/i.test(f.name))throw new Error("“"+f.name+"” is not a .pptx file. Old .ppt files must be saved as .pptx first.");
      var model=await OFFICE.readPptx(await f.arrayBuffer());
      slideTotal+=model.slides.length;
      (model.warnings||[]).forEach(function(w){warnTotal.push(f.name+": "+w);});
      var out=await CVX.pptxToPdf(model,layout);
      outs.push({name:baseName(f.name)+".pdf",blob:new Blob([out.bytes],{type:"application/pdf"}),pages:out.pages});
    }
    if(outs.length===1)dlBlob(outs[0].blob,outs[0].name);
    else await zipOf(outs,"powerpoint-to-pdf.zip");
    var layoutName={slides:"one slide per page",handout2:"2-up handouts",handout3:"3-up handouts with ruled lines",handout4:"4-up handouts",handout6:"6-up handouts",notes:"notes pages"}[layout];
    resultCard({title:"Converted — "+(outs.length===1?outs[0].name:outs.length+" PDFs in powerpoint-to-pdf.zip")+" ready",
      lines:[slideTotal+" slide(s) as "+layoutName+" · "+outs.reduce(function(a,o){return a+o.pages;},0)+" page(s). Positioned text, pictures, shapes and slide backgrounds come through the Slide Studio engine.",
             "Honest limits: animations, transitions, charts and SmartArt do not carry over, and text can reflow slightly because exact PowerPoint fonts are substituted."].concat(warnTotal.slice(0,4).map(esc)),
      next:[["pdf-merge","Merge these PDFs"],["slide-studio","Open in Slide Studio"]],
      carryBlob:outs[0].blob,carryName:outs[0].name});
    msg("Done — tap the Download button below.",true);
  }catch(e){msg(e.message||String(e),false);}
  busy(false);
}

/* ============================================================ PDF reading */
async function openPdf(file){
  if(typeof pdfjsLib==="undefined")throw new Error("PDF.js didn't load — check your connection and reload.");
  if(typeof ensurePdfJsWorker==="function")ensurePdfJsWorker();
  var bytes=typeof pdfReadBytes==="function"?await pdfReadBytes(file):new Uint8Array(await file.arrayBuffer());
  try{return await pdfjsLib.getDocument({data:bytes.slice()}).promise;}
  catch(e){
    if(e&&e.name==="PasswordException")throw new Error("This PDF is password protected. Use Unlock PDF first, then convert the unlocked copy.");
    throw new Error("This PDF could not be read. Try Repair PDF first.");
  }
}
function pageRange(total){
  var raw=(val("cvPageRange","")||"").trim();
  if(!raw)return Array.from({length:total},function(_,i){return i+1;});
  var out=[];
  raw.split(",").forEach(function(part){
    var m=/^(\d+)\s*-\s*(\d+)$/.exec(part.trim());
    if(m){for(var i=+m[1];i<=Math.min(+m[2],total);i++)if(i>=1)out.push(i);}
    else if(/^\d+$/.test(part.trim())){var n=+part.trim();if(n>=1&&n<=total)out.push(n);}
  });
  out=Array.from(new Set(out)).sort(function(a,b){return a-b;});
  if(!out.length)throw new Error("That page range does not match this PDF ("+total+" page(s)). Use something like 1-3, 5.");
  return out;
}
/* Text items -> visual rows with positioned cells. */
CVX.pageRows=function(items,pageH){
  var rows=[];
  (items||[]).forEach(function(it){
    if(!it||typeof it.str!=="string"||!it.str.trim())return;
    var y=it.transform[5],x=it.transform[4],size=Math.abs(it.transform[3])||it.height||10;
    var row=null;
    for(var i=0;i<rows.length;i++)if(Math.abs(rows[i].y-y)<=Math.max(2,size*0.35)){row=rows[i];break;}
    if(!row){row={y:y,cells:[]};rows.push(row);}
    row.cells.push({x:x,w:it.width||it.str.length*size*0.5,s:it.str,size:size,
      top:pageH? pageH-(y+size):0});
  });
  rows.sort(function(a,b){return b.y-a.y;});
  rows.forEach(function(r){
    r.cells.sort(function(a,b){return a.x-b.x;});
    var out="",end=null;
    r.cells.forEach(function(c){
      if(end!==null){var gap=c.x-end;out+=gap>14?"   ":gap>1.5?" ":"";}
      out+=c.s;end=c.x+c.w;
    });
    r.text=out.replace(/\s+$/,"");
    r.size=Math.max.apply(null,r.cells.map(function(c){return c.size;}).concat([10]));
  });
  return rows;
};
async function pdfPages(file,wantRender){
  var pdf=await openPdf(file),pages=pageRange(pdf.numPages),out=[];
  for(var i=0;i<pages.length;i++){
    var page=await pdf.getPage(pages[i]);
    var vp=page.getViewport({scale:1});
    var tc=await page.getTextContent();
    var rows=CVX.pageRows(tc.items,vp.height);
    var entry={n:pages[i],w:vp.width,h:vp.height,rows:rows,items:tc.items,
      text:rows.map(function(r){return r.text;}).join("\n"),
      chars:rows.map(function(r){return r.text;}).join("").replace(/\s/g,"").length};
    if(wantRender){
      var scale=wantRender;
      var vp2=page.getViewport({scale:scale});
      var cv=document.createElement("canvas");cv.width=Math.floor(vp2.width);cv.height=Math.floor(vp2.height);
      var g=cv.getContext("2d");g.fillStyle="#ffffff";g.fillRect(0,0,cv.width,cv.height);
      await page.render({canvasContext:g,viewport:vp2}).promise;
      entry.canvas=cv;
      entry.jpeg=await new Promise(function(res){cv.toBlob(res,"image/jpeg",0.88);});
    }
    out.push(entry);
  }
  return {pdf:pdf,pages:out,total:pdf.numPages};
}
function scannedCard(file,total,what){
  resultCard({warn:true,title:"This looks like a scanned PDF — no text layer found",
    lines:["Checked "+esc(file.name)+" ("+total+" page(s)): there is almost no selectable text, so "+what+" would come out empty. Nothing was converted.",
           "Run OCR first to give it a text layer, then come back — or use the Visual engine, which works from page pictures."],
    next:[["ocr","Run OCR on this PDF",file,file.name],["pdf-jpg","Page images instead",file,file.name]],
    againLabel:"Choose another file",keep:true});
  msg("No text layer found — see the card above for the OCR handoff.",false);
}

/* ============================================================ PDF -> PPTX */
CVX.paginateBullets=function(lines,perSlide){
  perSlide=perSlide||9;
  var out=[];
  for(var i=0;i<lines.length;i+=perSlide)out.push(lines.slice(i,i+perSlide));
  return out.length?out:[[]];
};
async function runPdfPptx(files){
  var file=files[0];
  var engine=val("cvPptxEngine","hybrid");
  var sizeKey=val("cvPptxSize","wide");
  var sizes={wide:{w:13.333,h:7.5,name:"16:9 widescreen"},standard:{w:10,h:7.5,name:"4:3 standard"},a4:{w:11.69,h:8.27,name:"A4 landscape"}};
  var S=sizes[sizeKey]||sizes.wide;
  var data=await pdfPages(file,engine==="editable"?0:1.6);
  var totalChars=data.pages.reduce(function(a,p){return a+p.chars;},0);
  if(engine==="editable"&&totalChars<10){scannedCard(file,data.total,"editable text slides");return;}
  await OFFICE.load("pptx");
  var p=new PptxGenJS();
  p.defineLayout({name:"CVX",width:S.w,height:S.h});p.layout="CVX";
  p.title=baseName(file.name);p.author="Stackpile";
  var slideCount=0,emptyPages=[];
  for(var i=0;i<data.pages.length;i++){
    var pg=data.pages[i];
    if(pg.chars<10)emptyPages.push(pg.n);
    var lines=pg.rows.map(function(r){return r.text.trim();}).filter(Boolean);
    var notes=pg.text.trim()||"(no text layer on this page)";
    if(engine==="visual"||engine==="hybrid"){
      var sl=p.addSlide();slideCount++;
      var imgData="data:image/jpeg;base64,"+await blobToBase64(pg.jpeg);
      var scale=Math.min(S.w/pg.w,S.h/pg.h);
      var iw=pg.w*scale,ih=pg.h*scale,ix=(S.w-iw)/2,iy=(S.h-ih)/2;
      sl.addImage({data:imgData.replace(/^data:/,""),x:ix,y:iy,w:iw,h:ih});
      if(engine==="hybrid"){
        /* Editable, searchable text laid over the page picture. The text
           is transparent so the page looks exact; select it in PowerPoint
           to edit or copy. Speaker notes carry the full text too. */
        pg.rows.forEach(function(r){
          r.cells.forEach(function(c){
            var fs=Math.max(6,Math.min(40,c.size*scale));
            sl.addText(c.s,{x:ix+c.x*scale,y:iy+(pg.h-(r.y+c.size))*scale,
              w:Math.max(0.3,c.w*scale*1.15),h:Math.max(0.18,fs/60),
              fontSize:fs,color:"FFFFFF",transparency:100,fontFace:"Calibri",margin:0,valign:"top"});
          });
        });
      }
      sl.addNotes(notes);
    }else{
      var title=lines.length?lines[0].slice(0,110):"Page "+pg.n;
      var body=lines.slice(1);
      var chunks=CVX.paginateBullets(body,9);
      chunks.forEach(function(chunk,ci){
        var sl2=p.addSlide();slideCount++;
        sl2.background={color:"FFFFFF"};
        sl2.addText(title+(chunks.length>1?" ("+(ci+1)+"/"+chunks.length+")":""),
          {x:0.6,y:0.4,w:S.w-1.2,h:0.9,fontSize:30,bold:true,color:"26190E",fontFace:"Calibri"});
        if(chunk.length)
          sl2.addText(chunk.map(function(l,li){return {text:l.slice(0,300),options:{bullet:true,breakLine:li<chunk.length-1}};}),
            {x:0.6,y:1.5,w:S.w-1.2,h:S.h-2,fontSize:chunk.length>7?16:20,color:"1F2937",fontFace:"Calibri",valign:"top"});
        sl2.addNotes(notes);
      });
    }
  }
  var blob=await p.write({outputType:"blob"});
  var name=baseName(file.name)+".pptx";
  dlBlob(blob,name);
  var engineName={hybrid:"Hybrid (exact page picture + editable text layer)",visual:"Visual (page pictures)",editable:"Editable text"}[engine];
  resultCard({title:"Converted — "+name+" ready",
    lines:[slideCount+" slide(s) from "+data.pages.length+" page(s) · "+engineName+" · "+S.name+" · "+fmtB(blob.size)+". Speaker notes carry each page's extracted text."+
           (emptyPages.length?" Page(s) "+emptyPages.join(", ")+" had no text layer.":""),
           engine==="editable"?"Nothing is truncated: long pages continue on extra slides. Layout, tables and images are not reconstructed in Editable mode — Hybrid keeps the exact look.":
           engine==="hybrid"?"The slide looks exactly like the page; the words on top are real, selectable text (shown transparent). If text positions look slightly off in your editor, the notes still hold the full text.":
           "Visual slides are pictures — they look exact but the words are not editable. The notes hold the extracted text."],
    next:[["pdf-jpg","Page images instead"],["pdf-text","Extract plain text"]],
    carryBlob:blob,carryName:name});
  msg("Done — "+name+" is ready below.",true);
}
function blobToBase64(blob){
  return blob.arrayBuffer().then(function(buf){
    var bytes=new Uint8Array(buf),out="",CH=32768;
    for(var i=0;i<bytes.length;i+=CH)out+=String.fromCharCode.apply(null,bytes.subarray(i,i+CH));
    return btoa(out);
  });
}

/* ============================================================ PDF -> Excel */
CVX.typedValue=function(s){
  if(s==null)return {v:"",t:"s"};
  var t=String(s).trim();
  if(t==="")return {v:"",t:"s"};
  var m;
  if((m=/^[$£€₹]\s?(-?[\d,]+(?:\.\d+)?)$/.exec(t)))
    return {v:parseFloat(m[1].replace(/,/g,"")),t:"n",z:'#,##0.00'};
  if((m=/^(-?[\d,]+(?:\.\d+)?)%$/.exec(t)))
    return {v:parseFloat(m[1].replace(/,/g,""))/100,t:"n",z:'0.00%'};
  if((m=/^\(([\d,]+(?:\.\d+)?)\)$/.exec(t)))
    return {v:-parseFloat(m[1].replace(/,/g,"")),t:"n",z:'#,##0.00'};
  if(/^-?[\d,]+(\.\d+)?$/.test(t)&&/\d/.test(t))
    return {v:parseFloat(t.replace(/,/g,"")),t:"n",z:t.indexOf(".")>=0?'#,##0.00':'#,##0'};
  if((m=/^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t))||(m=/^(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})$/.exec(t))){
    var y,mo,d;
    if(m[1].length===4){y=+m[1];mo=+m[2];d=+m[3];}else{d=+m[1];mo=+m[2];y=+m[3];}
    if(mo>=1&&mo<=12&&d>=1&&d<=31){
      var serial=Math.round((Date.UTC(y,mo-1,d)-Date.UTC(1899,11,30))/86400000);
      return {v:serial,t:"n",z:'yyyy-mm-dd'};
    }
  }
  if(/^(true|false)$/i.test(t))return {v:/true/i.test(t),t:"b"};
  return {v:t,t:"s"};
};
/* Column boundaries from whitespace: cluster cell left edges across rows. */
CVX.columnBoundaries=function(rows){
  var starts=[];
  rows.forEach(function(r){r.cells.forEach(function(c){starts.push(c.x);});});
  starts.sort(function(a,b){return a-b;});
  var clusters=[];
  starts.forEach(function(x){
    var last=clusters[clusters.length-1];
    if(last&&x-last.mean<=14){last.n++;last.mean+=(x-last.mean)/last.n;}
    else clusters.push({mean:x,n:1});
  });
  var minCount=Math.max(2,Math.floor(rows.length*0.25));
  var cols=clusters.filter(function(c){return c.n>=minCount;}).map(function(c){return c.mean;});
  if(cols.length<2)cols=clusters.map(function(c){return c.mean;});
  return cols.sort(function(a,b){return a-b;});
};
CVX.rowsToGrid=function(rows,boundaries){
  return rows.map(function(r){
    var grid=new Array(boundaries.length).fill("");
    r.cells.forEach(function(c){
      var best=0,bd=1e9;
      boundaries.forEach(function(b,i){var d=Math.abs(c.x-b);if(d<bd){bd=d;best=i;}});
      grid[best]=grid[best]?grid[best]+" "+c.s:c.s;
    });
    return grid.map(function(s){return s.trim();});
  });
};
/* Split a page's rows into table blocks: runs of rows sharing a column
   structure (>=2 filled columns), separated by prose/blank rows. */
CVX.detectTables=function(rows){
  var tables=[],cur=[];
  function flush(){
    if(cur.length>=2){
      var bounds=CVX.columnBoundaries(cur);
      if(bounds.length>=2)tables.push({rows:cur,grid:CVX.rowsToGrid(cur,bounds),bounds:bounds});
      else if(cur.length)tables.push({rows:cur,grid:cur.map(function(r){return [r.text];}),bounds:[0]});
    }else if(cur.length===1){
      tables.push({rows:cur,grid:[[cur[0].text]],bounds:[0]});
    }
    cur=[];
  }
  var prevY=null,prevSize=11;
  rows.forEach(function(r){
    var gap=prevY===null?0:prevY-r.y;
    var isTableRow=r.cells.length>=2;
    if(cur.length&&gap>prevSize*2.6)flush();
    if(isTableRow)cur.push(r);
    else{
      if(cur.length>=2)flush();
      else if(cur.length)flush();
      tables.push({rows:[r],grid:[[r.text]],bounds:[0],prose:true});
    }
    prevY=r.y;prevSize=r.size||11;
  });
  flush();
  /* merge adjacent prose into one block, drop empty */
  var out=[];
  tables.forEach(function(t){
    if(!t.grid.length)return;
    var last=out[out.length-1];
    if(t.prose&&last&&last.prose){last.grid.push(t.grid[0]);last.rows.push(t.rows[0]);}
    else out.push(t);
  });
  return out;
};
/* Ruled lines from the PDF operator list (simple path segments). */
async function ruledBoundaries(page){
  try{
    var ops=await page.getOperatorList();
    var xs={},ys={},OPS=pdfjsLib.OPS;
    var cur=null;
    for(var i=0;i<ops.fnArray.length;i++){
      var fn=ops.fnArray[i],args=ops.argsArray[i];
      if(fn===OPS.constructPath){
        var pathOps=args[0],coords=args[1],k=0,pt=null;
        for(var j=0;j<pathOps.length;j++){
          var op=pathOps[j];
          if(op===OPS.moveTo){pt=[coords[k],coords[k+1]];k+=2;}
          else if(op===OPS.lineTo){
            var q=[coords[k],coords[k+1]];k+=2;
            if(pt){
              if(Math.abs(pt[0]-q[0])<1&&Math.abs(pt[1]-q[1])>18)xs[Math.round(pt[0])]=(xs[Math.round(pt[0])]||0)+1;
              if(Math.abs(pt[1]-q[1])<1&&Math.abs(pt[0]-q[0])>18)ys[Math.round(pt[1])]=(ys[Math.round(pt[1])]||0)+1;
            }
            pt=q;
          }
          else if(op===OPS.rectangle){xs[Math.round(coords[k])]=(xs[Math.round(coords[k])]||0)+1;
            xs[Math.round(coords[k]+coords[k+2])]=(xs[Math.round(coords[k]+coords[k+2])]||0)+1;k+=4;}
          else if(op===OPS.curveTo)k+=6;
          else if(op===OPS.curveTo2||op===OPS.curveTo3)k+=4;
        }
      }
    }
    var vlines=Object.keys(xs).map(Number).sort(function(a,b){return a-b;});
    var dedup=[];vlines.forEach(function(x){if(!dedup.length||x-dedup[dedup.length-1]>6)dedup.push(x);});
    var hlines=Object.keys(ys).length;
    return dedup.length>=3&&hlines>=2?dedup:null;
  }catch(e){return null;}
}
async function runPdfExcel(files){
  var file=files[0];
  var layout=val("cvXlLayout","table"); /* table | page | one */
  var typed=chk("cvXlTyped"),detect=val("cvXlDetect","auto");
  var pdf=await openPdf(file),pages=pageRange(pdf.numPages);
  var sheets=[],totalChars=0,tableCount=0,ruledPages=0;
  function gridToSheet(name,grid,merges){
    var rows=grid.map(function(r){return r.map(function(s){
      if(!typed)return s;
      var tv=CVX.typedValue(s);return tv;
    });});
    sheets.push({name:name.slice(0,31),rows:rows,merges:merges||[]});
  }
  for(var i=0;i<pages.length;i++){
    var page=await pdf.getPage(pages[i]);
    var vp=page.getViewport({scale:1});
    var tc=await page.getTextContent();
    var rows=CVX.pageRows(tc.items,vp.height);
    totalChars+=rows.map(function(r){return r.text;}).join("").replace(/\s/g,"").length;
    var ruled=detect!=="whitespace"?await ruledBoundaries(page):null;
    var tables;
    if(ruled&&detect!=="whitespace"){
      ruledPages++;
      var bounds=ruled.slice(0,-1).map(function(x){return x+2;});
      tables=[{rows:rows,grid:CVX.rowsToGrid(rows,bounds),bounds:bounds}];
    }else{
      tables=CVX.detectTables(rows);
    }
    var realTables=tables.filter(function(t){return !t.prose&&t.grid[0]&&t.grid[0].length>=2;});
    tableCount+=realTables.length;
    if(layout==="page"){
      var all=[];
      tables.forEach(function(t){t.grid.forEach(function(r){all.push(r);});all.push([]);});
      gridToSheet("Page "+pages[i],all);
    }else if(layout==="one"){
      if(!sheets.length)sheets.push({name:"Extracted",rows:[],merges:[]});
      tables.forEach(function(t){t.grid.forEach(function(r){
        sheets[0].rows.push(r.map(function(s){return typed?CVX.typedValue(s):s;}));});
        sheets[0].rows.push([]);});
    }else{
      var ti=0;
      tables.forEach(function(t){
        if(t.prose&&!chk("cvXlProse"))return;
        ti++;
        gridToSheet("P"+pages[i]+" "+(t.prose?"Text":"Table "+ti),t.grid);
      });
      if(!tables.length)gridToSheet("Page "+pages[i],[]);
    }
  }
  if(totalChars<10){scannedCard(file,pdf.numPages,"a spreadsheet");return;}
  if(!sheets.length)throw new Error("No tables were found. Try the whitespace detection setting, or include prose rows.");
  await OFFICE.load("xlsx");
  var X=window.XLSX,wb=X.utils.book_new();
  sheets.forEach(function(sh){
    var ws={},maxC=0;
    sh.rows.forEach(function(row,r){
      row.forEach(function(cell,c){
        if(cell===""||cell==null)return;
        var ref=X.utils.encode_cell({r:r,c:c});
        if(typeof cell==="object")ws[ref]={t:cell.t,v:cell.v,z:cell.z};
        else ws[ref]={t:typeof cell==="number"?"n":"s",v:cell};
        if(c>maxC)maxC=c;
      });
    });
    ws["!ref"]=X.utils.encode_range({s:{r:0,c:0},e:{r:Math.max(0,sh.rows.length-1),c:maxC}});
    var widths=[];for(var c=0;c<=maxC;c++){var w=10;
      sh.rows.forEach(function(row){var cell=row[c];var s=cell&&typeof cell==="object"?String(cell.v):String(cell||"");
        w=Math.max(w,Math.min(42,s.length+2));});
      widths.push({wch:w});}
    ws["!cols"]=widths;
    if(sh.merges&&sh.merges.length)ws["!merges"]=sh.merges;
    var name=sh.name,base=name,k=2;
    while(wb.SheetNames.indexOf(name)>=0)name=(base.slice(0,27)+" "+(k++));
    X.utils.book_append_sheet(wb,ws,name);
  });
  var data=X.write(wb,{bookType:"xlsx",type:"array"});
  var blob=new Blob([data],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
  var outName=baseName(file.name)+".xlsx";
  dlBlob(blob,outName);
  /* CSV downloads: first sheet on its own, or every sheet as a ZIP of
     CSVs (Batch B3 reverse multi-sheet; one CSV per table/page sheet). */
  var csvFiles=CVX.sheetsToCsvFiles(sheets,baseName(file.name));
  say("<div class=\"actions\"><button type=\"button\" class=\"act2\" id=\"cvXlCsv\">Also download first sheet as CSV</button>"+
      (csvFiles.length>1?" <button type=\"button\" class=\"act2\" id=\"cvXlCsvZip\">Download all "+csvFiles.length+" sheets as CSV ZIP</button>":"")+"</div>");
  var cb=el("cvXlCsv");if(cb)cb.addEventListener("click",function(){
    dlBlob(new Blob(["\ufeff"+csvFiles[0].text],{type:"text/csv"}),csvFiles[0].name);});
  var cz=el("cvXlCsvZip");if(cz)cz.addEventListener("click",async function(){
    var zip=new JSZip();
    csvFiles.forEach(function(f){zip.file(f.name,"\ufeff"+f.text);});
    dlBlob(await zip.generateAsync({type:"blob"}),baseName(file.name)+"-csv-sheets.zip");});
  resultCard({title:"Converted — "+outName+" ready",
    lines:[sheets.length+" sheet(s) · "+tableCount+" table(s) detected across "+pages.length+" page(s)"+
           (ruledPages?" · ruled-line grid used on "+ruledPages+" page(s)":" · whitespace column detection")+
           (typed?" · numbers, money, percents and dates stored as real typed values":" · values stored as text")+
           ". CSV: first sheet alone, or all "+csvFiles.length+" sheet(s) as a ZIP of CSVs, from the buttons above.",
           "Check the result before you trust it: borderless or merged-cell tables can still scramble, and prose lines are "+(chk("cvXlProse")?"kept on their own sheets.":"left out (tick “include prose” to keep them).")],
    next:[["sheet-studio","Open in Sheet Studio"],["ocr","OCR a scanned PDF"]],
    carryBlob:blob,carryName:outName});
  msg("Done — "+outName+" is ready below.",true);
}

/* ============================================================ PDF -> HTML */
CVX.semanticHtml=function(pages){
  var sizes=[];
  pages.forEach(function(p){p.rows.forEach(function(r){sizes.push(r.size);});});
  sizes.sort(function(a,b){return a-b;});
  var median=sizes.length?sizes[Math.floor(sizes.length/2)]:11;
  var out=[];
  pages.forEach(function(p){
    out.push("<section class=\"page\" id=\"page-"+p.n+"\">");
    var para=[];
    function flush(){if(para.length){out.push("<p>"+para.map(esc).join(" ")+"</p>");para=[];}}
    p.rows.forEach(function(r){
      var t=r.text.trim();if(!t)return;
      if(r.size>=median*1.55&&t.length<120){flush();out.push("<h1>"+esc(t)+"</h1>");}
      else if(r.size>=median*1.3&&t.length<120){flush();out.push("<h2>"+esc(t)+"</h2>");}
      else if(r.size>=median*1.12&&t.length<120){flush();out.push("<h3>"+esc(t)+"</h3>");}
      else if(/^[\u2022\-\*]\s/.test(t)){flush();out.push("<ul><li>"+esc(t.replace(/^[\u2022\-\*]\s/,""))+"</li></ul>");}
      else para.push(t);
    });
    flush();
    out.push("</section>");
  });
  return out.join("\n");
};
async function runPdfHtml(files){
  var file=files[0];
  var mode=val("cvHtmlMode","semantic"); /* exact | semantic | text */
  var packaging=val("cvHtmlPack","single"); /* single | zip */
  var responsive=chk("cvHtmlResponsive");
  var needImages=mode==="exact";
  var data=await pdfPages(file,needImages?1.5:0);
  var totalChars=data.pages.reduce(function(a,p){return a+p.chars;},0);
  if(totalChars<10&&mode!=="exact"){scannedCard(file,data.total,"HTML");return;}
  var title=baseName(file.name);
  var assets=[],body="";
  if(mode==="text"){
    body="<pre>"+esc(data.pages.map(function(p){return p.text;}).join("\n\n"))+"</pre>";
  }else if(mode==="semantic"){
    body=CVX.semanticHtml(data.pages);
  }else{
    var parts=[];
    for(var i=0;i<data.pages.length;i++){
      var p=data.pages[i];
      var imgName="page-"+p.n+".jpg";
      var src;
      if(packaging==="zip"){assets.push({name:imgName,blob:p.jpeg});src="assets/"+imgName;}
      else src="data:image/jpeg;base64,"+await blobToBase64(p.jpeg);
      var spans=p.rows.map(function(r){
        return r.cells.map(function(c){
          return "<span style=\"left:"+(c.x/p.w*100).toFixed(2)+"%;top:"+((p.h-r.y-c.size)/p.h*100).toFixed(2)+
            "%;font-size:"+(c.size/p.w*100).toFixed(2)+"cqw\">"+esc(c.s)+"</span>";
        }).join("");
      }).join("\n");
      parts.push("<section class=\"page exact\" style=\"aspect-ratio:"+p.w+"/"+p.h+"\">"+
        "<img src=\""+src+"\" alt=\"Page "+p.n+"\">"+spans+"</section>");
    }
    body=parts.join("\n");
  }
  var css=[
    "body{font-family:Georgia,serif;background:#faf3e3;color:#26190e;margin:0;padding:24px;line-height:1.55}",
    "main{max-width:"+(responsive?"760px":"900px")+";margin:0 auto;background:#fffdf7;padding:"+(responsive?"clamp(16px,4vw,44px)":"44px")+";border:1px solid #e3d5bd}",
    "h1{font-size:1.7em}h2{font-size:1.35em}h3{font-size:1.15em}",
    ".page{margin-bottom:2em}",
    "pre{white-space:pre-wrap;font-family:ui-monospace,monospace;font-size:14px}",
    ".exact{position:relative;container-type:inline-size;margin-bottom:24px;border:1px solid #e3d5bd}",
    ".exact img{width:100%;display:block}",
    ".exact span{position:absolute;color:transparent;white-space:nowrap;line-height:1}",
    responsive?"@media (max-width:640px){body{padding:10px}main{padding:16px}}":""
  ].join("\n");
  var html="<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\">\n"+
    (responsive?"<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n":"")+
    "<title>"+esc(title)+"</title>\n"+
    (packaging==="zip"?"<link rel=\"stylesheet\" href=\"assets/style.css\">\n":"<style>\n"+css+"\n</style>\n")+
    "</head>\n<body>\n<main>\n"+body+"\n</main>\n</body>\n</html>\n";
  var modeName={exact:"Exact (page picture + positioned text)",semantic:"Semantic (headings + paragraphs)",text:"Plain text"}[mode];
  if(packaging==="zip"){
    var zip=new JSZip();
    zip.file(title+".html",html);
    zip.file("assets/style.css",css);
    for(var ai=0;ai<assets.length;ai++)zip.file("assets/"+assets[ai].name,await assets[ai].blob.arrayBuffer());
    var zb=await zip.generateAsync({type:"blob"});
    dlBlob(zb,title+"-html.zip");
    resultCard({title:"Converted — "+title+"-html.zip ready",
      lines:[modeName+" · "+data.pages.length+" page(s) · HTML + assets/style.css"+(assets.length?" + "+assets.length+" page image(s)":"")+" in one ZIP. Unzip and open "+title+".html.",
             mode==="exact"?"Exact mode keeps the page look with selectable positioned text on top.":"Semantic/Text modes carry no images — they are for reusing the words."],
      next:[["html-to-pdf","Back to PDF"],["pdf-text","Extract plain text"]],
      carryBlob:zb,carryName:title+"-html.zip"});
  }else{
    var blob=new Blob([html],{type:"text/html"});
    dlBlob(blob,title+".html");
    resultCard({title:"Converted — "+title+".html ready",
      lines:[modeName+" · "+data.pages.length+" page(s) · single self-contained file ("+fmtB(blob.size)+")"+(mode==="exact"?" with page images embedded as base64":"")+(responsive?" · responsive layout":" · fixed-width layout")+".",
             mode==="exact"?"Exact mode keeps the page look with selectable positioned text on top.":"Semantic/Text modes carry no images — they are for reusing the words."],
      next:[["html-to-pdf","Back to PDF"],["pdf-text","Extract plain text"]],
      carryBlob:blob,carryName:title+".html"});
  }
  msg("Done — tap the Download button below.",true);
}

/* ============================================================ Markdown */
/* Batch B3: LaTeX maths + Mermaid diagrams, rendered for real.
   Engines are licence-clean open source (MathJax, Apache-2.0; Mermaid,
   MIT) and load lazily from the jsDelivr CDN only when the document
   actually contains maths or a diagram and the matching toggle is on.
   The document itself never leaves the device; only the engine code is
   fetched. If the fetch fails (offline), the source is shown in place
   with an honest note instead of vanishing. */
/*SPB3-PURE-START*/
CVX.mdSegments=function(md){
  var items=[],fences=[],codes=[];
  var text=String(md||"").replace(/\r\n?/g,"\n");
  text=text.replace(/^[ \t]*(```|~~~)[ \t]*([\w+-]*)[ \t]*\n([\s\S]*?)^[ \t]*\1[ \t]*$/gm,function(m,mark,lang,body){
    if(/^mermaid$/i.test(lang)){items.push({kind:"mermaid",src:body.replace(/\n$/,"")});
      return "\n\n@@SPB3ITEM"+(items.length-1)+"@@\n\n";}
    fences.push(m);return "\n\n@@SPB3FENCE"+(fences.length-1)+"@@\n\n";
  });
  text=text.replace(/`[^`\n]+`/g,function(m){codes.push(m);return "@@SPB3CODE"+(codes.length-1)+"@@";});
  text=text.replace(/\$\$([\s\S]+?)\$\$/g,function(m,tex){
    if(!tex.trim())return m;items.push({kind:"math",display:true,src:tex.trim()});
    return "\n\n@@SPB3ITEM"+(items.length-1)+"@@\n\n";});
  text=text.replace(/\\\[([\s\S]+?)\\\]/g,function(m,tex){
    if(!tex.trim())return m;items.push({kind:"math",display:true,src:tex.trim()});
    return "\n\n@@SPB3ITEM"+(items.length-1)+"@@\n\n";});
  text=text.replace(/\\\((.+?)\\\)/g,function(m,tex){
    items.push({kind:"math",display:false,src:tex.trim()});
    return "@@SPB3ITEM"+(items.length-1)+"@@";});
  text=text.replace(/\$([^\s$][^$\n]*?[^\s$]|[^\s$])\$(?!\d)/g,function(m,tex){
    if(!/[A-Za-z\\]/.test(tex))return m; /* "$5, $10" is money, not maths */
    items.push({kind:"math",display:false,src:tex.trim()});
    return "@@SPB3ITEM"+(items.length-1)+"@@";});
  text=text.replace(/@@SPB3FENCE(\d+)@@/g,function(m,i){return fences[+i];});
  text=text.replace(/@@SPB3CODE(\d+)@@/g,function(m,i){return codes[+i];});
  return {text:text,items:items};
};
CVX.sheetsToCsvFiles=function(sheets,base){
  var used={},out=[];
  (sheets||[]).forEach(function(sh,i){
    var stem=String(sh.name||("Sheet "+(i+1))).replace(/[\\/:*?"<>|]+/g,"-").replace(/\s+/g," ").trim()||("Sheet "+(i+1));
    var name=(base?base+" - ":"")+stem+".csv",k=2;
    while(used[name.toLowerCase()])name=(base?base+" - ":"")+stem+" ("+(k++)+").csv";
    used[name.toLowerCase()]=1;
    var lines=(sh.rows||[]).map(function(r){return (r||[]).map(function(cell){
      var v=cell&&typeof cell==="object"?String(cell.v==null?"":cell.v):String(cell==null?"":cell);
      return /[",\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;}).join(",");});
    out.push({name:name,text:lines.join("\n")+(lines.length?"\n":"")});
  });
  return out;
};
/*SPB3-PURE-END*/
var _spb3Loads={};
function spb3LoadScript(src,check){
  if(check())return Promise.resolve();
  if(_spb3Loads[src])return _spb3Loads[src];
  _spb3Loads[src]=new Promise(function(res,rej){
    var s=document.createElement("script");s.src=src;s.async=true;
    s.onload=function(){check()?res():rej(new Error("engine did not initialise"));};
    s.onerror=function(){delete _spb3Loads[src];rej(new Error("could not download the rendering engine"));};
    document.head.appendChild(s);
  });
  return _spb3Loads[src];
}
function spb3LoadMathJax(){
  if(window.MathJax&&window.MathJax.tex2svg)return Promise.resolve();
  if(!window.MathJax)window.MathJax={svg:{fontCache:"local"},startup:{typeset:false}};
  return spb3LoadScript("https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-svg.js",
    function(){return !!(window.MathJax&&window.MathJax.startup);})
    .then(function(){return window.MathJax.startup.promise;});
}
function spb3LoadMermaid(){
  return spb3LoadScript("https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.min.js",
    function(){return !!window.mermaid;});
}
function spb3SvgSize(svg){
  var w=parseFloat((/width="([\d.]+)ex"/.exec(svg)||[])[1]||"")*8.5;
  var vb=/viewBox="([\d.\- ]+)"/.exec(svg);
  var ratio=0.3;
  if(vb){var p=vb[1].trim().split(/\s+/).map(Number);if(p[2]>0)ratio=p[3]/p[2];
    if(!w)w=Math.min(720,p[2]);}
  if(!w)w=320;
  return {w:Math.round(w),h:Math.max(12,Math.round(w*ratio))};
}
function spb3SvgToPng(svg,bg){
  var size=spb3SvgSize(svg),scale=3;
  var sized=svg.replace(/<svg([^>]*)>/,function(m,attrs){
    attrs=attrs.replace(/\s(width|height)="[^"]*"/g,"").replace(/\sstyle="[^"]*"/,"");
    return '<svg'+attrs+' width="'+(size.w*scale)+'" height="'+(size.h*scale)+'" xmlns="http://www.w3.org/2000/svg">';
  });
  return new Promise(function(res,rej){
    var url=URL.createObjectURL(new Blob([sized],{type:"image/svg+xml;charset=utf-8"}));
    var img=new Image();
    img.onload=function(){
      try{
        var c=document.createElement("canvas");c.width=size.w*scale;c.height=size.h*scale;
        var g=c.getContext("2d");
        if(bg){g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);}
        g.drawImage(img,0,0,c.width,c.height);
        URL.revokeObjectURL(url);
        res({uri:c.toDataURL("image/png"),w:size.w,h:size.h});
      }catch(e){URL.revokeObjectURL(url);rej(e);}
    };
    img.onerror=function(){URL.revokeObjectURL(url);rej(new Error("diagram image failed"));};
    img.src=url;
  });
}
/* Render maths/diagrams in Markdown to HTML. forPdf=true rasterises the
   SVG to PNG data URIs the PDF engine can embed; preview keeps live SVG.
   opts: {math,mermaid,dark,bg}. Returns counts + failures, never throws
   for a single bad formula/diagram: that item falls back to source. */
CVX.renderMdRich=async function(md,opts){
  opts=opts||{};
  var seg=CVX.mdSegments(md);
  var html=OFFICE.mdToHtml(seg.text);
  var stats={math:0,mermaid:0,rendered:0,failed:0,skipped:0};
  seg.items.forEach(function(it){stats[it.kind==="mermaid"?"mermaid":"math"]++;});
  if(!seg.items.length)return {html:html,stats:stats};
  var wantMath=opts.math!==false&&stats.math>0;
  var wantMermaid=opts.mermaid!==false&&stats.mermaid>0;
  var mathOk=false,mermaidOk=false;
  if(wantMath){try{await spb3LoadMathJax();mathOk=true;}catch(e){}}
  if(wantMermaid){try{await spb3LoadMermaid();
    window.mermaid.initialize({startOnLoad:false,securityLevel:"strict",
      theme:opts.dark?"dark":"default",flowchart:{htmlLabels:false}});
    mermaidOk=true;}catch(e){}}
  for(var i=0;i<seg.items.length;i++){
    var it=seg.items[i],token="@@SPB3ITEM"+i+"@@",replacement=null;
    var enabled=it.kind==="mermaid"?wantMermaid:wantMath;
    var ready=it.kind==="mermaid"?mermaidOk:mathOk;
    if(!enabled){stats.skipped++;}
    else if(!ready){stats.failed++;}
    else{
      try{
        var svg;
        if(it.kind==="mermaid"){
          var r=await window.mermaid.render("spb3mm"+Date.now()+"_"+i,it.src);
          svg=r.svg;
        }else{
          var node=window.MathJax.tex2svg(it.src,{display:!!it.display});
          svg=node.querySelector("svg").outerHTML;
          if(opts.dark)svg=svg.replace(/<svg/,'<svg style="color:#f3ead9"');
        }
        if(opts.forPdf){
          var png=await spb3SvgToPng(svg,opts.bg||"");
          var dw=it.display||it.kind==="mermaid"?Math.min(483,png.w):png.w;
          replacement='<img src="'+png.uri+'" alt="'+esc(it.kind==="mermaid"?"Diagram":"Formula: "+it.src)+'" data-w="'+Math.round(dw*0.75)+'">';
        }else{
          replacement=it.display||it.kind==="mermaid"
            ?'<div class="cvmd-fig" style="text-align:center;overflow:auto;margin:10px 0">'+svg+"</div>"
            :'<span class="cvmd-imath">'+svg+"</span>";
        }
        stats.rendered++;
      }catch(e){stats.failed++;}
    }
    if(!replacement){
      var srcText=it.kind==="mermaid"?it.src:(it.display?"$$"+it.src+"$$":"$"+it.src+"$");
      replacement=it.display||it.kind==="mermaid"
        ?"<pre><code>"+esc(srcText)+"</code></pre>"
        :"<code>"+esc(srcText)+"</code>";
    }
    html=html.split("<p>"+token+"</p>").join(replacement);
    html=html.split(token).join(replacement);
  }
  return {html:html,stats:stats};
};
CVX.mdToHtmlRich=function(md){return OFFICE.mdToHtml(md);};
CVX.mdPreviewHtml=function(md,themeKey,customCss,renderedHtml){
  var theme=CVX.THEMES[themeKey]||CVX.THEMES.clean;
  return "<style>.cvmd{font-family:"+(theme.font==="serif"?"Georgia,serif":theme.font==="mono"?"ui-monospace,monospace":"system-ui,sans-serif")+
    ";color:"+theme.text+";line-height:1.55"+(theme.bg?";background:"+theme.bg+";padding:12px;border-radius:8px":"")+"}"+
    ".cvmd h1,.cvmd h2,.cvmd h3{color:"+theme.head+"}.cvmd a{color:"+theme.accent+"}"+
    ".cvmd table{border-collapse:collapse}.cvmd th,.cvmd td{border:1px solid #c9bda6;padding:4px 8px}"+
    ".cvmd th{background:"+theme.tableHead+"}.cvmd pre{background:"+theme.codeBg+";padding:10px;overflow:auto}"+
    ".cvmd img{max-width:100%}.cvmd-fig svg{max-width:100%;height:auto}"+(customCss||"")+"</style><div class=\"cvmd\">"+
    (renderedHtml!=null?renderedHtml:CVX.mdToHtmlRich(md))+"</div>";
};
async function embedMdImages(html){
  /* data: images embed directly; http(s) images are fetched only if the
     host allows it (CORS) — failures stay as labelled placeholders. */
  var d=new DOMParser().parseFromString("<body>"+html+"</body>","text/html");
  var imgs=Array.prototype.slice.call(d.querySelectorAll("img"));
  var embedded=0,failed=0;
  for(var i=0;i<imgs.length;i++){
    var src=imgs[i].getAttribute("src")||"";
    if(/^data:image\/(png|jpe?g);base64,/.test(src)){embedded++;continue;}
    if(/^https?:\/\//i.test(src)){
      try{
        var res=await fetch(src,{mode:"cors"});
        if(!res.ok)throw new Error("http "+res.status);
        var blob=await res.blob();
        if(!/image\/(png|jpe?g)/.test(blob.type))throw new Error("not png/jpg");
        imgs[i].setAttribute("src","data:"+blob.type+";base64,"+await blobToBase64(blob));
        embedded++;
      }catch(e){failed++;}
    }else failed++;
  }
  return {html:d.body.innerHTML,embedded:embedded,failed:failed};
}
async function runMdPdf2(files){
  var paste=(el("cvMdText")&&el("cvMdText").value)||"";
  var text="",name="document";
  if(files.length){text=await files[0].text();name=baseName(files[0].name);}
  else if(paste.trim())text=paste;
  else throw new Error("Choose a .md file, or paste Markdown in the editor box above, then convert.");
  if(!text.trim())throw new Error("That Markdown is empty.");
  var titleM=/^#\s+(.+)$/m.exec(text);
  var themeKey=val("cvMdTheme","clean"),theme=CVX.THEMES[themeKey]||CVX.THEMES.clean;
  var rich=await CVX.renderMdRich(text,{forPdf:true,math:chk("cvMdMath"),mermaid:chk("cvMdMermaid"),
    dark:themeKey==="dark",bg:theme.bg||""});
  var imgRes=await embedMdImages(rich.html);
  var out=await CVX.htmlToPdf(imgRes.html,{
    theme:themeKey,customCss:(el("cvMdCss")&&el("cvMdCss").value)||"",
    paper:val("cvMdPaper","a4"),toc:chk("cvMdToc"),numberHeadings:chk("cvMdNumber"),
    pageNumbers:chk("cvMdNums"),docTitle:titleM?titleM[1].trim():name});
  var blob=new Blob([out.bytes],{type:"application/pdf"});
  dlBlob(blob,name+".pdf");
  var st=rich.stats;
  var lines=[out.pages+" page(s) · "+out.stats.tables+" GFM table(s) rendered as real tables · "+
    imgRes.embedded+" image(s) embedded"+(imgRes.failed?", "+imgRes.failed+" image(s) could not be embedded (relative path or the host blocks cross-site fetching) and are labelled in place":"")+
    (chk("cvMdToc")?" · contents page included":"")+(chk("cvMdNumber")?" · headings numbered":"")+"."];
  if(st.math||st.mermaid)
    lines.push(st.rendered+" of "+(st.math+st.mermaid)+" formula/diagram item(s) rendered ("+
      st.math+" LaTeX, "+st.mermaid+" Mermaid)"+
      (st.failed?"; "+st.failed+" could not be rendered (bad syntax, or the engine could not be downloaded) and appear as readable source":"")+
      (st.skipped?"; "+st.skipped+" left as source because its toggle is off":"")+".");
  lines.push("Custom CSS scope in the PDF: colours, base size, font family, line height, heading sizes and paragraph gap. The full stylesheet styles the live preview.");
  resultCard({title:"Converted — "+name+".pdf ready",lines:lines,
    next:[["markdown-editor","Keep editing"],["pdf-merge","Merge PDFs"]],
    carryBlob:blob,carryName:name+".pdf"});
  msg("Done — "+name+".pdf is ready below.",true);
}
function wireMdPreview(){
  var ta=el("cvMdText"),prev=el("cvMdPreview");
  if(!ta||!prev||ta.__cvWired)return;ta.__cvWired=1;
  var token=0,timer=0;
  function upd(){
    var md=ta.value,my=++token;
    if(!md.trim()){
      prev.innerHTML="<p class=\"mono\" style=\"font-size:.85rem\">Live preview appears here as you type or choose a file. Tables, lists, code, images, LaTeX maths and Mermaid diagrams render as they will in the PDF.</p>";
      return;
    }
    clearTimeout(timer);
    timer=setTimeout(function(){
      var themeKey=val("cvMdTheme","clean");
      CVX.renderMdRich(md,{math:chk("cvMdMath"),mermaid:chk("cvMdMermaid"),dark:themeKey==="dark"})
        .then(function(r){
          if(my!==token)return;
          prev.innerHTML=CVX.mdPreviewHtml(md,themeKey,(el("cvMdCss")&&el("cvMdCss").value)||"",r.html);
        }).catch(function(){
          if(my!==token)return;
          prev.innerHTML=CVX.mdPreviewHtml(md,themeKey,(el("cvMdCss")&&el("cvMdCss").value)||"");
        });
    },250);
  }
  ta.addEventListener("input",upd);
  ["cvMdTheme","cvMdCss","cvMdMath","cvMdMermaid"].forEach(function(id){
    var e=el(id);if(e)e.addEventListener("input",upd);});
  upd();
}

/* ============================================================ eBook -> PDF */
CVX.epubRefusal=function(names){
  if(names.indexOf("META-INF/encryption.xml")>=0||names.indexOf("META-INF/rights.xml")>=0)
    return "This ebook is DRM-protected (encryption.xml / rights.xml inside), so it cannot be opened here — and this tool will not try to strip DRM. Use a DRM-free copy from the publisher.";
  return null;
};
async function runEbookPdf(files){
  var outs=[],chapterTotal=0;
  for(var fi=0;fi<files.length;fi++){
    var file=files[fi];
    var isFb2=/\.fb2$/i.test(file.name),isEpub=/\.epub$/i.test(file.name);
    if(/\.mobi$|\.azw3?$|\.kfx$/i.test(file.name))
      throw new Error("“"+file.name+"” is a Kindle-format book (MOBI/AZW). There is no reliable in-browser reader for it here — convert it to EPUB first (for example with Calibre), then bring the EPUB.");
    if(!isFb2&&!isEpub)throw new Error("“"+file.name+"” is not an EPUB or FB2 ebook.");
    var chapters=[],title=baseName(file.name),coverHtml="";
    if(isFb2){
      var xml=await file.text();
      var d=new DOMParser().parseFromString(xml,"application/xml");
      if(d.getElementsByTagName("parsererror").length)throw new Error("“"+file.name+"” could not be parsed as FB2 XML.");
      var bt=d.getElementsByTagName("book-title")[0];if(bt)title=bt.textContent.trim()||title;
      var sections=d.getElementsByTagName("section");
      if(sections.length){
        Array.prototype.forEach.call(sections,function(sec){
          var tEl=sec.getElementsByTagName("title")[0];
          var t=tEl?tEl.textContent.replace(/\s+/g," ").trim():"";
          var paras=Array.prototype.map.call(sec.getElementsByTagName("p"),function(p){return p.textContent;});
          if(paras.join("").trim())chapters.push({title:t,html:paras.map(function(p){return "<p>"+esc(p)+"</p>";}).join("")});
        });
      }else{
        var paras2=Array.prototype.map.call(d.getElementsByTagName("p"),function(p){return p.textContent;});
        chapters.push({title:"",html:paras2.map(function(p){return "<p>"+esc(p)+"</p>";}).join("")});
      }
    }else{
      var zip=await JSZip.loadAsync(await file.arrayBuffer());
      var names=Object.keys(zip.files);
      var refusal=CVX.epubRefusal(names);
      if(refusal)throw new Error(refusal);
      var container=zip.file("META-INF/container.xml");
      if(!container)throw new Error("“"+file.name+"” does not look like an EPUB (META-INF/container.xml is missing).");
      var cDoc=new DOMParser().parseFromString(await container.async("string"),"application/xml");
      var rootfile=cDoc.getElementsByTagName("rootfile")[0];
      var opfPath=rootfile?rootfile.getAttribute("full-path"):"content.opf";
      var opfFile=zip.file(opfPath);
      if(!opfFile)throw new Error("The EPUB package file ("+opfPath+") is missing inside the book.");
      var opf=new DOMParser().parseFromString(await opfFile.async("string"),"application/xml");
      var titleEl=opf.getElementsByTagName("dc:title")[0]||opf.getElementsByTagName("title")[0];
      if(titleEl)title=titleEl.textContent.trim()||title;
      var baseDir=opfPath.indexOf("/")>=0?opfPath.slice(0,opfPath.lastIndexOf("/")+1):"";
      var manifest={};
      Array.prototype.forEach.call(opf.getElementsByTagName("item"),function(it){
        manifest[it.getAttribute("id")]={href:it.getAttribute("href"),type:it.getAttribute("media-type")||"",
          props:it.getAttribute("properties")||""};
      });
      var coverItem=null;
      Array.prototype.forEach.call(opf.getElementsByTagName("meta"),function(m){
        if(m.getAttribute("name")==="cover")coverItem=manifest[m.getAttribute("content")];
      });
      Object.keys(manifest).forEach(function(id){
        if(/cover-image/.test(manifest[id].props))coverItem=manifest[id];
      });
      async function assetDataUri(href,fromDir){
        var path=resolvePath(fromDir,href);
        var f=zip.file(path);if(!f)return null;
        var ext=(path.split(".").pop()||"").toLowerCase();
        var mime={png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",gif:"image/gif",svg:"image/svg+xml"}[ext];
        if(!mime)return null;
        return "data:"+mime+";base64,"+await f.async("base64");
      }
      function resolvePath(dir,href){
        href=decodeURIComponent(String(href||"").split("#")[0]);
        if(href.charAt(0)==="/")return href.slice(1);
        var parts=(dir+href).split("/"),out=[];
        parts.forEach(function(p){if(p==="..")out.pop();else if(p&&p!==".")out.push(p);});
        return out.join("/");
      }
      if(coverItem&&chk("cvBookCover")){
        var coverUri=await assetDataUri(coverItem.href,baseDir);
        if(coverUri&&/^data:image\/(png|jpeg)/.test(coverUri))
          coverHtml="<p><img src=\""+coverUri+"\" alt=\"Cover\"></p>";
      }
      var spine=Array.prototype.slice.call(opf.getElementsByTagName("itemref"));
      for(var si=0;si<spine.length;si++){
        var item=manifest[spine[si].getAttribute("idref")];
        if(!item||!/xhtml|html/.test(item.type))continue;
        var chapPath=resolvePath(baseDir,item.href);
        var chapFile=zip.file(chapPath);if(!chapFile)continue;
        var chapHtml=await chapFile.async("string");
        var chapDir=chapPath.indexOf("/")>=0?chapPath.slice(0,chapPath.lastIndexOf("/")+1):"";
        var cd=new DOMParser().parseFromString(chapHtml,"text/html");
        var h=cd.querySelector("h1,h2,h3,title");
        var chapTitle=h?h.textContent.replace(/\s+/g," ").trim():"";
        var imgs=Array.prototype.slice.call(cd.querySelectorAll("img"));
        for(var ii=0;ii<imgs.length;ii++){
          var src=imgs[ii].getAttribute("src")||"";
          if(src&&!/^data:/.test(src)){
            var uri=await assetDataUri(src,chapDir);
            if(uri)imgs[ii].setAttribute("src",uri);
          }
        }
        var bodyHtml=cd.body?cd.body.innerHTML:chapHtml;
        if(bodyHtml.replace(/<[^>]+>/g,"").trim())
          chapters.push({title:chapTitle,html:bodyHtml});
      }
    }
    if(!chapters.length)throw new Error("No readable chapters were found in “"+file.name+"”.");
    chapterTotal+=chapters.length;
    var margin=parseInt(val("cvBookMargin","56"),10)||56;
    var blocks=[];
    if(coverHtml)blocks=blocks.concat(CVX.htmlBlocks(coverHtml));
    blocks.push({t:"h1",level:1,runs:[{s:title,b:true}]});
    if(chk("cvBookToc")&&chapters.length>1){
      blocks.push({t:"h2",level:2,runs:[{s:"Contents",b:true}]});
      chapters.forEach(function(ch,i){
        blocks.push({t:"p",runs:[{s:(i+1)+". "+(ch.title||"Chapter "+(i+1))}]});
      });
    }
    chapters.forEach(function(ch,i){
      blocks.push({t:"pb"});
      if(ch.title)blocks.push({t:"h1",level:1,runs:[{s:ch.title,b:true}]});
      blocks=blocks.concat(CVX.htmlBlocks(ch.html));
    });
    var out=await CVX.htmlToPdf(blocks,{
      theme:val("cvBookTheme","cream"),paper:val("cvBookPaper","a4"),
      margin:margin,baseSize:parseFloat(val("cvBookFont","11.5")),
      pageNumbers:chk("cvBookNums"),docTitle:title});
    outs.push({name:baseName(file.name)+".pdf",blob:new Blob([out.bytes],{type:"application/pdf"}),
      pages:out.pages,images:out.stats.images});
  }
  if(outs.length===1)dlBlob(outs[0].blob,outs[0].name);
  else await zipOf(outs,"ebooks-to-pdf.zip");
  resultCard({title:"Converted — "+(outs.length===1?outs[0].name:outs.length+" PDFs in ebooks-to-pdf.zip")+" ready",
    lines:[chapterTotal+" chapter(s) · "+outs.reduce(function(a,o){return a+o.pages;},0)+" page(s) · "+
           outs.reduce(function(a,o){return a+o.images;},0)+" image(s) embedded. Cover, contents list and chapter breaks are kept; the text is reflowed to your font and margins.",
           "Honest limits: the publisher's exact layout and fonts do not carry over, and DRM-protected books are refused outright — no DRM stripping."],
    next:[["pdf-merge","Merge PDFs"],["pdf-compress","Compress the PDF"]],
    carryBlob:outs[0].blob,carryName:outs[0].name});
  msg("Done — tap the Download button below.",true);
}

/* ============================================================ TXT / HTML tools
   Exposed for the text-pdf and html-to-pdf descriptor run() functions. */
CVX.textToPdf=async function(text,opts){
  opts=opts||{};
  var blocks=[];
  if(opts.title)blocks.push({t:"h1",level:1,runs:[{s:opts.title,b:true}]});
  String(text).replace(/\r\n?/g,"\n").split(/\n{2,}/).forEach(function(para){
    var lines=para.split("\n");
    if(opts.mono||lines.some(function(l){return /^\s{2,}|\t/.test(l);})){
      blocks.push({t:"code",s:para});
    }else if(para.trim()){
      blocks.push({t:"p",runs:[{s:lines.join(" ")}]});
    }
  });
  return CVX.htmlToPdf(blocks,{theme:opts.theme||"clean",paper:opts.paper||"a4",
    margin:opts.margin,baseSize:opts.baseSize,pageNumbers:opts.pageNumbers,
    font:opts.mono?"mono":opts.font,lineLead:opts.lineLead,landscape:opts.landscape,
    docTitle:opts.title||"Text document"});
};
CVX.htmlSnippetToPdf=async function(html,opts){
  opts=opts||{};
  var titleM=/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  var clean=html.replace(/<script[\s\S]*?<\/script>/gi," ").replace(/<iframe[\s\S]*?<\/iframe>/gi," ");
  var imgRes=await embedMdImages(clean);
  var out=await CVX.htmlToPdf(imgRes.html,{theme:opts.theme||"clean",paper:opts.paper||"a4",
    margin:opts.margin,pageNumbers:opts.pageNumbers,landscape:opts.landscape,
    docTitle:titleM?titleM[1].replace(/<[^>]+>/g,"").trim():"HTML document"});
  out.title=titleM?titleM[1].replace(/<[^>]+>/g,"").trim():"HTML document";
  out.imagesFailed=imgRes.failed;
  return out;
};

/* ============================================================ wiring */
var MODES={pptx:runPdfPptx,tables:runPdfExcel,html:runPdfHtml,mdpdf:runMdPdf2,epubpdf:runEbookPdf};
if(typeof window.runPdfTool==="function"){
  var origRunPdfTool=window.runPdfTool;
  window.runPdfTool=function(mode,files){
    if(MODES[mode]){
      return Promise.resolve().then(function(){return MODES[mode](Array.prototype.slice.call(files));});
    }
    return origRunPdfTool(mode,files);
  };
}
window.runDocxPdf=function(){runDocxPdfBatch();};
window.runXlsxPdf=function(){runXlsxPdfBatch();};
window.runPptxPdf=function(){runPptxPdfBatch();};
document.addEventListener("change",function(e){
  if(!e.target||e.target.id!=="fileIn")return;
  var id=typeof activeTool!=="undefined"&&activeTool?activeTool.id:"";
  if(id==="xlsx-pdf")previewXlsxSheets();
  if(id==="md-pdf"){
    var files=currentFiles();
    if(files.length&&el("cvMdText")){
      files[0].text().then(function(t){
        el("cvMdText").value=t;
        el("cvMdText").dispatchEvent(new Event("input"));
      });
    }
  }
});
document.addEventListener("input",function(e){
  if(e.target&&(e.target.id==="cvMdText"||e.target.id==="cvMdTheme"||e.target.id==="cvMdCss"))wireMdPreview();
});

function wireTextTools(){
  [["cvTxtFile"],["cvHtmlFile"]].forEach(function(pair){
    var f=el(pair[0]);
    if(f&&!f.__cvWired){f.__cvWired=1;f.addEventListener("change",function(){
      var file=f.files[0];if(!file)return;
      file.text().then(function(t){var ta=el("toolInput");if(ta){ta.value=t;ta.dispatchEvent(new Event("input"));}});
    });}
  });
  var ta=el("toolInput");
  function upd(){
    var pv=el("cvTxtPreview");if(pv&&ta)pv.textContent=(ta.value||"").slice(0,4000)||"Your text preview appears here.";
    var fr=el("cvHtmlPreview");if(fr&&ta)fr.srcdoc=(ta.value||"").replace(/<script[\s\S]*?<\/script>/gi,"");
  }
  if(ta&&!ta.__cvPreview){ta.__cvPreview=1;ta.addEventListener("input",upd);}
  upd();
}
var mo=new MutationObserver(function(){
  if(el("cvMdText"))wireMdPreview();
  if(el("cvTxtFile")||el("cvHtmlFile"))wireTextTools();
});
if(document.body)mo.observe(document.body,{childList:true,subtree:true});
CVX._modes=MODES;
})();
