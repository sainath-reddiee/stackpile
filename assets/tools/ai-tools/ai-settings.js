/* Stackpile tool: ai-settings (AI Tools). Loaded on demand by assets/js/tool-lazy.js.
   BYOK (bring your own key) settings: the user's own provider API keys, stored
   only in this browser, sent only from this browser to the chosen provider.
   Core logic lives in assets/js/ai-byok.js (window.AiByok), loaded lazily here.
   A key is persisted to localStorage ONLY when the user ticks "Remember on this
   device" (unchecked by default) and presses Save; otherwise it is session-only.
   Keys are never rendered except masked, and the input is cleared after save. */
"use strict";
(function(){
var DESC="Bring your own API key for cloud AI tools: keys are stored only on this device (session-only unless you tick Remember), and your content is sent from your browser directly to the provider you choose. Stackpile never sees your key or content. The on-device AI tools need no key at all.";
var liveModels={}; /* providerId -> [modelId,...] from a successful Test */
var byokPromise=null;

function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
function el(id){return document.getElementById(id);}

/* Where does a saved key live? AiByok does not expose this, so check for the
   provider's presence (never the value) in its two storage buckets. */
function savedWhere(providerId){
  try{
    var s=JSON.parse(sessionStorage.getItem("stackpile_ai_keys_session_v1")||"{}");
    if(s&&s[providerId])return "session";
  }catch(e){}
  try{
    var l=JSON.parse(localStorage.getItem("stackpile_ai_keys_v1")||"{}");
    if(l&&l[providerId])return "device";
  }catch(e){}
  return null;
}

function loadByok(){
  if(window.AiByok)return Promise.resolve(window.AiByok);
  if(byokPromise)return byokPromise;
  byokPromise=new Promise(function(resolve,reject){
    var s=document.createElement("script");
    s.src="assets/js/ai-byok.js"+(window.__SPV?"?v="+window.__SPV:"");
    s.onload=function(){
      if(window.AiByok)resolve(window.AiByok);
      else{byokPromise=null;reject(new Error("loaded but AiByok missing"));}
    };
    s.onerror=function(){byokPromise=null;reject(new Error("script blocked"));};
    document.head.appendChild(s);
  });
  return byokPromise;
}

var CARD="background:var(--panel);border:var(--border);border-radius:18px;box-shadow:var(--shadow);padding:16px 18px;margin-top:14px;max-width:100%";
var BADGE="display:inline-block;background:var(--green-soft);border:1.5px solid var(--ink);border-radius:999px;padding:1px 10px;font-size:.75rem;font-weight:800;vertical-align:middle;margin-left:8px";

function modelOptions(p,settings){
  var seen={},out=[];
  var all=(window.AiByok&&window.AiByok.allModels)?window.AiByok.allModels(p.id):(p.curatedModels||[]);
  all.forEach(function(m){if(!seen[m.id]){seen[m.id]=1;out.push({id:m.id,label:m.label||m.id});}});
  (liveModels[p.id]||[]).forEach(function(id){if(id&&!seen[id]){seen[id]=1;out.push({id:id,label:id});}});
  var cur=(settings.perProviderModel&&settings.perProviderModel[p.id])||"";
  if(cur&&!seen[cur])out.push({id:cur,label:cur+" (custom)"});
  return out;
}
function currentModel(p,settings){
  return (settings.perProviderModel&&settings.perProviderModel[p.id])||
    (p.curatedModels&&p.curatedModels[0]&&p.curatedModels[0].id)||"";
}

function providerCard(p,settings){
  var isOllama=p.id==="ollama";
  var masked=window.AiByok.maskedKey(p.id);
  var where=savedWhere(p.id);
  var state=isOllama&&!masked?"No key needed (local)":masked?(where==="device"?"Saved on this device":"Session only"):"Not set";
  var opts=modelOptions(p,settings),cur=currentModel(p,settings);
  var h="";
  h+='<section class="byok-card" data-provider="'+esc(p.id)+'" style="'+CARD+'" aria-label="'+esc(p.label)+' settings">';
  h+='<h3 style="margin:0;font-size:1.15rem;font-weight:900">'+esc(p.label);
  if(p.freeTier)h+='<span style="'+BADGE+'">'+(isOllama?"Free, local":"Free tier")+"</span>";
  h+="</h3>";
  h+='<p class="st-note" style="margin:6px 0">'+esc(p.notes||"")+"</p>";
  h+='<p class="st-note" style="margin:6px 0">Key status: <strong data-role="masked">'+(masked?esc(masked):"none saved")+'</strong> · <span data-role="saved-state">'+esc(state)+"</span></p>";
  if(isOllama){
    h+='<label class="f" for="byok-base-ollama">Ollama base URL</label>';
    h+='<input type="text" id="byok-base-ollama" data-role="base-url" autocomplete="off" spellcheck="false" value="'+esc(settings.ollamaBaseUrl||p.baseUrl||"http://localhost:11434")+'">';
    h+='<p class="st-note">Start Ollama so this site may call it, for example: <code>OLLAMA_ORIGINS=https://stackpile.dev ollama serve</code>. Nothing leaves your machine.</p>';
  }
  h+='<label class="f" for="byok-key-'+esc(p.id)+'">'+esc(p.label)+" API key"+(isOllama?" (optional)":"")+"</label>";
  h+='<div style="display:flex;gap:8px;flex-wrap:wrap"><div style="flex:1 1 200px;min-width:0">';
  h+='<input type="password" id="byok-key-'+esc(p.id)+'" data-role="key" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="'+esc(p.keyHint||"Paste your key")+'">';
  h+='</div><button type="button" class="act2" data-role="toggle" aria-label="Show or hide the '+esc(p.label)+' key you typed">Show</button></div>';
  h+='<label class="check" for="byok-remember-'+esc(p.id)+'"><input type="checkbox" id="byok-remember-'+esc(p.id)+'" data-role="remember"> Remember on this device</label>';
  h+='<p class="st-note" style="margin:2px 0 0">Unchecked (the default) keeps the key for this browser session only. Ticked stores it in this browser on this device until you remove it. Never tick this on a shared device.</p>';
  h+='<div class="w-row" style="justify-content:flex-start">';
  h+='<button type="button" class="act" data-role="save">Save key</button>';
  h+='<button type="button" class="act2" data-role="test">Test key</button>';
  h+='<button type="button" class="act2" data-role="remove">Remove key</button>';
  h+='<a class="act2" style="text-decoration:none;display:inline-flex;align-items:center" href="'+esc(p.getKeyUrl)+'" target="_blank" rel="noopener noreferrer">'+(isOllama?"Get Ollama":"Get a key")+"</a>";
  h+="</div>";
  h+='<label class="f" for="byok-model-'+esc(p.id)+'">'+esc(p.label)+" model</label>";
  h+='<p class="st-note" style="margin:2px 0" data-role="model-count">'+opts.length+' models listed (curated'+
    ((window.AiByok.cachedModels&&window.AiByok.cachedModels(p.id).length)?" + fetched from "+esc(p.label):"")+
    '). Fetch to load every model your key can use.</p>';
  h+='<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px"><div style="flex:1 1 200px;min-width:0">';
  h+='<input type="search" data-role="model-search" autocomplete="off" spellcheck="false" placeholder="Search models…" aria-label="Search '+esc(p.label)+' models">';
  h+='</div><button type="button" class="act2" data-role="fetch-models">Fetch models from '+esc(p.label)+'</button></div>';
  h+='<select id="byok-model-'+esc(p.id)+'" data-role="model">';
  opts.forEach(function(m){h+='<option value="'+esc(m.id)+'"'+(m.id===cur?" selected":"")+">"+esc(m.label)+"</option>";});
  h+="</select>";
  h+='<label class="f" for="byok-custom-'+esc(p.id)+'">Custom model ID (optional)</label>';
  h+='<div style="display:flex;gap:8px;flex-wrap:wrap"><div style="flex:1 1 200px;min-width:0">';
  h+='<input type="text" id="byok-custom-'+esc(p.id)+'" data-role="custom" autocomplete="off" spellcheck="false" placeholder="Exact model ID from the provider">';
  h+='</div><button type="button" class="act2" data-role="use-custom">Use custom model</button></div>';
  h+='<p class="msg" data-role="status" aria-live="polite"></p>';
  h+="</section>";
  return h;
}

function render(root){
  var A=window.AiByok,settings=A.getSettings();
  var providers=A.PROVIDERS.slice();
  var defP=settings.defaultProvider||providers[0].id;
  var defEntry=A.provider(defP)||providers[0];
  var h="";
  h+='<div style="'+CARD+';background:var(--yellow-soft)">';
  h+='<h3 style="margin:0 0 6px;font-size:1.15rem;font-weight:900">Bring your own key (BYOK)</h3>';
  h+='<p style="margin:0 0 8px">Some AI tools can use a cloud model with <strong>your own API key</strong> from a provider you choose. Your key is stored <strong>only on this device</strong>: for this browser session only by default, or in this browser (localStorage) if you tick <strong>Remember on this device</strong> and press Save. When you run a cloud AI tool, your content goes <strong>directly from your browser to that provider</strong>. Stackpile never sees your key or your content, and there is no Stackpile server in between.</p>';
  h+='<p style="margin:0 0 8px">On a <strong>shared device</strong>, do not tick Remember, and remove your keys when you finish. Anyone with access to this browser profile could use a remembered key. Read the <a href="/page/privacy" data-nav-page="privacy">Privacy page</a> for the full picture.</p>';
  h+='<p style="margin:0 0 8px"><strong>One setup unlocks every BYOK tool:</strong> Chat with PDF, AI Summarise / Translate / Rewrite / Extract / Vision / Sheets / Code (your-key versions), Workflow Builder AI steps and Compare PDF AI meaning all reuse the key and model you save here. Each tool can still override provider or model for that run.</p>';
  h+='<p style="margin:0">No key? The on-device AI tools need none: try <a href="/tool/ai-summarize" data-goto-tool="ai-summarize">AI Summarisation</a> or <a href="/tool/ai-chat" data-goto-tool="ai-chat">AI Local Chat</a>, which run entirely on your device.</p>';
  h+="</div>";

  h+='<div style="'+CARD+'">';
  h+='<h3 style="margin:0;font-size:1.15rem;font-weight:900">Defaults</h3>';
  h+='<label class="f" for="byok-default-provider">Default provider</label>';
  h+='<select id="byok-default-provider">';
  providers.forEach(function(p){h+='<option value="'+esc(p.id)+'"'+(p.id===defP?" selected":"")+">"+esc(p.label)+"</option>";});
  h+="</select>";
  h+='<label class="f" for="byok-default-model">Default model</label>';
  h+='<select id="byok-default-model">';
  var dcur=settings.defaultModel||currentModel(defEntry,settings);
  modelOptions(defEntry,settings).forEach(function(m){h+='<option value="'+esc(m.id)+'"'+(m.id===dcur?" selected":"")+">"+esc(m.label)+"</option>";});
  if(dcur&&!modelOptions(defEntry,settings).some(function(m){return m.id===dcur;}))
    h+='<option value="'+esc(dcur)+'" selected>'+esc(dcur)+"</option>";
  h+="</select>";
  h+='<p class="msg" id="byok-default-status" aria-live="polite"></p>';
  h+="</div>";

  providers.forEach(function(p){h+=providerCard(p,settings);});

  h+='<div class="w-row" style="justify-content:flex-start;margin-top:18px">';
  h+='<button type="button" class="act2" id="byok-remove-all">Remove all keys</button></div>';
  h+='<p class="msg" id="byok-global-status" aria-live="polite"></p>';
  root.innerHTML=h;
  wire(root);
}

function cardStatus(card,text,ok){
  var s=card.querySelector('[data-role="status"]');
  if(s){s.textContent=text;s.className="msg "+(ok?"ok":"err");}
}
function refreshCardState(card,p){
  var masked=window.AiByok.maskedKey(p.id),where=savedWhere(p.id);
  var m=card.querySelector('[data-role="masked"]');
  var st=card.querySelector('[data-role="saved-state"]');
  if(m)m.textContent=masked||"none saved";
  if(st)st.textContent=(p.id==="ollama"&&!masked)?"No key needed (local)":masked?(where==="device"?"Saved on this device":"Session only"):"Not set";
}
function refreshModelPicker(card,p){
  var settings=window.AiByok.getSettings(),sel=card.querySelector('[data-role="model"]');
  if(!sel)return;
  var cur=currentModel(p,settings);
  var qEl=card.querySelector('[data-role="model-search"]');
  var q=qEl?(qEl.value||"").trim().toLowerCase():"";
  var opts=modelOptions(p,settings);
  var shown=q?opts.filter(function(m){return (m.id+" "+m.label).toLowerCase().indexOf(q)!==-1;}):opts;
  if(cur&&!shown.some(function(m){return m.id===cur;})){
    var curOpt=opts.filter(function(m){return m.id===cur;})[0]||{id:cur,label:cur};
    shown=[curOpt].concat(shown);
  }
  sel.innerHTML=shown.map(function(m){
    return '<option value="'+esc(m.id)+'"'+(m.id===cur?" selected":"")+">"+esc(m.label)+"</option>";
  }).join("");
  var count=card.querySelector('[data-role="model-count"]');
  if(count)count.textContent=(q?shown.length+" of "+opts.length+" models match":opts.length+" models listed")+
    " — pick any, or type a custom ID below.";
}
function refreshDefaults(root){
  var A=window.AiByok,settings=A.getSettings();
  var ps=el("byok-default-provider"),ms=el("byok-default-model");
  if(!ps||!ms)return;
  var entry=A.provider(ps.value)||A.PROVIDERS[0];
  var cur=(ps.value===settings.defaultProvider&&settings.defaultModel)||currentModel(entry,settings);
  var opts=modelOptions(entry,settings);
  ms.innerHTML=opts.map(function(m){
    return '<option value="'+esc(m.id)+'"'+(m.id===cur?" selected":"")+">"+esc(m.label)+"</option>";
  }).join("")+((cur&&!opts.some(function(m){return m.id===cur;}))?'<option value="'+esc(cur)+'" selected>'+esc(cur)+"</option>":"");
}

function wire(root){
  var A=window.AiByok;
  var defP=el("byok-default-provider"),defM=el("byok-default-model"),defS=el("byok-default-status");
  if(defP)defP.addEventListener("change",function(){
    var entry=A.provider(defP.value);
    var model=entry?currentModel(entry,A.getSettings()):null;
    A.setSettings({defaultProvider:defP.value,defaultModel:model});
    refreshDefaults(root);
    if(defS){defS.textContent="Default provider saved: "+(entry?entry.label:defP.value)+".";defS.className="msg ok";}
  });
  if(defM)defM.addEventListener("change",function(){
    var patch={defaultModel:defM.value,perProviderModel:{}};
    if(defP)patch.perProviderModel[defP.value]=defM.value;
    A.setSettings(patch);
    var card=root.querySelector('[data-provider="'+(defP?defP.value:"")+'"]');
    if(card&&defP)refreshModelPicker(card,A.provider(defP.value));
    if(defS){defS.textContent="Default model saved: "+defM.value+".";defS.className="msg ok";}
  });

  Array.prototype.forEach.call(root.querySelectorAll(".byok-card"),function(card){
    var p=A.provider(card.getAttribute("data-provider"));
    if(!p)return;
    var keyIn=card.querySelector('[data-role="key"]');
    var remember=card.querySelector('[data-role="remember"]');
    var toggle=card.querySelector('[data-role="toggle"]');
    if(toggle&&keyIn)toggle.addEventListener("click",function(){
      var show=keyIn.type==="password";
      keyIn.type=show?"text":"password";
      toggle.textContent=show?"Hide":"Show";
    });

    card.querySelector('[data-role="save"]').addEventListener("click",function(){
      var key=(keyIn.value||"").trim();
      if(p.id==="ollama"){
        var base=(card.querySelector('[data-role="base-url"]').value||"").trim();
        A.setSettings({ollamaBaseUrl:base||p.baseUrl});
        if(!key){
          refreshCardState(card,p);
          cardStatus(card,"Ollama base URL saved. No key is needed for local Ollama.",true);
          return;
        }
      }
      if(!key){cardStatus(card,"Paste a "+p.label+" API key first, then press Save key. Nothing was saved.",false);return;}
      var persist=!!(remember&&remember.checked);
      A.saveKey(p.id,key,{persist:persist});
      keyIn.value="";keyIn.type="password";if(toggle)toggle.textContent="Show";
      refreshCardState(card,p);
      cardStatus(card,persist?
        p.label+" key saved on this device. It stays in this browser until you remove it.":
        p.label+" key saved for this session only. It is gone when this browser session ends.",true);
    });

    card.querySelector('[data-role="test"]').addEventListener("click",function(){
      var btn=this,typed=(keyIn.value||"").trim();
      if(p.id==="ollama"){
        var base=(card.querySelector('[data-role="base-url"]').value||"").trim();
        if(base)A.setSettings({ollamaBaseUrl:base});
      }
      if(!typed&&!A.hasKey(p.id)&&p.id!=="ollama"){
        cardStatus(card,"No "+p.label+" key to test yet. Paste one above (testing does not save it), or save a key first.",false);
        return;
      }
      btn.disabled=true;cardStatus(card,"Testing with "+p.label+"...",true);
      A.testKey(p.id,typed||undefined).then(function(res){
        btn.disabled=false;
        if(res&&res.ok){
          liveModels[p.id]=res.models||[];
          refreshModelPicker(card,p);
          if(defP&&defP.value===p.id)refreshDefaults(root);
          var n=(res.models||[]).length;
          cardStatus(card,"Key works. "+p.label+" listed "+n+" model"+(n===1?"":"s")+
            "; the model picker above now includes them."+
            (typed?" This tested the key you typed, which is not saved yet. Press Save key to keep it.":""),true);
        }else{
          var msg=(res&&res.error&&res.error.message)||"The test failed.";
          cardStatus(card,msg+" The key was not saved or marked as configured by this test.",false);
        }
      }).catch(function(err){
        btn.disabled=false;
        cardStatus(card,((err&&err.message)||"The test failed.")+" The key was not saved or marked as configured by this test.",false);
      });
    });

    card.querySelector('[data-role="remove"]').addEventListener("click",function(){
      if(!A.hasKey(p.id)){keyIn.value="";keyIn.type="password";if(toggle)toggle.textContent="Show";cardStatus(card,"No "+p.label+" key is saved, so there is nothing to remove. Anything typed above was cleared.",true);return;}
      if(typeof confirm==="function"&&!confirm("Remove the saved "+p.label+" key from this browser? Other providers and settings stay untouched."))return;
      A.removeKey(p.id);
      keyIn.value="";keyIn.type="password";if(toggle)toggle.textContent="Show";
      refreshCardState(card,p);
      cardStatus(card,p.label+" key removed from this browser. Nothing else was changed.",true);
    });

    var searchIn=card.querySelector('[data-role="model-search"]');
    if(searchIn)searchIn.addEventListener("input",function(){refreshModelPicker(card,p);});
    var fetchBtn=card.querySelector('[data-role="fetch-models"]');
    if(fetchBtn)fetchBtn.addEventListener("click",function(){
      var typed=(keyIn.value||"").trim();
      if(p.id==="ollama"){
        var base=(card.querySelector('[data-role="base-url"]').value||"").trim();
        if(base)A.setSettings({ollamaBaseUrl:base});
      }
      if(!typed&&!A.hasKey(p.id)&&p.id!=="ollama"){
        cardStatus(card,"Save or paste a "+p.label+" key first — fetching uses your key, sent only to "+p.label+". Curated models above still work.",false);
        return;
      }
      fetchBtn.disabled=true;cardStatus(card,"Fetching models from "+p.label+" with your key…",true);
      A.listModels(p.id,typed?{key:typed}:undefined).then(function(models){
        fetchBtn.disabled=false;
        liveModels[p.id]=models.map(function(m){return m.id;});
        refreshModelPicker(card,p);
        if(defP&&defP.value===p.id)refreshDefaults(root);
        if(models.fallback){
          var why=(models.error&&models.error.message)||"the provider did not answer from this browser (CORS/network).";
          cardStatus(card,"Could not fetch the full list: "+why+" Showing curated models — custom model ID below always works.",false);
        }else{
          cardStatus(card,"Fetched "+models.length+" models from "+p.label+". Search above, pick any — every BYOK tool reuses this list.",true);
        }
      }).catch(function(err){
        fetchBtn.disabled=false;
        cardStatus(card,((err&&err.message)||"Fetch failed.")+" Curated models still listed; custom ID always works.",false);
      });
    });
    var modelSel=card.querySelector('[data-role="model"]');
    modelSel.addEventListener("change",function(){
      var patch={perProviderModel:{}};patch.perProviderModel[p.id]=modelSel.value;
      var settings=A.getSettings();
      if(settings.defaultProvider===p.id)patch.defaultModel=modelSel.value;
      A.setSettings(patch);
      if(defP&&defP.value===p.id)refreshDefaults(root);
      cardStatus(card,p.label+" model set to "+modelSel.value+".",true);
    });
    card.querySelector('[data-role="use-custom"]').addEventListener("click",function(){
      var custom=(card.querySelector('[data-role="custom"]').value||"").trim();
      if(!custom){cardStatus(card,"Type an exact model ID first.",false);return;}
      var patch={perProviderModel:{}};patch.perProviderModel[p.id]=custom;
      if(A.getSettings().defaultProvider===p.id)patch.defaultModel=custom;
      A.setSettings(patch);
      refreshModelPicker(card,p);
      if(defP&&defP.value===p.id)refreshDefaults(root);
      cardStatus(card,p.label+" model set to "+custom+". If the provider rejects it, pick from the list instead.",true);
    });
  });

  var all=el("byok-remove-all");
  if(all)all.addEventListener("click",function(){
    if(typeof confirm==="function"&&!confirm("Remove every saved AI provider key from this browser? Your default provider and model choices stay."))return;
    A.removeAllKeys();
    Array.prototype.forEach.call(root.querySelectorAll(".byok-card"),function(card){
      var p=A.provider(card.getAttribute("data-provider"));
      var k=card.querySelector('[data-role="key"]');
      if(k){k.value="";k.type="password";}
      var t=card.querySelector('[data-role="toggle"]');if(t)t.textContent="Show";
      var c=card.querySelector('[data-role="custom"]');if(c)c.value="";
      var r=card.querySelector('[data-role="remember"]');if(r)r.checked=false;
      if(p)refreshCardState(card,p);
    });
    var g=el("byok-global-status");
    if(g){g.textContent="All saved keys removed from this browser, and anything typed in the key fields was cleared.";g.className="msg ok";}
  });
}

function init(){
  var root=el("byokSettings");
  if(!root)return;
  root.innerHTML='<p class="msg" aria-live="polite">Loading AI settings...</p>';
  loadByok().then(function(){render(root);}).catch(function(){
    root.innerHTML='<div style="'+CARD+'"><p class="msg err" aria-live="polite" style="margin:0">'+
      "The AI settings module (assets/js/ai-byok.js) could not load, so keys cannot be managed here right now. "+
      "An ad-blocker, a blocked script or an incomplete page load can cause this. Reload the page; if it keeps failing, "+
      "the on-device AI tools still work and need no key.</p></div>";
  });
}

window.__widgetInit=window.__widgetInit||{};
window.__widgetInit["byok-settings"]=init;

__lazyFill("ai-settings",{id:"ai-settings",cat:"AI Tools",name:"AI Settings — Your API Keys",desc:DESC,
 widget:"byok-settings",
 noInput:true,
 extras:'<div id="byokSettings"><p class="msg" aria-live="polite">Loading AI settings...</p></div>',
 run:function(){
   return "This panel manages your own AI provider API keys (bring your own key).\n\n"+
   "Pick a default provider and model at the top, then use each provider card to paste, save, test or remove a key and choose its model.\n\n"+
   "Keys are stored only on this device: session-only by default, or remembered in this browser only if you tick Remember on this device and press Save key. "+
   "Content you send with a cloud AI tool goes directly from your browser to the provider you choose; Stackpile never sees your key or content. "+
   "The on-device AI tools need no key at all.";
 }});
})();
