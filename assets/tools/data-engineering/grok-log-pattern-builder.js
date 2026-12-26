/* Stackpile tool: grok-log-pattern-builder (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("grok-log-pattern-builder",{id:"grok-log-pattern-builder",cat:"Data Engineering",name:"Grok Log Pattern Builder",desc:"Turn sample log lines into a tested grok pattern with named fields — plus the equivalent regex and Logstash / Vector config snippets.",
 sample:"203.0.113.7 - alice [10/Oct/2026:13:55:36 +0000] \"GET /api/orders?id=42 HTTP/1.1\" 200 2326 \"https://example.com/cart\" \"Mozilla/5.0\" 84ms\n198.51.100.23 - bob [10/Oct/2026:13:55:41 +0000] \"POST /api/checkout HTTP/1.1\" 201 512 \"-\" \"curl/8.0\" 132ms",
 run:function(inp){
  /* Paste 1+ real log lines. Recognised: ISO/Apache timestamps, IPs, UUIDs,
     log levels, HTTP method/path/status/bytes, quoted strings, key=value
     pairs, durations, numbers. With 2+ lines of the same shape, tokens that
     vary between lines become fields and tokens that stay put stay literal.
     The generated regex is compiled and run against every pasted line here,
     so the match count reported is measured, not hoped. */
  var raw=String(inp==null?"":inp);
  var lines=raw.split("\n").map(function(l){return l.replace(/\r$/,"");}).filter(function(l){return l.trim();});
  if(!lines.length)
    throw new Error("Paste one or more real log lines, e.g. 203.0.113.7 - alice [10/Oct/2026:13:55:36 +0000] \"GET /api/orders HTTP/1.1\" 200 2326 — two or more lines of the same shape give the best pattern.");
  if(lines.length>50)throw new Error(lines.length+" lines pasted — cap is 50; a handful of lines per log shape is plenty.");
  lines.forEach(function(l,i){
    if(/[\x00-\x08\x0e-\x1f]/.test(l))throw new Error("Line "+(i+1)+" contains binary/control characters — paste text log lines, not a binary file.");
    if(l.length>4000)throw new Error("Line "+(i+1)+" is "+l.length+" characters — cap is 4,000 per line; trim stack traces to the first line.");
  });

  /* JSON logs: grok is the wrong tool — parse, don't pattern-match. */
  var jsonObjs=lines.map(function(l){try{var o=JSON.parse(l);return o&&typeof o==="object"&&!Array.isArray(o)?o:null;}catch(e){return null;}});
  if(jsonObjs.some(Boolean)&&!jsonObjs.every(Boolean))
    throw new Error("Mixed paste: some lines are JSON objects and some are not — split them; JSON lines need a json codec/filter, the rest need grok. One pattern cannot honestly cover both.");
  if(jsonObjs.every(Boolean)){
    var jkeys=[],jseen={},jtypes={};
    jsonObjs.forEach(function(o){Object.keys(o).forEach(function(k){
      var ty=o[k]===null?"null":Array.isArray(o[k])?"array":typeof o[k];
      if(!jseen[k]){jseen[k]=1;jkeys.push(k);jtypes[k]={};}
      jtypes[k][ty]=1;
    });});
    var tsKey=jkeys.filter(function(k){return /^(ts|timestamp|time|@timestamp|event_time|datetime)$/i.test(k);})[0];
    var lvlKey=jkeys.filter(function(k){return /^(level|severity|lvl)$/i.test(k);})[0];
    var jout=["Detected: "+lines.length+" JSON log line(s) — these are already structured, so no grok pattern is needed (grok on JSON breaks the first time a message contains a quote or a field is reordered). Parse them instead.",
      "","Fields ("+jkeys.length+"):"];
    jkeys.forEach(function(k){jout.push("  "+k+"  <"+Object.keys(jtypes[k]).join("|")+">  e.g. "+JSON.stringify(jsonObjs[0][k]));});
    jout.push("","Logstash:",
      "  input { stdin { codec => json } }  # or the json codec on your real input",
      "  filter {",
      tsKey?"    date { match => [\""+tsKey+"\", \"ISO8601\"] }":"    # no timestamp-like field detected — event time will be ingest time",
      "  }",
      "","Vector (VRL remap):",
      "  parsed, err = parse_json(.message)",
      "  if err == null {",
      "    . = merge(., parsed)",
      "  } else {",
      "    .parse_error = err  # route these aside; do not drop silently",
      "  }",
      "","Notes: keep the raw message until parsed fields are trusted downstream; "+
      (lvlKey?"map '"+lvlKey+"' values to one severity scale before alerting on them; ":"no level/severity field detected — alerting on errors will need one; ")+
      "nested objects stay nested in both pipelines — flatten deliberately, not by accident.");
    return jout.join("\n");
  }

  /* Atomise: quoted strings and [...] groups stay whole; date+time merge. */
  function atomise(line){
    var atoms=[],i=0;
    while(i<line.length){
      if(/\s/.test(line[i])){i++;continue;}
      var rest=line.slice(i),m;
      if(m=rest.match(/^[A-Za-z_][\w.\-]*="[^"]*"/)){atoms.push(m[0]);i+=m[0].length;continue;}
      if(m=rest.match(/^"[^"]*"/)){atoms.push(m[0]);i+=m[0].length;continue;}
      if(m=rest.match(/^\[[^\]]*\]/)){atoms.push(m[0]);i+=m[0].length;continue;}
      if(m=rest.match(/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?/)){atoms.push(m[0]);i+=m[0].length;continue;}
      if(m=rest.match(/^\S+/)){atoms.push(m[0]);i+=m[0].length;continue;}
      break;
    }
    return atoms;
  }
  var atomLines=lines.map(atomise);
  var sameShape=atomLines.every(function(a){return a.length===atomLines[0].length;});
  var warnings=[];
  if(lines.length>1&&!sameShape)
    warnings.push("Lines have different token counts ("+atomLines.map(function(a){return a.length;}).join(", ")+") — pattern is built from line 1 and then tested against the rest; lines that fail usually mean a second log shape needs its own pattern (Logstash grok tries patterns in order).");

  /* Grok type -> regex body (named group added by caller). */
  var GROK_RE={
    IP:"(?:(?:\\d{1,3}\\.){3}\\d{1,3}|(?:[0-9a-fA-F]{0,4}:){2,7}[0-9a-fA-F]{0,4})",
    TIMESTAMP_ISO8601:"\\d{4}-\\d{2}-\\d{2}[T ]\\d{2}:\\d{2}:\\d{2}(?:\\.\\d+)?(?:Z|[+-]\\d{2}:?\\d{2})?",
    HTTPDATE:"\\d{2}/[A-Za-z]{3}/\\d{4}:\\d{2}:\\d{2}:\\d{2} [+-]\\d{4}",
    DATE:"\\d{4}-\\d{2}-\\d{2}",
    TIME:"\\d{2}:\\d{2}:\\d{2}(?:\\.\\d+)?",
    UUID:"[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}",
    LOGLEVEL:"(?:TRACE|DEBUG|INFO|WARN|WARNING|ERROR|FATAL|CRITICAL)",
    WORD:"\\b\\w+\\b",
    NOTSPACE:"\\S+",
    URIPATH:"(?:/[A-Za-z0-9$.+!*'(){},~:;=@#%_\\-]*)+",
    URIPATHPARAM:"(?:/[A-Za-z0-9$.+!*'(){},~:;=@#%_\\-]*)+(?:\\?[A-Za-z0-9$.+!*'(){},~:;=@#%_\\-\\[\\]&]*)?",
    NUMBER:"[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)",
    QS:'"[^"]*"',
    GREEDYDATA:".*",
    EMAILADDRESS:"[A-Za-z0-9._%+\\-]+@[A-Za-z0-9.\\-]+\\.[A-Za-z]{2,}"
  };
  function escRe(s){return s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");}
  function escGrok(s){return s.replace(/([\\^$.|?*+()[\]{}])/g,"\\$1");}

  var usedNames={},fields=[];
  function fieldName(base){
    base=base.replace(/[^A-Za-z0-9_]/g,"_");
    if(!/^[A-Za-z_]/.test(base))base="f_"+base;
    var name=base,n=2;
    while(usedNames[name]){name=base+"_"+n;n++;}
    usedNames[name]=1;return name;
  }
  /* A segment: {grok, regex, field|null, type, example} */
  function segField(grokType,baseName,example,opts){
    opts=opts||{};
    var name=fieldName(baseName);
    var conv=opts.conv?":"+opts.conv:"";
    var body=opts.reBody||GROK_RE[grokType];
    var s={grok:"%{"+grokType+":"+name+conv+"}",
           regex:"(?<"+name+">"+body+")",
           field:name,type:grokType+(conv?" ("+opts.conv+")":""),example:example};
    fields.push(s);return s;
  }
  function segLiteral(text){
    return{grok:escGrok(text),regex:escRe(text),field:null,example:text};
  }
  function joinSegs(segs,sep){
    return{grok:segs.map(function(s){return s.grok;}).join(sep),
           regex:segs.map(function(s){return s.regex;}).join(escRe(sep))};
  }

  var LEVELS=/^(TRACE|DEBUG|INFO|WARN|WARNING|ERROR|FATAL|CRITICAL)$/;
  var METHODS=/^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)$/;
  function isIP6(s){return /^[0-9a-fA-F:]+$/.test(s)&&s.indexOf("::")>=0&&s.split(":").every(function(g){return g===""||/^[0-9a-fA-F]{1,4}$/.test(g);})||/^(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$/.test(s);}
  function isIP(s){
    var m=s.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    return !!m&&m.slice(1).every(function(o){return +o<=255;});
  }
  /* Classify one atom position. examples = values across lines (or [value]).
     ctx = {prevKind} for status/bytes semantics. Returns segment. */
  function classify(examples,ctx){
    var v=examples[0];
    var allSame=examples.every(function(x){return x===v;});
    var m;
    /* quoted HTTP request: "GET /path HTTP/1.1" */
    if(m=v.match(/^"(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS) (\S+) HTTP\/([\d.]+)"$/)){
      var inner=[segField("WORD","method",m[1]),
                 segField(m[2].indexOf("?")>=0?"URIPATHPARAM":"URIPATH","path",m[2]),
                 segLiteral("HTTP/"),segField("NUMBER","http_version",m[3])];
      var j={grok:'"'+inner[0].grok+" "+inner[1].grok+" "+inner[2].grok+inner[3].grok+'"',
             regex:'"'+inner[0].regex+" "+inner[1].regex+" HTTP/"+inner[3].regex+'"',field:null,example:v,kind:"request"};
      return j;
    }
    if(/^\[[^\]]*\]$/.test(v)){
      var innerText=v.slice(1,-1);
      if(/^\d{2}\/[A-Za-z]{3}\/\d{4}:\d{2}:\d{2}:\d{2} [+-]\d{4}$/.test(innerText)){
        var ts=segField("HTTPDATE","timestamp",innerText);
        return{grok:"\\["+ts.grok+"\\]",regex:"\\["+ts.regex+"\\]",field:null,example:v,kind:"timestamp"};
      }
      if(LEVELS.test(innerText)){
        var lv=segField("LOGLEVEL","level",innerText);
        return{grok:"\\["+lv.grok+"\\]",regex:"\\["+lv.regex+"\\]",field:null,example:v,kind:"level"};
      }
      if(allSame)return segLiteral(v);
      var br=segField("NOTSPACE","bracketed",innerText,{reBody:"[^\\]]+"});
      return{grok:"\\["+br.grok+"\\]",regex:"\\["+br.regex+"\\]",field:null,example:v,kind:"bracketed"};
    }
    if(/^"[^"]*"$/.test(v)){
      if(v==='"-"'&&examples.every(function(x){return x==='"-"'||/^"[^"]*"$/.test(x);})){
        /* referrer-style: "-" or a quoted URL */
      }
      var qname=ctx.prevKind==="referrer"?"user_agent":(ctx.prevKind==="request"||ctx.afterStatus)?"referrer":"quoted";
      var qs=segField("QS",qname,v,{reBody:'"[^"]*"'});
      /* QS captures the quotes in Logstash; strip them in the regex view by
         capturing inside — keep grok QS but note it below. */
      qs.regex='"(?<'+qs.field+'>[^"]*)"';
      qs.kind=qname;
      return qs;
    }
    if(/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}/.test(v)){var s1=segField("TIMESTAMP_ISO8601","timestamp",v);s1.kind="timestamp";return s1;}
    if(/^\d{4}-\d{2}-\d{2}$/.test(v)){var s2=segField("DATE","date",v);s2.kind="date";return s2;}
    if(/^\d{2}:\d{2}:\d{2}/.test(v)){var s3=segField("TIME","time",v);s3.kind="time";return s3;}
    if(isIP(v)||isIP6(v)){var s4=segField("IP",ctx.seenIP?"ip":"client_ip",v);ctx.seenIP=true;s4.kind="ip";return s4;}
    if(/^\d+\.\d+\.\d+\.\d+$/.test(v))
      warnings.push("'"+v+"' looks like an IPv4 address but an octet exceeds 255 — left as a literal; check the sample line.");
    if(/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(v)){
      var s5=segField("UUID","request_id",v);s5.kind="uuid";return s5;}
    if(LEVELS.test(v)){var s6=segField("LOGLEVEL","level",v);s6.kind="level";return s6;}
    if(METHODS.test(v)&&ctx.nextIsPath){var s7=segField("WORD","method",v);s7.kind="method";return s7;}
    if(/^\//.test(v)){var s8=segField(v.indexOf("?")>=0?"URIPATHPARAM":"URIPATH","path",v);s8.kind="path";return s8;}
    if(/^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$/.test(v)){
      var s9=segField("EMAILADDRESS","email",v);s9.kind="email";return s9;}
    /* key=value */
    if(m=v.match(/^([A-Za-z_][\w.\-]*)=(.+)$/)){
      var key=m[1],val=m[2],valSeg;
      var base=key.split(".").pop();
      if(/^"[^"]*"$/.test(val)){valSeg=segField("QS",base,val,{reBody:'"[^"]*"'});valSeg.regex='"(?<'+valSeg.field+'>[^"]*)"';}
      else if(/^-?\d+$/.test(val))valSeg=segField("NUMBER",base,val,{conv:"int"});
      else if(/^-?\d+\.\d+$/.test(val))valSeg=segField("NUMBER",base,val,{conv:"float"});
      else if(isIP(val)||isIP6(val))valSeg=segField("IP",base,val);
      else if(/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(val))valSeg=segField("UUID",base,val);
      else if(LEVELS.test(val))valSeg=segField("LOGLEVEL",base,val);
      else valSeg=segField("NOTSPACE",base,val);
      var kv={grok:escGrok(key)+"="+valSeg.grok,regex:escRe(key)+"="+valSeg.regex,field:null,example:v,kind:"kv"};
      return kv;
    }
    /* duration 84ms / 1.2s */
    if(m=v.match(/^(\d+(?:\.\d+)?)(ms|s|us|µs)$/)){
      var dname=m[2]==="ms"?"duration_ms":m[2]==="s"?"duration_s":"duration_us";
      var ds=segField("NUMBER",dname,m[1],{conv:m[1].indexOf(".")>=0?"float":"int"});
      return{grok:ds.grok+escGrok(m[2]),regex:ds.regex+escRe(m[2]),field:null,example:v,kind:"duration"};
    }
    /* status / bytes by position */
    if(/^\d{3}$/.test(v)&&+v>=100&&+v<=599&&(ctx.prevKind==="request"||ctx.prevKind==="path"||ctx.prevKind==="method")){
      var st=segField("NUMBER","status",v,{conv:"int"});st.kind="status";ctx.afterStatus=true;return st;
    }
    if(ctx.prevKind==="status"&&(/^\d+$/.test(v)||v==="-")){
      if(v==="-"||examples.some(function(x){return x==="-";})){
        var bs=segField("NUMBER","bytes",v,{conv:"int"});
        return{grok:"(?:"+bs.grok+"|-)",regex:"(?:"+bs.regex+"|-)",field:null,example:v,kind:"bytes"};
      }
      var bs2=segField("NUMBER","bytes",v,{conv:"int"});bs2.kind="bytes";return bs2;
    }
    if(v==="-"&&allSame)return segLiteral("-");
    if(/^-?\d+$/.test(v)){var n1=segField("NUMBER","number",v,{conv:"int"});n1.kind="number";return n1;}
    if(/^-?\d+\.\d+$/.test(v)){var n2=segField("NUMBER","number",v,{conv:"float"});n2.kind="number";return n2;}
    if(allSame){
      var lit=segLiteral(v);lit.kind="literal";return lit;
    }
    /* Varies across lines but unrecognised shape: word vs notspace. */
    if(examples.every(function(x){return /^\w+$/.test(x);})){
      var wname=ctx.seenIP&&!ctx.seenUser?"user":"field";ctx.seenUser=true;
      var w=segField("WORD",wname,v);w.kind="word";return w;
    }
    var ns=segField("NOTSPACE","field",v);ns.kind="notspace";return ns;
  }

  var positions=sameShape?atomLines[0].length:atomLines[0].length;
  var segments=[],ctx={};
  /* Trailing free-text message: " - " after level/logger, or after level colon.
     Detect on line 1 atoms: a lone "-" atom with >=2 atoms after it and a
     level/timestamp before it -> rest is GREEDYDATA message. But nginx "-"
     placeholders (ident/user) come before any level, so they stay literal. */
  var msgStart=-1;
  (function(){
    var atoms=atomLines[0];
    for(var i=1;i<atoms.length-1;i++){
      if(atoms[i]==="-"&&atoms.length-i-1>=2){
        var before=atoms.slice(0,i).join(" ");
        if(LEVELS.test(atoms[i-1])||/\d{4}-\d{2}-\d{2}/.test(before)&&LEVELS.test(before.split(/\s+/).filter(function(x){return LEVELS.test(x);})[0]||"")){
          msgStart=i;break;
        }
        if(LEVELS.test(before.split(/\s+/).pop())||atoms.slice(0,i).some(function(x){return LEVELS.test(x);})){
          msgStart=i;break;
        }
      }
    }
  })();
  for(var p=0;p<positions;p++){
    if(p===msgStart){
      segments.push(segLiteral("-"));
      var msgExamples=atomLines.map(function(a){return a.slice(p+1).join(" ");});
      var ms=segField("GREEDYDATA","message",msgExamples[0]);
      ms.kind="message";segments.push(ms);
      break;
    }
    var examples=sameShape?atomLines.map(function(a){return a[p];}):[atomLines[0][p]];
    ctx.nextIsPath=p+1<positions&&/^\//.test(atomLines[0][p+1]);
    var segment=classify(examples,ctx);
    segments.push(segment);
    ctx.prevKind=segment.kind||(segment.field?"field":"literal");
    if(segment.kind==="status")ctx.afterStatus=true;
  }
  if(!fields.length)
    throw new Error("No recognisable log fields (timestamp, IP, level, status, key=value, …) in that line — it reads as plain text, not a log line. Paste a real access/app log line, e.g. 2026-10-10T13:55:36Z INFO com.app.Main - started in 84ms.");

  var grok=segments.map(function(s){return s.grok;}).join(" ");
  var regexSrc="^"+segments.map(function(s){return s.regex;}).join("\\s+")+"$";
  var re;
  try{re=new RegExp(regexSrc);}
  catch(e){throw new Error("Generated regex failed to compile ("+e.message+") — pattern: "+regexSrc);}
  var results=lines.map(function(l){
    var mm=l.match(re);
    return{line:l,match:mm?mm.groups:null};
  });
  var matched=results.filter(function(r){return r.match;}).length;

  var out=[];
  out.push("Detected: "+lines.length+" log line"+(lines.length>1?"s":"")+
    (lines.length>1?(sameShape?" of one shape ("+positions+" tokens) — varying tokens became fields, constant tokens stayed literal":" of differing shapes — pattern built from line 1"):" — recognised tokens became fields, other words stayed literal (paste 2+ lines of the same shape to generalise varying words)"),
    "Assumptions: grok built-ins (IP, TIMESTAMP_ISO8601, HTTPDATE, LOGLEVEL, URIPATHPARAM, QS…) come from Logstash's default pattern set; Vector's parse_grok ships the same names. QS captures include the quotes in Logstash — strip them with mutate gsub if needed. Status/bytes/durations get :int/:float conversion so they land numeric, not as strings.");
  warnings.forEach(function(w){out.push("⚠ "+w);});
  out.push("","Fields ("+fields.length+"):");
  fields.forEach(function(f){
    out.push("  "+f.field+"  <"+f.type+">  e.g. "+f.example);
  });
  out.push("","Grok pattern:","  "+grok,
    "","Equivalent regex (named groups, anchored):","  "+regexSrc,
    "","Test against your lines: "+matched+"/"+lines.length+" matched.");
  results.forEach(function(r,i){
    if(r.match){
      out.push("  line "+(i+1)+" ✓ "+Object.keys(r.match).filter(function(k){return r.match[k]!==undefined;})
        .map(function(k){return k+"="+r.match[k];}).join("  "));
    }else{
      out.push("  line "+(i+1)+" ✗ NO MATCH: "+r.line.slice(0,120));
    }
  });
  if(matched<lines.length)
    out.push("  Unmatched lines are usually a second log shape (health-check, error, stack trace) — add a second grok pattern for them; Logstash tries match patterns in order and tags _grokparsefailure only if all fail. Never let parse failures drop silently: route them to a dead-letter index/topic.");
  var grokEscaped=grok.replace(/\\/g,"\\\\").replace(/"/g,'\\"');
  out.push("","Logstash:",
    "  filter {",
    "    grok {",
    "      match => { \"message\" => \""+grokEscaped+"\" }",
    "      tag_on_failure => [\"_grokparsefailure\"]",
    "    }",
    (fields.some(function(f){return f.field==="timestamp";})?
    "    date { match => [\"timestamp\", \"ISO8601\", \"dd/MMM/yyyy:HH:mm:ss Z\"] }":"    # no timestamp field detected — event time will be ingest time; add a date filter if the line carries one"),
    "  }",
    "","Vector (VRL remap):",
    "  parsed, err = parse_grok(.message, \""+grokEscaped+"\")",
    "  if err == null {",
    "    . = merge(., parsed)",
    "  } else {",
    "    .parse_error = err  # route these aside; do not drop silently",
    "  }",
    "","Next checks before production: run the pattern over a day of real logs and watch the _grokparsefailure rate; confirm status/bytes landed as numbers; keep the raw message field until the parsed fields are trusted downstream.");
  return out.join("\n");
 }});
