/* Stackpile tool: api-json-diff (IT & Workplace). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("api-json-diff",{id:"api-json-diff",cat:"IT & Workplace",name:"API / JSON Response Diff",desc:"Two API responses in, deep diff out: added, removed, changed and type-changed fields, a breaking-change verdict and contract-test assertions.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="ajA">Response A (before / expected) — JSON</label><textarea id="ajA" rows="8">{"orderId": 99120, "status": "PAID", "total": 499.0, "customer": {"name": "Priya", "tier": "gold"}, "items": [{"sku": "A1", "qty": 2}]}</textarea></div><div><label class="f" for="ajB">Response B (after / actual) — JSON</label><textarea id="ajB" rows="8">{"orderId": "99120", "status": "PAID", "total": 499.0, "currency": "INR", "customer": {"name": "Priya"}, "items": [{"sku": "A1", "qty": 2}, {"sku": "B7", "qty": 1}]}</textarea></div></div><p class="mono">Breaking = a field removed or its type changed, because existing clients may depend on it. Added fields are usually safe. On-device only.</p>',
 noInput:true,
 run:function(){
  function parse(id,label){
    var raw=($(id).value||"").trim();
    if(!raw)throw new Error("Paste "+label+" JSON first.");
    try{return JSON.parse(raw);}catch(e){throw new Error(label+" is not valid JSON: "+e.message+" — check trailing commas and unquoted keys.");}
  }
  var A=parse("ajA","Response A"),B=parse("ajB","Response B");
  function typeOf(v){return v===null?"null":Array.isArray(v)?"array":typeof v;}
  function short(v){var s=JSON.stringify(v);return s&&s.length>60?s.slice(0,57)+"...":s;}
  function maskPath(p,v){return /token|secret|password|api[_-]?key/i.test(p)?"[MASKED]":short(v);}
  var added=[],removed=[],changed=[],typeChanged=[];
  function walk(a,b,path){
    var ta=typeOf(a),tb=typeOf(b);
    if(ta!==tb){typeChanged.push({path:path||"(root)",from:ta+" "+maskPath(path,a),to:tb+" "+maskPath(path,b)});return;}
    if(ta==="object"){
      Object.keys(a).forEach(function(k){var p=path?path+"."+k:k;
        if(!(k in b))removed.push({path:p,value:maskPath(p,a[k])});else walk(a[k],b[k],p);});
      Object.keys(b).forEach(function(k){if(!(k in a)){var p=path?path+"."+k:k;added.push({path:p,value:maskPath(p,b[k])});}});
      return;
    }
    if(ta==="array"){
      if(a.length!==b.length)changed.push({path:(path||"(root)")+".length",from:String(a.length),to:String(b.length)});
      var n=Math.min(a.length,b.length);
      for(var i=0;i<n;i++)walk(a[i],b[i],path+"["+i+"]");
      for(var j=n;j<b.length;j++)added.push({path:path+"["+j+"]",value:maskPath(path,b[j])});
      for(var k2=n;k2<a.length;k2++)removed.push({path:path+"["+k2+"]",value:maskPath(path,a[k2])});
      return;
    }
    if(a!==b)changed.push({path:path||"(root)",from:maskPath(path,a),to:maskPath(path,b)});
  }
  walk(A,B,"");
  var breaking=removed.length+typeChanged.length;
  var total=added.length+removed.length+changed.length+typeChanged.length;
  var out=["API / JSON diff — on-device. "+total+" difference(s) found.","",
    "Verdict: "+(total===0?"IDENTICAL — responses match exactly.":breaking?"BREAKING RISK — "+breaking+" removed/type-changed field(s). Existing clients may fail.":"NON-BREAKING shape change — only additions and value changes.")];
  function section(title,list,fmt){out.push("","Step — "+title+" ("+list.length+")");
    if(!list.length)out.push("  none");list.forEach(function(x){out.push("  "+fmt(x));});}
  section("Removed in B (breaking)",removed,function(x){return "- "+x.path+" was "+x.value;});
  section("Type changed (breaking)",typeChanged,function(x){return "~ "+x.path+": "+x.from+"  ->  "+x.to;});
  section("Added in B (usually safe)",added,function(x){return "+ "+x.path+" = "+x.value;});
  section("Value changed (same type)",changed,function(x){return "~ "+x.path+": "+x.from+"  ->  "+x.to;});
  out.push("","Contract-test assertions (pin the B shape so drift is caught in CI)");
  function shape(v,path,depth){
    if(depth>3)return;
    if(typeOf(v)==="object")Object.keys(v).forEach(function(k){var p=path?path+"."+k:k;
      out.push("  expect(response."+p+").toBeDefined(); // "+typeOf(v[k]));shape(v[k],p,depth+1);});
    else if(typeOf(v)==="array"&&v.length)shape(v[0],path+"[0]",depth+1);
  }
  if(typeOf(B)==="object")shape(B,"",0);else out.push("  (root is "+typeOf(B)+" — assert its type and length/value directly)");
  out.push("","Reading it: removed/type-changed = talk to consumers before shipping. Value-only changes on ids/totals = data difference, not contract drift. Array length changes may be data, not schema — check item shape, which is diffed above.",
    "Limits: compares these two payloads only. A field absent in both, or optional fields that appear sometimes, will not show — diff several samples for a real contract.");
  return out.join("\n");
 }});
