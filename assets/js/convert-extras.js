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
  var outlineEntries=[];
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
    if(b.bookmark&&opts.bookmarks!==false)
      outlineEntries.push({title:b.bookmark.title,level:b.bookmark.level||1,page:pageNo-1});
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
  if(opts.docAuthor)doc.setAuthor(CVX.toWinAnsi(opts.docAuthor));
  doc.setProducer("Stackpile");
  var outlineCount=0;
  try{outlineCount=CVX.addOutline(doc,outlineEntries);}catch(e){outlineCount=0;}
  var bytes=await doc.save();
  if(typeof verifyPdfBytes==="function")bytes=verifyPdfBytes(bytes);
  return {bytes:bytes,pages:pageNo,stats:stats,toc:tocEntries,outline:outlineCount};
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
        function cfvos(parent){
          return parent?Array.prototype.map.call(parent.getElementsByTagName("cfvo"),function(v){
            return {type:v.getAttribute("type")||"num",val:v.getAttribute("val")||""};}):[];
        }
        function colors(parent){
          return parent?Array.prototype.map.call(parent.getElementsByTagName("color"),function(v){
            var rgb=v.getAttribute("rgb")||"";
            return rgb?"#"+rgb.slice(-6).toLowerCase():"";}).filter(Boolean):[];
        }
        var cs=rule.getElementsByTagName("colorScale")[0];
        var db=rule.getElementsByTagName("dataBar")[0];
        var iset=rule.getElementsByTagName("iconSet")[0];
        cfRules.push({ranges:ranges,type:rule.getAttribute("type")||"cellIs",
          operator:rule.getAttribute("operator")||"",
          priority:+rule.getAttribute("priority")||999,
          text:rule.getAttribute("text")||"",
          rank:+rule.getAttribute("rank")||10,
          percent:rule.getAttribute("percent")==="1",
          bottom:rule.getAttribute("bottom")==="1",
          aboveAverage:rule.getAttribute("aboveAverage")!=="0",
          equalAverage:rule.getAttribute("equalAverage")==="1",
          dxf:styles.dxfs[+rule.getAttribute("dxfId")]||{},
          formulas:Array.prototype.map.call(rule.getElementsByTagName("formula"),function(x){return x.textContent;}),
          colorScale:cs?{cfvos:cfvos(cs),colors:colors(cs)}:null,
          dataBar:db?{cfvos:cfvos(db),color:colors(db)[0]||"#638ec6"}:null,
          iconSet:iset?{cfvos:cfvos(iset),name:iset.getAttribute("iconSet")||"3TrafficLights1"}:null});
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
    /* conditional formatting breadth (B10): cellIs, colour scales, data
       bars, icon sets (simplified dots), top-10, above/below average,
       duplicates/uniques, text rules and a formula subset. Anything
       else is counted as skipped and named in the result. */
    var cfApplied=0,cfStats={applied:{},skipped:{}};
    function cfNote(bucket,type){cfStats[bucket][type]=(cfStats[bucket][type]||0)+1;}
    function rangeCells(rule){
      var out=[];
      Object.keys(cells).forEach(function(k){var cell=cells[k];
        if(rule.ranges.some(function(r){return cell.r>=r.r1&&cell.r<=r.r2&&cell.c>=r.c1&&cell.c<=r.c2;}))
          out.push(cell);});
      return out;
    }
    function applyDxf(cell,rule){
      if(!cell.cf)cell.cf=rule.dxf;
      else{
        if(!cell.cf.fill&&rule.dxf.fill)cell.cf.fill=rule.dxf.fill;
        if(!cell.cf.color&&rule.dxf.color)cell.cf.color=rule.dxf.color;
        if(rule.dxf.bold)cell.cf.bold=true;
      }
      cfApplied++;cfNote("applied",rule.type);
    }
    cfRules.sort(function(a,b){return a.priority-b.priority;});
    cfRules.forEach(function(rule){
      var list=rangeCells(rule);
      var nums=list.map(function(c){return c.value;})
        .filter(function(v){return typeof v==="number";}).sort(function(a,b){return a-b;});
      try{
        if(rule.type==="cellIs"){
          list.forEach(function(cell){if(CVX.cfApplies(rule,cell.value))applyDxf(cell,rule);});
        }else if(rule.type==="colorScale"&&rule.colorScale&&nums.length){
          var stops=rule.colorScale.cfvos.map(function(v,i){
            return {value:CVX.cfvoValue(v,nums),
              color:rule.colorScale.colors[Math.min(i,rule.colorScale.colors.length-1)]};});
          var lo=stops[0].value,hi=stops[stops.length-1].value;
          stops.forEach(function(st){st.pos=hi>lo?(st.value-lo)/(hi-lo):0;});
          list.forEach(function(cell){
            if(typeof cell.value!=="number")return;
            var t=hi>lo?(cell.value-lo)/(hi-lo):0.5;
            if(!cell.cf)cell.cf={};
            if(!cell.cf.fill)cell.cf.fill=CVX.colorScaleAt(stops,t);
            cfApplied++;cfNote("applied","colorScale");
          });
        }else if(rule.type==="dataBar"&&rule.dataBar&&nums.length){
          var dlo=CVX.cfvoValue(rule.dataBar.cfvos[0]||{type:"min"},nums);
          var dhi=CVX.cfvoValue(rule.dataBar.cfvos[1]||{type:"max"},nums);
          list.forEach(function(cell){
            if(typeof cell.value!=="number")return;
            cell.bar={frac:dhi>dlo?(cell.value-dlo)/(dhi-dlo):0,color:rule.dataBar.color};
            cfApplied++;cfNote("applied","dataBar");
          });
        }else if(rule.type==="iconSet"&&rule.iconSet&&nums.length){
          var thresholds=rule.iconSet.cfvos.map(function(v){return CVX.cfvoValue(v,nums);});
          var count=thresholds.length;
          list.forEach(function(cell){
            if(typeof cell.value!=="number")return;
            var bucket=CVX.iconBucket(cell.value,thresholds.slice(1));
            cell.icon={bucket:bucket,count:count,color:CVX.iconColor(bucket,count)};
            cfApplied++;cfNote("applied","iconSet");
          });
        }else if(rule.type==="top10"&&nums.length){
          var sorted=nums.slice().sort(function(a,b){return rule.bottom?a-b:b-a;});
          var k=rule.percent?Math.max(1,Math.ceil(nums.length*rule.rank/100)):rule.rank;
          var cutoff=sorted[Math.min(k,sorted.length)-1];
          list.forEach(function(cell){
            if(typeof cell.value!=="number")return;
            if(rule.bottom?cell.value<=cutoff:cell.value>=cutoff)applyDxf(cell,rule);});
        }else if(rule.type==="aboveAverage"&&nums.length){
          var avg=nums.reduce(function(a,b){return a+b;},0)/nums.length;
          list.forEach(function(cell){
            if(typeof cell.value!=="number")return;
            var hit=rule.aboveAverage
              ?(rule.equalAverage?cell.value>=avg:cell.value>avg)
              :(rule.equalAverage?cell.value<=avg:cell.value<avg);
            if(hit)applyDxf(cell,rule);});
        }else if(rule.type==="duplicateValues"||rule.type==="uniqueValues"){
          var counts={};
          list.forEach(function(cell){
            var key=typeof cell.value+":"+cell.display;counts[key]=(counts[key]||0)+1;});
          list.forEach(function(cell){
            var key=typeof cell.value+":"+cell.display;
            var hit=rule.type==="duplicateValues"?counts[key]>1:counts[key]===1;
            if(hit&&cell.display!=="")applyDxf(cell,rule);});
        }else if(rule.type==="containsText"){
          var needle=rule.text.toLowerCase();
          list.forEach(function(cell){
            var hay=String(cell.display||"").toLowerCase(),hit=false;
            if(rule.operator==="containsText")hit=hay.indexOf(needle)>=0;
            else if(rule.operator==="notContains")hit=hay.indexOf(needle)<0;
            else if(rule.operator==="beginsWith")hit=hay.indexOf(needle)===0;
            else if(rule.operator==="endsWith")hit=hay.slice(-needle.length)===needle;
            if(hit)applyDxf(cell,rule);});
        }else if(rule.type==="expression"&&rule.formulas.length){
          var base=rule.ranges[0]||{r1:0,c1:0};
          var getCell=function(r,c){var cell=cells[r+","+c];return cell?cell.value:null;};
          /* probe once: unsupported formulas are skipped, not half-applied */
          CVX.evalCfFormula(rule.formulas[0],getCell,base.r1,base.c1,base.r1,base.c1);
          list.forEach(function(cell){
            var v=CVX.evalCfFormula(rule.formulas[0],getCell,base.r1,base.c1,cell.r,cell.c);
            if(v===true||(typeof v==="number"&&v!==0))applyDxf(cell,rule);});
        }else{
          cfNote("skipped",rule.type);
        }
      }catch(e){cfNote("skipped",rule.type);}
    });
    var pa=printAreas[String(si)]?CVX.parseRange(String(printAreas[String(si)]).split("!").pop().replace(/'/g,"")):null;
    sheets.push({name:name,cells:cells,maxR:maxR,maxC:maxC,merges:merges,colWidths:colWidths,
      printArea:pa,orientation:pageSetup?pageSetup.getAttribute("orientation"):"",
      fitToWidth:pageSetup?+pageSetup.getAttribute("fitToWidth")||0:0,fitToPage:!!fitToPage,
      cfApplied:cfApplied,cfStats:cfStats,charts:[],sheetPath:path});
  }
  if(!sheets.length)throw new Error("No worksheets were found in this file.");
  /* charts: sheet -> drawing -> chart XML, cached series only */
  for(var ci=0;ci<sheets.length;ci++){
    try{
      var sp=sheets[ci].sheetPath;
      var relPath=sp.replace(/^(.*\/)([^/]+)$/,"$1_rels/$2.rels");
      var relFile=zip.file(relPath);if(!relFile)continue;
      var relDoc=new DOMParser().parseFromString(await relFile.async("string"),"application/xml");
      var drawingTarget="";
      Array.prototype.forEach.call(relDoc.getElementsByTagName("Relationship"),function(r){
        if(/\/drawing$/.test(r.getAttribute("Type")||""))drawingTarget=r.getAttribute("Target")||"";});
      if(!drawingTarget)continue;
      var sheetDir=sp.slice(0,sp.lastIndexOf("/")+1);
      function resolveRel(fromDir,target){
        if(target.charAt(0)==="/")return target.slice(1);
        var parts=(fromDir+target).split("/"),out=[];
        parts.forEach(function(x){if(x==="..")out.pop();else if(x&&x!==".")out.push(x);});
        return out.join("/");
      }
      var drawingPath=resolveRel(sheetDir,drawingTarget);
      var dRelFile=zip.file(drawingPath.replace(/^(.*\/)([^/]+)$/,"$1_rels/$2.rels"));
      if(!dRelFile)continue;
      var dRelDoc=new DOMParser().parseFromString(await dRelFile.async("string"),"application/xml");
      var chartTargets=[];
      Array.prototype.forEach.call(dRelDoc.getElementsByTagName("Relationship"),function(r){
        if(/\/chart$/.test(r.getAttribute("Type")||""))chartTargets.push(r.getAttribute("Target")||"");});
      var drawingDir=drawingPath.slice(0,drawingPath.lastIndexOf("/")+1);
      for(var ct=0;ct<chartTargets.length;ct++){
        var chartFile=zip.file(resolveRel(drawingDir,chartTargets[ct]));
        if(!chartFile)continue;
        var parsed=CVX.parseChartXml(await chartFile.async("string"));
        if(parsed)sheets[ci].charts.push(parsed);
      }
    }catch(e){/* a broken chart never blocks the sheet itself */}
  }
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
      if(cell&&cell.bar&&cell.bar.frac>0)
        page.drawRectangle({x:x+1,y:y-spanH+1,width:Math.max(1,(spanW-2)*Math.min(1,cell.bar.frac)),
          height:spanH-2,color:rgbOf(cell.bar.color||"#638ec6")});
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
      if(cell&&cell.icon)
        page.drawEllipse({x:x+8,y:y-spanH/2,xScale:4,yScale:4,color:rgbOf(cell.icon.color)});
      x+=w;
    }
    y-=rh;
  }
  return {doc:doc,pages:pages,landscape:landscape};
};
async function readWorkbookSheets(file){
  var ext=(file.name.split(".").pop()||"").toLowerCase();
  var buf=await file.arrayBuffer();
  if(ext==="xlsx"||ext==="xlsm")return {sheets:await readXlsxFull(buf),ext:ext};
  if(ext==="xls"||ext==="ods"||ext==="csv"||ext==="tsv"){
    await OFFICE.load("xlsx");
    if(typeof XLSX==="undefined")throw new Error("The spreadsheet engine didn't load — reload the page.");
    return {sheets:CVX.sheetsFromSheetJs(XLSX,buf,ext,file.name),ext:ext};
  }
  throw new Error("\u201c"+file.name+"\u201d is not a spreadsheet this tool reads. Bring .xlsx, .xlsm, .xls, .ods or .csv.");
}
var CF_LABELS={cellIs:"cell-value",colorScale:"colour-scale",dataBar:"data-bar",
  iconSet:"icon-set (simplified dots)",top10:"top-10",aboveAverage:"above/below-average",
  duplicateValues:"duplicate",uniqueValues:"unique",containsText:"text",
  expression:"formula",timePeriod:"date-period"};
async function runXlsxPdfBatch(){
  var files=currentFiles();
  if(!files.length){msg("Choose a spreadsheet file first.",false);return;}
  busy(true);msg("Converting on this device\u2026",true);
  try{
    var outs=[],totalSheets=0,cfApplied={},cfSkipped={},chartTotal=0,legacyFiles=0;
    var wantCharts=chk("cvXlsxCharts");
    for(var i=0;i<files.length;i++){
      var f=files[i];
      var read=await readWorkbookSheets(f);
      var sheets=read.sheets;
      if(read.ext!=="xlsx"&&read.ext!=="xlsm")legacyFiles++;
      var picked=pickedSheets(f,sheets);
      if(!picked.length)throw new Error("No sheets are ticked for \u201c"+f.name+"\u201d. Tick at least one sheet in the list above.");
      var doc=await PDFLib.PDFDocument.create();
      for(var s2=0;s2<picked.length;s2++){
        var sh=sheets[picked[s2]];
        if(sh.cfStats){
          Object.keys(sh.cfStats.applied).forEach(function(k){
            cfApplied[k]=(cfApplied[k]||0)+sh.cfStats.applied[k];});
          Object.keys(sh.cfStats.skipped).forEach(function(k){
            cfSkipped[k]=(cfSkipped[k]||0)+sh.cfStats.skipped[k];});
        }
        await CVX.sheetToPdf(sh,{doc:doc,paper:val("cvXlsxPaper","a4"),orientation:val("cvXlsxOrient","auto"),
          fit:val("cvXlsxFit","width"),usePrintArea:chk("cvXlsxPrintArea"),sheetTitle:picked.length>1,pageNumbers:chk("cvXlsxNums")});
        if(wantCharts&&sh.charts)for(var ch=0;ch<sh.charts.length;ch++){
          await CVX.chartToPdf(doc,sh.charts[ch],{paper:val("cvXlsxPaper","a4")});
          chartTotal++;
        }
      }
      totalSheets+=picked.length;
      doc.setTitle(CVX.toWinAnsi(baseName(f.name)));
      doc.setProducer("Stackpile");
      var bytes=await doc.save();if(typeof verifyPdfBytes==="function")bytes=verifyPdfBytes(bytes);
      outs.push({name:baseName(f.name)+".pdf",blob:new Blob([bytes],{type:"application/pdf"}),pages:doc.getPageCount()});
    }
    if(outs.length===1)dlBlob(outs[0].blob,outs[0].name);
    else await zipOf(outs,"excel-to-pdf.zip");
    var cfParts=Object.keys(cfApplied).map(function(k){
      return cfApplied[k]+" "+(CF_LABELS[k]||k);});
    var lines=[totalSheets+" sheet(s) \u00b7 "+outs.reduce(function(a,o){return a+o.pages;},0)+
      " page(s). Formatted values, bold/colour fills, merged cells, column widths and print areas are honoured"+
      (cfParts.length?" \u00b7 conditional formatting applied: "+cfParts.join(", "):"")+
      (chartTotal?" \u00b7 "+chartTotal+" chart(s) redrawn from their cached values on their own page(s)":"")+"."];
    var skipParts=Object.keys(cfSkipped).map(function(k){
      return (CF_LABELS[k]||k)+" ("+cfSkipped[k]+" rule(s))";});
    if(skipParts.length)lines.push("Conditional formatting not applied: "+skipParts.join(", ")+
      " \u2014 those rules are named here rather than silently dropped.");
    if(legacyFiles)lines.push("Legacy .xls/.ods/.csv files are read for values, number formats, merged cells and column widths; their fills, conditional formatting and charts do not carry over (the .xlsx path keeps those).");
    lines.push("Honest limits: charts are redrawn from cached values, not Excel's own rendering; images, pivot tables and exact Excel fonts do not carry over; formulas show their last calculated values.");
    resultCard({title:"Converted \u2014 "+(outs.length===1?outs[0].name:outs.length+" PDFs in excel-to-pdf.zip")+" ready",
      lines:lines,
      next:[["pdf-merge","Merge these PDFs"],["xlsx-csv","Sheet to CSV instead"]],
      carryBlob:outs[0].blob,carryName:outs[0].name});
    msg("Done \u2014 tap the Download button below.",true);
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
    var sheets=(await readWorkbookSheets(f)).sheets;
    sheetPickCache[f.name+"|"+f.size]=sheets.map(function(s){return s.name;});
    box.innerHTML="<label class=\"f\">Sheets to include ("+esc(f.name)+")</label>"+
      sheets.map(function(s,i){
        return "<label style=\"display:block;padding:3px 0\"><input type=\"checkbox\" data-cv-sheet=\""+i+"\" checked> "+
          esc(s.name)+" <span class=\"mono\" style=\"font-size:.8rem\">("+(s.maxR+1)+" rows × "+(s.maxC+1)+" cols"+
          (s.printArea?", print area set":"")+(s.merges.length?", "+s.merges.length+" merged":"")+
          (s.charts&&s.charts.length?", "+s.charts.length+" chart(s)":"")+")</span></label>";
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
           "Run OCR first to give it a text layer (it reads the first 20 pages), then come back — or use the Visual engine, which works from page pictures. PDF to Word, PDF to Excel and Extract Text now OCR scanned pages in-tool."],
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
  /* Batch B4: shared reader gives OCR fallback for scanned pages;
     page range comes from cvPageRange via b4Range. */
  var data=await b4ReadPdf(file,{ruled:detect!=="whitespace"});
  var sheets=[],tableCount=0,ruledPages=0,mergedTotal=0;
  function gridToSheet(name,grid,merges){
    var rows=grid.map(function(r){return r.map(function(s){
      if(!typed)return s;
      var tv=CVX.typedValue(s);return tv;
    });});
    sheets.push({name:name.slice(0,31),rows:rows,merges:merges||[]});
    mergedTotal+=(merges||[]).length;
  }
  function offsetMerges(merges,rowOff){
    return (merges||[]).map(function(m){
      return {s:{r:m.s.r+rowOff,c:m.s.c},e:{r:m.e.r+rowOff,c:m.e.c}};});
  }
  for(var i=0;i<data.pages.length;i++){
    var pg=data.pages[i],rows=pg.rows;
    var ruled=detect!=="whitespace"?pg.ruled:null;
    var tables;
    if(ruled){
      ruledPages++;
      var bounds=ruled.slice(0,-1).map(function(x){return x+2;});
      var grid=CVX.rowsToGrid(rows,bounds);
      var mm=CVX.tableMerges(rows,bounds,grid);
      tables=[{rows:rows,grid:mm.grid,bounds:bounds,merges:mm.merges}];
    }else{
      tables=CVX.attachMergedHeaders(CVX.detectTables(rows)).map(function(t){
        if(t.prose||!t.grid[0]||t.grid[0].length<2)return t;
        var m2=CVX.tableMerges(t.rows,t.bounds,t.grid);
        return {rows:t.rows,grid:m2.grid,bounds:t.bounds,merges:m2.merges,prose:t.prose};
      });
    }
    var realTables=tables.filter(function(t){return !t.prose&&t.grid[0]&&t.grid[0].length>=2;});
    tableCount+=realTables.length;
    if(layout==="page"){
      var all=[],merges=[];
      tables.forEach(function(t){
        merges=merges.concat(offsetMerges(t.merges,all.length));
        t.grid.forEach(function(r){all.push(r);});all.push([]);
      });
      gridToSheet("Page "+pg.n,all,merges);
    }else if(layout==="one"){
      if(!sheets.length)sheets.push({name:"Extracted",rows:[],merges:[]});
      var sh=sheets[0];
      tables.forEach(function(t){
        sh.merges=sh.merges.concat(offsetMerges(t.merges,sh.rows.length));
        mergedTotal+=(t.merges||[]).length;
        t.grid.forEach(function(r){
          sh.rows.push(r.map(function(s){return typed?CVX.typedValue(s):s;}));});
        sh.rows.push([]);
      });
    }else{
      var ti=0;
      tables.forEach(function(t){
        if(t.prose&&!chk("cvXlProse"))return;
        ti++;
        gridToSheet("P"+pg.n+" "+(t.prose?"Text":"Table "+ti),t.grid,t.merges);
      });
      if(!tables.length)gridToSheet("Page "+pg.n,[]);
    }
  }
  if(data.totalChars<10)
    throw new Error("No readable text found in "+file.name+(data.ocrOn?" even with the OCR fallback":" — tick the OCR fallback to read scanned pages here")
      +", so no empty spreadsheet was made. If it is a scan, pick the page language and try again; if it is damaged, try Repair PDF.");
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
  var xdata=X.write(wb,{bookType:"xlsx",type:"array"});
  var blob=new Blob([xdata],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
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
  var lines=[sheets.length+" sheet(s) · "+tableCount+" table(s) detected across "+data.pages.length+" page(s)"+
           (ruledPages?" · ruled-line grid used on "+ruledPages+" page(s)":" · whitespace column detection")+
           (mergedTotal?" · "+mergedTotal+" merged cell(s) kept as real Excel merges":"")+
           (typed?" · numbers, money, percents and dates stored as real typed values":" · values stored as text")+
           ". CSV: first sheet alone, or all "+csvFiles.length+" sheet(s) as a ZIP of CSVs, from the buttons above.",
           "Check the result before you trust it: borderless tables are detected by spacing and can still scramble, and prose lines are "+(chk("cvXlProse")?"kept on their own sheets.":"left out (tick “include prose” to keep them).")];
  b4OcrNote(data).forEach(function(n){lines.push(n);});
  resultCard({title:"Converted — "+outName+" ready",lines:lines,
    next:[["sheet-studio","Open in Sheet Studio"],["ocr","OCR a scanned PDF"]],
    carryBlob:blob,carryName:outName});
  msg("Done — "+outName+" is ready below.",true);
}

/* ============================================================ Batch B4
   Text fidelity + OCR fallback: PDF -> Word with real headings, tables
   (merged cells), lists and embedded images; Extract Text reading and
   layout modes; PDF -> Excel merged-cell emission; in-tool OCR fallback
   for pages with no text layer (Word / Excel / Text), unified with the
   Searchable PDF cap. Own design and copy; everything on this device. */
/*SPB4-PURE-START*/
CVX.OCR_CAP=20;
/* Batch output names: same-basename inputs (two report.pdf) must not
   collide in the ZIP or overwrite each other as downloads. First keeps
   the name, later ones get " (2)", " (3)" before the extension. */
CVX.dedupeNames=function(names){
 var seen={},out=[];
 (names||[]).forEach(function(name){
  var n=String(name||"file"),candidate=n,k=2;
  var dot=n.lastIndexOf(".");
  var stem=dot>0?n.slice(0,dot):n,ext=dot>0?n.slice(dot):"";
  while(seen[candidate.toLowerCase()]){candidate=stem+" ("+(k++)+")"+ext;}
  seen[candidate.toLowerCase()]=1;out.push(candidate);
 });
 return out;
};
CVX.xmlEsc=function(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g,"");};
CVX.medianSize=function(rows){
  var sizes=[];(rows||[]).forEach(function(r){if(r.size)sizes.push(r.size);});
  sizes.sort(function(a,b){return a-b;});
  return sizes.length?sizes[Math.floor(sizes.length/2)]:11;
};
/* Heading level from font size against the page median. Short lines only:
   a long line in a big font is a banner or pull-quote, not a heading. */
CVX.headingLevel=function(size,median,text){
  var t=String(text||"").trim();
  if(!t||t.length>140||!median)return 0;
  var ratio=size/median;
  if(ratio>=1.55)return 1;
  if(ratio>=1.3)return 2;
  if(ratio>=1.15&&t.length<=90)return 3;
  return 0;
};
CVX.listMarker=function(text){
  var t=String(text||"").trim();
  var m=/^([•·▪◦\-–—*])\s+(.+)$/.exec(t);
  if(m)return {kind:"bullet",text:m[2]};
  m=/^(\d{1,3})[.)]\s+(.+)$/.exec(t);
  if(m)return {kind:"number",n:+m[1],text:m[2]};
  return null;
};
/* Merged cells from geometry: a cell whose ink starts in column c and
   runs well into later columns, while no other cell in the row starts in
   those columns, is a horizontal merge. Returns SheetJS-style ranges and
   a grid copy with spanned cells cleared. bounds = column start x list. */
CVX.tableMerges=function(rows,bounds,grid){
  var merges=[],out=(grid||[]).map(function(r){return r.slice();});
  if(!bounds||bounds.length<2)return {merges:merges,grid:out};
  (rows||[]).forEach(function(r,ri){
    var starts={};
    r.cells.forEach(function(c){
      var best=0,bd=1e9;
      bounds.forEach(function(b,i){var d=Math.abs(c.x-b);if(d<bd){bd=d;best=i;}});
      starts[best]=c;
    });
    r.cells.forEach(function(c){
      var c0=0,bd=1e9;
      bounds.forEach(function(b,i){var d=Math.abs(c.x-b);if(d<bd){bd=d;c0=i;}});
      var end=c.x+(c.w||0),c1=c0;
      for(var i=c0+1;i<bounds.length;i++){
        if(end>bounds[i]+8&&!starts[i])c1=i;else break;
      }
      if(c1>c0&&out[ri]&&String(out[ri][c0]||"").trim()){
        merges.push({s:{r:ri,c:c0},e:{r:ri,c:c1}});
        for(var j=c0+1;j<=c1;j++)if(out[ri])out[ri][j]="";
      }
    });
  });
  /* drop overlaps (keep the first) */
  var seen={},clean=[];
  merges.forEach(function(m){
    for(var c=m.s.c;c<=m.e.c;c++){var k=m.s.r+":"+c;if(seen[k])return;}
    for(var c2=m.s.c;c2<=m.e.c;c2++)seen[m.s.r+":"+c2]=1;
    clean.push(m);
  });
  return {merges:clean,grid:out};
};
/* A merged header row has one wide cell, so table detection sees it as
   prose. Attach such a row to the table below it when its ink spans at
   least two of that table's columns. */
CVX.attachMergedHeaders=function(tables){
  var out=[];
  (tables||[]).forEach(function(t){
    var prev=out[out.length-1];
    if(prev&&prev.prose&&prev.rows.length>=1
       &&prev.rows[prev.rows.length-1].cells.length===1
       &&!t.prose&&t.bounds&&t.bounds.length>=2&&t.grid&&t.grid[0]&&t.grid[0].length>=2){
      var head=prev.rows[prev.rows.length-1],c=head.cells[0];
      if(Math.abs(c.x-t.bounds[0])<=24&&c.x+(c.w||0)>t.bounds[1]+8){
        var headRow=new Array(t.grid[0].length).fill("");
        headRow[0]=head.text.trim();
        t={rows:[head].concat(t.rows),grid:[headRow].concat(t.grid),
           bounds:t.bounds,prose:false};
        if(prev.rows.length===1)out.pop();
        else{prev.rows=prev.rows.slice(0,-1);prev.grid=prev.grid.slice(0,-1);}
      }
    }
    out.push(t);
  });
  return out;
};
/* Rows -> document blocks. tables (from CVX.detectTables) segment the
   page in order: real tables become table blocks with merges, prose rows
   become headings / lists / paragraphs with wrapped lines rejoined. */
CVX.rowsToBlocks=function(rows,tables,median){
  var blocks=[],para=null,prevRow=null;
  function flush(){if(para){blocks.push({t:"p",text:para});para=null;}}
  function proseRow(r){
    var t=r.text.trim();if(!t)return;
    var lvl=CVX.headingLevel(r.size,median,t);
    var li=lvl?null:CVX.listMarker(t);
    if(lvl){flush();blocks.push({t:"h"+lvl,text:t});}
    else if(li){flush();blocks.push({t:"li",kind:li.kind,text:li.text});}
    else{
      var gap=prevRow?prevRow.y-r.y:0;
      var newPara=!para||gap>(r.size||11)*1.9||
        (prevRow&&Math.abs((prevRow.size||11)-(r.size||11))>1.5);
      if(newPara){flush();para=t;}
      else para=para.replace(/-$/,"")+( /-$/.test(para)?"":" ")+t;
    }
    prevRow=r;
  }
  CVX.attachMergedHeaders(tables||[]).forEach(function(tb){
    if(tb.prose||!tb.grid||!tb.grid[0]||tb.grid[0].length<2||tb.rows.length<2){
      tb.rows.forEach(proseRow);return;
    }
    flush();prevRow=null;
    var mm=CVX.tableMerges(tb.rows,tb.bounds,tb.grid);
    blocks.push({t:"table",grid:mm.grid,merges:mm.merges});
  });
  flush();
  return blocks;
};
/* Reading-order text: wrapped lines rejoined, headings and lists kept
   on their own lines, tables as tab-separated rows. */
CVX.readingText=function(rows,tables,median){
  var blocks=CVX.rowsToBlocks(rows,tables,median),out=[];
  blocks.forEach(function(b){
    if(b.t==="table")b.grid.forEach(function(r){out.push(r.join("\t").replace(/\t+$/,""));});
    else if(b.t==="li")out.push((b.kind==="number"?"1. ":"• ")+b.text);
    else out.push(b.text);
    out.push("");
  });
  return out.join("\n").replace(/\n{3,}/g,"\n\n").trim();
};
/* Layout text (pdftotext -layout style): x positions become spaces so
   columns stay side by side; vertical gaps become blank lines. */
CVX.layoutText=function(rows,pageW){
  if(!rows||!rows.length)return "";
  var median=CVX.medianSize(rows),charW=Math.max(2.5,median*0.5);
  var minX=1e9;rows.forEach(function(r){r.cells.forEach(function(c){if(c.x<minX)minX=c.x;});});
  if(minX===1e9)minX=0;
  var out=[],prevY=null;
  rows.forEach(function(r){
    if(prevY!==null){
      var gap=prevY-r.y;
      var blanks=Math.max(0,Math.min(3,Math.round(gap/(median*1.35))-1));
      for(var i=0;i<blanks;i++)out.push("");
    }
    var line="";
    r.cells.forEach(function(c){
      var col=Math.max(0,Math.round((c.x-minX)/charW));
      if(line.length<col)line+=new Array(col-line.length+1).join(" ");
      else if(line&&!/\s$/.test(line))line+=" ";
      line+=c.s;
    });
    out.push(line.replace(/\s+$/,""));
    prevY=r.y;
  });
  return out.join("\n");
};
/* OCR words (bbox in canvas pixels, y from top) -> pageRows shape.
   sx/sy map canvas pixels to PDF points; pageH in points. */
CVX.ocrWordsToRows=function(words,sx,sy,pageH){
  var items=(words||[]).filter(function(w){
    return w&&String(w.text||"").trim()&&w.bbox&&w.bbox.x1>w.bbox.x0&&w.bbox.y1>w.bbox.y0;
  }).map(function(w){
    var size=Math.max(6,(w.bbox.y1-w.bbox.y0)*sy);
    return {str:String(w.text).trim(),transform:[size,0,0,size,w.bbox.x0*sx,pageH-w.bbox.y1*sy],
      width:(w.bbox.x1-w.bbox.x0)*sx,height:size};
  });
  return CVX.pageRows(items,pageH);
};
/* DOCX parts. blocks: h1/h2/h3/p/li/table{grid,merges}/image{rel,w,h}
   (w/h in EMU)/pagebreak. */
CVX.docxStylesXml=function(){
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
  +'<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
  +'<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="22"/></w:rPr></w:rPrDefault></w:docDefaults>'
  +'<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>'
  +'<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="360" w:after="160"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="36"/><w:color w:val="26190E"/></w:rPr></w:style>'
  +'<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="300" w:after="120"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:sz w:val="30"/><w:color w:val="26190E"/></w:rPr></w:style>'
  +'<w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="100"/><w:outlineLvl w:val="2"/></w:pPr><w:rPr><w:b/><w:sz w:val="26"/><w:color w:val="26190E"/></w:rPr></w:style>'
  +'<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:style>'
  +'<w:style w:type="table" w:styleId="TableGrid"><w:name w:val="Table Grid"/><w:tblPr><w:tblBorders>'
  +["top","left","bottom","right","insideH","insideV"].map(function(e){
      return '<w:'+e+' w:val="single" w:sz="6" w:space="0" w:color="B8A88F"/>';}).join("")
  +'</w:tblBorders></w:tblPr></w:style>'
  +'</w:styles>';
};
CVX.docxDocumentXml=function(blocks){
  function para(text,style){
    return '<w:p>'+(style?'<w:pPr><w:pStyle w:val="'+style+'"/></w:pPr>':"")
      +'<w:r><w:t xml:space="preserve">'+CVX.xmlEsc(text)+"</w:t></w:r></w:p>";
  }
  var body=(blocks||[]).map(function(b){
    if(b.t==="pagebreak")return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
    if(b.t==="h1")return para(b.text,"Heading1");
    if(b.t==="h2")return para(b.text,"Heading2");
    if(b.t==="h3")return para(b.text,"Heading3");
    if(b.t==="li")return para((b.kind==="number"?"1.  ":"•  ")+b.text,"ListParagraph");
    if(b.t==="mono"){
      return String(b.text||"").split("\n").map(function(line){
        return '<w:p><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr>'
          +'<w:r><w:rPr><w:rFonts w:ascii="Consolas" w:hAnsi="Consolas"/><w:sz w:val="16"/></w:rPr>'
          +'<w:t xml:space="preserve">'+CVX.xmlEsc(line||" ")+"</w:t></w:r></w:p>";
      }).join("");
    }
    if(b.t==="image"){
      return '<w:p><w:r><w:drawing>'
        +'<wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" distT="0" distB="0" distL="0" distR="0">'
        +'<wp:extent cx="'+b.w+'" cy="'+b.h+'"/><wp:docPr id="'+b.id+'" name="Image '+b.id+'"/>'
        +'<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">'
        +'<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="'+b.id+'" name="image'+b.id+'.png"/><pic:cNvPicPr/></pic:nvPicPr>'
        +'<pic:blipFill><a:blip r:embed="'+b.rel+'" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>'
        +'<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+b.w+'" cy="'+b.h+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>'
        +'</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>';
    }
    if(b.t==="table"){
      var cols=0;b.grid.forEach(function(r){cols=Math.max(cols,r.length);});
      var span={};
      (b.merges||[]).forEach(function(m){span[m.s.r+":"+m.s.c]=m.e.c-m.s.c+1;});
      var covered={};
      (b.merges||[]).forEach(function(m){for(var c=m.s.c+1;c<=m.e.c;c++)covered[m.s.r+":"+c]=1;});
      var rowsXml=b.grid.map(function(r,ri){
        var cells="";
        for(var c=0;c<cols;c++){
          if(covered[ri+":"+c])continue;
          var sp=span[ri+":"+c]||1;
          cells+='<w:tc><w:tcPr>'+(sp>1?'<w:gridSpan w:val="'+sp+'"/>':"")+'</w:tcPr>'
            +para(r[c]==null?"":String(r[c]))+"</w:tc>";
        }
        return "<w:tr>"+cells+"</w:tr>";
      }).join("");
      return '<w:tbl><w:tblPr><w:tblStyle w:val="TableGrid"/><w:tblW w:w="0" w:type="auto"/></w:tblPr>'
        +rowsXml+"</w:tbl>"+para("");
    }
    return para(b.text||"");
  }).join("");
  if(!body)body=para("(No extractable text was found in this PDF.)");
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
    +'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'
    +body+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr></w:body></w:document>';
};
/* ToUnicode CMap for the invisible OCR layer: CID i+1 -> chars[i], so
   non-Latin scripts search and copy as themselves (rendering mode 3,
   no glyphs drawn). Same approach as Scan PDF's layer. */
CVX.unicodeCmap=function(chars){
  function hex(n,len){var s=n.toString(16).toUpperCase();while(s.length<len)s="0"+s;return s;}
  var cmap="/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n"
    +"/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n"
    +"/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n"
    +"1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n";
  for(var start=0;start<chars.length;start+=100){
    var slice=chars.slice(start,start+100);
    cmap+=slice.length+" beginbfchar\n";
    slice.forEach(function(ch,j){
      var u="";for(var i=0;i<ch.length;i++)u+=hex(ch.charCodeAt(i),4);
      cmap+="<"+hex(start+j+1,4)+"> <"+u+">\n";
    });
    cmap+="endbfchar\n";
  }
  return cmap+"endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend\n";
};
CVX.cidMap=function(allWords){
  var map={},chars=[];
  (allWords||[]).forEach(function(w){
    var text=String((w&&w.text)||""),i=0;
    while(i<text.length){
      var cp=text.codePointAt(i),ch=String.fromCodePoint(cp);i+=ch.length;
      if(!map[ch]){map[ch]=chars.length+1;chars.push(ch);}
    }
  });
  return {map:map,chars:chars};
};
CVX.cidEncode=function(text,cid){
  function hex(n){var s=n.toString(16).toUpperCase();while(s.length<4)s="0"+s;return s;}
  var out="",i=0;text=String(text||"");
  while(i<text.length){
    var cp=text.codePointAt(i),ch=String.fromCodePoint(cp);i+=ch.length;
    out+=hex(cid.map[ch]||0);
  }
  return out;
};
/*SPB4-PURE-END*/

/* Invisible Unicode text layer for a pdf-lib document (Searchable PDF).
   Returns {placed} per page via draw(); null when pdf-lib low-level
   objects are unavailable, so callers fall back to Helvetica. */
CVX.unicodeLayer=function(doc,allWords){
  try{
    if(typeof PDFLib==="undefined"||!PDFLib.PDFName||!PDFLib.PDFString||!doc.context||!doc.context.flateStream)return null;
    var cid=CVX.cidMap(allWords);
    if(!cid.chars.length||cid.chars.length>65000)return null;
    var cmapRef=doc.context.register(doc.context.flateStream(CVX.unicodeCmap(cid.chars)));
    var descriptorRef=doc.context.register(doc.context.obj({
      Type:"FontDescriptor",FontName:"StackpileOCR",Flags:4,
      FontBBox:[-100,-300,1200,1000],ItalicAngle:0,
      Ascent:800,Descent:-200,CapHeight:700,StemV:80}));
    var descendantRef=doc.context.register(doc.context.obj({
      Type:"Font",Subtype:"CIDFontType2",BaseFont:"StackpileOCR",
      CIDSystemInfo:{Registry:PDFLib.PDFString.of("Adobe"),
        Ordering:PDFLib.PDFString.of("Identity"),Supplement:0},
      FontDescriptor:descriptorRef,CIDToGIDMap:"Identity",DW:500}));
    var fontRef=doc.context.register(doc.context.obj({
      Type:"Font",Subtype:"Type0",BaseFont:"StackpileOCR",
      Encoding:"Identity-H",DescendantFonts:[descendantRef],ToUnicode:cmapRef}));
    return {draw:function(page,words,rect,imgW,imgH){
      var sx=rect.w/imgW,sy=rect.h/imgH,placed=0;
      var clean=(words||[]).map(function(w){
        return {text:String(w.text||"").replace(/[\u0000-\u001F\u007F]/g,"").trim(),bbox:w.bbox};
      }).filter(function(w){return w.text&&w.bbox&&w.bbox.x1>w.bbox.x0&&w.bbox.y1>w.bbox.y0;});
      if(!clean.length||!page.node||typeof page.node.addContentStream!=="function")return 0;
      var resources=page.node.Resources();
      if(!resources){resources=doc.context.obj({});page.node.set(PDFLib.PDFName.of("Resources"),resources);}
      var fontDict=resources.lookup(PDFLib.PDFName.of("Font"));
      if(!fontDict){fontDict=doc.context.obj({});resources.set(PDFLib.PDFName.of("Font"),fontDict);}
      fontDict.set(PDFLib.PDFName.of("FspOcr"),fontRef);
      var ops=clean.map(function(w){
        var fs=Math.max(4,(w.bbox.y1-w.bbox.y0)*sy);
        var x=rect.x+w.bbox.x0*sx,y=rect.y+rect.h-w.bbox.y1*sy;
        var widthPt=Math.max(1,(w.bbox.x1-w.bbox.x0)*sx);
        var est=Math.max(1,fs*0.5*w.text.length);
        var tz=Math.max(10,Math.min(500,widthPt/est*100));
        placed++;
        return "BT /FspOcr "+fs.toFixed(2)+" Tf 3 Tr "+tz.toFixed(1)+" Tz 1 0 0 1 "
          +x.toFixed(2)+" "+y.toFixed(2)+" Tm <"+CVX.cidEncode(w.text,cid)+"> Tj ET";
      });
      var ref=doc.context.register(doc.context.flateStream(ops.join("\n")));
      page.node.addContentStream(ref);
      return placed;
    }};
  }catch(e){return null;}
};
window.SPB4={OCR_CAP:CVX.OCR_CAP,unicodeLayer:CVX.unicodeLayer};

/* ---- shared page reader with OCR fallback ---- */
function b4Range(total){
  var raw=(val("fpRange","")||val("cvPageRange","")||"").trim();
  if(!raw)return Array.from({length:total},function(_,i){return i+1;});
  if(typeof spParsePages==="function"){
    var parsed=spParsePages(raw,total);
    if(parsed.error)throw new Error(parsed.error);
    if(!parsed.pages.length)throw new Error("That page range does not match this PDF ("+total+" page(s)). Use something like 1-3, 5.");
    return parsed.pages;
  }
  return pageRange(total);
}
function b4OcrOpts(){
  var toggle=el("b4Ocr");
  return {on:!toggle||!!toggle.checked,lang:val("b4OcrLang","eng")||"eng"};
}
async function b4RenderCanvas(page,scale){
  var vp=page.getViewport({scale:scale});
  var cv=document.createElement("canvas");
  cv.width=Math.max(1,Math.floor(vp.width));cv.height=Math.max(1,Math.floor(vp.height));
  var g=cv.getContext("2d");g.fillStyle="#ffffff";g.fillRect(0,0,cv.width,cv.height);
  await page.render({canvasContext:g,viewport:vp}).promise;
  return cv;
}
async function b4PageImages(pdf,page,pageNum,cap){
  /* Embedded raster images in paint order with their page position
     (CTM tracking), as PNG blobs for the Word file. */
  var out=[];
  try{
    var OPS=pdfjsLib.OPS,opl=await page.getOperatorList();
    var ctm=[1,0,0,1,0,0],stack=[];
    function mul(m,n){return [m[0]*n[0]+m[1]*n[2],m[0]*n[1]+m[1]*n[3],
      m[2]*n[0]+m[3]*n[2],m[2]*n[1]+m[3]*n[3],m[4]*n[0]+m[5]*n[2]+n[4],m[4]*n[1]+m[5]*n[3]+n[5]];}
    for(var oi=0;oi<opl.fnArray.length&&out.length<cap;oi++){
      var fn=opl.fnArray[oi],args=opl.argsArray[oi]||[];
      if(fn===OPS.save)stack.push(ctm.slice());
      else if(fn===OPS.restore)ctm=stack.pop()||[1,0,0,1,0,0];
      else if(fn===OPS.transform)ctm=mul(args,ctm);
      else if(fn===OPS.paintImageXObject||fn===OPS.paintInlineImageXObject){
        var nm=args[0],obj=null;
        if(fn===OPS.paintInlineImageXObject)obj=nm;
        else{
          var store=(typeof nm==="string"&&nm.indexOf("g_")===0&&pdf.commonObjs)?pdf.commonObjs:page.objs;
          obj=await Promise.race([
            new Promise(function(res){try{store.get(nm,function(o){res(o);});}catch(e){res(null);}}),
            new Promise(function(res){setTimeout(function(){res(null);},8000);})]);
        }
        if(!obj||(!obj.bitmap&&!(obj.data&&obj.width)))continue;
        if(obj.width<24||obj.height<24)continue;
        var cv=document.createElement("canvas");cv.width=obj.width;cv.height=obj.height;
        var g=cv.getContext("2d");
        if(obj.bitmap)g.drawImage(obj.bitmap,0,0);
        else{
          var img=g.createImageData(obj.width,obj.height),src=obj.data,kind=obj.kind;
          var comps=kind===3?4:kind===2?3:Math.max(1,Math.round(src.length/(obj.width*obj.height)));
          if(kind===1){
            var rowBytes=Math.ceil(obj.width/8);
            for(var y=0;y<obj.height;y++)for(var x=0;x<obj.width;x++){
              var bit=(src[y*rowBytes+(x>>3)]>>(7-(x&7)))&1,v=bit?255:0,o=(y*obj.width+x)*4;
              img.data[o]=img.data[o+1]=img.data[o+2]=v;img.data[o+3]=255;
            }
          }else{
            for(var i2=0;i2<obj.width*obj.height;i2++){
              img.data[i2*4]=src[i2*comps];
              img.data[i2*4+1]=comps>1?src[i2*comps+1]:src[i2*comps];
              img.data[i2*4+2]=comps>2?src[i2*comps+2]:src[i2*comps];
              img.data[i2*4+3]=comps>3?src[i2*comps+3]:255;
            }
          }
          g.putImageData(img,0,0);
        }
        var blob=await new Promise(function(res){cv.toBlob(res,"image/png");});
        if(!blob)continue;
        /* image unit square under the CTM: top edge y in PDF points */
        var topY=Math.max(ctm[5],ctm[5]+ctm[3],ctm[5]+ctm[1],ctm[5]+ctm[1]+ctm[3]);
        var dispW=Math.max(24,Math.abs(ctm[0])+Math.abs(ctm[2]));
        var dispH=Math.max(18,Math.abs(ctm[3])+Math.abs(ctm[1]));
        out.push({blob:blob,w:obj.width,h:obj.height,top:topY,dispW:dispW,dispH:dispH,page:pageNum});
      }
    }
  }catch(e){/* images are best-effort; text still converts */}
  return out;
}
async function b4ReadPdf(file,opts){
  opts=opts||{};
  var pdf=await openPdf(file);
  try{
    var pages=b4Range(pdf.numPages),out=[],ocrDone=[],ocrSkipped=[],empty=[];
    var ocr=b4OcrOpts(),ocrCount=0,imagesLeft=opts.images?50:0;
    var ocrBudget=opts.ocrBudget||{left:CVX.OCR_CAP}; /* shared across a batch: cap is per run, as labelled */
    for(var i=0;i<pages.length;i++){
      var n=pages[i],page=await pdf.getPage(n),vp=page.getViewport({scale:1});
      var tc=await page.getTextContent();
      var rows=CVX.pageRows(tc.items,vp.height);
      var chars=rows.map(function(r){return r.text;}).join("").replace(/\s/g,"").length;
      var usedOcr=false;
      if(chars<10){
        if(ocr.on&&ocrBudget.left>0){
          if(typeof Tesseract==="undefined")
            throw new Error("Page "+n+" has no text layer and the OCR engine didn't load — check your connection and reload, or untick the OCR fallback to convert the text pages only.");
          msg("Page "+n+" looks scanned — running OCR on it here ("+(CVX.OCR_CAP-ocrBudget.left+1)+" of up to "+CVX.OCR_CAP+" OCR pages this run; allow 10–60 seconds per page)…",true);
          var scale=Math.min(2.5,Math.max(1.5,2000/Math.max(vp.width,vp.height)));
          var cv=await b4RenderCanvas(page,scale);
          var res=await Tesseract.recognize(cv,ocr.lang);
          var words=(res&&res.data&&res.data.words)||[];
          rows=CVX.ocrWordsToRows(words,vp.width/cv.width,vp.height/cv.height,vp.height);
          chars=rows.map(function(r){return r.text;}).join("").replace(/\s/g,"").length;
          usedOcr=true;ocrCount++;ocrBudget.left--;ocrDone.push(n);
          cv.width=cv.height=1;
        }else if(ocr.on){ocrSkipped.push(n);}
      }
      if(chars<10)empty.push(n);
      var entry={n:n,w:vp.width,h:vp.height,rows:rows,chars:chars,ocr:usedOcr,images:[],ruled:null};
      if(opts.ruled&&!usedOcr){try{entry.ruled=await ruledBoundaries(page);}catch(e){}}
      if(imagesLeft>0&&!usedOcr){
        entry.images=await b4PageImages(pdf,page,n,imagesLeft);
        imagesLeft-=entry.images.length;
      }
      out.push(entry);
    }
    return {pages:out,total:pdf.numPages,ocrDone:ocrDone,ocrSkipped:ocrSkipped,
      empty:empty,ocrOn:ocr.on,lang:ocr.lang,
      totalChars:out.reduce(function(a,p){return a+p.chars;},0)};
  }finally{try{pdf.destroy();}catch(e){}}
}
function b4OcrNote(data){
  var notes=[];
  if(data.ocrDone.length)
    notes.push("OCR fallback read scanned page(s) "+data.ocrDone.join(", ")
      +" in this tool — proofread names, numbers and totals there, OCR is weakest exactly on those.");
  if(data.ocrSkipped.length)
    notes.push("⚠ Page(s) "+data.ocrSkipped.join(", ")+" also look scanned but were not OCR'd: the fallback reads up to "
      +CVX.OCR_CAP+" scanned pages per run (10–60 seconds each). Split the PDF or convert a page range to cover the rest.");
  else if(data.empty.length&&!data.ocrOn)
    notes.push("Page(s) "+data.empty.join(", ")+" have no text layer and OCR fallback is off, so they contribute nothing. Tick it to read scanned pages here.");
  else if(data.empty.length&&data.ocrDone.length)
    notes.push("Page(s) "+data.empty.join(", ")+" still yielded almost no text even after OCR — they may be blank, faint or rotated.");
  return notes;
}
async function b4DocxBlob(blocks,images){
  if(typeof JSZip==="undefined")throw new Error("The ZIP library didn't load — a .docx is a ZIP package, so check your connection and reload.");
  var zip=new JSZip(),rels="",ct="";
  (images||[]).forEach(function(im,i){
    zip.file("word/media/image"+(i+1)+".png",im.blob);
    rels+='<Relationship Id="'+im.rel+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image'+(i+1)+'.png"/>';
  });
  if((images||[]).length)ct='<Default Extension="png" ContentType="image/png"/>';
  zip.file("[Content_Types].xml",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+ct+'<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>');
  zip.file("_rels/.rels",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  zip.file("word/_rels/document.xml.rels",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'+rels+"</Relationships>");
  zip.file("word/styles.xml",CVX.docxStylesXml());
  zip.file("word/document.xml",CVX.docxDocumentXml(blocks));
  return zip.generateAsync({type:"blob",mimeType:"application/vnd.openxmlformats-officedocument.wordprocessingml.document"});
}
async function b4ConvertWordOne(file,pageBreaks,ocrBudget){
  var data=await b4ReadPdf(file,{images:true,ocrBudget:ocrBudget});
  if(data.totalChars<10)return {data:data,blob:null};
  var blocks=[],images=[],stats={h:0,tables:0,merged:0,paras:0};
  var allRows=[];data.pages.forEach(function(p){allRows=allRows.concat(p.rows);});
  var median=CVX.medianSize(allRows);
  data.pages.forEach(function(p,pi){
    if(pi>0&&pageBreaks)blocks.push({t:"pagebreak"});
    var tables=CVX.detectTables(p.rows);
    var pageBlocks=CVX.rowsToBlocks(p.rows,tables,median);
    /* interleave images by vertical position: rows carry y (PDF points
       from bottom); a block's anchor is approximate, so images slot in
       by comparing top against the page's row span in order. */
    var imgBlocks=p.images.map(function(im){
      var maxW=468*9525; /* 6.5 inch text width in EMU */
      var wEmu=Math.round(Math.min(maxW,Math.max(48,im.dispW)*9525));
      var hEmu=Math.round(wEmu*(im.dispH/Math.max(1,im.dispW)));
      var rec={blob:im.blob,rel:"rIdImg"+(images.length+1)};
      images.push(rec);
      return {t:"image",rel:rec.rel,id:images.length,w:wEmu,h:hEmu,top:im.top};
    });
    if(imgBlocks.length&&p.rows.length){
      var topY=p.rows[0].y,bottomY=p.rows[p.rows.length-1].y,span=Math.max(1,topY-bottomY);
      imgBlocks.forEach(function(ib){
        var frac=Math.max(0,Math.min(1,(topY-ib.top)/span));
        var at=Math.min(pageBlocks.length,Math.round(frac*pageBlocks.length));
        pageBlocks.splice(at,0,ib);
      });
    }else{
      imgBlocks.forEach(function(ib){pageBlocks.push(ib);});
    }
    pageBlocks.forEach(function(b){
      if(/^h[123]$/.test(b.t))stats.h++;
      else if(b.t==="table"){stats.tables++;stats.merged+=(b.merges||[]).length;}
      else if(b.t==="p"||b.t==="li")stats.paras++;
      blocks.push(b);
    });
  });
  var blob=await b4DocxBlob(blocks,images);
  return {data:data,blob:blob,stats:stats,images:images.length,name:baseName(file.name)+".docx"};
}
CVX.wordModeLabel=function(mode){
  return {editable:"Editable — headings, tables, lists and images rebuilt",
    exact:"Exact — layout-faithful monospace text, columns kept by spacing",
    picture:"Picture-perfect — each page as a full-page image (not editable or searchable)"}[mode]
    ||"Editable — headings, tables, lists and images rebuilt";
};
async function b4ConvertWordExact(file,ocrBudget){
  var data=await b4ReadPdf(file,{ocrBudget:ocrBudget});
  if(data.totalChars<10)return {data:data,blob:null};
  var blocks=[];
  data.pages.forEach(function(p,pi){
    if(pi>0)blocks.push({t:"pagebreak"});
    blocks.push({t:"mono",text:CVX.layoutText(p.rows,p.w)});
  });
  var blob=await b4DocxBlob(blocks,[]);
  return {data:data,blob:blob,stats:{h:0,tables:0,merged:0,paras:data.pages.length},
    images:0,name:baseName(file.name)+"-exact.docx",mode:"exact"};
}
async function b4ConvertWordPicture(file){
  var pdf=await openPdf(file);
  try{
    var pages=b4Range(pdf.numPages),blocks=[],images=[];
    for(var i=0;i<pages.length;i++){
      var page=await pdf.getPage(pages[i]);
      var vp=page.getViewport({scale:1});
      var scale=Math.min(2.5,Math.max(1,1600/Math.max(vp.width,vp.height)));
      var cv=await b4RenderCanvas(page,scale);
      var blob=await new Promise(function(res){cv.toBlob(res,"image/png");});
      if(!blob)throw new Error("Could not render page "+pages[i]+" as an image.");
      if(i>0)blocks.push({t:"pagebreak"});
      var rec={blob:blob,rel:"rIdImg"+(images.length+1)};
      images.push(rec);
      var wEmu=468*9525,hEmu=Math.round(wEmu*(vp.height/Math.max(1,vp.width)));
      blocks.push({t:"image",rel:rec.rel,id:images.length,w:wEmu,h:hEmu});
      cv.width=cv.height=1;
    }
    var out=await b4DocxBlob(blocks,images);
    return {data:{pages:pages.map(function(n){return {n:n};}),total:pdf.numPages,
      ocrDone:[],ocrSkipped:[],empty:[],ocrOn:false,totalChars:1},
      blob:out,stats:{h:0,tables:0,merged:0,paras:0},images:images.length,
      name:baseName(file.name)+"-picture.docx",mode:"picture"};
  }finally{try{pdf.destroy();}catch(e){}}
}
async function runPdfWordB4(files,pageBreaks){
  var outs=[],notes=[],failed=[],ocrBudget={left:CVX.OCR_CAP};
  var wordMode=val("b4WordMode","editable");
  if(["editable","exact","picture"].indexOf(wordMode)<0)wordMode="editable";
  for(var i=0;i<files.length;i++){
    try{
      var r=wordMode==="exact"?await b4ConvertWordExact(files[i],ocrBudget)
        :wordMode==="picture"?await b4ConvertWordPicture(files[i])
        :await b4ConvertWordOne(files[i],pageBreaks,ocrBudget);
      if(!r.blob){failed.push(files[i].name+" — no readable text found"+(r.data.ocrOn?" even with OCR fallback":" (OCR fallback is off)"));continue;}
      outs.push(r);
      b4OcrNote(r.data).forEach(function(n){notes.push(files.length>1?files[i].name+": "+n:n);});
    }catch(e){failed.push(files[i].name+" — "+(e.message||e));}
  }
  if(!outs.length)
    throw new Error("Nothing converted. "+failed.join(" · ")
      +". If these are scans, keep the OCR fallback ticked and pick the page language; otherwise try Repair PDF on a damaged file.");
  CVX.dedupeNames(outs.map(function(r){return r.name;})).forEach(function(n,i){outs[i].name=n;});
  outs.forEach(function(r){dlBlob(r.blob,r.name);});
  if(outs.length>1&&typeof JSZip!=="undefined"){
    var zip=new JSZip();outs.forEach(function(r){zip.file(r.name,r.blob);});
    var zb=await zip.generateAsync({type:"blob"});
    dlBlob(zb,"pdf-to-word.zip",{label:"⬇ Download all "+outs.length+" Word files (pdf-to-word.zip, "+fmtB(zb.size)+")"});
  }
  var lines=outs.map(function(r){
    return "<strong>"+esc(r.name)+"</strong> — "+r.data.pages.length+" page(s) · "
      +r.stats.h+" heading(s), "+r.stats.paras+" paragraph/list line(s), "
      +r.stats.tables+" table(s)"+(r.stats.merged?" ("+r.stats.merged+" merged cell(s) kept)":"")
      +", "+r.images+" image(s) · "+fmtB(r.blob.size)+".";
  });
  lines.push("Mode: "+CVX.wordModeLabel(wordMode)+".");
  if(wordMode==="editable")lines.push("Headings, tables and images are rebuilt from the page — a clean re-layout, not a photocopy: exact fonts, columns and floating boxes can differ, and borderless tables are detected by spacing, so check them.");
  else if(wordMode==="exact")lines.push("Exact mode keeps columns and spacing with monospace text — it looks closest to the page layout, but headings/tables are plain spaced text, not Word structures. Use Editable to restyle.");
  else lines.push("Picture-perfect mode embeds each page as an image: it looks exactly like the PDF, but the text cannot be edited, searched or copied. Use Editable for real Word text.");
  notes.forEach(function(n){lines.push(n);});
  failed.forEach(function(f){lines.push("⚠ Not converted: "+esc(f));});
  resultCard({warn:!!failed.length||notes.some(function(n){return n.indexOf("⚠")===0;}),
    title:"Converted to Word — "+outs.length+" file(s) ready",lines:lines,
    next:[["docx-pdf","Turn Word back into PDF"],["pdf-tables","Tables to Excel instead"]],
    carryBlob:outs[0].blob,carryName:outs[0].name});
  msg("Done — "+outs.length+" Word file(s) ready below.",true);
}
async function runPdfTextB4(files){
  var mode=val("b4TextMode","reading");
  var markers=chk("b4TextMarkers");
  var outs=[],notes=[],failed=[],preview="",ocrBudget={left:CVX.OCR_CAP};
  for(var i=0;i<files.length;i++){
    try{
      var data=await b4ReadPdf(files[i],{ocrBudget:ocrBudget});
      if(data.totalChars<10){failed.push(files[i].name+" — no readable text found"+(data.ocrOn?" even with OCR fallback":" (OCR fallback is off)"));continue;}
      var allRows=[];data.pages.forEach(function(p){allRows=allRows.concat(p.rows);});
      var median=CVX.medianSize(allRows);
      var parts=data.pages.map(function(p){
        var text=mode==="layout"?CVX.layoutText(p.rows,p.w)
          :CVX.readingText(p.rows,CVX.detectTables(p.rows),median);
        return (markers?"----- Page "+p.n+" -----\n":"")+text;
      });
      var plain=parts.join("\n\n");
      var name=baseName(files[i].name)+".txt";
      outs.push({name:name,text:plain,pages:data.pages.length,
        words:(plain.match(/\S+/g)||[]).length,chars:plain.length});
      if(!preview)preview=plain;
      b4OcrNote(data).forEach(function(n){notes.push(files.length>1?files[i].name+": "+n:n);});
    }catch(e){failed.push(files[i].name+" — "+(e.message||e));}
  }
  if(!outs.length)
    throw new Error("No text extracted. "+failed.join(" · ")
      +". If these are scans, keep the OCR fallback ticked and pick the page language.");
  CVX.dedupeNames(outs.map(function(o){return o.name;})).forEach(function(n,i){outs[i].name=n;});
  outs.forEach(function(o){dlBlob(new Blob([o.text],{type:"text/plain;charset=utf-8"}),o.name);});
  if(outs.length>1&&typeof JSZip!=="undefined"){
    var zip=new JSZip();outs.forEach(function(o){zip.file(o.name,o.text);});
    var zb=await zip.generateAsync({type:"blob"});
    dlBlob(zb,"pdf-to-text.zip",{label:"⬇ Download all "+outs.length+" text files (pdf-to-text.zip, "+fmtB(zb.size)+")"});
  }
  say('<label class="f">Extracted text ('+(mode==="layout"?"layout":"reading")+' mode'+(outs.length>1?", first file":"")+')</label>'
    +'<textarea class="out" id="b4TxtOut" readonly style="min-height:260px">'+esc(preview)+'</textarea>'
    +'<div class="actions"><button type="button" class="act2" id="b4TxtCopy">Copy text</button></div>');
  var copyBtn=el("b4TxtCopy");
  if(copyBtn)copyBtn.addEventListener("click",function(){
    function doneCopy(){copyBtn.textContent="Copied ✓";setTimeout(function(){copyBtn.textContent="Copy text";},1600);}
    if(navigator.clipboard&&navigator.clipboard.writeText)
      navigator.clipboard.writeText(preview).then(doneCopy,function(){var ta=el("b4TxtOut");if(ta){ta.select();try{document.execCommand("copy");}catch(e){}}doneCopy();});
    else{var ta=el("b4TxtOut");if(ta){ta.select();try{document.execCommand("copy");}catch(e){}}doneCopy();}
  });
  var lines=outs.map(function(o){
    return "<strong>"+esc(o.name)+"</strong> — "+o.words.toLocaleString()+" words · "
      +o.chars.toLocaleString()+" characters from "+o.pages+" page(s).";
  });
  lines.push(mode==="layout"
    ?"Layout mode keeps columns side by side with spaces — open it in a monospace font or it will look ragged. Reading mode rejoins wrapped lines instead."
    :"Reading mode rejoins wrapped lines into paragraphs and puts table rows on tab-separated lines. Layout mode keeps columns side by side instead.");
  notes.forEach(function(n){lines.push(n);});
  failed.forEach(function(f){lines.push("⚠ Not converted: "+esc(f));});
  resultCard({warn:!!failed.length,title:"Extracted text — "+outs.length+" file(s) ready",lines:lines,
    next:[["pdf-word","Convert to Word instead"],["ocr-search-pdf","Make a scan searchable"]]});
  msg("Done — text extracted locally, "+outs.length+" file(s) ready below.",true);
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
  var outs=[],chapterTotal=0,bookmarkTotal=0,formats={};
  for(var fi=0;fi<files.length;fi++){
    var file=files[fi];
    var ext=(file.name.split(".").pop()||"").toLowerCase();
    var isFb2=ext==="fb2",isEpub=ext==="epub",isMobi=ext==="mobi"||ext==="azw"||ext==="azw3";
    if(ext==="kfx")
      throw new Error("“"+file.name+"” is a KFX book, a different Kindle container this reader cannot open. Convert it to EPUB first, for example with Calibre, then bring the EPUB.");
    if(!isFb2&&!isEpub&&!isMobi)
      throw new Error("“"+file.name+"” is not an EPUB, FB2, MOBI or AZW ebook.");
    formats[ext.toUpperCase()]=(formats[ext.toUpperCase()]||0)+1;
    var chapters=[],title=baseName(file.name),author="",coverHtml="",annotationHtml="";
    if(isMobi){
      var book=CVX.parseMobi(new Uint8Array(await file.arrayBuffer()),file.name);
      title=book.title||title;author=book.author||"";chapters=book.chapters;
      if(book.coverUri&&chk("cvBookCover"))
        coverHtml='<p><img src="'+book.coverUri+'" alt="Cover"></p>';
    }else if(isFb2){
      var fb2=CVX.fb2ToBook(await file.text());
      title=fb2.title||title;author=fb2.author||"";chapters=fb2.chapters;
      if(fb2.annotation)annotationHtml=fb2.annotation;
      if(fb2.coverUri&&chk("cvBookCover"))
        coverHtml='<p><img src="'+fb2.coverUri+'" alt="Cover"></p>';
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
      var creatorEl=opf.getElementsByTagName("dc:creator")[0];
      if(creatorEl)author=creatorEl.textContent.trim();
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
        var ext2=(path.split(".").pop()||"").toLowerCase();
        var mime={png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",gif:"image/gif",svg:"image/svg+xml"}[ext2];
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
    var wantMarks=chk("cvBookMarks");
    var blocks=[];
    if(coverHtml)blocks=blocks.concat(CVX.htmlBlocks(coverHtml));
    blocks.push({t:"h1",level:1,runs:[{s:title,b:true}],
      bookmark:wantMarks?{title:title,level:1}:null});
    if(author)blocks.push({t:"p",runs:[{s:"by "+author,i:true}]});
    if(annotationHtml)blocks=blocks.concat(CVX.htmlBlocks(annotationHtml));
    if(chk("cvBookToc")&&chapters.length>1){
      blocks.push({t:"h2",level:2,runs:[{s:"Contents",b:true}],
        bookmark:wantMarks?{title:"Contents",level:1}:null});
      chapters.forEach(function(ch,i){
        blocks.push({t:"p",runs:[{s:(i+1)+". "+(ch.title||"Chapter "+(i+1))}]});
      });
    }
    chapters.forEach(function(ch,i){
      blocks.push({t:"pb"});
      var chapName=ch.title||"Chapter "+(i+1);
      if(ch.title)blocks.push({t:"h1",level:1,runs:[{s:ch.title,b:true}],
        bookmark:wantMarks?{title:chapName,level:1}:null});
      var chapBlocks=CVX.htmlBlocks(ch.html);
      if(!ch.title&&wantMarks&&chapBlocks.length)
        chapBlocks[0].bookmark={title:chapName,level:1};
      /* sub-headings inside a chapter become nested bookmarks */
      if(wantMarks)chapBlocks.forEach(function(b){
        if((b.t==="h2"||b.t==="h3")&&!b.bookmark){
          var text=(b.runs||[]).map(function(r){return r.s||"";}).join("").trim();
          if(text)b.bookmark={title:text,level:b.t==="h2"?2:3};
        }
      });
      blocks=blocks.concat(chapBlocks);
    });
    var out=await CVX.htmlToPdf(blocks,{
      theme:val("cvBookTheme","cream"),paper:val("cvBookPaper","a4"),
      margin:margin,baseSize:parseFloat(val("cvBookFont","11.5")),
      pageNumbers:chk("cvBookNums"),docTitle:title,docAuthor:author,
      bookmarks:wantMarks});
    bookmarkTotal+=out.outline||0;
    outs.push({name:baseName(file.name)+".pdf",blob:new Blob([out.bytes],{type:"application/pdf"}),
      pages:out.pages,images:out.stats.images});
  }
  if(outs.length===1)dlBlob(outs[0].blob,outs[0].name);
  else await zipOf(outs,"ebooks-to-pdf.zip");
  var fmtText=Object.keys(formats).map(function(k){return formats[k]+" "+k;}).join(", ");
  resultCard({title:"Converted — "+(outs.length===1?outs[0].name:outs.length+" PDFs in ebooks-to-pdf.zip")+" ready",
    lines:[fmtText+" · "+chapterTotal+" chapter(s) · "+outs.reduce(function(a,o){return a+o.pages;},0)+" page(s) · "+
           outs.reduce(function(a,o){return a+o.images;},0)+" image(s) embedded"+
           (bookmarkTotal?" · "+bookmarkTotal+" PDF bookmark(s) in the outline":"")+
           ". Cover, contents list and chapter breaks are kept; the text is reflowed to your font and margins.",
           "Honest limits: the publisher's exact layout and fonts do not carry over. MOBI/AZW books are read in their MOBI6 form; KF8-only AZW3, HUFF/CDIC-compressed and DRM-protected books are refused plainly — no DRM stripping."],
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

/* ============================================================ Batch B10
   Format honesty tail: MOBI/AZW (MOBI6) parser with honest KF8/HUFF/DRM
   refusals, structured FB2, CBZ options, PDF outline bookmarks, HTML
   by-URL (disclosed fetch), Excel .xls/.ods/.csv inputs, redrawn charts
   and wider conditional formatting. Own design and copy; no invented
   fidelity — every redraw/simplification is named in the result. */
/*SPB10-PURE-START*/
/* ---- tiny XML tree parser (FB2 + chart XML; no DOM needed) ---- */
CVX.parseXml=function(str){
  str=String(str||"");var i=0,n=str.length;
  function decode(s){return s.replace(/&#x([0-9a-fA-F]+);/g,function(m,h){return String.fromCodePoint(parseInt(h,16));})
    .replace(/&#(\d+);/g,function(m,d){return String.fromCodePoint(+d);})
    .replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&apos;/g,"'")
    .replace(/&nbsp;/g,"\u00a0").replace(/&amp;/g,"&");}
  function parseNodes(endTag){
    var nodes=[];
    while(i<n){
      if(str.startsWith("<!--",i)){var e=str.indexOf("-->",i);i=e<0?n:e+3;continue;}
      if(str.startsWith("<![CDATA[",i)){var e2=str.indexOf("]]>",i);nodes.push({text:str.slice(i+9,e2<0?n:e2)});i=e2<0?n:e2+3;continue;}
      if(str.startsWith("<?",i)){var e3=str.indexOf("?>",i);i=e3<0?n:e3+2;continue;}
      if(str.startsWith("<!",i)){var e4=str.indexOf(">",i);i=e4<0?n:e4+1;continue;}
      if(str.startsWith("</",i)){var e5=str.indexOf(">",i);var tag=str.slice(i+2,e5<0?n:e5).trim();i=e5<0?n:e5+1;
        if(endTag&&tag===endTag)return nodes;continue;}
      if(str[i]==="<"){
        var m=/^<([A-Za-z_][\w:.-]*)/.exec(str.slice(i,i+80));
        if(!m){nodes.push({text:"<"});i++;continue;}
        var name=m[1];i+=m[0].length;var attrs={};
        while(i<n){
          while(i<n&&/\s/.test(str[i]))i++;
          if(str.startsWith("/>",i)){i+=2;nodes.push({tag:name,attrs:attrs,children:[]});name=null;break;}
          if(str[i]===">"){i++;break;}
          var am=/^([\w:.-]+)\s*=\s*("([^"]*)"|'([^']*)')/.exec(str.slice(i));
          if(am){attrs[am[1]]=decode(am[3]!=null?am[3]:am[4]||"");i+=am[0].length;}
          else{var bm=/^[\w:.-]+/.exec(str.slice(i));if(bm){attrs[bm[0]]="";i+=bm[0].length;}else i++;}
        }
        if(name){var kids=parseNodes(name);nodes.push({tag:name,attrs:attrs,children:kids});}
        continue;
      }
      var lt=str.indexOf("<",i);if(lt<0)lt=n;
      var txt=decode(str.slice(i,lt));if(txt)nodes.push({text:txt});i=lt;
    }
    return nodes;
  }
  var roots=parseNodes(null).filter(function(x){return x.tag;});
  return roots[0]||null;
};
CVX.xmlLocal=function(tag){return String(tag||"").split(":").pop().toLowerCase();};
CVX.xmlKids=function(node,name){return (node&&node.children||[]).filter(function(c){return c.tag&&CVX.xmlLocal(c.tag)===name;});};
CVX.xmlFirst=function(node,name){var k=CVX.xmlKids(node,name);return k[0]||null;};
CVX.xmlText=function(node){
  if(!node)return "";
  return (node.children||[]).map(function(c){return c.text!=null?c.text:CVX.xmlText(c);}).join("");
};
CVX.xmlFindAll=function(node,name,out){
  out=out||[];if(!node||!node.children)return out;
  node.children.forEach(function(c){
    if(c.tag&&CVX.xmlLocal(c.tag)===name)out.push(c);
    if(c.tag)CVX.xmlFindAll(c,name,out);
  });
  return out;
};
CVX.xmlAttr=function(node,name){
  if(!node||!node.attrs)return "";
  if(node.attrs[name]!=null)return node.attrs[name];
  var keys=Object.keys(node.attrs);
  for(var i=0;i<keys.length;i++)if(CVX.xmlLocal(keys[i])===name)return node.attrs[keys[i]];
  return "";
};

/* ---- FB2: structure-preserving conversion to chapters of HTML ---- */
CVX.fb2ToBook=function(xml){
  var root=CVX.parseXml(xml);
  if(!root||CVX.xmlLocal(root.tag)!=="fictionbook")
    throw new Error("That file could not be parsed as FB2 (no FictionBook root element).");
  var binaries={};
  CVX.xmlKids(root,"binary").forEach(function(b){
    var id=CVX.xmlAttr(b,"id"),ct=CVX.xmlAttr(b,"content-type")||"image/jpeg";
    var data=CVX.xmlText(b).replace(/\s+/g,"");
    if(id&&data)binaries[id]="data:"+ct+";base64,"+data;
  });
  var title="",author="",annotation="";
  var desc=CVX.xmlFirst(root,"description");
  var ti=desc&&CVX.xmlFirst(desc,"title-info");
  if(ti){
    var bt=CVX.xmlFirst(ti,"book-title");if(bt)title=CVX.xmlText(bt).trim();
    author=CVX.xmlKids(ti,"author").map(function(a){
      return ["first-name","middle-name","last-name"].map(function(p){
        var e=CVX.xmlFirst(a,p);return e?CVX.xmlText(e).trim():"";}).filter(Boolean).join(" ");
    }).filter(Boolean).join(", ");
    var ann=CVX.xmlFirst(ti,"annotation");if(ann)annotation=fb2Inline(ann,binaries,0);
    var cover=CVX.xmlFirst(ti,"coverpage");
    var cimg=cover&&CVX.xmlFindAll(cover,"image")[0];
    var coverUri=cimg?binaries[CVX.xmlAttr(cimg,"href").replace(/^#/,"")]||"":"";
  }
  function fb2Inline(node,bins,depth){
    return (node.children||[]).map(function(c){
      if(c.text!=null)return esc(c.text);
      var t=CVX.xmlLocal(c.tag),inner=fb2Inline(c,bins,depth+1);
      if(t==="emphasis")return "<em>"+inner+"</em>";
      if(t==="strong")return "<strong>"+inner+"</strong>";
      if(t==="sub")return "<sub>"+inner+"</sub>";
      if(t==="sup")return "<sup>"+inner+"</sup>";
      if(t==="strikethrough")return "<s>"+inner+"</s>";
      if(t==="code")return "<code>"+inner+"</code>";
      if(t==="a"){var href=CVX.xmlAttr(c,"href");
        return /^https?:/i.test(href)?'<a href="'+esc(href)+'">'+inner+"</a>":inner;}
      if(t==="image"){var uri=bins[CVX.xmlAttr(c,"href").replace(/^#/,"")];
        return uri?'<img src="'+uri+'" alt="">':"[image]";}
      if(t==="empty-line")return "<br>";
      if(t==="p")return "<p>"+inner+"</p>";
      if(t==="v")return inner+"<br>";
      return inner;
    }).join("");
  }
  function sectionHtml(sec,level){
    var out="";
    (sec.children||[]).forEach(function(c){
      if(c.text!=null){if(c.text.trim())out+="<p>"+esc(c.text.trim())+"</p>";return;}
      var t=CVX.xmlLocal(c.tag);
      if(t==="title"){var h=Math.min(3,level+1);
        out+="<h"+h+">"+fb2Inline(c,binaries,0).replace(/<\/?p>/g," ")+"</h"+h+">";}
      else if(t==="section")out+=sectionHtml(c,level+1);
      else if(t==="p")out+="<p>"+fb2Inline(c,binaries,0)+"</p>";
      else if(t==="subtitle")out+="<h3>"+fb2Inline(c,binaries,0)+"</h3>";
      else if(t==="epigraph"||t==="cite")out+="<blockquote>"+fb2Blocks(c,level)+"</blockquote>";
      else if(t==="poem")out+="<blockquote>"+fb2Blocks(c,level)+"</blockquote>";
      else if(t==="stanza")out+="<p>"+fb2Inline(c,binaries,0)+"</p>";
      else if(t==="text-author")out+="<p><em>"+fb2Inline(c,binaries,0)+"</em></p>";
      else if(t==="image"){var uri=binaries[CVX.xmlAttr(c,"href").replace(/^#/,"")];
        out+=uri?'<p><img src="'+uri+'" alt=""></p>':"<p>[image]</p>";}
      else if(t==="table"){
        out+="<table>"+CVX.xmlKids(c,"tr").map(function(tr){
          return "<tr>"+(tr.children||[]).filter(function(x){return x.tag;}).map(function(td){
            var tag=CVX.xmlLocal(td.tag)==="th"?"th":"td";
            return "<"+tag+">"+fb2Inline(td,binaries,0)+"</"+tag+">";}).join("")+"</tr>";
        }).join("")+"</table>";}
      else if(t==="empty-line")out+="<p></p>";
      else out+=fb2Blocks(c,level);
    });
    return out;
  }
  function fb2Blocks(node,level){
    var out="";
    (node.children||[]).forEach(function(c){
      if(c.text!=null){if(c.text.trim())out+="<p>"+esc(c.text.trim())+"</p>";return;}
      var t=CVX.xmlLocal(c.tag);
      if(t==="p")out+="<p>"+fb2Inline(c,binaries,0)+"</p>";
      else if(t==="stanza")out+="<p>"+fb2Inline(c,binaries,0)+"</p>";
      else if(t==="subtitle")out+="<h3>"+fb2Inline(c,binaries,0)+"</h3>";
      else if(t==="text-author")out+="<p><em>"+fb2Inline(c,binaries,0)+"</em></p>";
      else if(t==="section")out+=sectionHtml(c,level+1);
      else out+=fb2Blocks(c,level);
    });
    return out;
  }
  var chapters=[],notesHtml="";
  CVX.xmlKids(root,"body").forEach(function(body){
    var bname=(CVX.xmlAttr(body,"name")||"").toLowerCase();
    var secs=CVX.xmlKids(body,"section");
    if(bname==="notes"||bname==="comments"){
      notesHtml=secs.map(function(s){return sectionHtml(s,1);}).join("");
      return;
    }
    var lead=(body.children||[]).filter(function(c){return !(c.tag&&CVX.xmlLocal(c.tag)==="section");});
    var leadHtml=lead.map(function(c){
      if(c.text!=null)return c.text.trim()?"<p>"+esc(c.text.trim())+"</p>":"";
      var t=CVX.xmlLocal(c.tag);
      if(t==="title")return "";
      if(t==="epigraph")return "<blockquote>"+fb2Blocks(c,1)+"</blockquote>";
      if(t==="image"){var uri=binaries[CVX.xmlAttr(c,"href").replace(/^#/,"")];
        return uri?'<p><img src="'+uri+'" alt=""></p>':"";}
      return fb2Blocks({children:[c]},1);
    }).join("");
    if(leadHtml.replace(/<[^>]+>/g,"").trim()||/<img/.test(leadHtml))
      chapters.push({title:"",html:leadHtml});
    secs.forEach(function(sec){
      var tEl=CVX.xmlFirst(sec,"title");
      var t=tEl?CVX.xmlText(tEl).replace(/\s+/g," ").trim():"";
      var html=sectionHtml(sec,1);
      /* the chapter heading is added by the caller; drop its duplicate */
      html=html.replace(/^\s*<h2>[\s\S]*?<\/h2>/,"");
      if(html.replace(/<[^>]+>/g,"").trim()||/<img/.test(html))
        chapters.push({title:t,html:html});
    });
  });
  if(notesHtml.replace(/<[^>]+>/g,"").trim())
    chapters.push({title:"Notes",html:notesHtml.replace(/^\s*<h2>[\s\S]*?<\/h2>/,"")});
  return {title:title,author:author,annotation:annotation,
    coverUri:(typeof coverUri!=="undefined"?coverUri:""),chapters:chapters,
    images:Object.keys(binaries).length};
};

/* ---- MOBI / AZW (MOBI6): PalmDB + PalmDOC, honest refusals ---- */
CVX.palmDocDecompress=function(bytes){
  var out=[],i=0;
  while(i<bytes.length){
    var b=bytes[i++];
    if(b===0){out.push(0);}
    else if(b>=1&&b<=8){for(var k=0;k<b&&i<bytes.length;k++)out.push(bytes[i++]);}
    else if(b<=0x7f){out.push(b);}
    else if(b<=0xbf){
      if(i>=bytes.length)break;
      var b2=bytes[i++];
      var dist=((b<<8)|b2)>>3&0x7ff,len=(b2&7)+3;
      var start=out.length-dist;
      if(dist===0||start<0)throw new Error("corrupt PalmDOC back-reference");
      for(var j=0;j<len;j++)out.push(out[start+j]);
    }else{out.push(0x20);out.push(b^0x80);}
  }
  return new Uint8Array(out);
};
function mobiTrailingSize(data,flags){
  var size=0,test=flags>>1;
  while(test){
    if(test&1){
      var v=0,shift=0,found=false;
      for(var i=data.length-1;i>=Math.max(0,data.length-4);i--){
        var byte=data[i];
        v|=(byte&0x7f)<<shift;shift+=7;
        if(byte&0x80){found=true;break;}
      }
      if(found)size+=v;
    }
    test>>=1;
  }
  if(flags&1){
    var last=data[data.length-1-size]||0;
    size+=(last&3)+1;
  }
  return Math.min(size,data.length);
}
CVX.parseMobi=function(buf,fileName){
  var bytes=buf instanceof Uint8Array?buf:new Uint8Array(buf);
  var dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  function str(off,len){var s="";for(var i=0;i<len;i++){var c=bytes[off+i];if(!c)break;s+=String.fromCharCode(c);}return s;}
  function u16(off){return dv.getUint16(off,false);}
  function u32(off){return dv.getUint32(off,false);}
  if(bytes.length<78)throw new Error("“"+fileName+"” is too small to be a MOBI/AZW book.");
  var type=str(60,4),creator=str(64,4);
  if(type!=="BOOK"||creator!=="MOBI")
    throw new Error("“"+fileName+"” is not a MOBI/AZW book (its PalmDB type is "+(type||"?")+"/"+(creator||"?")+"). KFX and other Kindle containers cannot be read here — convert to EPUB first, for example with Calibre.");
  var nRec=u16(76);
  if(nRec<1||78+nRec*8>bytes.length)throw new Error("“"+fileName+"” has a damaged record table.");
  var offsets=[];
  for(var r=0;r<nRec;r++)offsets.push(u32(78+r*8));
  function record(i){
    if(i<0||i>=nRec)return new Uint8Array(0);
    var end=i+1<nRec?offsets[i+1]:bytes.length;
    return bytes.subarray(offsets[i],Math.min(end,bytes.length));
  }
  var rec0=record(0);
  if(rec0.length<16)throw new Error("“"+fileName+"” has no MOBI header record.");
  var rdv=new DataView(rec0.buffer,rec0.byteOffset,rec0.byteLength);
  var compression=rdv.getUint16(0,false),textLen=rdv.getUint32(4,false),
      recCount=rdv.getUint16(8,false),encryption=rdv.getUint16(12,false);
  if(encryption!==0)
    throw new Error("“"+fileName+"” is DRM-protected (MOBI encryption type "+encryption+"), so it cannot be opened here — and this tool will not try to strip DRM. Use a DRM-free copy.");
  if(compression===17480)
    throw new Error("“"+fileName+"” uses HUFF/CDIC compression, which this in-browser MOBI reader does not decode. Convert it to EPUB first, for example with Calibre, then bring the EPUB.");
  if(compression!==1&&compression!==2)
    throw new Error("“"+fileName+"” uses unknown MOBI compression "+compression+" and cannot be read here.");
  var hasMobi=rec0.length>=20&&str(offsets[0]+16,4)==="MOBI";
  var title=str(0,32),author="",encoding=65001,firstImage=-1,exthFlags=0,
      extraFlags=0,version=0,coverOffset=-1;
  if(hasMobi){
    var hLen=rdv.getUint32(20,false);
    version=rdv.getUint32(36,false);
    encoding=rdv.getUint32(28,false);
    var nameOff=rdv.getUint32(84,false),nameLen=rdv.getUint32(88,false);
    if(nameOff&&nameLen&&nameOff+nameLen<=rec0.length)
      title=new TextDecoder("utf-8").decode(rec0.subarray(nameOff,nameOff+nameLen)).trim()||title;
    firstImage=rdv.getUint32(108,false);
    exthFlags=rdv.getUint32(128,false);
    if(hLen>=228&&rec0.length>=244)extraFlags=rdv.getUint16(242,false);
    if(exthFlags&0x40){
      var exOff=16+hLen;
      if(exOff+12<=rec0.length&&str(offsets[0]+exOff,4)==="EXTH"){
        var exLen=rdv.getUint32(exOff+4,false),exCount=rdv.getUint32(exOff+8,false),p=exOff+12;
        for(var e=0;e<exCount&&p+8<=Math.min(rec0.length,exOff+exLen);e++){
          var et=rdv.getUint32(p,false),el=rdv.getUint32(p+4,false);
          if(el<8)break;
          var val=rec0.subarray(p+8,p+el);
          if(et===100)author=new TextDecoder("utf-8").decode(val).trim();
          else if(et===503){var t2=new TextDecoder("utf-8").decode(val).trim();if(t2)title=t2;}
          else if(et===201&&val.length>=4)coverOffset=new DataView(val.buffer,val.byteOffset,4).getUint32(0,false);
          p+=el;
        }
      }
    }
  }
  /* KF8-only AZW3: skeleton/fragment records, no MOBI6 text stream.
     Combo files carry a MOBI6 part (version < 8) and are read from it. */
  if(version>=8)
    throw new Error("“"+fileName+"” is a KF8 (AZW3) book. Its text is stored as skeleton and fragment records that this reader does not reassemble, so converting it here would invent a broken book. Convert it to EPUB first, for example with Calibre, then bring the EPUB.");
  var chunks=[],total=0;
  for(var i=1;i<=recCount&&i<nRec;i++){
    var data=record(i);
    if(extraFlags&&data.length){
      var cut=mobiTrailingSize(data,extraFlags);
      if(cut>0)data=data.subarray(0,data.length-cut);
    }
    var plain=compression===2?CVX.palmDocDecompress(data):data;
    chunks.push(plain);total+=plain.length;
    if(textLen&&total>=textLen)break;
  }
  var all=new Uint8Array(total),pos=0;
  chunks.forEach(function(c){all.set(c,pos);pos+=c.length;});
  if(textLen&&all.length>textLen)all=all.subarray(0,textLen);
  var charset=encoding===1252?"windows-1252":"utf-8";
  var html;
  try{html=new TextDecoder(charset).decode(all);}
  catch(e){html=new TextDecoder("utf-8").decode(all);}
  if(!html.replace(/<[^>]+>/g,"").trim())
    throw new Error("No readable text was found inside “"+fileName+"”.");
  function imageUri(recIdx){
    var data=record(recIdx);
    if(!data||data.length<4)return "";
    var mime="";
    if(data[0]===0xff&&data[1]===0xd8)mime="image/jpeg";
    else if(data[0]===0x89&&data[1]===0x50)mime="image/png";
    else if(data[0]===0x47&&data[1]===0x49)mime="image/gif";
    if(!mime)return "";
    var bin="";for(var k=0;k<data.length;k+=8192)
      bin+=String.fromCharCode.apply(null,data.subarray(k,k+8192));
    return "data:"+mime+";base64,"+btoa(bin);
  }
  var imagesUsed=0;
  html=html.replace(/<img[^>]*\brecindex\s*=\s*"?(\d+)"?[^>]*>/gi,function(m,idx){
    if(firstImage<0)return "[image]";
    var uri=imageUri(firstImage+parseInt(idx,10)-1);
    if(uri){imagesUsed++;return '<img src="'+uri+'" alt="">';}
    return "[image]";
  });
  html=html.replace(/<mbp:pagebreak[^>]*>/gi,"\u0001PAGEBREAK\u0001")
           .replace(/<\/?mbp:[^>]*>/gi,"")
           .replace(/<a\b[^>]*\bfilepos\s*=\s*"?\d+"?[^>]*>/gi,"<a>")
           .replace(/<guide>[\s\S]*?<\/guide>/gi,"")
           .replace(/<reference[^>]*>/gi,"");
  var parts=html.split("\u0001PAGEBREAK\u0001");
  var chapters=[];
  parts.forEach(function(part){
    var text=part.replace(/<[^>]+>/g,"").trim();
    if(!text&&!/<img/.test(part))return;
    var hm=/<h[12][^>]*>([\s\S]*?)<\/h[12]>/i.exec(part);
    var t=hm?hm[1].replace(/<[^>]+>/g,"").replace(/\s+/g," ").trim():"";
    chapters.push({title:t,html:part});
  });
  if(!chapters.length)chapters=[{title:"",html:html}];
  var coverUri="";
  if(coverOffset>=0&&firstImage>=0)coverUri=imageUri(firstImage+coverOffset);
  return {title:title||fileName.replace(/\.[^.]+$/,""),author:author,
    chapters:chapters,coverUri:coverUri,images:imagesUsed,version:version};
};

/* ---- CBZ helpers ---- */
CVX.cbzSortNames=function(names){
  return names.filter(function(nm){
    return !/(^|\/)__MACOSX\//.test(nm)&&!/(^|\/)\._/.test(nm)&&
      /\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(nm);
  }).sort(function(a,b){return a.localeCompare(b,undefined,{numeric:true,sensitivity:"base"});});
};
CVX.comicInfo=function(xml){
  if(!xml)return {};
  var root=CVX.parseXml(xml);if(!root)return {};
  function pick(name){var e=CVX.xmlFirst(root,name);return e?CVX.xmlText(e).trim():"";}
  return {title:pick("title"),series:pick("series"),number:pick("number"),
    writer:pick("writer"),summary:pick("summary")};
};
CVX.cbzPageBox=function(imgW,imgH,page,marginPt){
  marginPt=marginPt||0;
  if(page==="fit"||!CVX.PAPERS[page]){
    var scale=Math.min(1,1600/Math.max(1,imgW));
    var pw=Math.max(1,Math.round(imgW*scale)),ph=Math.max(1,Math.round(imgH*scale));
    return {pw:pw+2*marginPt,ph:ph+2*marginPt,x:marginPt,y:marginPt,w:pw,h:ph};
  }
  var paper=CVX.PAPERS[page],pw2=paper[0],ph2=paper[1];
  if(imgW>imgH){var tmp=pw2;pw2=ph2;ph2=tmp;}
  var availW=pw2-2*marginPt,availH=ph2-2*marginPt;
  var s=Math.min(availW/imgW,availH/imgH);
  var w=imgW*s,h=imgH*s;
  return {pw:pw2,ph:ph2,x:(pw2-w)/2,y:(ph2-h)/2,w:w,h:h};
};

/* ---- HTML by URL: validation + absolutising (fetch itself is disclosed) ---- */
CVX.validateFetchUrl=function(input){
  var raw=String(input||"").trim();
  if(!raw)throw new Error("Paste a web address first, starting with https://.");
  if(/^[a-z][a-z0-9+.-]*:/i.test(raw)&&!/^https?:\/\//i.test(raw))
    throw new Error("Only http:// and https:// addresses can be fetched.");
  if(!/^https?:\/\//i.test(raw))raw="https://"+raw;
  var u;
  try{u=new URL(raw);}catch(e){throw new Error("That does not look like a valid web address.");}
  if(u.protocol!=="http:"&&u.protocol!=="https:")
    throw new Error("Only http:// and https:// addresses can be fetched.");
  if(u.username||u.password)
    throw new Error("Addresses with a username or password in them are refused — credentials are never sent by this tool.");
  return u.href;
};
CVX.absolutizeHtml=function(html,base){
  return String(html||"").replace(/\b(src|href)\s*=\s*("([^"]*)"|'([^']*)')/gi,
    function(m,attr,q,dq,sq){
      var v=dq!=null?dq:sq||"";
      if(!v||/^(data:|mailto:|tel:|#|javascript:)/i.test(v))return m;
      try{return attr+'="'+new URL(v,base).href+'"';}catch(e){return m;}
    });
};
CVX.fetchErrorText=function(err,url){
  var host="that site";
  try{host=new URL(url).hostname;}catch(e){}
  if(err&&err.name==="AbortError")
    return "Fetching "+host+" timed out after 15 seconds. Check the address, or save the page from your browser and load the .html file instead.";
  return "Your browser could not read "+host+" directly. Most sites block cross-site reading (CORS), and some need a login this tool never sends. Nothing was uploaded anywhere. Workaround: open the page, save it as HTML (Ctrl+S / Cmd+S), then load that file above — or paste its markup.";
};

/* ---- conditional formatting breadth (pure evaluation) ---- */
CVX.hexToRgb=function(hex){
  var m=/^#?([0-9a-f]{6})$/i.exec(String(hex||""));
  if(!m)return null;var n=parseInt(m[1],16);
  return [(n>>16)&255,(n>>8)&255,n&255];
};
CVX.rgbToHex=function(rgb){
  return "#"+rgb.map(function(v){return Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,"0");}).join("");
};
CVX.colorScaleAt=function(stops,t){
  /* stops: [{pos:0..1,color:"#rrggbb"}] sorted */
  if(!stops.length)return "";
  t=Math.max(0,Math.min(1,t));
  if(t<=stops[0].pos)return stops[0].color;
  for(var i=1;i<stops.length;i++){
    if(t<=stops[i].pos){
      var a=stops[i-1],b=stops[i],span=(b.pos-a.pos)||1,f=(t-a.pos)/span;
      var ca=CVX.hexToRgb(a.color),cb=CVX.hexToRgb(b.color);
      if(!ca||!cb)return b.color;
      return CVX.rgbToHex([0,1,2].map(function(k){return ca[k]+(cb[k]-ca[k])*f;}));
    }
  }
  return stops[stops.length-1].color;
};
CVX.cfvoValue=function(cfvo,values){
  /* values: sorted numeric array of the range */
  if(!values.length)return 0;
  var v=parseFloat(cfvo.val);
  switch(cfvo.type){
    case "min":return values[0];
    case "max":return values[values.length-1];
    case "num":return isNaN(v)?values[0]:v;
    case "percent":return values[0]+(values[values.length-1]-values[0])*(isNaN(v)?0:v)/100;
    case "percentile":case "formula":default:{
      var p=isNaN(v)?0:Math.max(0,Math.min(100,v));
      var idx=(values.length-1)*p/100,lo=Math.floor(idx),hi=Math.ceil(idx);
      return values[lo]+(values[hi]-values[lo])*(idx-lo);
    }
  }
};
CVX.iconBucket=function(value,thresholds){
  var b=0;thresholds.forEach(function(t){if(value>=t)b++;});
  return Math.min(b,thresholds.length);
};
var CF_ICON_COLORS=["#c0392b","#e67e22","#f1c40f","#7fb069","#2e7d32"];
CVX.iconColor=function(bucket,count){
  if(count<=1)return CF_ICON_COLORS[4];
  var idx=Math.round(bucket/(count-1)*4);
  return CF_ICON_COLORS[Math.max(0,Math.min(4,idx))];
};
/* Formula subset for expression rules. getCell(r,c) -> value|null.
   baseR/baseC = top-left of the rule range (relative refs shift). */
CVX.evalCfFormula=function(formula,getCell,baseR,baseC,curR,curC){
  var s=String(formula||"").replace(/^=/,""),i=0;
  function peek(){return s[i]||"";}
  function skip(){while(i<s.length&&/\s/.test(s[i]))i++;}
  function parseExpr(){return parseCompare();}
  function truthy(v){return v===true||(typeof v==="number"&&v!==0)||
    (typeof v==="string"&&/^(true|yes)$/i.test(v));}
  function num(v){if(typeof v==="number")return v;if(v===true)return 1;if(v===false||v==null)return 0;
    var n=parseFloat(v);if(isNaN(n))throw new Error("not a number: "+v);return n;}
  function parseCompare(){
    var left=parseAdd();
    for(;;){skip();
      var m=/^(<>|<=|>=|=|<|>)/.exec(s.slice(i));if(!m)return left;
      i+=m[0].length;var right=parseAdd(),op=m[0],res;
      if(typeof left==="string"||typeof right==="string"){
        var a=String(left==null?"":left).toLowerCase(),b=String(right==null?"":right).toLowerCase();
        res=op==="="?a===b:op==="<>"?a!==b:op==="<"?a<b:op===">"?a>b:op==="<="?a<=b:a>=b;
      }else{
        var x=num(left),y=num(right);
        res=op==="="?x===y:op==="<>"?x!==y:op==="<"?x<y:op===">"?x>y:op==="<="?x<=y:x>=y;
      }
      left=res;
    }
  }
  function parseAdd(){
    var left=parseMul();
    for(;;){skip();var c=peek();
      if(c!=="+"&&c!=="-")return left;i++;
      var right=parseMul();left=c==="+"?num(left)+num(right):num(left)-num(right);}
  }
  function parseMul(){
    var left=parsePow();
    for(;;){skip();var c=peek();
      if(c!=="*"&&c!=="/"&&c!=="%")return left;i++;
      var right=parsePow();
      left=c==="*"?num(left)*num(right):c==="/"?num(left)/num(right):num(left)%num(right);}
  }
  function parsePow(){
    var left=parseUnary();skip();
    if(peek()==="^"){i++;return Math.pow(num(left),num(parsePow()));}
    var v=left;skip();
    if(peek()==="%"){i++;v=num(v)/100;}
    return v;
  }
  function parseUnary(){
    skip();var c=peek();
    if(c==="-"){i++;return -num(parseUnary());}
    if(c==="+"){i++;return num(parseUnary());}
    return parseAtom();
  }
  function colOf(letters){var c=0;for(var k=0;k<letters.length;k++)c=c*26+(letters.charCodeAt(k)-64);return c-1;}
  function refValue(m){
    var colAbs=!!m[1],col=colOf(m[2].toUpperCase()),rowAbs=!!m[3],row=parseInt(m[4],10)-1;
    var r=rowAbs?row:row+(curR-baseR),c=colAbs?col:col+(curC-baseC);
    return {r:r,c:c};
  }
  function parseAtom(){
    skip();
    if(peek()==="("){i++;var v=parseExpr();skip();
      if(peek()!==")")throw new Error("missing )");i++;return v;}
    if(peek()==='"'){var e=s.indexOf('"',i+1);if(e<0)throw new Error("unterminated string");
      var str=s.slice(i+1,e);i=e+1;return str;}
    var numM=/^\d*\.?\d+(e[+-]?\d+)?/i.exec(s.slice(i));
    var refM=/^(\$?)([A-Za-z]{1,3})(\$?)(\d+)/.exec(s.slice(i));
    var nameM=/^[A-Za-z_][A-Za-z0-9_.]*/.exec(s.slice(i));
    if(refM&&(!nameM||refM[0].length>=nameM[0].length)&&s[i+refM[0].length]!=="("){
      i+=refM[0].length;var a=refValue(refM);
      skip();
      if(peek()===":"){i++;skip();
        var ref2=/^(\$?)([A-Za-z]{1,3})(\$?)(\d+)/.exec(s.slice(i));
        if(!ref2)throw new Error("bad range");i+=ref2[0].length;var b=refValue(ref2);
        var vals=[];
        for(var r=Math.min(a.r,b.r);r<=Math.max(a.r,b.r);r++)
          for(var c=Math.min(a.c,b.c);c<=Math.max(a.c,b.c);c++){
            var cell=getCell(r,c);if(typeof cell==="number")vals.push(cell);}
        return {range:vals};}
      var v2=getCell(a.r,a.c);return v2==null?0:v2;
    }
    if(numM&&/^\d/.test(peek())){i+=numM[0].length;return parseFloat(numM[0]);}
    if(nameM){
      var name=nameM[0].toUpperCase();i+=nameM[0].length;skip();
      if(name==="TRUE")return true;if(name==="FALSE")return false;
      if(peek()!=="(")throw new Error("unsupported name "+name);
      i++;var args=[];
      skip();if(peek()!==")"){for(;;){args.push(parseExpr());skip();
        if(peek()===","){i++;continue;}break;}}
      if(peek()!==")")throw new Error("missing ) in "+name);i++;
      function flat(){var out=[];args.forEach(function(a){
        if(a&&a.range)out=out.concat(a.range);else if(typeof a==="number")out.push(a);});return out;}
      switch(name){
        case "AND":return args.every(truthy);
        case "OR":return args.some(truthy);
        case "NOT":return !truthy(args[0]);
        case "IF":return truthy(args[0])?args[1]:(args.length>2?args[2]:false);
        case "SUM":return flat().reduce(function(x,y){return x+y;},0);
        case "AVERAGE":{var f=flat();return f.length?f.reduce(function(x,y){return x+y;},0)/f.length:0;}
        case "MIN":{var f2=flat();return f2.length?Math.min.apply(null,f2):0;}
        case "MAX":{var f3=flat();return f3.length?Math.max.apply(null,f3):0;}
        case "COUNT":return flat().length;
        case "ABS":return Math.abs(num(args[0]));
        case "ROUND":{var p=Math.pow(10,num(args[1]||0));return Math.round(num(args[0])*p)/p;}
        case "MOD":return num(args[0])%num(args[1]);
        case "LEN":return String(args[0]==null?"":args[0]).length;
        case "ISNUMBER":return typeof args[0]==="number";
        case "ISTEXT":return typeof args[0]==="string";
        default:throw new Error("unsupported function "+name);
      }
    }
    throw new Error("cannot parse formula near: "+s.slice(i,i+16));
  }
  var result=parseExpr();skip();
  if(i<s.length)throw new Error("trailing formula text: "+s.slice(i));
  return result;
};

/* ---- Excel charts: parse cached series from chart XML (pure) ---- */
CVX.parseChartXml=function(xml){
  var root=CVX.parseXml(xml);if(!root)return null;
  var chart=CVX.xmlFirst(root,"chart")||root;
  var types=["barchart","linechart","piechart","doughnutchart","scatterchart","areachart","radarchart"];
  var plot=CVX.xmlFirst(chart,"plotarea")||chart;
  var kind=null,kindNode=null;
  (plot.children||[]).forEach(function(c){
    if(c.tag&&types.indexOf(CVX.xmlLocal(c.tag))>=0&&!kind){kind=CVX.xmlLocal(c.tag);kindNode=c;}
  });
  if(!kind)return null;
  var title="";
  var titleNode=CVX.xmlFirst(chart,"title");
  if(titleNode)title=CVX.xmlFindAll(titleNode,"t").map(function(t){return CVX.xmlText(t);}).join("").trim();
  function cacheValues(node){
    if(!node)return [];
    var cache=CVX.xmlFindAll(node,"numcache")[0]||CVX.xmlFindAll(node,"strcache")[0]||node;
    return CVX.xmlKids(cache,"v").map(function(v){return CVX.xmlText(v);});
  }
  function seriesName(ser){
    var tx=CVX.xmlFirst(ser,"tx");if(!tx)return "";
    var v=CVX.xmlFindAll(tx,"v")[0];
    if(v)return CVX.xmlText(v).trim();
    var t=CVX.xmlFindAll(tx,"t")[0];
    return t?CVX.xmlText(t).trim():"";
  }
  function seriesColor(ser){
    var sp=CVX.xmlFirst(ser,"sppr");if(!sp)return "";
    var clr=CVX.xmlFindAll(sp,"srgbclr")[0];
    var val=clr?CVX.xmlAttr(clr,"val"):"";
    return /^[0-9a-f]{6}$/i.test(val)?"#"+val.toLowerCase():"";
  }
  var barDir="",grouping="";
  if(kind==="barchart"){
    var bd=CVX.xmlFirst(kindNode,"bardir");barDir=bd?CVX.xmlAttr(bd,"val"):"col";
    var gr=CVX.xmlFirst(kindNode,"grouping");grouping=gr?CVX.xmlAttr(gr,"val"):"clustered";
  }
  var series=CVX.xmlKids(kindNode,"ser").map(function(ser){
    var catNode=CVX.xmlFirst(ser,"cat");
    var cats=cacheValues(catNode);
    var vals,yvals=null,xvals=null;
    if(kind==="scatterchart"){
      xvals=cacheValues(CVX.xmlFirst(ser,"xval")).map(Number);
      yvals=cacheValues(CVX.xmlFirst(ser,"yval")).map(Number);
      vals=yvals;
    }else{
      vals=cacheValues(CVX.xmlFirst(ser,"val")).map(function(v){return v===""?null:Number(v);});
    }
    return {name:seriesName(ser),color:seriesColor(ser),cats:cats,values:vals,x:xvals,y:yvals};
  }).filter(function(s){return s.values.some(function(v){return typeof v==="number"&&isFinite(v);});});
  if(!series.length)return null;
  var cats=series[0].cats.length?series[0].cats:
    series[0].values.map(function(_,i){return String(i+1);});
  return {kind:kind.replace("chart",""),barDir:barDir,grouping:grouping,
    title:title,cats:cats,series:series};
};
CVX.chartScale=function(values,includeZero){
  var nums=values.filter(function(v){return typeof v==="number"&&isFinite(v);});
  if(!nums.length)return {min:0,max:1};
  var min=Math.min.apply(null,nums),max=Math.max.apply(null,nums);
  if(includeZero){min=Math.min(0,min);max=Math.max(0,max);}
  if(min===max){min-=1;max+=1;}
  var pad=(max-min)*0.08;
  if(!includeZero||min<0)min-=pad;
  if(!includeZero||max>0)max+=pad;
  return {min:min,max:max};
};
var CHART_PALETTE=["#b3541e","#0b6e99","#6d28d9","#2e7d32","#c0392b","#e0a458","#44546a","#7fb069"];
CVX.chartColor=function(series,i){return series.color||CHART_PALETTE[i%CHART_PALETTE.length];};

/* ---- SheetJS workbooks (.xls/.ods/.csv) into the sheet model ---- */
CVX.sheetsFromSheetJs=function(X,buf,ext,fileName){
  var wb;
  if(ext==="csv"||ext==="tsv"){
    var text=new TextDecoder("utf-8").decode(new Uint8Array(buf));
    wb=X.read(text,{type:"string",raw:false});
  }else{
    wb=X.read(new Uint8Array(buf),{type:"array",cellNF:true,cellDates:true});
  }
  if(!wb||!wb.SheetNames||!wb.SheetNames.length)
    throw new Error("No worksheets were found in “"+fileName+"”.");
  var hidden={};
  if(wb.Workbook&&wb.Workbook.Sheets)wb.Workbook.Sheets.forEach(function(s,i){
    if(s.state&&s.state!=="visible")hidden[i]=1;});
  var sheets=[];
  wb.SheetNames.forEach(function(name,si){
    if(hidden[si])return;
    var ws=wb.Sheets[name];if(!ws)return;
    var cells={},maxR=0,maxC=0;
    Object.keys(ws).forEach(function(addr){
      if(addr[0]==="!")return;
      var pos=X.utils.decode_cell(addr);if(!pos)return;
      var cell=ws[addr];
      var value=cell.v==null?"":cell.v;
      if(value instanceof Date)value=value.toISOString().slice(0,10);
      var display=cell.w!=null?String(cell.w):String(value);
      cells[pos.r+","+pos.c]={r:pos.r,c:pos.c,value:value,display:display,xf:{}};
      if(pos.r>maxR)maxR=pos.r;if(pos.c>maxC)maxC=pos.c;
    });
    var merges=(ws["!merges"]||[]).map(function(m){
      return {r1:m.s.r,c1:m.s.c,r2:m.e.r,c2:m.e.c};});
    var colWidths={};
    (ws["!cols"]||[]).forEach(function(col,i){if(col&&col.wch)colWidths[i]=col.wch;});
    sheets.push({name:name,cells:cells,maxR:maxR,maxC:maxC,merges:merges,
      colWidths:colWidths,printArea:null,orientation:"",fitToWidth:0,
      fitToPage:false,cfApplied:0,cfStats:null,charts:[],viaSheetJs:true});
  });
  if(!sheets.length)throw new Error("No visible worksheets were found in “"+fileName+"”.");
  return sheets;
};

/* ---- PDF outline tree (pure shape; pdf-lib writing is separate) ---- */
CVX.outlineTree=function(entries){
  var roots=[],stack=[];
  entries.forEach(function(e){
    var node={title:String(e.title||"").slice(0,180),level:e.level||1,page:e.page,children:[]};
    while(stack.length&&stack[stack.length-1].level>=node.level)stack.pop();
    if(stack.length)stack[stack.length-1].children.push(node);else roots.push(node);
    stack.push(node);
  });
  return roots;
};
/*SPB10-PURE-END*/


/* ---- PDF outline (bookmarks) via pdf-lib low-level objects ---- */
CVX.addOutline=function(doc,entries){
  if(!entries||!entries.length||typeof PDFLib==="undefined")return 0;
  var roots=CVX.outlineTree(entries);
  var ctx=doc.context,pages=doc.getPages();
  var rootRef=ctx.nextRef(),count=0;
  function build(nodes,parentRef){
    var refs=nodes.map(function(){return ctx.nextRef();});
    var visible=0;
    nodes.forEach(function(node,i){
      var dict=ctx.obj({});
      dict.set(PDFLib.PDFName.of("Title"),PDFLib.PDFHexString.fromText(node.title));
      dict.set(PDFLib.PDFName.of("Parent"),parentRef);
      if(i>0)dict.set(PDFLib.PDFName.of("Prev"),refs[i-1]);
      if(i<nodes.length-1)dict.set(PDFLib.PDFName.of("Next"),refs[i+1]);
      var page=pages[Math.max(0,Math.min(pages.length-1,node.page||0))];
      var dest=ctx.obj([page.ref,PDFLib.PDFName.of("XYZ"),
        PDFLib.PDFNull,PDFLib.PDFNull,PDFLib.PDFNull]);
      dict.set(PDFLib.PDFName.of("Dest"),dest);
      count++;visible++;
      if(node.children.length){
        var childResult=build(node.children,refs[i]);
        dict.set(PDFLib.PDFName.of("First"),childResult.refs[0]);
        dict.set(PDFLib.PDFName.of("Last"),childResult.refs[childResult.refs.length-1]);
        dict.set(PDFLib.PDFName.of("Count"),PDFLib.PDFNumber.of(childResult.visible));
        visible+=childResult.visible;
      }
      ctx.assign(refs[i],dict);
    });
    return {refs:refs,visible:visible};
  }
  var top=build(roots,rootRef);
  var root=ctx.obj({});
  root.set(PDFLib.PDFName.of("Type"),PDFLib.PDFName.of("Outlines"));
  root.set(PDFLib.PDFName.of("First"),top.refs[0]);
  root.set(PDFLib.PDFName.of("Last"),top.refs[top.refs.length-1]);
  root.set(PDFLib.PDFName.of("Count"),PDFLib.PDFNumber.of(top.visible));
  ctx.assign(rootRef,root);
  doc.catalog.set(PDFLib.PDFName.of("Outlines"),rootRef);
  doc.catalog.set(PDFLib.PDFName.of("PageMode"),PDFLib.PDFName.of("UseOutlines"));
  return count;
};

/* ---- redrawn Excel chart page (cached values, named as a redraw) ---- */
CVX.chartToPdf=async function(doc,chart,opts){
  opts=opts||{};
  var paper=CVX.PAPERS[opts.paper]||CVX.PAPERS.a4;
  var PW=paper[1],PH=paper[0],M=48;
  var page=doc.addPage([PW,PH]);
  var F=PDFLib.StandardFonts;
  var reg=await doc.embedFont(F.Helvetica),bold=await doc.embedFont(F.HelveticaBold);
  var ink=rgbOf("#26190e"),muted=rgbOf("#6b5b48"),grid=rgbOf("#d8cbb2");
  var title=CVX.toWinAnsi(chart.title||"Chart");
  page.drawText(title.slice(0,90),{x:M,y:PH-M,size:15,font:bold,color:ink});
  page.drawText("Redrawn by Stackpile from the chart's cached values — not Excel's own rendering.",
    {x:M,y:PH-M-16,size:8.5,font:reg,color:muted});
  var plot={x:M+44,y:M+44,w:PW-2*M-64,h:PH-2*M-96};
  function label(text,x,y,size,align){
    var t=CVX.toWinAnsi(String(text)).slice(0,22);
    var w=reg.widthOfTextAtSize(t,size);
    page.drawText(t,{x:align==="right"?x-w:align==="center"?x-w/2:x,y:y,size:size,font:reg,color:muted});
  }
  /* legend */
  var lx=M+44;
  chart.series.forEach(function(s,i){
    if(!s.name)return;
    page.drawRectangle({x:lx,y:PH-M-34,width:10,height:10,color:rgbOf(CVX.chartColor(s,i))});
    var nm=CVX.toWinAnsi(s.name).slice(0,28);
    page.drawText(nm,{x:lx+14,y:PH-M-33,size:9,font:reg,color:ink});
    lx+=24+reg.widthOfTextAtSize(nm,9)+14;
  });
  var allVals=[];
  chart.series.forEach(function(s){allVals=allVals.concat(s.values);});
  if(chart.kind==="pie"||chart.kind==="doughnut"){
    var vals=chart.series[0].values.map(function(v){return Math.max(0,v||0);});
    var total=vals.reduce(function(a,b){return a+b;},0)||1;
    var cx=plot.x+plot.w/2,cy=plot.y+plot.h/2,rad=Math.min(plot.w,plot.h)/2-8;
    var angle=Math.PI/2;
    vals.forEach(function(v,i){
      var sweep=v/total*Math.PI*2;
      if(sweep<=0)return;
      var steps=Math.max(2,Math.ceil(sweep/0.12)),pts=[];
      for(var k=0;k<=steps;k++){
        var a=angle-sweep*k/steps;
        pts.push((cx+rad*Math.cos(a)).toFixed(1)+" "+(cy+rad*Math.sin(a)).toFixed(1));
      }
      var path="M "+cx.toFixed(1)+" "+cy.toFixed(1)+" L "+pts.join(" L ")+" Z";
      page.drawSvgPath(path,{color:rgbOf(CHART_PALETTE[i%CHART_PALETTE.length]),
        borderColor:rgbOf("#ffffff"),borderWidth:1});
      var mid=angle-sweep/2;
      var cat=chart.cats[i]||String(i+1);
      label(cat+" ("+Math.round(v/total*100)+"%)",
        cx+(rad+16)*Math.cos(mid),cy+(rad+16)*Math.sin(mid)-3,9,
        Math.cos(mid)>0.25?"left":Math.cos(mid)<-0.25?"right":"center");
      angle-=sweep;
    });
    if(chart.kind==="doughnut")
      page.drawEllipse({x:cx,y:cy,xScale:rad*0.52,yScale:rad*0.52,color:rgbOf("#ffffff")});
    return {pages:1};
  }
  var horizontal=chart.kind==="bar"&&chart.barDir==="bar";
  var stacked=chart.grouping==="stacked"||chart.grouping==="percentStacked";
  var scaleVals=allVals.slice();
  if(stacked&&chart.kind==="bar"){
    scaleVals=chart.cats.map(function(_,ci){
      return chart.series.reduce(function(a,s){return a+Math.max(0,s.values[ci]||0);},0);});
  }
  var sc=CVX.chartScale(scaleVals,chart.kind==="bar"||chart.kind==="area");
  if(chart.grouping==="percentStacked")sc={min:0,max:1};
  function Y(v){return plot.y+(v-sc.min)/(sc.max-sc.min)*plot.h;}
  function X(v){return plot.x+(v-sc.min)/(sc.max-sc.min)*plot.w;}
  /* gridlines + value axis */
  for(var g=0;g<=4;g++){
    var gv=sc.min+(sc.max-sc.min)*g/4;
    var gtext=chart.grouping==="percentStacked"?Math.round(gv*100)+"%":
      String(Math.round(gv*100)/100);
    if(horizontal){
      page.drawLine({start:{x:X(gv),y:plot.y},end:{x:X(gv),y:plot.y+plot.h},thickness:0.5,color:grid});
      label(gtext,X(gv),plot.y-14,8.5,"center");
    }else{
      page.drawLine({start:{x:plot.x,y:Y(gv)},end:{x:plot.x+plot.w,y:Y(gv)},thickness:0.5,color:grid});
      label(gtext,plot.x-6,Y(gv)-3,8.5,"right");
    }
  }
  var nCat=Math.max(1,chart.cats.length);
  var catStep=Math.ceil(nCat/18);
  if(chart.kind==="bar"){
    var slot=(horizontal?plot.h:plot.w)/nCat;
    chart.cats.forEach(function(cat,ci){
      if(ci%catStep===0){
        if(horizontal)label(cat,plot.x-6,plot.y+plot.h-slot*(ci+0.5)-3,8.5,"right");
        else label(cat,plot.x+slot*(ci+0.5),plot.y-26,8.5,"center");
      }
      var stackBase=0;
      chart.series.forEach(function(s,si){
        var v=s.values[ci];if(typeof v!=="number"||!isFinite(v))return;
        var color=rgbOf(CVX.chartColor(s,si));
        if(stacked){
          var total2=chart.series.reduce(function(a,x){return a+Math.max(0,x.values[ci]||0);},0)||1;
          var vv=chart.grouping==="percentStacked"?Math.max(0,v)/total2:Math.max(0,v);
          if(horizontal){
            var x1=X(stackBase),x2=X(stackBase+vv);
            page.drawRectangle({x:x1,y:plot.y+plot.h-slot*(ci+0.85),width:Math.max(0.5,x2-x1),
              height:slot*0.7,color:color});
          }else{
            var y1=Y(stackBase),y2=Y(stackBase+vv);
            page.drawRectangle({x:plot.x+slot*(ci+0.15),y:y1,width:slot*0.7,
              height:Math.max(0.5,y2-y1),color:color});
          }
          stackBase+=vv;
        }else{
          var bw=slot*0.8/chart.series.length;
          if(horizontal){
            var bx1=X(Math.min(0,v)),bx2=X(Math.max(0,v));
            page.drawRectangle({x:bx1,y:plot.y+plot.h-slot*ci-bw*(si+1)-slot*0.1,
              width:Math.max(0.5,bx2-bx1),height:bw*0.9,color:color});
          }else{
            var by1=Y(Math.min(0,v)),by2=Y(Math.max(0,v));
            page.drawRectangle({x:plot.x+slot*ci+slot*0.1+bw*si,y:by1,
              width:bw*0.9,height:Math.max(0.5,by2-by1),color:color});
          }
        }
      });
    });
  }else if(chart.kind==="scatter"){
    var xs=[];chart.series.forEach(function(s){xs=xs.concat(s.x||[]);});
    var xsc=CVX.chartScale(xs,false);
    chart.series.forEach(function(s,si){
      var color=rgbOf(CVX.chartColor(s,si));
      (s.x||[]).forEach(function(xv,i){
        var yv=(s.y||[])[i];
        if(typeof xv!=="number"||typeof yv!=="number")return;
        page.drawEllipse({x:plot.x+(xv-xsc.min)/(xsc.max-xsc.min)*plot.w,y:Y(yv),
          xScale:3,yScale:3,color:color});
      });
    });
    label(String(Math.round(xsc.min*100)/100),plot.x,plot.y-14,8.5,"center");
    label(String(Math.round(xsc.max*100)/100),plot.x+plot.w,plot.y-14,8.5,"center");
  }else{ /* line / area / radar drawn as line */
    chart.cats.forEach(function(cat,ci){
      if(ci%catStep===0)label(cat,plot.x+plot.w*(nCat===1?0.5:ci/(nCat-1)),plot.y-26,8.5,"center");
    });
    chart.series.forEach(function(s,si){
      var color=rgbOf(CVX.chartColor(s,si)),pts=[];
      s.values.forEach(function(v,ci){
        if(typeof v!=="number"||!isFinite(v))return;
        pts.push({x:plot.x+plot.w*(nCat===1?0.5:ci/(nCat-1)),y:Y(v)});
      });
      if(chart.kind==="area"&&pts.length>1){
        var path="M "+pts[0].x.toFixed(1)+" "+Y(Math.max(0,sc.min)).toFixed(1)+
          pts.map(function(p){return " L "+p.x.toFixed(1)+" "+p.y.toFixed(1);}).join("")+
          " L "+pts[pts.length-1].x.toFixed(1)+" "+Y(Math.max(0,sc.min)).toFixed(1)+" Z";
        page.drawSvgPath(path,{color:color,opacity:0.3});
      }
      for(var k=1;k<pts.length;k++)
        page.drawLine({start:pts[k-1],end:pts[k],thickness:1.8,color:color});
      pts.forEach(function(p){page.drawEllipse({x:p.x,y:p.y,xScale:2.6,yScale:2.6,color:color});});
    });
  }
  return {pages:1};
};

/* ---- CBZ with options + batch (replaces the single-file engine) ---- */
async function runCbzPdf(files){
  if(typeof JSZip==="undefined")throw new Error("The ZIP library didn't load — check your connection and reload.");
  var pageKind=val("cvCbzPage","fit");
  var marginPt=Math.round((parseFloat(val("cvCbzMargin","0"))||0)*72/25.4);
  var quality=val("cvCbzQuality","balanced");
  var qmap={high:{maxW:2400,q:0.92},balanced:{maxW:1600,q:0.85},small:{maxW:1100,q:0.75}};
  var q=qmap[quality]||qmap.balanced;
  var reverse=chk("cvCbzReverse"),numbers=chk("cvCbzNums");
  var outs=[],totalPages=0,allFailed=[];
  for(var fi=0;fi<files.length;fi++){
    var file=files[fi],zip;
    try{zip=await JSZip.loadAsync(await file.arrayBuffer());}
    catch(e){throw new Error("“"+file.name+"” could not be opened as a CBZ (ZIP) archive — CBR files are RAR archives and are not supported.");}
    var names=CVX.cbzSortNames(Object.keys(zip.files).filter(function(nm){return !zip.files[nm].dir;}));
    if(!names.length)throw new Error("No page images (JPG / PNG / WebP / GIF / BMP / AVIF) found inside “"+file.name+"”.");
    if(reverse)names=names.slice().reverse();
    var info={};
    var ciFile=zip.file("ComicInfo.xml")||Object.keys(zip.files)
      .filter(function(nm){return /(^|\/)ComicInfo\.xml$/i.test(nm);})
      .map(function(nm){return zip.files[nm];})[0];
    if(ciFile){try{info=CVX.comicInfo(await ciFile.async("string"));}catch(e){}}
    var doc=await PDFLib.PDFDocument.create();
    var added=0,failed=[];
    for(var i=0;i<names.length;i++){
      var blob=await zip.files[names[i]].async("blob");
      var url=URL.createObjectURL(blob);
      try{
        var im=await new Promise(function(res,rej){
          var elx=new Image();elx.onload=function(){res(elx);};
          elx.onerror=function(){rej(new Error("decode"));};elx.src=url;});
        var w=im.naturalWidth||im.width,h=im.naturalHeight||im.height;
        if(!w||!h)throw new Error("no size");
        var sc=Math.min(1,q.maxW/w);
        var cv=document.createElement("canvas");
        cv.width=Math.max(1,Math.round(w*sc));cv.height=Math.max(1,Math.round(h*sc));
        var cx=cv.getContext("2d");cx.fillStyle="#ffffff";
        cx.fillRect(0,0,cv.width,cv.height);cx.drawImage(im,0,0,cv.width,cv.height);
        var jpg=await new Promise(function(res){cv.toBlob(res,"image/jpeg",q.q);});
        if(!jpg)throw new Error("encode");
        var emb=await doc.embedJpg(await jpg.arrayBuffer());
        var box=CVX.cbzPageBox(cv.width,cv.height,pageKind,marginPt);
        var pg=doc.addPage([box.pw,box.ph]);
        pg.drawImage(emb,{x:box.x,y:box.y,width:box.w,height:box.h});
        if(numbers){
          var font=await doc.embedFont(PDFLib.StandardFonts.Helvetica);
          var pn=String(added+1);
          pg.drawText(pn,{x:box.pw/2-font.widthOfTextAtSize(pn,9)/2,y:Math.max(10,marginPt/2),
            size:9,font:font,color:PDFLib.rgb(0.42,0.36,0.28)});
        }
        added++;
      }catch(e){failed.push(names[i]);}
      URL.revokeObjectURL(url);
    }
    if(!added)throw new Error("None of the images inside “"+file.name+"” could be decoded by this browser.");
    var docTitle=info.title||((info.series||"")+(info.number?" #"+info.number:"")).trim()||baseName(file.name);
    doc.setTitle(CVX.toWinAnsi(docTitle));
    if(info.writer)doc.setAuthor(CVX.toWinAnsi(info.writer));
    doc.setProducer("Stackpile");
    var bytes=await doc.save();
    if(typeof verifyPdfBytes==="function")bytes=verifyPdfBytes(bytes);
    outs.push({name:baseName(file.name)+".pdf",
      blob:new Blob([bytes],{type:"application/pdf"}),pages:added,info:info});
    totalPages+=added;
    failed.forEach(function(f){allFailed.push(file.name+": "+f);});
  }
  if(outs.length===1)dlBlob(outs[0].blob,outs[0].name);
  else await zipOf(outs,"comics-to-pdf.zip");
  var lines=[totalPages+" page(s) from "+outs.length+" archive(s), in "+
    (reverse?"reverse (right-to-left reading)":"numeric filename")+" order. Pages: "+
    (pageKind==="fit"?"sized to each image":"fitted to "+pageKind.toUpperCase()+" without stretching")+
    ", quality "+quality+" (max "+q.maxW+" px wide, JPEG "+q.q+")."];
  var titled=outs.filter(function(o){return o.info&&(o.info.title||o.info.series);});
  if(titled.length)lines.push("ComicInfo.xml metadata found and used for the PDF title"+
    (titled.some(function(o){return o.info.writer;})?" and author":"")+".");
  if(allFailed.length)lines.push("Skipped (this browser could not decode them): "+allFailed.join(", ")+".");
  lines.push("Honest limits: pages are pictures re-encoded as JPEG (transparency becomes white, animation keeps its first frame); there is no OCR, so speech bubbles are not searchable text. CBR (RAR) is not supported.");
  resultCard({title:"Converted — "+(outs.length===1?outs[0].name:outs.length+" PDFs in comics-to-pdf.zip")+" ready",
    lines:lines,warn:!!allFailed.length,
    next:[[ "pdf-compress","Compress the PDF"],["pdf-jpg","Pages back to images"]],
    carryBlob:outs[0].blob,carryName:outs[0].name});
  msg("Done — tap the Download button below.",true);
}

/* ---- HTML by URL: disclosed, credential-free, capped fetch ---- */
CVX.fetchPageHtml=async function(input){
  var url=CVX.validateFetchUrl(input);
  var ctrl=typeof AbortController!=="undefined"?new AbortController():null;
  var timer=ctrl?setTimeout(function(){ctrl.abort();},15000):null;
  var res;
  try{
    res=await fetch(url,{mode:"cors",credentials:"omit",redirect:"follow",
      signal:ctrl?ctrl.signal:undefined,
      headers:{"Accept":"text/html,application/xhtml+xml,text/plain;q=0.8"}});
  }catch(e){
    if(timer)clearTimeout(timer);
    throw new Error(CVX.fetchErrorText(e,url));
  }
  if(timer)clearTimeout(timer);
  if(!res.ok)throw new Error("That address answered HTTP "+res.status+" ("+(res.statusText||"error")+
    "). Check the address, or save the page from your browser and load the .html file instead.");
  var ctype=(res.headers.get("content-type")||"").toLowerCase();
  if(ctype&&!/text\/html|application\/xhtml|text\/plain/.test(ctype))
    throw new Error("That address returned "+ctype.split(";")[0]+", not an HTML page, so there is nothing to convert.");
  var declared=parseInt(res.headers.get("content-length")||"0",10);
  if(declared>5*1024*1024)
    throw new Error("That page is larger than 5 MB, which this tool will not fetch. Save it from your browser and load the file instead.");
  var text=await res.text();
  if(text.length>5*1024*1024)
    throw new Error("That page is larger than 5 MB, which this tool will not convert from a fetch. Save it from your browser and load the file instead.");
  var finalUrl=res.url||url;
  return {html:CVX.absolutizeHtml(text,finalUrl),url:finalUrl,bytes:text.length};
};

/* ============================================================ wiring */
var MODES={pptx:runPdfPptx,tables:runPdfExcel,html:runPdfHtml,mdpdf:runMdPdf2,epubpdf:runEbookPdf,cbzpdf:runCbzPdf,
  word:function(files){return runPdfWordB4(files,false);},
  todocx:function(files){return runPdfWordB4(files,true);},
  text:runPdfTextB4};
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

//# sourceMappingURL=convert-extras.js.map
