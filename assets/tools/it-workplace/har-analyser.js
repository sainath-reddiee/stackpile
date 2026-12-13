/* Stackpile tool: har-analyser (IT & Workplace). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("har-analyser",{id:"har-analyser",cat:"IT & Workplace",name:"HAR Analyser + Redactor",desc:"Drop a browser HAR file: slowest APIs, errors, sizes and hosts, with cookies and tokens stripped so the redacted copy is safe to share with support.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="harIn">HAR JSON — export from browser DevTools Network tab (Save all as HAR), then paste here. Everything stays on this device.</label><textarea id="harIn" rows="10">{"log":{"version":"1.2","entries":[{"startedDateTime":"2026-12-13T10:00:00.000Z","time":1240,"request":{"method":"GET","url":"https://api.example.com/orders?token=SECRET123&page=1","headers":[{"name":"Authorization","value":"Bearer abc.def.ghi"},{"name":"Cookie","value":"session=xyz"}]},"response":{"status":200,"content":{"size":48200,"mimeType":"application/json"},"headers":[{"name":"Set-Cookie","value":"session=xyz"}]},"timings":{"wait":1100,"receive":90}},{"startedDateTime":"2026-12-13T10:00:01.500Z","time":320,"request":{"method":"POST","url":"https://api.example.com/checkout","headers":[{"name":"Content-Type","value":"application/json"}],"postData":{"text":"{\\"password\\":\\"hunter2\\",\\"amount\\":499}"}},"response":{"status":500,"content":{"size":210,"mimeType":"application/json"},"headers":[]},"timings":{"wait":300,"receive":10}},{"startedDateTime":"2026-12-13T10:00:02.000Z","time":85,"request":{"method":"GET","url":"https://cdn.example.com/app.js","headers":[]},"response":{"status":200,"content":{"size":910000,"mimeType":"application/javascript"},"headers":[]},"timings":{"wait":20,"receive":60}}]}}</textarea></div></div><div class="row"><div><label class="f" for="harSlow">Slow threshold (ms)</label><input type="number" id="harSlow" value="1000" min="1"></div><div><label class="f" for="harMode">Output</label><select id="harMode"><option value="both">Report + redacted HAR</option><option value="report">Report only</option><option value="redacted">Redacted HAR only</option></select></div></div><p class="mono">Secrets are masked by default: Authorization, Cookie, Set-Cookie, API-key headers, token-like query params and password fields in bodies. Still skim the redacted copy before sending it anywhere.</p>',
 noInput:true,
 run:function(){
  var raw=($("harIn").value||"").trim();
  if(!raw)throw new Error("Paste a HAR file first. In Chrome/Edge: DevTools, Network tab, right-click a request, Save all as HAR with content.");
  var slow=Number($("harSlow").value); if(!(slow>0))throw new Error("Slow threshold must be above 0 ms.");
  var mode=($("harMode")&&$("harMode").value)||"both";
  var har; try{har=JSON.parse(raw);}catch(e){throw new Error("That is not valid JSON, so it is not a HAR file. Parser said: "+e.message);}
  var entries=har&&har.log&&har.log.entries;
  if(!Array.isArray(entries)||!entries.length)throw new Error("No log.entries array found. A HAR file starts with {\"log\":{\"entries\":[...]}} — check you exported HAR, not a single request.");
  if(entries.length>5000)throw new Error("That HAR has "+entries.length+" entries. Trim it to the failing flow (clear Network, reproduce, export) — under 5,000 entries keeps this readable.");
  var SECRET_H=/^(authorization|cookie|set-cookie|x-api-key|api-key|apikey|x-auth-token|proxy-authorization)$/i;
  var SECRET_Q=/token|secret|password|passwd|api[_-]?key|auth|session|signature/i;
  var masked={headers:0,cookies:0,query:0,body:0};
  function maskBody(t){ if(typeof t!=="string")return t;
    var out=t.replace(/("(?:password|passwd|secret|token|api[_-]?key|authorization)"\s*:\s*")[^"]*(")/gi,function(m,a,b){masked.body++;return a+"[MASKED]"+b;})
             .replace(/\b(password|passwd|secret|token)=([^&\s]+)/gi,function(m,a){masked.body++;return a+"=[MASKED]";});
    return out; }
  function redactEntry(e){
    var c=JSON.parse(JSON.stringify(e));
    function scrubHeaders(hs){ (hs||[]).forEach(function(h){ if(SECRET_H.test(h.name||"")){h.value="[MASKED]";masked.headers++;} }); }
    if(c.request){ scrubHeaders(c.request.headers);
      if(Array.isArray(c.request.cookies)&&c.request.cookies.length){c.request.cookies.forEach(function(k){k.value="[MASKED]";masked.cookies++;});}
      if(c.request.url){ try{var u=new URL(c.request.url); u.searchParams.forEach(function(v,k){ if(SECRET_Q.test(k)){u.searchParams.set(k,"[MASKED]");masked.query++;} }); c.request.url=u.toString();}catch(err){} }
      if(c.request.postData&&typeof c.request.postData.text==="string")c.request.postData.text=maskBody(c.request.postData.text);
    }
    if(c.response){ scrubHeaders(c.response.headers);
      if(Array.isArray(c.response.cookies)&&c.response.cookies.length){c.response.cookies.forEach(function(k){k.value="[MASKED]";masked.cookies++;});}
      if(c.response.content&&typeof c.response.content.text==="string")c.response.content.text=maskBody(c.response.content.text);
    }
    return c;
  }
  var redactedEntries=entries.map(redactEntry);
  function hostOf(u){try{return new URL(u).host;}catch(e){return "(unparsable URL)";}}
  function pathOf(u){try{var x=new URL(u);return x.host+x.pathname;}catch(e){return String(u||"").slice(0,80);}}
  var rows=entries.map(function(e,i){return {i:i,method:(e.request&&e.request.method)||"?",url:(e.request&&e.request.url)||"",status:(e.response&&e.response.status)||0,
    time:typeof e.time==="number"?e.time:0,size:(e.response&&e.response.content&&e.response.content.size)||0,
    mime:((e.response&&e.response.content&&e.response.content.mimeType)||"unknown").split(";")[0],
    wait:(e.timings&&typeof e.timings.wait==="number")?e.timings.wait:null,started:e.startedDateTime||""};});
  var totalTime=rows.reduce(function(s,r){return s+r.time;},0), totalSize=rows.reduce(function(s,r){return s+r.size;},0);
  var errors=rows.filter(function(r){return r.status>=400||r.status===0;});
  var slowRows=rows.filter(function(r){return r.time>=slow;}).sort(function(a,b){return b.time-a.time;});
  var byHost={},byMime={},byStatus={};
  rows.forEach(function(r){var h=hostOf(r.url);byHost[h]=byHost[h]||{n:0,time:0,size:0,err:0};byHost[h].n++;byHost[h].time+=r.time;byHost[h].size+=r.size;if(r.status>=400)byHost[h].err++;
    byMime[r.mime]=(byMime[r.mime]||0)+r.size; var sc=r.status?Math.floor(r.status/100)+"xx":"no response"; byStatus[sc]=(byStatus[sc]||0)+1;});
  var starts=rows.map(function(r){return Date.parse(r.started);}).filter(isFinite);
  var span=starts.length? (Math.max.apply(null,starts)-Math.min.apply(null,starts))/1000 : null;
  function kb(b){return b>=1048576?(b/1048576).toFixed(2)+" MB":b>=1024?(b/1024).toFixed(1)+" KB":b+" B";}
  var out=[];
  if(mode!=="redacted"){
    out.push("HAR report — "+rows.length+" request(s), on-device only. Nothing was uploaded.","",
      "Step 1 — Headline numbers",
      "  Total transfer size (content.size sum): "+kb(totalSize),
      "  Sum of request times: "+Math.round(totalTime)+" ms (parallel requests overlap, so this is not wall-clock)",
      span!==null?"  Capture span (first to last start): "+span.toFixed(2)+" s":"  Capture span: unknown (no startedDateTime)",
      "  Status mix: "+Object.keys(byStatus).sort().map(function(k){return k+" x "+byStatus[k];}).join(", "),
      "  Errors (4xx/5xx/no response): "+errors.length,
      "  Slow (>= "+slow+" ms): "+slowRows.length,"",
      "Step 2 — Slowest requests (top 10)");
    rows.slice().sort(function(a,b){return b.time-a.time;}).slice(0,10).forEach(function(r){
      out.push("  "+Math.round(r.time)+" ms  "+r.method+" "+r.status+"  "+pathOf(r.url)+"  ("+kb(r.size)+(r.wait!==null?", server wait "+Math.round(r.wait)+" ms":"")+")");});
    out.push("","Step 3 — Errors to fix first");
    if(!errors.length)out.push("  None. No 4xx/5xx in this capture.");
    errors.slice(0,20).forEach(function(r){out.push("  "+r.status+"  "+r.method+" "+pathOf(r.url)+"  ("+Math.round(r.time)+" ms)");});
    if(errors.length>20)out.push("  ... and "+(errors.length-20)+" more.");
    out.push("","Step 4 — By host (count / summed time / size / errors)");
    Object.keys(byHost).sort(function(a,b){return byHost[b].time-byHost[a].time;}).forEach(function(h){var v=byHost[h];
      out.push("  "+h+": "+v.n+" req, "+Math.round(v.time)+" ms, "+kb(v.size)+", "+v.err+" error(s)");});
    out.push("","Step 5 — Size by content type");
    Object.keys(byMime).sort(function(a,b){return byMime[b]-byMime[a];}).forEach(function(m){out.push("  "+m+": "+kb(byMime[m]));});
    out.push("","Reading it: high server wait = backend/DB; high receive with big size = payload or network; many small requests to one host = chatty API or missing bundling/caching. A 0 status usually means blocked, aborted or CORS-failed before a response.",
      "","Redaction applied: "+masked.headers+" secret header(s), "+masked.cookies+" cookie value(s), "+masked.query+" query param(s), "+masked.body+" body field(s) masked.");
  }
  if(mode!=="report"){
    var redacted=JSON.parse(JSON.stringify(har)); redacted.log.entries=redactedEntries;
    out.push("","=== Redacted HAR (copy this to share) ===",JSON.stringify(redacted,null,1));
  }
  out.push("","Limits: masking covers known secret names and patterns, not every possible custom header or a token pasted into a URL path. Skim before sharing. Sizes use content.size as recorded; compressed transfer size may differ.");
  return out.join("\n");
 }});
