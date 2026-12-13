/* Stackpile tool: openapi-breaking-diff (IT & Workplace). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("openapi-breaking-diff",{id:"openapi-breaking-diff",cat:"IT & Workplace",name:"OpenAPI Diff — Breaking Changes",desc:"OpenAPI v1 vs v2: removed endpoints, new required params, dropped response codes and schema changes, with a semver verdict and migration checklist.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="oaA">OpenAPI spec A (current) — JSON. YAML specs: convert to JSON first.</label><textarea id="oaA" rows="9">{"openapi":"3.0.0","info":{"title":"Orders","version":"1.0.0"},"paths":{"/orders":{"get":{"parameters":[{"name":"page","in":"query","required":false}],"responses":{"200":{"description":"ok"}}},"post":{"responses":{"201":{"description":"created"}}}},"/orders/{id}":{"get":{"responses":{"200":{"description":"ok"},"404":{"description":"not found"}}}}},"components":{"schemas":{"Order":{"type":"object","properties":{"id":{"type":"integer"},"total":{"type":"number"},"tier":{"type":"string"}}}}}}</textarea></div><div><label class="f" for="oaB">OpenAPI spec B (proposed) — JSON</label><textarea id="oaB" rows="9">{"openapi":"3.0.0","info":{"title":"Orders","version":"2.0.0"},"paths":{"/orders":{"get":{"parameters":[{"name":"page","in":"query","required":false},{"name":"tenantId","in":"header","required":true}],"responses":{"200":{"description":"ok"}}}},"/orders/{id}":{"get":{"responses":{"200":{"description":"ok"}}}}},"components":{"schemas":{"Order":{"type":"object","properties":{"id":{"type":"string"},"total":{"type":"number"},"currency":{"type":"string"}}}}}}</textarea></div></div><p class="mono">Breaking = existing clients can fail without changing their code. On-device only.</p>',
 noInput:true,
 run:function(){
  function parse(id,label){
    var raw=($(id).value||"").trim();
    if(!raw)throw new Error("Paste "+label+" (OpenAPI JSON) first.");
    if(/^\s*openapi\s*:/m.test(raw))throw new Error(label+" looks like YAML. Convert it to JSON first (any YAML-to-JSON converter) — this tool parses JSON specs.");
    var v;try{v=JSON.parse(raw);}catch(e){throw new Error(label+" is not valid JSON: "+e.message);}
    if(!v.paths||typeof v.paths!=="object")throw new Error(label+" has no paths object — that does not look like an OpenAPI spec.");
    return v;
  }
  var A=parse("oaA","Spec A"),B=parse("oaB","Spec B");
  var METHODS=["get","post","put","patch","delete","head","options"];
  var breaking=[],minor=[],notes=[];
  function ops(spec){var map={};Object.keys(spec.paths).forEach(function(p){METHODS.forEach(function(m){
    if(spec.paths[p]&&spec.paths[p][m])map[m.toUpperCase()+" "+p]={path:p,method:m,op:spec.paths[p][m]};});});return map;}
  var opsA=ops(A),opsB=ops(B);
  Object.keys(opsA).forEach(function(k){if(!opsB[k])breaking.push("Endpoint removed: "+k);});
  Object.keys(opsB).forEach(function(k){if(!opsA[k])minor.push("Endpoint added: "+k);});
  Object.keys(opsA).forEach(function(k){
    if(!opsB[k])return;
    var a=opsA[k].op,b=opsB[k].op;
    var pa={},pb={};
    (a.parameters||[]).forEach(function(p){pa[p.in+":"+p.name]=p;});
    (b.parameters||[]).forEach(function(p){pb[p.in+":"+p.name]=p;});
    Object.keys(pb).forEach(function(pk){
      if(!pa[pk]&&pb[pk].required)breaking.push("New required parameter on "+k+": "+pb[pk].name+" ("+pb[pk].in+") — existing callers do not send it.");
      else if(!pa[pk])minor.push("New optional parameter on "+k+": "+pb[pk].name+" ("+pb[pk].in+")");
      else if(!pa[pk].required&&pb[pk].required)breaking.push("Parameter became required on "+k+": "+pb[pk].name);
    });
    Object.keys(pa).forEach(function(pk){if(!pb[pk])notes.push("Parameter removed from "+k+": "+pa[pk].name+" — callers sending it may now be ignored or rejected; check strictness.");});
    var ra=Object.keys(a.responses||{}),rb=Object.keys(b.responses||{});
    ra.forEach(function(c){if(rb.indexOf(c)<0)breaking.push("Response code removed from "+k+": "+c+" — clients handling it lose that path.");});
    rb.forEach(function(c){if(ra.indexOf(c)<0)minor.push("Response code added to "+k+": "+c);});
    var reqA=a.requestBody&&a.requestBody.required,reqB=b.requestBody&&b.requestBody.required;
    if(!reqA&&reqB)breaking.push("Request body became required on "+k+".");
  });
  function schemas(spec){return (spec.components&&spec.components.schemas)||{};}
  var sA=schemas(A),sB=schemas(B);
  Object.keys(sA).forEach(function(name){
    if(!sB[name]){breaking.push("Schema removed: "+name);return;}
    var pa=(sA[name].properties)||{},pb=(sB[name].properties)||{};
    Object.keys(pa).forEach(function(prop){
      if(!pb[prop])breaking.push("Schema property removed: "+name+"."+prop);
      else if(pa[prop].type&&pb[prop].type&&pa[prop].type!==pb[prop].type)
        breaking.push("Schema property type changed: "+name+"."+prop+" "+pa[prop].type+" -> "+pb[prop].type);
    });
    Object.keys(pb).forEach(function(prop){if(!pa[prop])minor.push("Schema property added: "+name+"."+prop);});
    var reqA=sA[name].required||[],reqB=sB[name].required||[];
    reqB.forEach(function(r){if(reqA.indexOf(r)<0)breaking.push("Schema field became required: "+name+"."+r+" — producers not sending it now fail validation.");});
  });
  Object.keys(sB).forEach(function(name){if(!sA[name])minor.push("Schema added: "+name);});
  var semver=breaking.length?"MAJOR bump required (breaking)":minor.length?"MINOR bump (backward-compatible additions)":"PATCH (no contract change detected)";
  var out=["OpenAPI breaking-change diff — on-device.",
    "Spec A: "+((A.info&&A.info.title)||"untitled")+" "+((A.info&&A.info.version)||"")+"  |  Spec B: "+((B.info&&B.info.title)||"untitled")+" "+((B.info&&B.info.version)||""),
    "Operations: "+Object.keys(opsA).length+" -> "+Object.keys(opsB).length,"",
    "Verdict: "+semver+" — "+breaking.length+" breaking, "+minor.length+" additive, "+notes.length+" note(s).","",
    "Step 1 — Breaking changes ("+breaking.length+")"];
  if(!breaking.length)out.push("  none detected");
  breaking.forEach(function(x){out.push("  BREAKING: "+x);});
  out.push("","Step 2 — Additive changes ("+minor.length+")");
  if(!minor.length)out.push("  none");
  minor.forEach(function(x){out.push("  + "+x);});
  if(notes.length){out.push("","Step 3 — Notes");notes.forEach(function(x){out.push("  - "+x);});}
  out.push("","Migration checklist");
  if(breaking.length){
    out.push("- [ ] Notify consumers with the breaking list above and a deadline",
      "- [ ] Ship behind a new major version or versioned path; keep the old contract running during migration",
      "- [ ] Update client SDKs, contract tests and docs in the same release",
      "- [ ] Add telemetry on old-contract usage so removal is evidence-based");
  }else out.push("- [ ] Safe to ship as a minor/patch per this diff; still run contract tests against real payloads");
  out.push("","Limits: compares paths, methods, parameters, response codes and component schema properties/types. It does not resolve $ref chains, enum narrowing, format changes or semantic changes (same shape, different meaning) — review those by hand.");
  return out.join("\n");
 }});
