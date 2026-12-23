/* Stackpile tool: ai-sheet-key (AI Tools). Loaded on demand by tool-lazy.js.
   BYOK: file is parsed locally; by default only headers, column stats, the
   total row count, an evenly-spaced sample of rows and the question are sent
   to the user's chosen provider. Sending all rows is opt-in, small files
   only, with a token estimate and an explicit confirm step. */
"use strict";
(function(){
var DESC="Load a CSV, TSV or XLSX locally, see its shape, then ask questions with your own API key. By default only the headers, column stats, total row count and a small sample of rows are sent to your provider — never the full file. Sending every row is an explicit opt-in for small sheets, with a token estimate and confirmation first.";
var SAMPLE="region,product,units,revenue\nNorth,Widgets,120,24000\nSouth,Widgets,95,19000\nNorth,Gadgets,40,12000\nEast,Gadgets,61,18300\nSouth,Gadgets,77,23100\nEast,Widgets,88,17600";
var state={headers:[],rows:[],name:"",sheetNames:[],wb:null,armedAll:false,lastTable:null};
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
function el(id){return document.getElementById(id);}
function cell(v){if(v==null)return "";if(v instanceof Date)return v.toISOString().slice(0,10);return String(v);}
function loadScript(src,ok){return new Promise(function(res,rej){
  if(ok&&ok())return res();
  var s=document.createElement("script");s.src=src;s.async=true;
  s.onload=function(){(!ok||ok())?res():rej(new Error(src+" loaded but did not start."));};
  s.onerror=function(){rej(new Error("Could not load "+src+". Check your connection and try again."));};
  document.head.appendChild(s);});}
function loadUI(){return loadScript("assets/js/ai-byok-ui.js"+(window.__SPV?"?v="+encodeURIComponent(window.__SPV):""),
  function(){return !!window.AiByokUI;}).then(function(){return window.AiByokUI.loadCore();});}
function loadXlsx(){ /* same vendor file office-core.js lazy-loads (VENDOR.xlsx) */
  if(window.OFFICE&&window.OFFICE.load)return window.OFFICE.load("xlsx");
  return loadScript("assets/vendor/xlsx.full.min.js",function(){return !!window.XLSX;});}

/* ---- parsing (local only) ---- */
function parseDelimited(text,delim){
  var rows=[],row=[],cur="",q=false,i,c;
  text=String(text||"").replace(/^\uFEFF/,"");
  for(i=0;i<text.length;i++){c=text[i];
    if(q){if(c==='"'){if(text[i+1]==='"'){cur+='"';i++;}else q=false;}else cur+=c;}
    else if(c==='"'&&cur==="")q=true;
    else if(c===delim){row.push(cur);cur="";}
    else if(c==="\n"||c==="\r"){if(c==="\r"&&text[i+1]==="\n")i++;row.push(cur);cur="";rows.push(row);row=[];}
    else cur+=c;}
  if(cur!==""||row.length){row.push(cur);rows.push(row);}
  return rows.filter(function(r){return r.some(function(v){return String(v).trim()!=="";});});
}
function setData(grid,name){
  grid=(grid||[]).map(function(r){return (r||[]).map(cell);})
    .filter(function(r){return r.some(function(v){return v.trim()!=="";});});
  if(!grid.length)throw new Error("No rows found in that file.");
  var width=Math.max.apply(null,grid.map(function(r){return r.length;}));
  state.headers=[];for(var i=0;i<width;i++)state.headers.push((grid[0][i]||"").trim()||("Column "+(i+1)));
  state.rows=grid.slice(1).map(function(r){var o=[];for(var j=0;j<width;j++)o.push(r[j]==null?"":r[j]);return o;});
  state.name=name||"";state.armedAll=false;renderStats();updateDisclosure();
}
function colType(vals){
  var seen=vals.filter(function(v){return v.trim()!=="";});
  if(!seen.length)return "empty";
  function all(f){return seen.every(f);}
  if(all(function(v){return /^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(v.trim());}))return "number";
  if(all(function(v){return /^(true|false|yes|no)$/i.test(v.trim());}))return "boolean";
  if(all(function(v){return /^\d{4}-\d{2}-\d{2}([T ].*)?$/.test(v.trim())||/^\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}$/.test(v.trim());}))return "date";
  return "text";
}
function columnStats(){
  return state.headers.map(function(h,j){
    var vals=state.rows.map(function(r){return r[j];});
    var type=colType(vals),distinct={},blanks=0,nums=[];
    vals.forEach(function(v){if(v.trim()==="")blanks++;else distinct[v]=1;
      if(type==="number"&&v.trim()!=="")nums.push(parseFloat(v));});
    var s={name:h,type:type,distinct:Object.keys(distinct).length,blanks:blanks};
    if(nums.length){s.min=Math.min.apply(null,nums);s.max=Math.max.apply(null,nums);
      s.avg=nums.reduce(function(a,b){return a+b;},0)/nums.length;}
    return s;});
}
function sampleRows(n){
  if(state.rows.length<=n)return state.rows.slice();
  var out=[],step=state.rows.length/n;
  for(var i=0;i<n;i++)out.push(state.rows[Math.floor(i*step)]);
  return out;
}
function csvOf(headers,rows){
  function q(v){v=cell(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;}
  return [headers.map(q).join(",")].concat(rows.map(function(r){return r.map(q).join(",");})).join("\n");
}
function buildPrompt(question,sendAll,sampleN){
  var stats=columnStats(),sent=sendAll?state.rows:sampleRows(sampleN);
  var schema=stats.map(function(s){
    return "- "+s.name+" ("+s.type+", "+s.distinct+" distinct, "+s.blanks+" blank"+
      (s.min!=null?", min "+s.min+", max "+s.max+", avg "+Math.round(s.avg*100)/100:"")+")";}).join("\n");
  var user="Spreadsheet: "+(state.name||"pasted data")+"\nTotal data rows: "+state.rows.length+
    "\nColumns ("+state.headers.length+"):\n"+schema+
    "\n\n"+(sendAll?"All "+sent.length+" data rows":"Sample of "+sent.length+" of "+state.rows.length+
      " data rows (evenly spaced through the file; NOT the full data)")+
    " as CSV:\n"+csvOf(state.headers,sent)+"\n\nQuestion: "+question;
  var system="You are a careful data analyst. Answer using only the schema, stats and rows provided. "+
    "If only a sample was provided, say clearly that totals/averages over the full file cannot be known exactly from a sample, and label any estimate as an estimate. "+
    "Show your working briefly. If the answer is naturally a table, include it as a Markdown table. Never invent rows or values.";
  return {system:system,user:user,sentCount:sent.length};
}
function estTokens(text){return window.AiByok&&window.AiByok.estimateTokens?
  window.AiByok.estimateTokens(text):Math.ceil(text.length/4);}

/* ---- rendering ---- */
var CSS=".bsk{box-sizing:border-box;max-width:100%}.bsk *{box-sizing:border-box}"+
".bsk-card{background:var(--panel,#fffdf7);color:var(--ink,#26190e);border:var(--border,2px solid #26190e);border-radius:16px;padding:14px;margin:0 0 12px;overflow-wrap:anywhere}"+
".bsk textarea,.bsk input[type=text],.bsk select{width:100%;background:var(--panel,#fffdf7);color:var(--ink,#26190e);border:2px solid var(--ink,#26190e);border-radius:12px;padding:9px 11px;font:inherit}"+
".bsk label.f{display:block;font-weight:700;margin:10px 0 5px}.bsk-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px}"+
".bsk-scroll{overflow:auto;max-width:100%;border:1.5px solid var(--line,#d8c9a8);border-radius:12px;margin-top:8px}"+
".bsk table{border-collapse:collapse;font-size:.88rem;min-width:100%}.bsk th,.bsk td{border-bottom:1px solid var(--line,#d8c9a8);padding:6px 9px;text-align:left;white-space:nowrap}"+
".bsk th{background:var(--panel-2,#f6ecda)}.bsk-note{font-size:.9rem;color:var(--ink-2,#6b5b48);line-height:1.55}"+
"@media(max-width:480px){.bsk-card{padding:12px}.bsk-row>*{flex:1 1 auto}}";
function renderStats(){
  var box=el("bskStats");if(!box)return;
  if(!state.headers.length){box.innerHTML="";return;}
  var stats=columnStats();
  var h="<p style='margin:0'><strong>"+esc(state.name||"Pasted data")+"</strong> — "+
    state.rows.length.toLocaleString("en-IN")+" data rows × "+state.headers.length+" columns. Parsed on this device; nothing has been sent.</p>";
  h+="<div class='bsk-scroll'><table><thead><tr><th>Column</th><th>Type</th><th>Distinct</th><th>Blank</th><th>Min</th><th>Max</th><th>Avg</th></tr></thead><tbody>"+
    stats.map(function(s){return "<tr><td>"+esc(s.name)+"</td><td>"+esc(s.type)+"</td><td>"+s.distinct+"</td><td>"+s.blanks+"</td><td>"+
      (s.min==null?"—":esc(s.min))+"</td><td>"+(s.max==null?"—":esc(s.max))+"</td><td>"+
      (s.avg==null?"—":esc(Math.round(s.avg*100)/100))+"</td></tr>";}).join("")+"</tbody></table></div>";
  var prev=state.rows.slice(0,8);
  h+="<p class='bsk-note' style='margin:10px 0 0'>Preview — first "+prev.length+" of "+state.rows.length+" rows:</p>"+
    "<div class='bsk-scroll'><table><thead><tr>"+state.headers.map(function(x){return "<th>"+esc(x)+"</th>";}).join("")+
    "</tr></thead><tbody>"+prev.map(function(r){return "<tr>"+r.map(function(v){return "<td>"+esc(v)+"</td>";}).join("")+"</tr>";}).join("")+
    "</tbody></table></div>";
  box.innerHTML=h;
}
function sendAllEligible(){return state.rows.length>0&&state.rows.length<=500;}
function updateDisclosure(){
  var box=el("bskDisclosure");if(!box)return;
  var allBox=el("bskAll"),sampleSel=el("bskSample");
  if(allBox){allBox.disabled=!sendAllEligible();if(!sendAllEligible())allBox.checked=false;}
  if(!state.headers.length){box.innerHTML="Load a sheet first — this panel will then list exactly what would be sent.";return;}
  var sendAll=!!(allBox&&allBox.checked),n=parseInt(sampleSel&&sampleSel.value,10)||20;
  var p=buildPrompt(el("bskQ")?el("bskQ").value||"(your question)":"(your question)",sendAll,n);
  box.innerHTML="<strong>Exactly what will be sent</strong> to your chosen provider when you press Ask: your question; "+
    "the "+state.headers.length+" column names ("+state.headers.map(esc).join(", ")+") with each column's type, distinct count, blank count"+
    " and numeric min/max/average; the total row count ("+state.rows.length+"); and "+
    (sendAll?"<strong>all "+state.rows.length+" data rows</strong> (you opted in)":
      "a sample of <strong>"+p.sentCount+" of "+state.rows.length+" rows</strong>, evenly spaced through the file")+
    " as CSV. About <strong>"+estTokens(p.system+p.user).toLocaleString("en-IN")+" tokens</strong> (rough estimate). "+
    (sendAll?"":"The full file is <strong>not</strong> sent.")+
    (sendAllEligible()?"":" Sending all rows is only offered for sheets up to 500 rows.");
  var ask=el("bskAsk");
  if(ask)ask.textContent=sendAll&&!state.armedAll?"Review: send all "+state.rows.length+" rows…":"Ask with my key";
}
function parseMdTable(text){
  var lines=String(text||"").split("\n"),i,j;
  for(i=0;i<lines.length-1;i++){
    if(lines[i].indexOf("|")<0)continue;
    if(!/^\s*\|?[\s:|-]+\|?\s*$/.test(lines[i+1])||lines[i+1].indexOf("-")<0)continue;
    function cells(l){l=l.trim();if(l[0]==="|")l=l.slice(1);if(l[l.length-1]==="|")l=l.slice(0,-1);
      return l.split("|").map(function(c){return c.trim().replace(/\*\*/g,"");});}
    var head=cells(lines[i]),body=[];
    for(j=i+2;j<lines.length&&lines[j].indexOf("|")>=0&&lines[j].trim();j++)body.push(cells(lines[j]));
    if(head.length&&body.length)return {headers:head,rows:body};
  }
  return null;
}
function renderTableResult(text){
  var box=el("bskTable");if(!box)return;box.innerHTML="";state.lastTable=parseMdTable(text);
  if(!state.lastTable)return;
  var t=state.lastTable;
  box.innerHTML="<h4 style='margin:12px 0 4px'>Table from the answer</h4><div class='bsk-scroll'><table><thead><tr>"+
    t.headers.map(function(x){return "<th>"+esc(x)+"</th>";}).join("")+"</tr></thead><tbody>"+
    t.rows.map(function(r){return "<tr>"+t.headers.map(function(_,j){return "<td>"+esc(r[j]||"")+"</td>";}).join("")+"</tr>";}).join("")+
    "</tbody></table></div><div class='bsk-row'><button type='button' class='act2' id='bskCsv'>Download this table as CSV</button></div>";
  el("bskCsv").onclick=function(){
    var blob=new Blob([csvOf(t.headers,t.rows)],{type:"text/csv"});
    var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="ai-sheet-answer.csv";
    document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href);},2000);};
}

var bar=null,noKey=null;
function init(){
  var root=el("byokSheet");if(!root||root.dataset.ready)return;root.dataset.ready="1";
  if(!el("bsk-style")){var st=document.createElement("style");st.id="bsk-style";st.textContent=CSS;document.head.appendChild(st);}
  root.innerHTML=
   "<div class='bsk'>"+
   "<div id='bskBadge'></div>"+
   /* Input BEFORE key entry: sheet + question first, provider/key below. */
   "<section class='bsk-card' aria-label='Your spreadsheet'><h3 style='margin:0 0 6px'>1 · Your spreadsheet (stays on this device)</h3>"+
   "<label class='f' for='bskFile'>CSV, TSV or XLSX file</label>"+
   "<input type='file' id='bskFile' accept='.csv,.tsv,.xlsx,text/csv,text/tab-separated-values,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'>"+
   "<div id='bskSheetPick'></div>"+
   "<label class='f' for='bskPaste'>…or paste CSV/TSV (first row = headers)</label>"+
   "<textarea id='bskPaste' rows='5' placeholder='region,units&#10;North,120'></textarea>"+
   "<div class='bsk-row'><button type='button' class='act2' id='bskLoadPaste'>Use pasted data</button>"+
   "<button type='button' class='act2' id='bskSampleBtn'>Load sample</button></div>"+
   "<div id='bskStats' style='margin-top:12px'></div>"+
   "<label class='f' for='bskQ'>2 · Your question</label>"+
   "<textarea id='bskQ' rows='3' placeholder='Which region has the highest revenue, and what share is it?'></textarea>"+
   "<label class='f' for='bskSample'>Sample rows to send (evenly spaced)</label>"+
   "<select id='bskSample'><option value='10'>10 rows</option><option value='20' selected>20 rows</option><option value='50'>50 rows</option></select>"+
   "<label style='display:flex;gap:8px;align-items:flex-start;margin-top:12px'><input type='checkbox' id='bskAll' style='margin-top:3px'>"+
   "<span>Send <strong>all rows</strong> instead of a sample (small sheets only, up to 500 rows — token estimate below, confirmation required)</span></label>"+
   "<p class='bsk-note' id='bskDisclosure' aria-live='polite' style='margin:12px 0 0'></p>"+
   "<p class='bsk-note'>Prefer nothing leaves this device? Explore it yourself in "+
   "<a href='/tool/csv-studio' data-goto-tool='csv-studio'>CSV Studio</a> — fully on-device.</p>"+
   "</section>"+
   "<section aria-label='Provider and key'><h3 style='margin:0 0 8px'>3 · Provider &amp; your key</h3>"+
   "<div id='bskBar'></div><div id='bskNoKey'></div>"+
   "<div class='bsk-row'><button type='button' class='act' id='bskAsk'>Ask with my key</button>"+
   "<button type='button' class='act2' id='bskStop' hidden>Stop</button></div>"+
   "<p class='msg' id='bskStatus' role='status' aria-live='polite'></p>"+
   "<div id='bskOut' aria-live='polite'></div><div id='bskTable'></div></section></div>";
  function status(m,err){var s=el("bskStatus");s.textContent=m;s.className="msg"+(err?" err":"");}
  el("bskFile").addEventListener("change",function(){
    var f=this.files&&this.files[0];if(!f)return;
    status("Reading "+f.name+" on this device…");
    var isX=/\.xlsx$/i.test(f.name);
    var read=isX?f.arrayBuffer():f.text();
    Promise.resolve(read).then(function(data){
      if(!isX){setData(parseDelimited(data,/\.tsv$/i.test(f.name)?"\t":","),f.name);status("Loaded "+f.name+" locally. Nothing sent yet.");return;}
      return loadXlsx().then(function(){
        var wb=window.XLSX.read(data,{type:"array",cellDates:true});
        state.wb=wb;state.sheetNames=wb.SheetNames||[];
        var pick=el("bskSheetPick");
        if(state.sheetNames.length>1){
          pick.innerHTML="<label class='f' for='bskSheet'>Worksheet</label><select id='bskSheet'>"+
            state.sheetNames.map(function(n){return "<option>"+esc(n)+"</option>";}).join("")+"</select>";
          el("bskSheet").addEventListener("change",function(){useSheet(this.value,f.name);});
        }else pick.innerHTML="";
        useSheet(state.sheetNames[0],f.name);
        status("Loaded "+f.name+" locally. Nothing sent yet.");});
    }).catch(function(e){status(e.message||"Could not read that file.",true);});
  });
  function useSheet(name,fileName){
    var ws=state.wb.Sheets[name];
    var grid=window.XLSX.utils.sheet_to_json(ws,{header:1,defval:"",raw:true});
    setData(grid,fileName+" · "+name);
  }
  el("bskLoadPaste").onclick=function(){
    try{var t=el("bskPaste").value;if(!t.trim())throw new Error("Paste some CSV or TSV first.");
      setData(parseDelimited(t,t.indexOf("\t")>=0&&t.split("\n")[0].indexOf(",")<0?"\t":","),"Pasted data");
      status("Pasted data loaded locally. Nothing sent yet.");}
    catch(e){status(e.message,true);}};
  el("bskSampleBtn").onclick=function(){el("bskPaste").value=SAMPLE;el("bskLoadPaste").click();};
  ["bskQ","bskSample","bskAll"].forEach(function(id){
    el(id).addEventListener("input",function(){state.armedAll=false;updateDisclosure();});
    el(id).addEventListener("change",function(){state.armedAll=false;updateDisclosure();});});
  updateDisclosure();
  loadUI().then(function(){
    var alt={id:"csv-studio",label:"CSV Studio (on-device)"};
    el("bskBadge").innerHTML=window.AiByokUI.badgeHtml(null,{onDeviceAlternative:alt});
    bar=window.AiByokUI.mountProviderBar(el("bskBar"),{showBadge:false,onDeviceAlternative:alt,
      onChange:function(sel){if(noKey)noKey.update(sel.provider);}});
    noKey=window.AiByokUI.mountNoKeyCard(el("bskNoKey"),
      {provider:bar.getSelection().provider,onDeviceAlternative:alt});
    updateDisclosure();
  }).catch(function(e){
    el("bskBadge").innerHTML="<p class='msg err' aria-live='polite'>The BYOK module could not load ("+esc(e.message)+
      "). Your sheet is still parsed locally above; reload to ask questions, or use CSV Studio on-device.</p>";});
  el("bskAsk").onclick=function(){
    var q=el("bskQ").value.trim();
    if(!state.headers.length)return status("Load a spreadsheet first (step 1).",true);
    if(!q)return status("Type your question first (step 2).",true);
    if(!bar)return status("Provider controls are still loading — try again in a moment.",true);
    var sendAll=el("bskAll").checked&&sendAllEligible();
    var p=buildPrompt(q,sendAll,parseInt(el("bskSample").value,10)||20);
    if(sendAll&&!state.armedAll){state.armedAll=true;
      status("Confirm: this sends ALL "+state.rows.length+" rows (about "+
        estTokens(p.system+p.user).toLocaleString("en-IN")+" tokens) to your provider with your key. Press “Ask with my key” again to send, or untick “Send all rows” to send only a sample.");
      el("bskAsk").textContent="Confirm — send all "+state.rows.length+" rows";return;}
    state.armedAll=false;updateDisclosure();el("bskTable").innerHTML="";
    window.AiByokUI.runChat({selection:bar.getSelection(),system:p.system,
      messages:[{role:"user",parts:[{type:"text",text:p.user}]}],
      outputEl:el("bskOut"),statusEl:el("bskStatus"),stopBtn:el("bskStop"),
      filename:"ai-sheet-answer.txt",
      onDone:function(r){if(r&&r.ok)renderTableResult(r.text);}});
  };
}
window.__widgetInit=window.__widgetInit||{};
window.__widgetInit["byok-sheet"]=init;
window.__byokSheetTest={parseDelimited:parseDelimited,setData:setData,columnStats:columnStats,
  sampleRows:sampleRows,buildPrompt:buildPrompt,parseMdTable:parseMdTable,state:state,init:init};
__lazyFill("ai-sheet-key",{id:"ai-sheet-key",cat:"AI Tools",name:"Ask Your Spreadsheet — Your API Key",desc:DESC,
 widget:"byok-sheet",noInput:true,
 extras:'<div id="byokSheet"><p class="msg" aria-live="polite">Loading spreadsheet Q&amp;A…</p></div>',
 run:function(){return DESC+"\n\nLoad the sheet first (parsed on this device), check the stats and the exact disclosure of what will be sent, then add your key. By default the full file is never sent — only headers, stats, row count and a sample.";}});
})();
