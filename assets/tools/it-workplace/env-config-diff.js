/* Stackpile tool: env-config-diff (IT & Workplace). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("env-config-diff",{id:"env-config-diff",cat:"IT & Workplace",name:"Env / Config Diff + Mask",desc:"Compare staging vs prod .env, YAML or JSON config: missing keys, drifted values, secrets masked by default, and a deploy checklist.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="ecA">Config A (e.g. staging) — .env, flat YAML, or JSON</label><textarea id="ecA" rows="8">APP_ENV=staging\nAPI_URL=https://api-staging.example.com\nDB_HOST=db-staging.internal\nDB_PASSWORD=staging-secret-123\nFEATURE_RETRY=true\nCACHE_TTL=300</textarea></div><div><label class="f" for="ecB">Config B (e.g. prod)</label><textarea id="ecB" rows="8">APP_ENV=prod\nAPI_URL=https://api.example.com\nDB_HOST=db-prod.internal\nDB_PASSWORD=prod-secret-999\nCACHE_TTL=300\nNEW_FLAG=on</textarea></div></div><p class="mono">Secret-looking values are never shown — only whether they match. On-device only; nothing is uploaded.</p>',
 noInput:true,
 run:function(){
  function parse(id,label){
    var raw=($(id).value||"").trim();
    if(!raw)throw new Error("Paste "+label+" first — .env lines, flat YAML key: value, or a JSON object.");
    if(raw.charAt(0)==="{"){
      var v;try{v=JSON.parse(raw);}catch(e){throw new Error(label+" starts with { but is not valid JSON: "+e.message);}
      var flat={};
      (function walk(o,prefix){Object.keys(o).forEach(function(k){var p=prefix?prefix+"."+k:k;
        if(o[k]&&typeof o[k]==="object"&&!Array.isArray(o[k]))walk(o[k],p);else flat[p]=String(o[k]);});})(v,"");
      return flat;
    }
    var map={},bad=[];
    raw.split(/\r?\n/).forEach(function(l,i){
      var t=l.trim();if(!t||t.charAt(0)==="#")return;
      var m=t.match(/^(?:export\s+)?([A-Za-z_][\w.-]*)\s*[:=]\s*(.*)$/);
      if(!m){bad.push("line "+(i+1)+": "+t.slice(0,60));return;}
      var val=m[2].trim().replace(/^["']|["']$/g,"");
      if(m[1] in map)throw new Error(label+" defines "+m[1]+" twice — the later value would silently win. Remove the duplicate.");
      map[m[1]]=val;
    });
    if(bad.length)throw new Error(label+" has unparsable line(s): "+bad.join("; ")+". Use KEY=value or key: value per line.");
    if(!Object.keys(map).length)throw new Error(label+" parsed to zero keys — check the format.");
    return map;
  }
  var A=parse("ecA","Config A"),B=parse("ecB","Config B");
  var SECRET=/password|passwd|secret|token|api[_-]?key|private|credential|auth/i;
  function show(k,v){return SECRET.test(k)?"[MASKED, "+v.length+" chars]":v;}
  var onlyA=[],onlyB=[],changed=[],same=[];
  Object.keys(A).forEach(function(k){
    if(!(k in B))onlyA.push(k);
    else if(A[k]!==B[k])changed.push(k);
    else same.push(k);
  });
  Object.keys(B).forEach(function(k){if(!(k in A))onlyB.push(k);});
  var secretSame=same.filter(function(k){return SECRET.test(k);});
  var out=["Env / config diff — on-device. A has "+Object.keys(A).length+" key(s), B has "+Object.keys(B).length+".","",
    "Step 1 — Missing in B, present in A ("+onlyA.length+") — deploy risk if B is prod"];
  if(!onlyA.length)out.push("  none");
  onlyA.forEach(function(k){out.push("  - "+k+" = "+show(k,A[k]));});
  out.push("","Step 2 — Only in B ("+onlyB.length+")");
  if(!onlyB.length)out.push("  none");
  onlyB.forEach(function(k){out.push("  + "+k+" = "+show(k,B[k]));});
  out.push("","Step 3 — Present in both, values differ ("+changed.length+")");
  if(!changed.length)out.push("  none");
  changed.forEach(function(k){out.push("  ~ "+k+": A="+show(k,A[k])+"  B="+show(k,B[k])+(SECRET.test(k)?"  (secret differs — expected across environments; confirm it is the intended one)":""));});
  out.push("","Step 4 — Identical ("+same.length+")");
  same.forEach(function(k){out.push("  = "+k+" = "+show(k,A[k]));});
  if(secretSame.length)out.push("  WARNING: secret(s) identical across A and B: "+secretSame.join(", ")+". Shared secrets across environments mean a staging leak is a prod leak — rotate and separate.");
  out.push("","Deploy checklist",
    "- [ ] Every key in Step 1 is either added to B or confirmed intentionally absent",
    "- [ ] Changed non-secret values in Step 3 are the intended per-environment values (URLs, hosts, flags)",
    "- [ ] Secrets in B come from the secret store, not from a pasted file or chat",
    "- [ ] App fails fast on missing required keys instead of defaulting silently",
    "","=== Masked copy of B (safe to share) ===");
  Object.keys(B).sort().forEach(function(k){out.push(k+"="+show(k,B[k]));});
  out.push("","Limits: flat key comparison. Nested YAML beyond one level and multi-line values need flattening first (JSON nesting is flattened with dots). Masking is by key name — a secret stored under an innocent key name will show; rename such keys.");
  return out.join("\n");
 }});
