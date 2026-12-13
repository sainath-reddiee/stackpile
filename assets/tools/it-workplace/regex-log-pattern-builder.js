/* Stackpile tool: regex-log-pattern-builder (IT & Workplace). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("regex-log-pattern-builder",{id:"regex-log-pattern-builder",cat:"IT & Workplace",name:"Regex Log Pattern Builder",desc:"Paste sample log lines and get a tested regex with named capture groups — timestamps, IPs, UUIDs, levels, key=value pairs and numbers recognised automatically.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="rlLines">Sample log lines — at least 2, same format, different values</label><textarea id="rlLines" rows="5">2026-12-13T09:15:22Z INFO api user=4217 ip=203.0.113.8 GET /v2/orders 200 142ms\n2026-12-13T09:16:03Z WARN api user=987 ip=198.51.100.4 POST /v2/orders 201 980ms\n2026-12-13T09:17:45Z ERROR api user=4217 ip=203.0.113.8 GET /v2/invoices 500 2310ms</textarea></div></div><div class="row"><div><label class="f" for="rlFlavour">Regex flavour</label><select id="rlFlavour"><option value="js">JavaScript / PCRE (?&lt;name&gt;...)</option><option value="python">Python (?P&lt;name&gt;...)</option><option value="go">Go / RE2 (?P&lt;name&gt;...)</option></select></div></div><p class="mono">On-device only. The generated pattern is tested against every sample line before you see it, and the extracted fields are shown so you can verify the grouping. Paste lines with the same structure — mixed formats produce a warning, not a silently wrong regex.</p>',
 noInput:true,
 run:function(){
  var flavour=($("rlFlavour").value||"js");
  var lines=($("rlLines").value||"").split(/\n/).map(function(s){return s.trim();}).filter(Boolean);
  if(lines.length<2)throw new Error("Paste at least 2 sample lines with the same format and different values — one line cannot show what varies.");
  if(lines.length>50)throw new Error("At most 50 sample lines; 3-5 representative lines work best.");
  function tokenize(line){var toks=[],re=/"[^"]*"|'[^']*'|\S+/g,m;while((m=re.exec(line)))toks.push(m[0]);return toks;}
  var tokenLines=lines.map(tokenize);
  var counts=tokenLines.map(function(t){return t.length;});
  var sameShape=counts.every(function(c){return c===counts[0];});
  function esc(s){return s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");}
  var TYPES=[
    ["timestamp",/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:?\d{2})?$/,"\\d{4}-\\d{2}-\\d{2}[T ]\\d{2}:\\d{2}:\\d{2}(?:\\.\\d+)?(?:Z|[+-]\\d{2}:?\\d{2})?"],
    ["date",/^\d{4}-\d{2}-\d{2}$/,"\\d{4}-\\d{2}-\\d{2}"],
    ["time",/^\d{2}:\d{2}:\d{2}(\.\d+)?$/,"\\d{2}:\\d{2}:\\d{2}(?:\\.\\d+)?"],
    ["ip",/^\d{1,3}(\.\d{1,3}){3}$/,"\\d{1,3}(?:\\.\\d{1,3}){3}"],
    ["uuid",/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/,"[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}"],
    ["email",/^[^\s@]+@[^\s@]+\.[^\s@]+$/,"[^\\s@]+@[^\\s@]+\\.[^\\s@]+"],
    ["level",/^(TRACE|DEBUG|INFO|WARN|WARNING|ERROR|FATAL|CRITICAL)$/i,"TRACE|DEBUG|INFO|WARN|WARNING|ERROR|FATAL|CRITICAL"],
    ["method",/^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)$/,"GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS"],
    ["path",/^\//,"/\\S*"],
    ["duration",/^\d+(\.\d+)?(ms|s|m)$/,"\\d+(?:\\.\\d+)?(?:ms|s|m)"],
    ["number",/^-?\d+(\.\d+)?$/,"-?\\d+(?:\\.\\d+)?"],
    ["quoted",/^".*"$/,'"[^"]*"'],
    ["word",/^[A-Za-z][\w-]*$/,"[A-Za-z][\\w-]*"]];
  function classify(tok){for(var i=0;i<TYPES.length;i++)if(TYPES[i][1].test(tok))return TYPES[i];return null;}
  var usedNames={},fields=[];
  function groupName(base){var n=base,i=2;while(usedNames[n]){n=base+"_"+i;i++;}usedNames[n]=1;return n;}
  function wrap(name,pattern){return flavour==="js"?"(?<"+name+">"+pattern+")":"(?P<"+name+">"+pattern+")";}
  function tokenPattern(colValues){
    var first=colValues[0];
    var allSame=colValues.every(function(v){return v===first;});
    if(allSame&&!/^[^=]+=/.test(first))return {pat:esc(first),field:null};
    var kv=colValues.map(function(v){var m=/^([A-Za-z_][\w.-]*)=(.+)$/.exec(v);return m?{k:m[1],v:m[2]}:null;});
    if(kv.every(Boolean)&&kv.every(function(x){return x.k===kv[0].k;})){
      var inner=classify(kv[0].v);var name=groupName(kv[0].k.replace(/[^\w]/g,"_"));
      fields.push({name:name,example:kv[0].v,kind:inner?inner[0]:"value"});
      return {pat:esc(kv[0].k)+"="+wrap(name,inner?inner[2]:"\\S+"),field:name};}
    var type=classify(first);
    var consistent=type&&colValues.every(function(v){var c=classify(v);return c&&c[0]===type[0];});
    if(consistent){var nm=groupName(type[0]);fields.push({name:nm,example:first,kind:type[0]});
      return {pat:wrap(nm,type[2]),field:nm};}
    var nm2=groupName("field");fields.push({name:nm2,example:first,kind:"free text"});
    return {pat:wrap(nm2,"\\S+"),field:nm2};}
  var cols=counts[0],parts=[];
  if(sameShape){for(var c=0;c<cols;c++){var vals=tokenLines.map(function(t){return t[c];});parts.push(tokenPattern(vals).pat);}}
  else{tokenLines[0].forEach(function(tok){parts.push(tokenPattern([tok,tok+"x"]).pat);});}
  var pattern="^"+parts.join("\\s+")+"$";
  var jsPattern=pattern.replace(/\(\?P</g,"(?<");
  var re;try{re=new RegExp(jsPattern);}catch(e){throw new Error("Internal error building pattern: "+e.message);}
  var matched=lines.filter(function(l){return re.test(l);});
  var out=["Regex log pattern — "+lines.length+" sample lines, flavour: "+flavour,"",
    "Pattern:","",pattern,"",
    "Tested: matches "+matched.length+" of "+lines.length+" sample lines."];
  if(!sameShape)out.push("WARNING: sample lines have different token counts ("+counts.join(", ")+") — the pattern was built from the first line only. Group lines by format and build one pattern per format; a single regex for mixed formats becomes unmaintainable.");
  if(matched.length<lines.length){out.push("Non-matching lines:");
    lines.filter(function(l){return !re.test(l);}).forEach(function(l){out.push("- "+l);});
    out.push("Loosen the differing token (often a free-text message at the end — replace its group with (?<message>.*) and drop the $ anchor).");}
  out.push("","=== Captured fields ===");
  if(fields.length){out.push("Field            Kind        Example from line 1");
    fields.forEach(function(f){out.push(f.name+"  "+f.kind+"  "+f.example);});}
  else out.push("No varying fields detected — every token is identical across samples, so the pattern is a literal. Paste lines with different values.");
  var m1=re.exec(lines[0]);
  if(m1&&m1.groups){out.push("","=== Extraction check (line 1) ===");
    Object.keys(m1.groups).forEach(function(k){out.push(k+" = "+m1.groups[k]);});}
  out.push("","Usage notes:",
    "- Anchors ^ and $ are included; drop $ if lines may have trailing free text, and capture it as (?<message>.*).",
    "- \\s+ between tokens tolerates variable spacing; use a single space if your format is fixed-width.",
    flavour==="python"?"- Python: re.match(pattern, line).groupdict() gives the fields as a dict."
      :flavour==="go"?"- Go/RE2: regexp.MustCompile, then SubexpNames() to map groups. RE2 has no backreferences or lookahead — this pattern uses neither."
      :"- JavaScript: line.match(regex).groups gives the named fields. PCRE tools (grep -P, ripgrep) accept the same (?<name>...) syntax.",
    "- Validate on 100+ real lines before shipping to a log pipeline; sample-built patterns overfit quietly.");
  return out.join("\n");
 }});
