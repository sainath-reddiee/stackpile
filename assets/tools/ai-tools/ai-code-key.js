/* Stackpile tool: ai-code-key (AI Tools). Loaded on demand by tool-lazy.js.
   BYOK code/SQL help. Code is only ever sent as text to the user's chosen
   provider; it is never executed here. */
"use strict";
(function(){
var DESC="Explain, fix, write, optimise or convert code and SQL with your own API key — Postgres, MySQL, SQLite, Snowflake and BigQuery dialects included. Your code goes from your browser directly to your provider; it is never executed here. Prefer on-device? The small local AI Code Helper needs no key.";
var LANGS=["SQL (Postgres)","SQL (MySQL)","SQL (SQLite)","SQL (Snowflake)","SQL (BigQuery)",
 "Python","JavaScript","TypeScript","Java","C#","Go","Rust","PHP","Ruby","Bash","Other"];
var MODES={
 explain:{label:"Explain",sys:"You are a patient senior engineer. Explain what the code does, step by step, in plain language, and flag anything surprising or risky. Then give the code back unchanged in one fenced code block under a heading 'Code', followed by a heading 'Explanation' with your explanation. Do not rewrite the code."},
 fix:{label:"Fix error",sys:"You are a senior engineer debugging. Find the root cause of the error, fix the code with the smallest correct change, and do not change unrelated behaviour. Reply with the full fixed code in one fenced code block under a heading 'Fixed code', then a heading 'Explanation' covering the root cause and what you changed."},
 write:{label:"Write from description",sys:"You are a senior engineer. Write clean, correct, production-minded code for the description, in the requested language/dialect, using only the schema/context provided (never invent tables or columns; state assumptions). Reply with the code in one fenced code block under a heading 'Code', then a heading 'Explanation' covering how it works and any assumptions."},
 optimise:{label:"Optimise",sys:"You are a senior performance-minded engineer. Optimise the code/query without changing its result or behaviour; prefer clarity over micro-tricks and note any index or schema change that would help more than the rewrite. Reply with the optimised code in one fenced code block under a heading 'Optimised code', then a heading 'Explanation' covering each change and its expected effect."},
 convert:{label:"Convert dialect / language",sys:"You are a senior engineer converting code between languages or SQL dialects. Preserve behaviour exactly, use idiomatic constructs of the target, and call out anything with no direct equivalent. Reply with the converted code in one fenced code block under a heading 'Converted code', then a heading 'Explanation' covering the non-obvious mappings."}};
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
function el(id){return document.getElementById(id);}
function loadScript(src,ok){return new Promise(function(res,rej){
  if(ok&&ok())return res();
  var s=document.createElement("script");s.src=src;s.async=true;
  s.onload=function(){(!ok||ok())?res():rej(new Error(src+" loaded but did not start."));};
  s.onerror=function(){rej(new Error("Could not load "+src+". Check your connection and try again."));};
  document.head.appendChild(s);});}
function loadUI(){return loadScript("assets/js/ai-byok-ui.js"+(window.__SPV?"?v="+encodeURIComponent(window.__SPV):""),
  function(){return !!window.AiByokUI;}).then(function(){return window.AiByokUI.loadCore();});}
function buildPrompt(o){
  var mode=MODES[o.mode]||MODES.explain,parts=[];
  parts.push("Mode: "+mode.label);
  if(o.mode==="convert")parts.push("Convert from: "+o.fromLang+"\nConvert to: "+o.toLang);
  else parts.push("Language / dialect: "+o.lang);
  if(o.schema&&o.schema.trim())parts.push("Schema / context:\n"+o.schema.trim());
  if(o.mode==="fix"&&o.error&&o.error.trim())parts.push("Error message:\n"+o.error.trim());
  parts.push((o.mode==="write"?"Description of what to write:\n":"Code:\n```\n")+o.code.trim()+(o.mode==="write"?"":"\n```"));
  if(o.extra&&o.extra.trim())parts.push("Extra instructions: "+o.extra.trim());
  return {system:mode.sys+" Never claim the code was run or tested. If information is missing, say what you assumed.",
          user:parts.join("\n\n")};
}
function splitAnswer(text){
  var m=String(text||"").match(/```[^\n]*\n([\s\S]*?)(?:```|$)/);
  if(!m)return {code:"",explanation:String(text||"").trim()};
  var rest=String(text).replace(m[0],"").replace(/^\s*#*\s*(Fixed code|Optimised code|Converted code|Code)\s*$/im,"").replace(/^\s*#*\s*Explanation\s*$/im,"").trim();
  return {code:m[1].replace(/\n$/,""),explanation:rest};
}
function estTokens(t){return window.AiByok&&window.AiByok.estimateTokens?window.AiByok.estimateTokens(t):Math.ceil(t.length/4);}
var CSS=".bck{box-sizing:border-box;max-width:100%}.bck *{box-sizing:border-box}"+
".bck-card{background:var(--panel,#fffdf7);color:var(--ink,#26190e);border:var(--border,2px solid #26190e);border-radius:16px;padding:14px;margin:0 0 12px;overflow-wrap:anywhere}"+
".bck textarea,.bck input[type=text],.bck select{width:100%;background:var(--panel,#fffdf7);color:var(--ink,#26190e);border:2px solid var(--ink,#26190e);border-radius:12px;padding:9px 11px;font:inherit}"+
".bck textarea.mono{font-family:'IBM Plex Mono',ui-monospace,monospace;font-size:.9rem}"+
".bck label.f{display:block;font-weight:700;margin:10px 0 5px}.bck-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px}"+
".bck-grid{display:flex;flex-wrap:wrap;gap:10px}.bck-grid>*{flex:1 1 160px;min-width:0}"+
".bck pre{background:var(--code-bg,#f8f1de);color:var(--code-ink,#2a2118);border-radius:12px;padding:12px;overflow:auto;max-width:100%}"+
".bck-note{font-size:.9rem;color:var(--ink-2,#6b5b48);line-height:1.55}"+
"@media(max-width:480px){.bck-card{padding:12px}.bck-row>*{flex:1 1 auto}}";
function langOptions(sel){return LANGS.map(function(l){return "<option"+(l===sel?" selected":"")+">"+esc(l)+"</option>";}).join("");}
var bar=null,noKey=null,lastCode="";
function currentOpts(){return {mode:el("bckMode").value,lang:el("bckLang").value,
  fromLang:el("bckFrom").value,toLang:el("bckTo").value,code:el("bckCode").value,
  error:el("bckError").value,schema:el("bckSchema").value,extra:el("bckExtra").value};}
function refreshMode(){
  var m=el("bckMode").value;
  el("bckErrorWrap").hidden=m!=="fix";
  el("bckConvertWrap").hidden=m!=="convert";
  el("bckLangWrap").hidden=m==="convert";
  el("bckCodeLabel").textContent=m==="write"?"Describe what to write":"Your code / SQL";
  el("bckCode").placeholder=m==="write"?"e.g. A query listing customers with no orders in the last 90 days, newest signup first":
    "Paste code or SQL here…";
  updateDisclosure();
}
function updateDisclosure(){
  var box=el("bckDisclosure");if(!box)return;
  var o=currentOpts(),p=buildPrompt(o);
  var bits=["the mode ("+MODES[o.mode].label+")",
    o.mode==="convert"?("from "+o.fromLang+" to "+o.toLang):("language/dialect "+o.lang),
    (o.mode==="write"?"your description":"your code")+" ("+o.code.trim().length.toLocaleString("en-IN")+" characters)"];
  if(o.mode==="fix"&&o.error.trim())bits.push("the error message");
  if(o.schema.trim())bits.push("the schema/context you typed");
  if(o.extra.trim())bits.push("your extra instructions");
  box.innerHTML="<strong>Exactly what will be sent</strong> to your chosen provider when you press Run: "+
    bits.map(esc).join("; ")+". About <strong>"+estTokens(p.system+p.user).toLocaleString("en-IN")+
    " tokens</strong> (rough estimate). The code is sent as text only — it is <strong>never executed</strong> here, and returned code is a draft to review and test yourself.";
}
function renderStructured(text){
  var box=el("bckResult");if(!box)return;
  var a=splitAnswer(text);lastCode=a.code;
  var expl=window.AiByokUI&&window.AiByokUI.renderMarkdownLite?
    window.AiByokUI.renderMarkdownLite(a.explanation):"<p>"+esc(a.explanation)+"</p>";
  box.innerHTML=(a.code?"<h4 style='margin:12px 0 4px'>Code</h4><pre><code>"+esc(a.code)+"</code></pre>"+
    "<div class='bck-row'><button type='button' class='act2' id='bckCopy'>Copy code</button></div>":"")+
    (a.explanation?"<h4 style='margin:14px 0 4px'>Explanation</h4><div class='aib-out'>"+expl+"</div>":"");
  var c=el("bckCopy");
  if(c)c.onclick=function(){
    function done(){c.textContent="Copied";setTimeout(function(){c.textContent="Copy code";},1600);}
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(lastCode).then(done,function(){});
    else{var t=document.createElement("textarea");t.value=lastCode;document.body.appendChild(t);t.select();
      try{document.execCommand("copy");done();}catch(e){}t.remove();}};
}
function init(){
  var root=el("byokCode");if(!root||root.dataset.ready)return;root.dataset.ready="1";
  if(!el("bck-style")){var st=document.createElement("style");st.id="bck-style";st.textContent=CSS;document.head.appendChild(st);}
  root.innerHTML="<div class='bck'><div id='bckBadge'></div>"+
   /* Input BEFORE key entry. */
   "<section class='bck-card' aria-label='Your code'><h3 style='margin:0 0 6px'>1 · Mode &amp; code</h3>"+
   "<div class='bck-grid'><div><label class='f' for='bckMode'>Mode</label><select id='bckMode'>"+
   Object.keys(MODES).map(function(k){return "<option value='"+k+"'>"+esc(MODES[k].label)+"</option>";}).join("")+"</select></div>"+
   "<div id='bckLangWrap'><label class='f' for='bckLang'>Language / SQL dialect</label><select id='bckLang'>"+langOptions("SQL (Snowflake)")+"</select></div></div>"+
   "<div class='bck-grid' id='bckConvertWrap' hidden><div><label class='f' for='bckFrom'>Convert from</label><select id='bckFrom'>"+langOptions("SQL (Postgres)")+"</select></div>"+
   "<div><label class='f' for='bckTo'>Convert to</label><select id='bckTo'>"+langOptions("SQL (Snowflake)")+"</select></div></div>"+
   "<label class='f' for='bckCode' id='bckCodeLabel'>Your code / SQL</label>"+
   "<textarea id='bckCode' class='mono' rows='10' spellcheck='false' placeholder='Paste code or SQL here…'></textarea>"+
   "<div class='bck-row'><label class='f' for='bckFile' style='margin:0'>…or load a text file</label>"+
   "<input type='file' id='bckFile' accept='.sql,.py,.js,.ts,.java,.cs,.go,.rs,.php,.rb,.sh,.txt,text/plain'></div>"+
   "<div id='bckErrorWrap' hidden><label class='f' for='bckError'>Error message</label>"+
   "<textarea id='bckError' class='mono' rows='3' placeholder='Paste the exact error…'></textarea></div>"+
   "<label class='f' for='bckSchema'>Schema / context (for SQL: tables, columns, keys)</label>"+
   "<textarea id='bckSchema' class='mono' rows='4' placeholder='orders(id, customer_id, order_date, amount)&#10;customers(id, name, signup_date)'></textarea>"+
   "<label class='f' for='bckExtra'>Extra instructions (optional)</label>"+
   "<input type='text' id='bckExtra' placeholder='e.g. keep it ANSI, no CTEs, explain for a beginner'>"+
   "<p class='bck-note' id='bckDisclosure' aria-live='polite' style='margin:12px 0 0'></p>"+
   "<p class='bck-note'>Prefer nothing leaves this device? The <a href='/tool/ai-code' data-goto-tool='ai-code'>on-device AI Code Helper</a> runs a small model in your tab and needs no key (desktop-first).</p>"+
   "</section>"+
   "<section aria-label='Provider and key'><h3 style='margin:0 0 8px'>2 · Provider &amp; your key</h3>"+
   "<div id='bckBar'></div><div id='bckNoKey'></div>"+
   "<div class='bck-row'><button type='button' class='act' id='bckRun'>Run with my key</button>"+
   "<button type='button' class='act2' id='bckStop' hidden>Stop</button></div>"+
   "<p class='msg' id='bckStatus' role='status' aria-live='polite'></p>"+
   "<div id='bckOut' aria-live='polite'></div><div id='bckResult'></div></section></div>";
  function status(m,err){var s=el("bckStatus");s.textContent=m;s.className="msg"+(err?" err":"");}
  el("bckMode").addEventListener("change",refreshMode);
  ["bckLang","bckFrom","bckTo","bckCode","bckError","bckSchema","bckExtra"].forEach(function(id){
    el(id).addEventListener("input",updateDisclosure);el(id).addEventListener("change",updateDisclosure);});
  el("bckFile").addEventListener("change",function(){
    var f=this.files&&this.files[0];if(!f)return;
    if(f.size>512*1024){status("That file is over 512 KB — paste just the relevant part instead.",true);return;}
    f.text().then(function(t){el("bckCode").value=t;updateDisclosure();
      status("Loaded "+f.name+" locally. Nothing sent yet.");},
      function(){status("Could not read that file.",true);});});
  refreshMode();
  loadUI().then(function(){
    var alt={id:"ai-code",label:"on-device AI Code Helper"};
    el("bckBadge").innerHTML=window.AiByokUI.badgeHtml(null,{onDeviceAlternative:alt});
    bar=window.AiByokUI.mountProviderBar(el("bckBar"),{showBadge:false,onDeviceAlternative:alt,
      onChange:function(sel){if(noKey)noKey.update(sel.provider);}});
    noKey=window.AiByokUI.mountNoKeyCard(el("bckNoKey"),
      {provider:bar.getSelection().provider,onDeviceAlternative:alt});
    updateDisclosure();
  }).catch(function(e){
    el("bckBadge").innerHTML="<p class='msg err' aria-live='polite'>The BYOK module could not load ("+esc(e.message)+
      "). Reload to use your key, or try the on-device AI Code Helper.</p>";});
  el("bckRun").onclick=function(){
    var o=currentOpts();
    if(!o.code.trim())return status(o.mode==="write"?"Describe what to write first.":"Paste your code or SQL first.",true);
    if(o.mode==="fix"&&!o.error.trim())return status("Paste the error message too — Fix error needs it to find the root cause.",true);
    if(o.mode==="convert"&&o.fromLang===o.toLang)return status("Pick two different languages/dialects to convert between.",true);
    if(!bar)return status("Provider controls are still loading — try again in a moment.",true);
    var p=buildPrompt(o);el("bckResult").innerHTML="";
    window.AiByokUI.runChat({selection:bar.getSelection(),system:p.system,
      messages:[{role:"user",parts:[{type:"text",text:p.user}]}],
      outputEl:el("bckOut"),statusEl:el("bckStatus"),stopBtn:el("bckStop"),
      filename:"ai-code-answer.txt",
      onDone:function(r){if(r&&r.ok){el("bckOut").innerHTML="";renderStructured(r.text);}}});
  };
}
window.__widgetInit=window.__widgetInit||{};
window.__widgetInit["byok-code"]=init;
window.__byokCodeTest={buildPrompt:buildPrompt,splitAnswer:splitAnswer,MODES:MODES,LANGS:LANGS,init:init};
__lazyFill("ai-code-key",{id:"ai-code-key",cat:"AI Tools",name:"Code & SQL Help — Your API Key",desc:DESC,
 widget:"byok-code",noInput:true,
 extras:'<div id="byokCode"><p class="msg" aria-live="polite">Loading code &amp; SQL help…</p></div>',
 run:function(){return DESC+"\n\nPick a mode (Explain, Fix error, Write from description, Optimise, Convert dialect/language), paste code or load a text file, add schema/context for SQL, then run with your key. Code is never executed here.";}});
})();
