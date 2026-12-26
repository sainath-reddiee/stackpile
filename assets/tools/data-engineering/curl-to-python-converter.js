/* Stackpile tool: curl-to-python-converter (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("curl-to-python-converter",{id:"curl-to-python-converter",cat:"Data Engineering",name:"cURL to Python Converter",desc:"Turn an API cURL into a production-shaped Python ingestion script — session, retries, secrets from the environment, pagination TODO marked.",
 sample:"curl -X GET 'https://api.example.com/v1/orders?limit=100&page=1' \\\n  -H 'Authorization: Bearer YOUR_API_TOKEN' \\\n  -H 'Accept: application/json'",
 run:function(inp){
  var text=String(inp==null?"":inp).trim();
  if(!text)throw new Error("Paste a cURL command (copy-as-cURL from browser devtools works), e.g. curl -X GET 'https://api.example.com/v1/orders' -H 'Authorization: Bearer …'. A bare URL also works.");
  function shellTokens(s){
    var toks=[],cur="",has=false,i=0;
    s=s.replace(/\\\r?\n/g," ");
    while(i<s.length){var c=s[i];
      if(c==="'"||c==='"'){
        var q=c;i++;has=true;
        while(i<s.length&&s[i]!==q){
          if(q==='"'&&s[i]==="\\"&&i+1<s.length&&'"\\$`'.indexOf(s[i+1])>=0){cur+=s[i+1];i+=2;}
          else{cur+=s[i];i++;}
        }
        if(i>=s.length)throw new Error("Unclosed "+(q==="'"?"single":"double")+" quote in the cURL — check the pasted command for a truncated header or body.");
        i++;
      }else if(c==="$"&&s[i+1]==="'"){
        i+=2;has=true;
        while(i<s.length&&s[i]!=="'"){
          if(s[i]==="\\"&&i+1<s.length){var n=s[i+1];cur+=n==="n"?"\n":n==="t"?"\t":n;i+=2;}
          else{cur+=s[i];i++;}
        }
        if(i>=s.length)throw new Error("Unclosed $'…' quote in the cURL — check the pasted command.");
        i++;
      }else if(c==="\\"&&i+1<s.length){cur+=s[i+1];has=true;i+=2;}
      else if(/\s/.test(c)){if(has){toks.push(cur);cur="";has=false;}i++;}
      else{cur+=c;has=true;i++;}
    }
    if(has)toks.push(cur);
    return toks;
  }
  var bareUrl=/^https?:\/\/\S+$/.test(text);
  var toks=bareUrl?["curl",text]:shellTokens(text);
  if(toks[0]==="$")toks.shift();
  if(!toks.length||toks[0].toLowerCase()!=="curl"){
    if(/^https?:\/\//.test(text))throw new Error("That URL has spaces or extra text around it — paste just the URL, or the full curl command.");
    throw new Error("That does not start with 'curl' — paste a cURL command like: curl -X GET 'https://api.example.com/v1/orders' -H 'Authorization: Bearer …' (a bare https:// URL also works). Got: '"+text.slice(0,60)+"'");
  }
  var method=null,url=null,headers=[],dataParts=[],formParts=[],user=null,cookie=null,insecure=false,getFlag=false,jsonFlag=false,maxTime=null,notes=[],unsupported=[];
  var VALUE_FLAGS={"-X":"method","--request":"method","-H":"header","--header":"header","-d":"data","--data":"data","--data-raw":"dataraw","--data-binary":"data","--data-ascii":"data",
    "--data-urlencode":"urlencode","--json":"json","-u":"user","--user":"user","-b":"cookie","--cookie":"cookie","-F":"form","--form":"form",
    "-A":"ua","--user-agent":"ua","-e":"referer","--referer":"referer","--url":"url","--max-time":"maxtime","-m":"maxtime","--connect-timeout":"connecttimeout",
    "--oauth2-bearer":"bearer","-o":"output","--output":"output","--cacert":"cacert","-E":"cert","--cert":"cert","--key":"key","-x":"proxy","--proxy":"proxy"};
  var BOOL_FLAGS={"-k":"insecure","--insecure":"insecure","-G":"get","--get":"get","-L":"location","--location":"location","--compressed":"compressed",
    "-s":"quiet","--silent":"quiet","-S":"quiet","--show-error":"quiet","-i":"include","--include":"include","-v":"verbose","--verbose":"verbose",
    "-f":"fail","--fail":"fail","--http1.1":"http","--http2":"http","-I":"head","--head":"head","--retry":"retryval"};
  for(var i=1;i<toks.length;i++){
    var t=toks[i];
    if(t==="--"){if(i+1<toks.length){if(url)throw new Error("Two URLs in one command ('"+url+"' and '"+toks[i+1]+"') — convert one request at a time.");url=toks[++i];}continue;}
    if(t[0]==="-"&&t.length>1&&!/^-\d/.test(t)){
      var eq=t.indexOf("="),flag=eq>0?t.slice(0,eq):t,inlineVal=eq>0?t.slice(eq+1):null;
      /* combined short bools like -sSL */
      if(/^-[A-Za-z]{2,}$/.test(flag)&&flag.split("").slice(1).every(function(ch){return BOOL_FLAGS["-"+ch];})){
        flag.slice(1).split("").forEach(function(ch){applyBool(BOOL_FLAGS["-"+ch],"-"+ch);});continue;
      }
      if(VALUE_FLAGS[flag]||flag==="--retry"){
        var v=inlineVal;
        if(v==null){if(i+1>=toks.length)throw new Error("Flag "+flag+" needs a value but the command ends there — check the paste is complete.");v=toks[++i];}
        applyValue(VALUE_FLAGS[flag]||"retryval",v,flag);
      }else if(BOOL_FLAGS[flag])applyBool(BOOL_FLAGS[flag],flag);
      else{
        unsupported.push(flag);
        if(inlineVal==null&&i+1<toks.length&&toks[i+1][0]!=="-"&&!/^https?:\/\//.test(toks[i+1]))i++; /* skip its likely value */
      }
      continue;
    }
    if(url)throw new Error("Two URLs in one command ('"+url+"' and '"+t+"') — convert one request at a time; the script below is for a single endpoint.");
    url=t;
  }
  function applyBool(kind,flag){
    if(kind==="insecure")insecure=true;
    else if(kind==="get")getFlag=true;
    else if(kind==="head"){if(!method)method="HEAD";}
    else if(kind==="location")notes.push(flag+": requests follows redirects by default, so no code is needed.");
    else if(kind==="compressed")notes.push(flag+": requests negotiates gzip automatically; nothing to port.");
    else if(kind==="include"||kind==="verbose")notes.push(flag+" only affects curl's console output — dropped; inspect response.headers/status_code in Python instead.");
    else if(kind==="fail")notes.push(flag+" ported as response.raise_for_status().");
    else if(kind==="http")notes.push(flag+" not ported — requests/urllib3 negotiates HTTP version itself.");
  }
  function applyValue(kind,v,flag){
    if(kind==="method"){method=v.toUpperCase();
      if(!/^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)$/.test(method))throw new Error("HTTP method '"+v+"' is not one I recognise (GET/POST/PUT/PATCH/DELETE/HEAD/OPTIONS) — check the -X value.");}
    else if(kind==="header"){
      var ci=v.indexOf(":");
      if(ci<1&&/^[A-Za-z0-9-]+;$/.test(v.trim())){headers.push({name:v.trim().slice(0,-1),value:""});notes.push("-H '"+v.trim()+"' sends an empty "+v.trim().slice(0,-1)+" header (curl ';' form) — ported as an empty value.");}
      else if(ci<1)throw new Error("Header '"+v+"' has no 'Name: value' colon — fix the -H value (use 'Name;' for an empty header, 'Name:' to remove a curl default).");
      else if(v.slice(ci+1).trim()==="")notes.push("-H '"+v.slice(0,ci).trim()+":' removes curl's default "+v.slice(0,ci).trim()+" header — requests does not send it by default, so nothing to port.");
      else headers.push({name:v.slice(0,ci).trim(),value:v.slice(ci+1).trim()});
    }
    else if(kind==="data"||kind==="dataraw")dataParts.push({value:v,urlencode:false,raw:kind==="dataraw"});
    else if(kind==="urlencode")dataParts.push({value:v,urlencode:true});
    else if(kind==="json"){jsonFlag=true;dataParts.push({value:v,urlencode:false,raw:false});
      if(!headers.some(function(h){return h.name.toLowerCase()==="content-type";}))headers.push({name:"Content-Type",value:"application/json"});
      if(!headers.some(function(h){return h.name.toLowerCase()==="accept";}))headers.push({name:"Accept",value:"application/json"});}
    else if(kind==="user")user=v;
    else if(kind==="cookie")cookie=v;
    else if(kind==="form")formParts.push(v);
    else if(kind==="ua")headers.push({name:"User-Agent",value:v});
    else if(kind==="referer")headers.push({name:"Referer",value:v});
    else if(kind==="url"){if(url)throw new Error("Two URLs in one command — convert one request at a time.");url=v;}
    else if(kind==="maxtime"){maxTime=Number(v);if(!(maxTime>0))throw new Error("--max-time '"+v+"' must be a positive number of seconds.");}
    else if(kind==="connecttimeout")notes.push("--connect-timeout "+v+" folded into the (connect, read) timeout tuple — adjust if connect needs its own budget.");
    else if(kind==="bearer")headers.push({name:"Authorization",value:"Bearer "+v});
    else if(kind==="output")notes.push(flag+" "+v+" not ported as a file write — the script prints/saves JSONL; add response.content handling if you need the raw file.");
    else if(kind==="cacert"||kind==="cert"||kind==="key")notes.push(flag+" "+v+" (TLS client cert/CA) not ported automatically — pass verify=/cert= to session.request with your real paths.");
    else if(kind==="proxy")notes.push(flag+" "+v+" not ported — set session.proxies or HTTPS_PROXY env if this endpoint really needs a proxy.");
    else if(kind==="retryval")notes.push("--retry "+v+" superseded by the urllib3 Retry adapter in the script (tune total/backoff there).");
  }
  if(!url)throw new Error("No URL found in that cURL — expected something like curl 'https://api.example.com/v1/orders' …");
  var urlM=url.match(/^(https?):\/\/([^/?#]+)([^?#]*)(\?([^#]*))?(#.*)?$/i);
  if(!urlM)throw new Error("URL '"+url+"' is not a valid http(s) URL — check the scheme and host. (File/ftp URLs are not API ingestion endpoints.)");
  var scheme=urlM[1].toLowerCase(),host=urlM[2],path=urlM[3]||"/",query=urlM[5]||"";
  var urlUser=null;
  var at=host.lastIndexOf("@");
  if(at>=0){urlUser=host.slice(0,at);host=host.slice(at+1);notes.push("Credentials embedded in the URL were moved to HTTP basic auth from the environment — never commit a URL with a password in it.");}
  if(!method)method=(dataParts.length||formParts.length)&&!getFlag?"POST":"GET";
  if(getFlag&&dataParts.length)notes.push("-G: the -d data was moved into query params, matching curl.");
  /* ---- secrets: never echo a credential value ---- */
  var envVars=[];
  function envName(base){
    var n=base.toUpperCase().replace(/[^A-Z0-9]+/g,"_").replace(/^_+|_+$/g,"")||"API_SECRET";
    if(envVars.indexOf(n)<0)envVars.push(n);return n;
  }
  function pyStr(s){return JSON.stringify(s);}
  function secretExpr(env){return 'os.environ["'+env+'"]';}
  var SECRET_HEADER=/^(authorization|proxy-authorization|x-api-key|api-key|x-auth-token|x-access-token|cookie|x-amz-security-token)$/i;
  var headerLines=[],maskedHeaders=[];
  (function(){var merged=[],byName={};
    headers.forEach(function(h){var k=h.name.toLowerCase();
      if(byName[k]){byName[k].value=byName[k].value+", "+h.value;notes.push("Duplicate "+h.name+" header combined into one comma-joined value (a Python dict cannot hold the same header twice; HTTP list headers combine this way).");}
      else{byName[k]=h;merged.push(h);}});
    headers=merged;})();
  headers.forEach(function(h){
    var shellVar=h.value.match(/^\$\{?([A-Za-z_][A-Za-z0-9_]*)\}?$/);
    var bearer=h.value.match(/^(Bearer|Basic|Token)\s+(.+)$/i);
    if(SECRET_HEADER.test(h.name)){
      var env=envName(h.name==="Authorization"?"API_TOKEN":h.name);
      maskedHeaders.push(h.name);
      if(shellVar){envName(shellVar[1]);headerLines.push("    "+pyStr(h.name)+": "+secretExpr(shellVar[1])+",");}
      else if(bearer)headerLines.push("    "+pyStr(h.name)+": "+pyStr(bearer[1]+" ")+" + "+secretExpr(env)+",");
      else headerLines.push("    "+pyStr(h.name)+": "+secretExpr(env)+",");
    }else if(shellVar){envName(shellVar[1]);headerLines.push("    "+pyStr(h.name)+": "+secretExpr(shellVar[1])+",");}
    else if(/\$\{?[A-Za-z_]/.test(h.value)){
      var parts=h.value.split(/(\$\{?[A-Za-z_][A-Za-z0-9_]*\}?)/g).filter(Boolean).map(function(p){
        var m=p.match(/^\$\{?([A-Za-z_][A-Za-z0-9_]*)\}?$/);
        if(m){envName(m[1]);return secretExpr(m[1]);}return pyStr(p);});
      headerLines.push("    "+pyStr(h.name)+": "+parts.join(" + ")+",");
    }
    else headerLines.push("    "+pyStr(h.name)+": "+pyStr(h.value)+",");
  });
  var authExpr=null;
  var creds=user||urlUser;
  if(creds){
    var ci2=creds.indexOf(":");
    var uname=ci2>=0?creds.slice(0,ci2):creds;
    if(ci2>=0&&creds.slice(ci2+1)){envName("API_PASSWORD");authExpr="("+pyStr(uname)+", "+secretExpr("API_PASSWORD")+")";maskedHeaders.push("basic-auth password");}
    else{envName("API_PASSWORD");authExpr="("+pyStr(uname)+", "+secretExpr("API_PASSWORD")+")";notes.push("-u "+uname+" had no password (curl would prompt) — the script reads it from API_PASSWORD.");}
  }
  if(cookie){envName("API_COOKIE");maskedHeaders.push("Cookie");
    headerLines.push('    "Cookie": '+secretExpr("API_COOKIE")+",");}
  /* query params */
  var params=[],secretParams=[],paginationParams=[];
  function addParam(k,v){
    if(/^(api[_-]?key|access[_-]?token|auth|token|password|secret|signature)$/i.test(k)){
      var env=envName(k);secretParams.push(k);params.push({k:k,expr:secretExpr(env)});
    }else params.push({k:k,expr:pyStr(v)});
    if(/^(page|page_size|per_page|limit|offset|cursor|next|starting_after)$/i.test(k))paginationParams.push(k);
  }
  if(query)query.split("&").filter(Boolean).forEach(function(pair){
    var eq=pair.indexOf("="),k=eq>=0?pair.slice(0,eq):pair,v=eq>=0?pair.slice(eq+1):"";
    try{k=decodeURIComponent(k.replace(/\+/g," "));v=decodeURIComponent(v.replace(/\+/g," "));}catch(e){}
    addParam(k,v);
  });
  /* body */
  var bodyKind=null,bodyLines=[],contentType=(headers.filter(function(h){return h.name.toLowerCase()==="content-type";})[0]||{}).value||"";
  function maskJsonSecrets(obj){
    if(Array.isArray(obj))return obj.map(maskJsonSecrets);
    if(obj&&typeof obj==="object"){var o={};Object.keys(obj).forEach(function(k){
      if(/password|secret|token|api[_-]?key/i.test(k)&&typeof obj[k]==="string"&&obj[k]){o[k]="__ENV_"+envName(k)+"__";maskedHeaders.push("body field "+k);}
      else o[k]=maskJsonSecrets(obj[k]);});return o;}
    return obj;
  }
  function pyLiteral(v,indent){
    if(v===null)return "None";if(v===true)return "True";if(v===false)return "False";
    if(typeof v==="number")return String(v);
    if(typeof v==="string"){
      var m=v.match(/^__ENV_([A-Z0-9_]+)__$/);if(m)return secretExpr(m[1]);
      return pyStr(v);}
    var pad=" ".repeat(indent),pad2=" ".repeat(indent+4);
    if(Array.isArray(v))return v.length?"[\n"+v.map(function(x){return pad2+pyLiteral(x,indent+4)+",";}).join("\n")+"\n"+pad+"]":"[]";
    var keys=Object.keys(v);
    return keys.length?"{\n"+keys.map(function(k){return pad2+pyStr(k)+": "+pyLiteral(v[k],indent+4)+",";}).join("\n")+"\n"+pad+"}":"{}";
  }
  if(formParts.length&&dataParts.length)throw new Error("Both -F (multipart) and -d (body) are present — curl sends one body; remove whichever is wrong and convert again.");
  if(formParts.length){
    bodyKind="files";var fileLines=[],fieldLines=[];
    formParts.forEach(function(f){
      var eq=f.indexOf("=");if(eq<1)throw new Error("Form field '"+f+"' is not name=value (or name=@file) — fix the -F value.");
      var k=f.slice(0,eq),v=f.slice(eq+1);
      var typeM=v.match(/;type=([^;]+)/),ctype=typeM?typeM[1]:null;
      if(ctype)v=v.replace(/;type=[^;]+/,"");
      var fnM=v.match(/;filename=([^;]+)/);if(fnM)v=v.replace(/;filename=[^;]+/,"");
      if(v[0]==="@"){var fname=v.slice(1);
        fileLines.push("    "+pyStr(k)+": "+(ctype||fnM?"("+pyStr(fnM?fnM[1]:fname.split("/").pop())+", open("+pyStr(fname)+', "rb"), '+pyStr(ctype||"application/octet-stream")+")":"open("+pyStr(fname)+', "rb")')+",  # TODO: close after upload / use a with-block");}
      else if(ctype)fieldLines.push("    "+pyStr(k)+": (None, "+pyStr(v)+", "+pyStr(ctype)+"),");
      else fieldLines.push("    "+pyStr(k)+": "+pyStr(v)+",");
    });
    bodyLines=fileLines.concat(fieldLines.length?["}","DATA = {"].concat(fieldLines):[]);
    if(fieldLines.length)notes.push("Multipart -F split into files= (the @file parts) and data= (plain fields), as requests expects.");
  }else if(dataParts.length){
    var fileParts=dataParts.filter(function(d){return !d.raw&&!d.urlencode&&d.value[0]==="@";});
    if(fileParts.length&&dataParts.length>1)
      throw new Error("Mixing @file data with other -d parts: curl concatenates them with '&', which this converter will not guess at — send the file alone (-d @file) or inline the body.");
    if(fileParts.length===1){
      var fname=fileParts[0].value.slice(1);
      if(getFlag)throw new Error("-G with -d @"+fname+": curl reads the file into the query string — inline the parameters instead so they can be reviewed.");
      if(fname==="-")throw new Error("-d @- reads the body from stdin — paste the actual body instead of converting a stdin read.");
      if(jsonFlag||/json/i.test(contentType)){bodyKind="json";bodyLines=["json.load(open("+pyStr(fname)+"))  # curl -d @"+fname+" reads the JSON body from this file"];}
      else{bodyKind="data-raw";bodyLines=["open("+pyStr(fname)+", \"rb\").read()  # curl -d @"+fname+" reads the body from this file — it is NOT the literal text '@"+fname+"'"];}
      notes.push("@"+fname+" ported as a file read, matching curl (only --data-raw sends '@' literally).");
    }else{
    // Pairs per part: --data-urlencode value may itself contain & and = (curl
    // encodes the whole value); plain -d parts are already &-joined pairs.
    function partPairs(d){
      if(d.urlencode){
        var eq=d.value.indexOf("=");
        if(eq===0)return [{k:"",v:d.value.slice(1)}];
        if(eq>0)return [{k:d.value.slice(0,eq),v:d.value.slice(eq+1)}];
        var at=d.value.indexOf("@");
        if(at>0)throw new Error("--data-urlencode '"+d.value+"' reads a file (name@file) — inline the value so it can be reviewed, or use -d @file for a raw body.");
        return [{k:"",v:d.value}];
      }
      return d.value.split("&").filter(Boolean).map(function(pair){
        var e2=pair.indexOf("="),k=e2>=0?pair.slice(0,e2):pair,v=e2>=0?pair.slice(e2+1):null;
        if(v===null)return null;
        try{k=decodeURIComponent(k.replace(/\+/g," "));v=decodeURIComponent(v.replace(/\+/g," "));}catch(e){}
        return {k:k,v:v};
      });
    }
    var allPairs=[],rawBody=false;
    dataParts.forEach(function(d){var ps=partPairs(d);if(ps.indexOf(null)>=0)rawBody=true;else allPairs=allPairs.concat(ps);});
    var joined=dataParts.map(function(d){return d.value;}).join("&");
    if(getFlag){
      if(rawBody)throw new Error("-G data must be name=value pairs to move into query params — got: "+joined.slice(0,80));
      allPairs.forEach(function(pr){addParam(pr.k,pr.v);});
    }else if(/json/i.test(contentType)||jsonFlag||/^\s*[\[{]/.test(joined)){
      var parsed=null;try{parsed=JSON.parse(joined);}catch(e){}
      if(parsed!==null){bodyKind="json";bodyLines=[pyLiteral(maskJsonSecrets(parsed),0)];}
      else{bodyKind="data-raw";bodyLines=[pyStr(joined)];
        notes.push("⚠ Body looks like JSON but does not parse — sent as raw data= exactly as pasted. Fix the JSON and use json= so requests sets encoding correctly.");}
    }else if(!rawBody&&allPairs.length){
      bodyKind="data";
      var seenK={},dupK=false;
      allPairs.forEach(function(pr){if(seenK[pr.k])dupK=true;seenK[pr.k]=1;});
      var pairExpr=function(pr){
        if(/password|secret|token|api[_-]?key/i.test(pr.k)&&pr.v){maskedHeaders.push("form field "+pr.k);return secretExpr(envName(pr.k));}
        return pyStr(pr.v);};
      if(dupK){notes.push("Duplicate form field name(s) kept as a list of tuples — a dict would silently drop all but the last value.");
        bodyLines=["[\n"+allPairs.map(function(pr){return "    ("+pyStr(pr.k)+", "+pairExpr(pr)+"),";}).join("\n")+"\n]"];}
      else{var pairs={};allPairs.forEach(function(pr){pairs[pr.k]=/password|secret|token|api[_-]?key/i.test(pr.k)&&pr.v?"__ENV_"+envName(pr.k)+"__":pr.v;
        if(/password|secret|token|api[_-]?key/i.test(pr.k)&&pr.v)maskedHeaders.push("form field "+pr.k);});
        bodyLines=[pyLiteral(pairs,0)];}
    }else{bodyKind="data-raw";bodyLines=[pyStr(joined)];}
    }
  }
  if(unsupported.length)notes.push("⚠ Unsupported curl flag(s) NOT ported: "+unsupported.join(", ")+" — check what they did before relying on this script; nothing was silently translated.");
  if(insecure)notes.push("⚠ -k/--insecure ported as verify=False — TLS verification is OFF. Fix the certificate chain instead of shipping this.");
  var baseUrl=scheme+"://"+host+path;
  var readTimeout=maxTime||60;
  var out=[];
  out.push("Detected: "+(bareUrl?"bare URL — treated as a GET with no headers":"cURL "+method+" "+host+path)+
    " ("+headers.length+" header(s)"+(bodyKind?", "+bodyKind+" body":"")+(params.length?", "+params.length+" query param(s)":"")+")"+
    (maskedHeaders.length?" — secret value(s) masked and read from the environment instead: "+maskedHeaders.join(", "):" — no credentials found")+
    ". Ingestion-shaped script: session + retry/backoff + timeouts; pagination is a marked TODO, not invented.");
  out.push("");
  notes.forEach(function(n){out.push("# NOTE: "+n);});
  if(envVars.length)out.push("# Set before running: "+envVars.map(function(e){return e+"=…";}).join("  ")+"   (never hard-code these)");
  out.push("import json","import os","import sys","","import requests","from requests.adapters import HTTPAdapter","from urllib3.util.retry import Retry","","");
  out.push("URL = "+pyStr(baseUrl));
  if(headerLines.length)out.push("HEADERS = {",headerLines.join("\n"),"}");
  if(params.length){
    var seenP={},dupP=false;params.forEach(function(pr){if(seenP[pr.k])dupP=true;seenP[pr.k]=1;});
    if(dupP){out.push("PARAMS = [  # list of tuples: duplicate query keys preserved (a dict would drop all but the last)");
      params.forEach(function(pr){out.push("    ("+pyStr(pr.k)+", "+pr.expr+"),");});out.push("]");}
    else{out.push("PARAMS = {");params.forEach(function(pr){out.push("    "+pyStr(pr.k)+": "+pr.expr+",");});out.push("}");}
  }
  if(bodyKind==="json")out.push("PAYLOAD = "+bodyLines[0]);
  else if(bodyKind==="data")out.push("DATA = "+bodyLines[0]);
  else if(bodyKind==="data-raw")out.push("DATA = "+bodyLines[0]);
  else if(bodyKind==="files"){out.push("FILES = {",bodyLines.join("\n"),"}");}
  out.push("","","def build_session() -> requests.Session:","    session = requests.Session()",
    "    retry = Retry(","        total=5,","        backoff_factor=1.0,  # waits ~1s, 2s, 4s, 8s between attempts",
    "        status_forcelist=(429, 500, 502, 503, 504),",
    method==="GET"||method==="HEAD"?"        allowed_methods=frozenset([\"GET\", \"HEAD\"]),":
      "        allowed_methods=frozenset([\"GET\", \"HEAD\", \""+method+"\"]),  # ⚠ retrying "+method+" can double-submit — keep only if the API is idempotent or you send an idempotency key",
    "        respect_retry_after_header=True,  # honour 429 Retry-After","    )",
    "    adapter = HTTPAdapter(max_retries=retry)",
    "    session.mount(\"https://\", adapter)","    session.mount(\"http://\", adapter)","    return session","","",
    "def fetch(session: requests.Session) -> dict:");
  var callArgs=["URL"];
  if(headerLines.length)callArgs.push("headers=HEADERS");
  if(params.length)callArgs.push("params=PARAMS");
  if(bodyKind==="json")callArgs.push("json=PAYLOAD");
  else if(bodyKind==="data"||bodyKind==="data-raw")callArgs.push("data=DATA");
  else if(bodyKind==="files"){callArgs.push("files=FILES");if(bodyLines.indexOf("DATA = {")>=0)callArgs.push("data=DATA");}
  if(authExpr)callArgs.push("auth="+authExpr);
  if(insecure)callArgs.push("verify=False"); /* warning is in the NOTE header — a comment here would eat the rest of the call */
  callArgs.push("timeout=(10, "+readTimeout+")");
  out.push("    response = session.request("+pyStr(method)+", "+callArgs.join(", ")+")",
    "    response.raise_for_status()",
    method==="HEAD"?"    return {\"status_code\": response.status_code, \"headers\": dict(response.headers)}  # HEAD has no body — response.json() would fail":
    "    return response.json()  # TODO: if the API returns non-JSON, use response.text / response.content","","",
    "def main() -> int:","    session = build_session()","    payload = fetch(session)",
    "    # TODO(pagination): this fetches ONE page only."+
      (paginationParams.length?" The URL already carries "+paginationParams.join("/")+" — loop it (increment page/offset or follow the cursor) until an empty/short page, and stop on a repeated cursor.":" Check the API docs for page/offset/cursor or a Link: rel=\"next\" header and loop until exhausted — do not assume one page is the whole dataset."),
    "    records = payload.get(\"data\", payload) if isinstance(payload, dict) else payload  # TODO: confirm the records key for this API",
    "    if isinstance(records, list):",
    "        for record in records:  # JSONL out — pipe to your landing zone / COPY source",
    "            print(json.dumps(record))",
    "        print(f\"# {len(records)} record(s)\", file=sys.stderr)",
    "    else:",
    "        print(json.dumps(payload))",
    "    return 0","","",
    "if __name__ == \"__main__\":","    raise SystemExit(main())");
  return out.join("\n");
 }});
