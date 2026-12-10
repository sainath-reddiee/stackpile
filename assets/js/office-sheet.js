"use strict";
/* Sheet Studio: an in-browser spreadsheet editor. Opens .xlsx .xls .ods .csv .tsv, edits with formulas,
   saves as .xlsx .xls .ods .csv .tsv .html .json .md. Virtualised grid, undo/redo, find and replace, sort,
   fill, multiple sheets. SheetJS Community Edition does the file I/O; the formula engine is office-formula.js. */
(function(root){
var OFFICE=root.OFFICE,UI=OFFICE&&OFFICE.ui;if(!UI)return;
var ROWH=24,COLW0=110,RHW=46,HEADH=26;

var SAMPLE=[
 ["Item","Qty","Unit price","Total"],
 ["Notebook",12,3.5,"=B2*C2"],["Pen pack",30,1.25,"=B3*C3"],["Desk lamp",4,18,"=B4*C4"],["Stapler",6,7.9,"=B5*C5"],
 ["","","Subtotal","=SUM(D2:D5)"],["","","Tax 8%","=ROUND(D6*0.08,2)"],["","","Grand total","=D6+D7"]
];

function mount(el){
  var S={sheets:[{name:"Sheet1",rows:SAMPLE.map(function(r){return r.slice();}),fmt:{}}],cur:0,sel:{ar:0,ac:0,r1:0,c1:0,r2:0,c2:0},colW:COLW0,undo:[],redo:[],dirty:false,fileName:"spreadsheet",editing:null,calc:null,header:true};
  el.innerHTML=
   '<div class="of-drop" id="shDrop"><b>Open a spreadsheet or start typing</b><div class="of-note">Excel (.xlsx, .xls), OpenDocument (.ods), CSV or TSV. Edited entirely in this tab, nothing is uploaded. Formulas calculate as you type.</div>'
   +'<div style="margin-top:8px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><label class="of-btn pri" style="cursor:pointer">Open file<input type="file" id="shFile" hidden accept=".xlsx,.xlsm,.xls,.ods,.csv,.tsv,.txt"></label><button type="button" class="of-btn" id="shNew">Blank sheet</button><button type="button" class="of-btn" id="shSample">Load sample</button></div></div>'
   +'<div class="of-bar" id="shBar"></div>'
   +'<div class="sh-fx"><input class="of-in sh-name" id="shName" aria-label="Cell address" value="A1" readonly><span style="font-weight:900">fx</span><input class="of-in" id="shFx" aria-label="Formula bar" placeholder="Type a value or a formula such as =SUM(B2:B9)" autocomplete="off" spellcheck="false"></div>'
   +'<div id="shFind" class="of-bar" hidden><input class="of-in" id="shFindQ" placeholder="Find" aria-label="Find"><input class="of-in" id="shFindR" placeholder="Replace with" aria-label="Replace with"><button type="button" class="of-btn" id="shFindNext">Find next</button><button type="button" class="of-btn" id="shRepl">Replace</button><button type="button" class="of-btn" id="shReplAll">Replace all</button><span class="of-note" id="shFindMsg"></span></div>'
   +'<div class="sh-wrap" id="shWrap" tabindex="0" role="grid" aria-label="Spreadsheet grid. Use arrow keys to move, Enter to edit."><div class="sh-head" id="shHead"></div><div class="sh-body" id="shBody"></div></div>'
   +'<div class="sh-tabs" id="shTabs"></div>'
   +'<div class="of-status"><span id="shStats">Select cells to see Sum, Average and Count.</span><span id="shMsg"></span></div>'
   +'<div class="of-note">Shortcuts: arrows move, Enter or F2 edits, Tab moves right, Delete clears, Ctrl+C/X/V copy cut paste (works with Excel), Ctrl+Z/Y undo redo, Ctrl+D fill down, Ctrl+R fill right, Ctrl+F find. Formulas: SUM, AVERAGE, IF, VLOOKUP, SUMIF, COUNTIF, ROUND, TEXT, CONCAT and more. Excel number formats (percent, currency, dates, decimals) are shown and kept when saving as xlsx. Cell colours and fonts are not saved: the free SheetJS build writes values, formulas and number formats only.</div>';
  var $=function(id){return el.querySelector("#"+id);};
  var wrap=$("shWrap"),head=$("shHead"),body=$("shBody");

  function sh(){return S.sheets[S.cur];}
  function nRows(){return Math.max(sh().rows.length+30,60);}
  function nCols(){var m=0;sh().rows.forEach(function(r){if(r.length>m)m=r.length;});return Math.max(m+6,26);}
  function recalc(){var wb={};S.sheets.forEach(function(s){wb[s.name]=s.rows;});S.calc=new OFFICE.Calc(wb);}
  function raw(r,c){var row=sh().rows[r];return row&&row[c]!=null?row[c]:"";}
  function val(r,c){var v=S.calc.get(sh().name,r,c);return v;}
  function msg(t,bad){var m=$("shMsg");m.textContent=t||"";m.style.color=bad?"#b3261e":"";}

  /* ---------------- number formats ---------------- */
  function fkey(r,c){return "r"+r+"c"+c;}
  function cellFmt(r,c){var f=sh().fmt;return f?f[fkey(r,c)]:undefined;}
  /* Display text and optional colour for a cell. Raw values are untouched; the Excel format code only changes what is shown. */
  function displayEx(r,c){
    var v=val(r,c),f=cellFmt(r,c);
    if(f){var x=OFFICE.formatValue(v,f);if(x)return x;}
    return {t:OFFICE.showValue(v),color:null};
  }
  function display(r,c){return displayEx(r,c).t;}
  /* ---------------- rendering ---------------- */
  var lastWin="";
  function layout(){
    var w=RHW+nCols()*S.colW,h=nRows()*ROWH;
    head.style.width=w+"px";body.style.width=w+"px";body.style.height=h+"px";
  }
  function renderHeads(c1,c2){
    var html='<div class="sh-corner" data-all="1">&#9703;</div>';
    for(var c=c1;c<=c2;c++){var on=c>=Math.min(S.sel.c1,S.sel.c2)&&c<=Math.max(S.sel.c1,S.sel.c2)&&S.sel.colSel;
      html+='<div class="sh-ch'+(on?" sel":"")+'" data-col="'+c+'" style="left:'+(RHW+c*S.colW)+"px;width:"+S.colW+'px">'+OFFICE.colName(c)+"</div>";}
    head.innerHTML=html;
  }
  function render(force){
    var top=wrap.scrollTop,left=wrap.scrollLeft,vh=wrap.clientHeight||520,vw=wrap.clientWidth||900;
    var r1=Math.max(0,Math.floor(top/ROWH)-3),r2=Math.min(nRows()-1,Math.ceil((top+vh)/ROWH)+3);
    var c1=Math.max(0,Math.floor(Math.max(0,left-RHW)/S.colW)-1),c2=Math.min(nCols()-1,Math.ceil((left+vw)/S.colW)+1);
    var key=[r1,r2,c1,c2,S.cur,S.colW].join();
    if(!force&&key===lastWin)return;lastWin=key;
    layout();renderHeads(c1,c2);
    var s=S.sel,sr1=Math.min(s.r1,s.r2),sr2=Math.max(s.r1,s.r2),sc1=Math.min(s.c1,s.c2),sc2=Math.max(s.c1,s.c2),html="";
    for(var r=r1;r<=r2;r++){
      var rowSel=r>=sr1&&r<=sr2&&s.rowSel;
      html+='<div class="sh-row" style="top:'+r*ROWH+'px;width:'+(RHW+nCols()*S.colW)+'px"><div class="sh-rh'+(rowSel?" sel":"")+'" data-row="'+r+'" style="height:'+ROWH+'px;line-height:'+ROWH+'px">'+(r+1)+"</div>";
      for(var c=c1;c<=c2;c++){
        var v=val(r,c),rw=raw(r,c),cls="sh-c";
        var dx=displayEx(r,c),cf=cellFmt(r,c);
        if(OFFICE.isErr(v))cls+=" e";else if(typeof v==="number"&&cf!=="@")cls+=" n";
        if(typeof rw==="string"&&rw.charAt(0)==="=")cls+=" f";
        var inSel=r>=sr1&&r<=sr2&&c>=sc1&&c<=sc2;
        if(inSel&&!(r===s.ar&&c===s.ac))cls+=" in";if(r===s.ar&&c===s.ac)cls+=" act";
        html+='<div class="'+cls+'" data-r="'+r+'" data-c="'+c+'" style="left:'+(RHW+c*S.colW)+"px;width:"+S.colW+'px'+(dx.color?";color:"+dx.color:"")+'">'+UI.esc(dx.t)+"</div>";
      }
      html+="</div>";
    }
    body.innerHTML=html;
    if(S.editing)placeEditor();
    stats();
  }
  function refresh(){recalc();render(true);syncFx();}
  function stats(){
    var s=S.sel,r1=Math.min(s.r1,s.r2),r2=Math.max(s.r1,s.r2),c1=Math.min(s.c1,s.c2),c2=Math.max(s.c1,s.c2);
    if((r2-r1+1)*(c2-c1+1)<2){$("shStats").textContent=sh().name+": "+sh().rows.length+" rows. Select a range for Sum, Average and Count.";return;}
    if((r2-r1+1)*(c2-c1+1)>200000){$("shStats").textContent="Large selection";return;}
    var n=0,sum=0,min=Infinity,max=-Infinity,cnt=0;
    for(var r=r1;r<=r2;r++)for(var c=c1;c<=c2;c++){var v=val(r,c);if(v!==""&&v!=null)cnt++;if(typeof v==="number"){n++;sum+=v;if(v<min)min=v;if(v>max)max=v;}}
    $("shStats").textContent="Count "+cnt+(n?"   Sum "+Math.round(sum*1e6)/1e6+"   Average "+Math.round(sum/n*1e6)/1e6+"   Min "+min+"   Max "+max:"");
  }
  function syncFx(){
    $("shName").value=OFFICE.addr(S.sel.ar,S.sel.ac);
    if(!S.editing)$("shFx").value=String(raw(S.sel.ar,S.sel.ac));
  }

  /* ---------------- data mutation with undo ---------------- */
  function snap(){
    S.undo.push({cur:S.cur,sheets:JSON.parse(JSON.stringify(S.sheets)),sel:Object.assign({},S.sel)});
    if(S.undo.length>40)S.undo.shift();S.redo=[];S.dirty=true;
  }
  function restore(x){S.sheets=x.sheets;S.cur=x.cur;S.sel=x.sel;buildTabs();refresh();}
  function undo(){if(!S.undo.length)return;S.redo.push({cur:S.cur,sheets:JSON.parse(JSON.stringify(S.sheets)),sel:Object.assign({},S.sel)});restore(S.undo.pop());}
  function redo(){if(!S.redo.length)return;S.undo.push({cur:S.cur,sheets:JSON.parse(JSON.stringify(S.sheets)),sel:Object.assign({},S.sel)});restore(S.redo.pop());}
  function setRaw(r,c,v){
    var rows=sh().rows;while(rows.length<=r)rows.push([]);var row=rows[r];while(row.length<=c)row.push("");row[c]=v;
  }
  function rect(){var s=S.sel;return {r1:Math.min(s.r1,s.r2),r2:Math.max(s.r1,s.r2),c1:Math.min(s.c1,s.c2),c2:Math.max(s.c1,s.c2)};}
  function remapFmt(map){
    var o={},f=sh().fmt||{};Object.keys(f).forEach(function(k){var m=/^r(\d+)c(\d+)$/.exec(k);if(!m)return;var n=map(+m[1],+m[2]);if(n)o["r"+n[0]+"c"+n[1]]=f[k];});sh().fmt=o;
  }
  function normalizeRows(){var m=0;sh().rows.forEach(function(r){if(r.length>m)m=r.length;});sh().rows.forEach(function(r){while(r.length<m)r.push("");});}

  /* ---------------- selection ---------------- */
  function select(r,c,extend,keepFlags){
    r=Math.max(0,Math.min(nRows()-1,r));c=Math.max(0,Math.min(nCols()-1,c));
    if(extend){S.sel.r2=r;S.sel.c2=c;S.sel.ar=S.sel.ar;}
    else S.sel={ar:r,ac:c,r1:r,c1:c,r2:r,c2:c};
    if(!keepFlags&&!extend){S.sel.rowSel=false;S.sel.colSel=false;}
    ensureVisible(extend?r:S.sel.ar,extend?c:S.sel.ac);render(true);syncFx();
  }
  function ensureVisible(r,c){
    var top=r*ROWH,bot=top+ROWH,l=RHW+c*S.colW,rr=l+S.colW,vh=wrap.clientHeight,vw=wrap.clientWidth;
    if(top<wrap.scrollTop)wrap.scrollTop=top;else if(bot>wrap.scrollTop+vh-HEADH)wrap.scrollTop=bot-vh+HEADH+4;
    if(l-RHW<wrap.scrollLeft)wrap.scrollLeft=l-RHW;else if(rr>wrap.scrollLeft+vw)wrap.scrollLeft=rr-vw+4;
  }

  /* ---------------- editing ---------------- */
  function placeEditor(){
    var e=S.editing;if(!e||!e.input)return;var r=e.r,c=e.c;
    e.input.style.left=(RHW+c*S.colW)+"px";e.input.style.top=(r*ROWH-1)+"px";e.input.style.width=Math.max(S.colW,140)+"px";
    if(!e.input.parentNode)body.appendChild(e.input);
  }
  function startEdit(initial){
    if(S.editing)return;
    var r=S.sel.ar,c=S.sel.ac,inp=document.createElement("input");inp.className="sh-edit";inp.type="text";inp.setAttribute("aria-label","Editing "+OFFICE.addr(r,c));
    inp.value=initial!=null?initial:String(raw(r,c));S.editing={r:r,c:c,input:inp};
    inp.addEventListener("keydown",function(ev){
      if(ev.key==="Enter"){ev.preventDefault();commitEdit(true);move(ev.shiftKey?-1:1,0);}
      else if(ev.key==="Tab"){ev.preventDefault();commitEdit(true);move(0,ev.shiftKey?-1:1);}
      else if(ev.key==="Escape"){ev.preventDefault();cancelEdit();}
      ev.stopPropagation();
    });
    inp.addEventListener("input",function(){$("shFx").value=inp.value;});
    inp.addEventListener("blur",function(){setTimeout(function(){if(S.editing&&S.editing.input===inp)commitEdit(true);},0);});
    placeEditor();inp.focus();if(initial==null)inp.select();else inp.setSelectionRange(inp.value.length,inp.value.length);
  }
  function commitEdit(keepFocus){
    var e=S.editing;if(!e)return;S.editing=null;
    var v=OFFICE.fromInput(e.input.value),old=raw(e.r,e.c),ef=cellFmt(e.r,e.c);
    if(ef==="@"&&typeof v!=="string")v=e.input.value; /* Text format keeps what was typed, so 007 stays 007 */
    else if(ef&&typeof v==="string"&&v.charAt(0)!=="="&&OFFICE.isDateFormat(ef)){var ds=OFFICE.parseDateInput(v);if(ds!=null)v=ds;}
    if(e.input.parentNode)e.input.remove();
    if(v!==old){snap();setRaw(e.r,e.c,v);}
    refresh();if(keepFocus)wrap.focus({preventScroll:true});
  }
  function cancelEdit(){var e=S.editing;if(!e)return;S.editing=null;if(e.input.parentNode)e.input.remove();render(true);syncFx();wrap.focus({preventScroll:true});}
  function move(dr,dc,extend){
    if(extend){select(S.sel.r2+dr,S.sel.c2+dc,true);return;}
    select(S.sel.ar+dr,S.sel.ac+dc,false);
  }

  /* ---------------- clipboard ---------------- */
  function rangeText(){
    var q=rect(),out=[];
    for(var r=q.r1;r<=q.r2;r++){var row=[];for(var c=q.c1;c<=q.c2;c++){var v=display(r,c);row.push(/[\t\n"]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v);}out.push(row.join("\t"));}
    return out.join("\n");
  }
  function parseTsv(t){
    var rows=[],row=[],f="",i=0,q=false;t=t.replace(/\r\n?/g,"\n");
    for(;i<t.length;i++){var ch=t[i];
      if(q){if(ch==='"'){if(t[i+1]==='"'){f+='"';i++;}else q=false;}else f+=ch;}
      else if(ch==='"'&&f==="")q=true;
      else if(ch==="\t"){row.push(f);f="";}
      else if(ch==="\n"){row.push(f);rows.push(row);row=[];f="";}
      else f+=ch;}
    if(f!==""||row.length){row.push(f);rows.push(row);}
    return rows;
  }
  function doClear(){var q=rect();snap();for(var r=q.r1;r<=q.r2;r++)for(var c=q.c1;c<=q.c2;c++)if(sh().rows[r]&&sh().rows[r][c]!=null)sh().rows[r][c]="";refresh();}
  wrap.addEventListener("copy",function(e){if(S.editing)return;e.clipboardData.setData("text/plain",rangeText());e.preventDefault();});
  wrap.addEventListener("cut",function(e){if(S.editing)return;e.clipboardData.setData("text/plain",rangeText());e.preventDefault();doClear();});
  wrap.addEventListener("paste",function(e){
    if(S.editing)return;var t=e.clipboardData.getData("text/plain");if(!t)return;e.preventDefault();
    var rows=parseTsv(t);if(!rows.length)return;snap();
    var q=rect(),r0=q.r1,c0=q.c1;
    rows.forEach(function(row,i){row.forEach(function(cell,j){setRaw(r0+i,c0+j,OFFICE.fromInput(cell));});});
    S.sel={ar:r0,ac:c0,r1:r0,c1:c0,r2:r0+rows.length-1,c2:c0+Math.max.apply(null,rows.map(function(r){return r.length;}))-1};
    refresh();msg("Pasted "+rows.length+" row"+(rows.length>1?"s":"")+".");
  });

  /* ---------------- fill, sort, insert, delete ---------------- */
  function fill(dir){
    var q=rect();snap();
    if(dir==="down"){
      var last=q.r2===q.r1?Math.min(q.r1+1,nRows()-1):q.r2;
      for(var c2=q.c1;c2<=q.c2;c2++){var s0=raw(q.r1,c2);var sf0=cellFmt(q.r1,c2);for(var r2=q.r1+1;r2<=last;r2++){setRaw(r2,c2,typeof s0==="string"&&s0.charAt(0)==="="?OFFICE.shiftFormula(s0,r2-q.r1,0):s0);if(sf0)sh().fmt[fkey(r2,c2)]=sf0;}}
    }else{
      var lastC=q.c2===q.c1?q.c1+1:q.c2;
      for(var r3=q.r1;r3<=q.r2;r3++){var s1=raw(r3,q.c1),sf1=cellFmt(r3,q.c1);for(var c3=q.c1+1;c3<=lastC;c3++){setRaw(r3,c3,typeof s1==="string"&&s1.charAt(0)==="="?OFFICE.shiftFormula(s1,0,c3-q.c1):s1);if(sf1)sh().fmt[fkey(r3,c3)]=sf1;}}
    }
    refresh();
  }
  function sortBy(asc){
    var col=S.sel.ac,rows=sh().rows,start=S.header&&rows.length>1?1:0;
    snap();var part=rows.slice(start),keyed=part.map(function(r,i){return {r:r,i:i,v:S.calc.get(sh().name,i+start,col)};});
    /* formulas would point at the wrong rows after a sort, so sort by computed values and write values for formula cells */
    keyed.sort(function(a,b){
      var x=a.v,y=b.v,ex=x===""||x==null,ey=y===""||y==null;if(ex&&ey)return a.i-b.i;if(ex)return 1;if(ey)return -1;
      var nx=typeof x==="number",ny=typeof y==="number";
      var c=nx&&ny?x-y:nx?-1:ny?1:String(x).toLowerCase()<String(y).toLowerCase()?-1:String(x).toLowerCase()>String(y).toLowerCase()?1:0;
      return (asc?c:-c)||a.i-b.i;});
    var hasF=false;keyed.forEach(function(k){k.r=k.r.map(function(cell,ci){if(typeof cell==="string"&&cell.charAt(0)==="="){hasF=true;var cv=S.calc.get(sh().name,k.i+start,ci);return OFFICE.isErr(cv)?"":cv;}return cell;});});
    var moved={};keyed.forEach(function(k,p){moved[k.i+start]=p+start;});
    remapFmt(function(r,c){return [r<start?r:(moved[r]!=null?moved[r]:r),c];});
    sh().rows=rows.slice(0,start).concat(keyed.map(function(k){return k.r;}));refresh();
    msg("Sorted by column "+OFFICE.colName(col)+(asc?" A to Z.":" Z to A.")+(hasF?" Formulas in sorted rows were replaced by their values.":""));
  }
  function insertRow(){snap();var q=rect(),add=q.r2-q.r1+1,rows=sh().rows;for(var i=0;i<add;i++)rows.splice(q.r1,0,[]);remapFmt(function(r,c){return [r>=q.r1?r+add:r,c];});refresh();}
  function deleteRow(){var q=rect();snap();sh().rows.splice(q.r1,q.r2-q.r1+1);if(!sh().rows.length)sh().rows=[[""]];var dn=q.r2-q.r1+1;remapFmt(function(r,c){return r>=q.r1&&r<=q.r2?null:[r>q.r2?r-dn:r,c];});S.sel={ar:q.r1,ac:S.sel.ac,r1:q.r1,c1:S.sel.ac,r2:q.r1,c2:S.sel.ac};refresh();}
  function insertCol(){snap();var q=rect(),add=q.c2-q.c1+1;sh().rows.forEach(function(r){while(r.length<q.c1)r.push("");for(var i=0;i<add;i++)r.splice(q.c1,0,"");});remapFmt(function(r,c){return [r,c>=q.c1?c+add:c];});refresh();}
  function deleteCol(){var q=rect();snap();sh().rows.forEach(function(r){r.splice(q.c1,q.c2-q.c1+1);});var dcn=q.c2-q.c1+1;remapFmt(function(r,c){return c>=q.c1&&c<=q.c2?null:[r,c>q.c2?c-dcn:c];});S.sel={ar:S.sel.ar,ac:q.c1,r1:S.sel.ar,c1:q.c1,r2:S.sel.ar,c2:q.c1};refresh();}
  function autoSum(){
    var q=rect();snap();
    if(q.r2>q.r1||q.c2>q.c1&&false){ /* range selected: put sum below it */
      for(var c=q.c1;c<=q.c2;c++)setRaw(q.r2+1,c,"=SUM("+OFFICE.addr(q.r1,c)+":"+OFFICE.addr(q.r2,c)+")");
    }else{ /* single cell: sum the numbers directly above */
      var r=q.r1,top=r-1;while(top>=0&&typeof val(top,q.c1)==="number")top--;top++;
      if(top<r)setRaw(r,q.c1,"=SUM("+OFFICE.addr(top,q.c1)+":"+OFFICE.addr(r-1,q.c1)+")");
      else{var l=q.c1-1;while(l>=0&&typeof val(r,l)==="number")l--;l++;if(l<q.c1)setRaw(r,q.c1,"=SUM("+OFFICE.addr(r,l)+":"+OFFICE.addr(r,q.c1-1)+")");else msg("Nothing numeric above or to the left to add up.",true);}
    }
    refresh();
  }
  function setFormat(code){
    var q=rect();snap();for(var r=q.r1;r<=q.r2;r++)for(var c=q.c1;c<=q.c2;c++){if(code)sh().fmt["r"+r+"c"+c]=code;else delete sh().fmt["r"+r+"c"+c];}refresh();
  }

  /* ---------------- find and replace ---------------- */
  var findPos={r:0,c:-1};
  function matches(q,r,c){var t=String(raw(r,c));return t!==""&&t.toLowerCase().indexOf(q.toLowerCase())>=0;}
  function findNext(){
    var q=$("shFindQ").value;if(!q){$("shFindMsg").textContent="Type something to find.";return false;}
    var R=sh().rows.length,C=nCols(),start=S.sel.ar*C+S.sel.ac+1;
    for(var k=0;k<R*C;k++){var idx=(start+k)%(R*C),r=Math.floor(idx/C),c=idx%C;if(matches(q,r,c)){select(r,c,false);$("shFindMsg").textContent="Found in "+OFFICE.addr(r,c);return true;}}
    $("shFindMsg").textContent="No match.";return false;
  }
  function replaceOne(){
    var q=$("shFindQ").value,rep=$("shFindR").value;if(!q)return;
    if(!matches(q,S.sel.ar,S.sel.ac)&&!findNext())return;
    var r=S.sel.ar,c=S.sel.ac;snap();setRaw(r,c,OFFICE.fromInput(String(raw(r,c)).replace(new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"i"),rep)));refresh();findNext();
  }
  function replaceAll(){
    var q=$("shFindQ").value,rep=$("shFindR").value;if(!q)return;var re=new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"gi"),n=0;snap();
    sh().rows.forEach(function(row,r){row.forEach(function(v,c){if(typeof v==="string"&&re.test(v)){re.lastIndex=0;row[c]=OFFICE.fromInput(v.replace(re,function(){n++;return rep;}));}re.lastIndex=0;});});
    refresh();$("shFindMsg").textContent="Replaced "+n+" occurrence"+(n===1?"":"s")+".";
  }

  /* ---------------- sheets and files ---------------- */
  function buildTabs(){
    var t=$("shTabs");t.innerHTML="";
    S.sheets.forEach(function(s,i){
      var b=document.createElement("button");b.type="button";b.className="sh-tab"+(i===S.cur?" on":"");b.textContent=s.name;b.title="Double-click to rename";
      b.addEventListener("click",function(){commitEdit();S.cur=i;S.sel={ar:0,ac:0,r1:0,c1:0,r2:0,c2:0};wrap.scrollTop=0;wrap.scrollLeft=0;buildTabs();refresh();});
      b.addEventListener("dblclick",function(){
        var n=prompt("Sheet name",s.name);if(!n)return;n=n.replace(/[\\\/?*\[\]:]/g,"_").slice(0,31);
        if(S.sheets.some(function(x,j){return j!==i&&x.name.toLowerCase()===n.toLowerCase();})){msg("A sheet with that name exists.",true);return;}
        snap();var old=s.name;S.sheets.forEach(function(x){x.rows=x.rows.map(function(row){return row.map(function(v){return typeof v==="string"&&v.charAt(0)==="="?v.split(old+"!").join(n+"!").split("'"+old+"'!").join("'"+n+"'!"):v;});});});
        s.name=n;buildTabs();refresh();});
      t.appendChild(b);
    });
    var add=document.createElement("button");add.type="button";add.className="of-btn";add.textContent="+ Sheet";add.addEventListener("click",function(){commitEdit();snap();var n=1;while(S.sheets.some(function(s){return s.name==="Sheet"+n;}))n++;S.sheets.push({name:"Sheet"+n,rows:[[""]],fmt:{}});S.cur=S.sheets.length-1;S.sel={ar:0,ac:0,r1:0,c1:0,r2:0,c2:0};buildTabs();refresh();});
    t.appendChild(add);
    if(S.sheets.length>1){var del=document.createElement("button");del.type="button";del.className="of-btn";del.textContent="Delete sheet";del.addEventListener("click",function(){if(!confirm("Delete sheet "+sh().name+"?"))return;snap();S.sheets.splice(S.cur,1);S.cur=Math.max(0,S.cur-1);buildTabs();refresh();});t.appendChild(del);}
  }
  function loadModel(sheets,name){
    S.sheets=sheets.map(function(s){return {name:s.name,rows:s.rows,fmt:s.fmt||{}};});S.cur=0;S.sel={ar:0,ac:0,r1:0,c1:0,r2:0,c2:0};S.undo=[];S.redo=[];S.dirty=false;S.fileName=UI.baseName(name);
    wrap.scrollTop=0;wrap.scrollLeft=0;buildTabs();refresh();
  }
  function openFiles(files){
    var f=files[0];if(!f)return;
    if(f.size>60*1048576){msg("That file is over 60 MB, which is more than a browser tab can edit comfortably.",true);return;}
    msg("Opening "+f.name+"...");
    UI.readBuffer(f).then(function(buf){return OFFICE.readWorkbook(buf,f.name);}).then(function(wb){
      loadModel(wb.sheets,f.name);var cells=0;wb.sheets.forEach(function(s){s.rows.forEach(function(r){cells+=r.length;});});
      msg("Opened "+f.name+": "+wb.sheets.length+" sheet"+(wb.sheets.length>1?"s":"")+", "+cells.toLocaleString()+" cells.");
    }).catch(function(e){msg("Could not open that file: "+(e&&e.message||e),true);});
  }
  function saveAs(fmt){
    commitEdit();
    var model=S.sheets.map(function(s){return {name:s.name,rows:s.rows,fmt:s.fmt};});
    var done=function(blob,ext){UI.download(blob,S.fileName+"."+ext);S.dirty=false;msg("Saved "+S.fileName+"."+ext+" ("+UI.fmtBytes(blob.size)+").");};
    msg("Preparing "+fmt.toUpperCase()+"...");
    var p;
    if(fmt==="json")p=Promise.resolve(new Blob([JSON.stringify(OFFICE.sheetsToJson(model),null,2)],{type:"application/json"}));
    else if(fmt==="md")p=Promise.resolve(new Blob([OFFICE.sheetsToMd(model)],{type:"text/markdown"}));
    else p=OFFICE.writeWorkbook(withFormats(model),fmt);
    p.then(function(b){done(b,fmt==="md"?"md":fmt);}).catch(function(e){msg("Could not save: "+(e&&e.message||e),true);});
  }
  function withFormats(model){return model;}

  /* ---------------- toolbar ---------------- */
  var bar=$("shBar");
  function btn(label,fn,title,cls){var b=document.createElement("button");b.type="button";b.className="of-btn "+(cls||"");b.textContent=label;if(title)b.title=title;b.addEventListener("click",function(){commitEdit();fn();wrap.focus({preventScroll:true});});bar.appendChild(b);return b;}
  function sep(){var s=document.createElement("span");s.className="sep";bar.appendChild(s);}
  var openLbl=document.createElement("label");openLbl.className="of-btn pri";openLbl.style.cursor="pointer";openLbl.innerHTML='Open<input type="file" hidden accept=".xlsx,.xlsm,.xls,.ods,.csv,.tsv,.txt">';
  bar.appendChild(openLbl);UI.dropzone(null,openLbl.querySelector("input"),openFiles);
  bar.appendChild(UI.menu("Save as",[["Excel (.xlsx)",function(){saveAs("xlsx");}],["Excel 97 (.xls)",function(){saveAs("xls");}],["OpenDocument (.ods)",function(){saveAs("ods");}],["CSV (first sheet)",function(){saveAs("csv");}],["TSV (first sheet)",function(){saveAs("tsv");}],["HTML table",function(){saveAs("html");}],["JSON",function(){saveAs("json");}],["Markdown table",function(){saveAs("md");}]],"pri"));
  sep();btn("Undo",undo,"Ctrl+Z");btn("Redo",redo,"Ctrl+Y");sep();
  btn("+ Row",insertRow,"Insert row above the selection");btn("+ Col",insertCol,"Insert column left of the selection");btn("- Row",deleteRow,"Delete selected rows");btn("- Col",deleteCol,"Delete selected columns");sep();
  btn("Sort A-Z",function(){sortBy(true);},"Sort rows by the active column");btn("Sort Z-A",function(){sortBy(false);});
  var hb=btn("Header row",function(){S.header=!S.header;hb.classList.toggle("on",S.header);},"Keep the first row in place when sorting");hb.classList.add("on");sep();
  btn("AutoSum",autoSum,"Insert =SUM for the numbers above or to the left");btn("Fill down",function(){fill("down");},"Ctrl+D");btn("Fill right",function(){fill("right");},"Ctrl+R");sep();
  bar.appendChild(UI.menu("Format",[["General",function(){setFormat("");}],["Number 0.00 (2 decimals)",function(){setFormat("0.00");}],["Thousands #,##0",function(){setFormat("#,##0");}],["Thousands #,##0.00",function(){setFormat("#,##0.00");}],["Percent 0%",function(){setFormat("0%");}],["Percent 0.00%",function(){setFormat("0.00%");}],["Currency $#,##0.00",function(){setFormat('"$"#,##0.00');}],["Currency EUR #,##0.00",function(){setFormat('"\u20ac"#,##0.00');}],["Currency INR #,##0.00",function(){setFormat('"\u20b9"#,##0.00');}],["Negatives in parentheses",function(){setFormat("#,##0.00;(#,##0.00)");}],["Negatives in red",function(){setFormat("#,##0.00;[Red]-#,##0.00");}],["Scientific 0.00E+00",function(){setFormat("0.00E+00");}],["Date yyyy-mm-dd",function(){setFormat("yyyy-mm-dd");}],["Date mm/dd/yyyy",function(){setFormat("mm/dd/yyyy");}],["Date d mmm yyyy",function(){setFormat("d mmm yyyy");}],["Date and time",function(){setFormat("yyyy-mm-dd hh:mm");}],["Time h:mm AM/PM",function(){setFormat("h:mm AM/PM");}],["Text @",function(){setFormat("@");}]]));
  btn("Find",function(){var f=$("shFind");f.hidden=!f.hidden;if(!f.hidden)$("shFindQ").focus();},"Ctrl+F");
  btn("Wider",function(){S.colW=Math.min(300,S.colW+20);render(true);});btn("Narrower",function(){S.colW=Math.max(60,S.colW-20);render(true);});

  /* ---------------- events ---------------- */
  var dragging=false;
  wrap.addEventListener("mousedown",function(e){
    var t=e.target;if(t.classList.contains("sh-edit"))return;if(S.editing)commitEdit();
    if(t.classList.contains("sh-c")){dragging=true;var r=+t.dataset.r,c=+t.dataset.c;if(e.shiftKey)select(r,c,true);else select(r,c,false);wrap.focus({preventScroll:true});e.preventDefault();}
    else if(t.classList.contains("sh-ch")){var cc=+t.dataset.col,rows=Math.max(sh().rows.length,1);S.sel={ar:0,ac:cc,r1:0,c1:e.shiftKey?S.sel.c1:cc,r2:nRows()-1,c2:cc,colSel:true};render(true);syncFx();wrap.focus({preventScroll:true});}
    else if(t.classList.contains("sh-rh")){var rr=+t.dataset.row;S.sel={ar:rr,ac:0,r1:e.shiftKey?S.sel.r1:rr,c1:0,r2:rr,c2:nCols()-1,rowSel:true};render(true);syncFx();wrap.focus({preventScroll:true});}
    else if(t.classList.contains("sh-corner")){S.sel={ar:0,ac:0,r1:0,c1:0,r2:nRows()-1,c2:nCols()-1,rowSel:true,colSel:true};render(true);}
  });
  wrap.addEventListener("mouseover",function(e){if(dragging&&e.target.classList.contains("sh-c"))select(+e.target.dataset.r,+e.target.dataset.c,true);});
  var up=function(){dragging=false;};document.addEventListener("mouseup",up);UI.stop(function(){document.removeEventListener("mouseup",up);});
  wrap.addEventListener("dblclick",function(e){if(e.target.classList.contains("sh-c"))startEdit();});
  /* Touch screens: a second tap on the selected cell opens the editor (and the on-screen keyboard), since a virtual keyboard cannot type into a bare grid. */
  var tapPrev="";
  wrap.addEventListener("pointerdown",function(e){tapPrev=e.target.classList&&e.target.classList.contains("sh-c")?S.sel.ar+","+S.sel.ac:"";},true);
  wrap.addEventListener("click",function(e){
    if(S.editing||!window.matchMedia||!window.matchMedia("(pointer:coarse)").matches)return;
    var t=e.target;if(t.classList&&t.classList.contains("sh-c")&&tapPrev===(t.dataset.r+","+t.dataset.c)&&!e.shiftKey)startEdit();
  });
  var raf=0;wrap.addEventListener("scroll",function(){if(raf)return;raf=requestAnimationFrame(function(){raf=0;render(false);});});
  wrap.addEventListener("keydown",function(e){
    if(S.editing)return;var k=e.key,ctrl=e.ctrlKey||e.metaKey;
    if(ctrl){
      if(k==="z"||k==="Z"){e.preventDefault();e.shiftKey?redo():undo();return;}
      if(k==="y"||k==="Y"){e.preventDefault();redo();return;}
      if(k==="a"||k==="A"){e.preventDefault();S.sel={ar:0,ac:0,r1:0,c1:0,r2:Math.max(0,sh().rows.length-1),c2:Math.max(0,nCols()-7)};render(true);return;}
      if(k==="d"||k==="D"){e.preventDefault();fill("down");return;}
      if(k==="r"||k==="R"){e.preventDefault();fill("right");return;}
      if(k==="f"||k==="F"){e.preventDefault();$("shFind").hidden=false;$("shFindQ").focus();return;}
      return; /* copy, cut, paste handled by clipboard events */
    }
    if(k==="ArrowDown"){e.preventDefault();move(1,0,e.shiftKey);}
    else if(k==="ArrowUp"){e.preventDefault();move(-1,0,e.shiftKey);}
    else if(k==="ArrowLeft"){e.preventDefault();move(0,-1,e.shiftKey);}
    else if(k==="ArrowRight"){e.preventDefault();move(0,1,e.shiftKey);}
    else if(k==="Tab"){e.preventDefault();move(0,e.shiftKey?-1:1);}
    else if(k==="Enter"||k==="F2"){e.preventDefault();startEdit();}
    else if(k==="Delete"||k==="Backspace"){e.preventDefault();doClear();}
    else if(k==="PageDown"){e.preventDefault();move(20,0);}
    else if(k==="PageUp"){e.preventDefault();move(-20,0);}
    else if(k==="Home"){e.preventDefault();select(S.sel.ar,0,false);}
    else if(k.length===1&&!e.altKey){e.preventDefault();startEdit(k);}
  });
  $("shFx").addEventListener("keydown",function(e){
    if(e.key==="Enter"){e.preventDefault();var v=OFFICE.fromInput($("shFx").value);if(S.editing){S.editing.input.value=$("shFx").value;commitEdit(true);}else{snap();setRaw(S.sel.ar,S.sel.ac,v);refresh();}wrap.focus({preventScroll:true});}
    else if(e.key==="Escape"){if(S.editing)cancelEdit();else syncFx();wrap.focus({preventScroll:true});}
  });
  $("shFx").addEventListener("focus",function(){if(!S.editing)return;});
  $("shFindNext").addEventListener("click",findNext);$("shRepl").addEventListener("click",replaceOne);$("shReplAll").addEventListener("click",replaceAll);
  $("shFindQ").addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();findNext();}});
  $("shNew").addEventListener("click",function(){loadModel([{name:"Sheet1",rows:[[""]]}],"spreadsheet");});
  $("shSample").addEventListener("click",function(){loadModel([{name:"Sheet1",rows:SAMPLE.map(function(r){return r.slice();})}],"sample");});
  UI.dropzone($("shDrop"),$("shFile"),openFiles);
  UI.dropzone(wrap,null,openFiles);
  var guard=function(e){if(S.dirty&&document.getElementById("shWrap")){e.preventDefault();e.returnValue="";}};
  window.addEventListener("beforeunload",guard);UI.stop(function(){window.removeEventListener("beforeunload",guard);});

  buildTabs();recalc();render(true);syncFx();
  /* test and automation hook */
  el.__sheet={state:S,loadModel:loadModel,saveAs:saveAs,refresh:refresh,select:select,startEdit:startEdit,commitEdit:commitEdit,sortBy:sortBy,fill:fill,findNext:findNext,undo:undo,redo:redo,display:display,displayEx:displayEx,cellFmt:cellFmt,raw:raw,val:val,autoSum:autoSum,replaceAll:replaceAll,setFormat:setFormat,insertRow:insertRow,deleteCol:deleteCol};
}

UI.register({id:"sheet-studio",name:"Sheet Studio: Online Excel Editor",widget:"sheetstudio",mount:mount,
  desc:"Open and edit Excel, ODS and CSV files in the browser with live formulas (SUM, IF, VLOOKUP, SUMIF and more), multiple sheets, sort, fill, find and replace, number formats and undo. Save as XLSX, XLS, ODS, CSV, TSV, HTML, JSON or Markdown. Free, no account, files never leave your device."});
})(typeof window!=="undefined"?window:globalThis);
