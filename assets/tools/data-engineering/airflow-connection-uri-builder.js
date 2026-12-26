/* Stackpile tool: airflow-connection-uri-builder (Data Engineering). Loaded on demand. Blog reference: https://dataengineerhub.blog/tools/airflow-connection-uri-builder/ */
"use strict";

__lazyFill("airflow-connection-uri-builder",{id:"airflow-connection-uri-builder",cat:"Data Engineering",name:"Airflow Connection URI Builder",desc:"Build a masked Airflow connection URI and env var from host, login and schema — password never echoed back.",
 sample:"postgres | db.example.com | 5432 | etl_user | ${DB_PASSWORD} | analytics",
 extras:'<p class="hint">Format: type | host | port | login | password | schema [| key=value,...]. Or paste an existing URI / describe it in English. Password is always masked in output.</p>',
 run:function(inp){
  var s=String(inp||"").trim(),detected="";
  var type,host,port,login,pass,schema,extra="";
  function dec(v,label){try{return decodeURIComponent(v);}catch(e){throw new Error(label+" contains invalid %-encoding ('"+v+"') — percent-encode special characters, e.g. @ as %40.");}}
  /* Percent-encode everything encodeURIComponent leaves that could break a
     URI or a single-quoted shell string (' ( ) * !). */
  function enc(v){return encodeURIComponent(v).replace(/['()*!]/g,function(c){return "%"+c.charCodeAt(0).toString(16).toUpperCase();});}
  if(/^[a-z][a-z0-9+.-]*:\/\//i.test(s)){
   var uri=s.match(/^([a-z][a-z0-9+.-]*):\/\/(?:([^:@\/\s]+)(?::([^@\/\s]*))?@)?(\[[0-9a-fA-F:]+\]|[^:\/?#\s]+)(?::(\d+))?(?:\/([^?\s#]*))?(?:\?([^\s#]*))?(?:#\S*)?$/i);
   if(!uri)throw new Error("That looks like a connection URI but does not parse — expected scheme://login:password@host:port/schema?key=value with special characters in login/password/schema percent-encoded (e.g. postgres://etl%40corp:****@db.example.com:5432/analytics). A literal space or unencoded @ / : in the password breaks URI parsing; encode it (%40, %2F, %3A) or use: postgres | db.example.com | 5432 | etl_user | ${DB_PASSWORD} | analytics");
   detected="Detected: existing connection URI — parsed, re-encoded and password masked.\n";
   type=uri[1];login=uri[2]?dec(uri[2],"Login"):"";pass=uri[3]||"";host=uri[4];port=uri[5]||"";
   schema=uri[6]?dec(uri[6],"Schema"):"";extra=uri[7]||"";
  }
  else if(s.indexOf("|")>=0){var p=s.split("|").map(function(x){return x.trim();});
   if(p.length<5)throw new Error("Use: type | host | port | login | password | schema [| key=value] — e.g. postgres | db.example.com | 5432 | etl_user | ${DB_PASSWORD} | analytics");
   if(p.length>7)throw new Error("Too many |-separated parts ("+p.length+") — use: type | host | port | login | password | schema [| key=value&key2=value2]. A | inside a password must be percent-encoded as %7C in a URI paste instead.");
   type=p[0];host=p[1];port=p[2];login=p[3];pass=p[4];schema=p[5]||"";extra=p[6]||"";}
  else{
   var tm=s.match(/\b(postgres|postgresql|mysql|snowflake|bigquery|aws|gcp|azure|http|https|ssh|sftp|redis|mongo|mssql|oracle)\b/i);
   var hm=s.match(/\b(?:host|on|at)\s+([a-z0-9.-]+\.[a-z]{2,})/i)||s.match(/\b([a-z0-9-]+\.[a-z0-9.-]+\.[a-z]{2,})\b/i);
   var lm=s.match(/\b(?:user|login|as)\s+([a-z0-9_.-]+)/i);
   var sm=s.match(/\b(?:schema|database|db)\s+([a-z0-9_]+)/i);
   var pm=s.match(/\bport\s+(\d+)/i);
   if(!tm||!hm)throw new Error("Could not detect a connection. Describe e.g. \"postgres on db.example.com port 5432 user etl_user schema analytics\", paste a URI, or use: postgres | db.example.com | 5432 | etl_user | ${DB_PASSWORD} | analytics");
   detected="Detected: plain-English connection description — password left as ${PASSWORD} placeholder (never paste real secrets).\n";
   type=tm[1];host=hm[1];login=lm?lm[1]:"";schema=sm?sm[1]:"";port=pm?pm[1]:"";pass="${PASSWORD}";
  }
  type=type.toLowerCase(); if(type==="postgresql")type="postgres";
  if(!/^[a-z][a-z0-9+.-]*$/.test(type))throw new Error("Connection type '"+type+"' is invalid (letters/digits/+.-).");
  if(!host)throw new Error("Host is missing.");
  if(/^\[[0-9a-fA-F:]+\]$/.test(host)){/* bracketed IPv6, kept as-is */}
  else if(/^[0-9.]+$/.test(host)){
   var oct=host.split(".");
   if(oct.length!==4||oct.some(function(o){return !/^\d+$/.test(o)||+o>255;}))
     throw new Error("Host '"+host+"' looks like an IPv4 address but is not valid (four octets 0-255).");
  }
  else if(!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*$/i.test(host))
   throw new Error("Host '"+host+"' is not a valid hostname, IPv4 or [IPv6] address — no spaces, quotes, slashes or underscores. Use the punycode (xn--) form for internationalised names.");
  var defaults={postgres:5432,mysql:3306,redis:6379,mongo:27017,mssql:1433,oracle:1521,ssh:22,sftp:22,http:80,https:443};
  if(!port&&defaults[type])port=String(defaults[type]);
  if(port&&(!/^\d+$/.test(port)||+port<1||+port>65535))throw new Error("Port must be 1-65535 (got '"+port+"').");
  if(port)port=String(+port);
  var extraOut="";
  if(extra){
   extraOut=extra.split("&").map(function(pair){
    var eq=pair.indexOf("=");
    if(eq<1)throw new Error("Extra must be key=value pairs joined with & (got '"+extra+"').");
    return enc(dec(pair.slice(0,eq),"Extra key"))+"="+enc(dec(pair.slice(eq+1),"Extra value"));
   }).join("&");
  }
  var masked=pass?"****":"";
  var uriOut=type+"://"+(login?enc(login)+(masked?":"+masked:"")+"@":"")+host+(port?":"+port:"")+(schema?"/"+enc(schema):"")+(extraOut?"?"+extraOut:"");
  var connId=((schema||type).toLowerCase().replace(/[^a-z0-9_.-]+/g,"_").replace(/^[^a-z0-9]+/,"")||type)+"_conn";
  var envName="AIRFLOW_CONN_"+connId.replace(/_conn$/,"").toUpperCase().replace(/[^A-Z0-9]+/g,"_");
  return detected+"Connection URI (password masked — replace **** from your secret manager, never commit it):\n"+uriOut+
   "\n\nEnvironment variable:\n"+envName+"='"+uriOut+"'\n\nCLI:\nairflow connections add "+connId+" --conn-uri '"+uriOut+"'"+
   "\n\nNotes: password was "+(pass?"masked and not echoed":"not provided")+"[STRING_PLACEHOLDER_2]";
 }});
