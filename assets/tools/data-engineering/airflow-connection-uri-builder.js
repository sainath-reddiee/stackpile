/* Stackpile tool: airflow-connection-uri-builder (Data Engineering). Loaded on demand. Blog reference: https://dataengineerhub.blog/tools/airflow-connection-uri-builder/ */
"use strict";

__lazyFill("airflow-connection-uri-builder",{id:"airflow-connection-uri-builder",cat:"Data Engineering",name:"Airflow Connection URI Builder",desc:"Build a masked Airflow connection URI and env var from host, login and schema — password never echoed back.",
 sample:"postgres | db.example.com | 5432 | etl_user | ${DB_PASSWORD} | analytics",
 extras:'<p class="hint">Format: type | host | port | login | password | schema [| key=value,...]. Or paste an existing URI / describe it in English. Password is always masked in output.</p>',
 run:function(inp){
  var s=String(inp||"").trim(),detected="";
  var type,host,port,login,pass,schema,extra="";
  var uri=s.match(/^([a-z][a-z0-9+.-]*):\/\/([^:@\/\s]+)(?::([^@\/\s]*))?@([^:\/\s]+)(?::(\d+))?(?:\/([^\s?]+))?(?:\?(\S+))?$/i);
  if(uri){detected="Detected: existing connection URI — parsed and password masked.\n";type=uri[1];login=decodeURIComponent(uri[2]);pass=uri[3]||"";host=uri[4];port=uri[5]||"";schema=uri[6]||"";extra=uri[7]||"";}
  else if(s.indexOf("|")>=0){var p=s.split("|").map(function(x){return x.trim();});
   if(p.length<5)throw new Error("Use: type | host | port | login | password | schema [| key=value] — e.g. postgres | db.example.com | 5432 | etl_user | ${DB_PASSWORD} | analytics");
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
  if(!host||/\s/.test(host))throw new Error("Host is missing or contains spaces.");
  var defaults={postgres:5432,mysql:3306,redis:6379,mongo:27017,mssql:1433,oracle:1521,ssh:22,sftp:22,http:80,https:443};
  if(!port&&defaults[type])port=String(defaults[type]);
  if(port&&(!/^\d+$/.test(port)||+port<1||+port>65535))throw new Error("Port must be 1-65535 (got '"+port+"').");
  if(extra&&!/^[a-z0-9_.-]+=[^&\s]*(?:&[a-z0-9_.-]+=[^&\s]*)*$/i.test(extra))throw new Error("Extra must be key=value pairs joined with & (got '"+extra+"').");
  var masked=pass?"****":"";
  var uriOut=type+"://"+(login?encodeURIComponent(login)+(masked?":"+masked:"")+"@":"")+host+(port?":"+port:"")+(schema?"/"+schema:"")+(extra?"?"+extra:"");
  var envName="AIRFLOW_CONN_"+(schema||type).toUpperCase().replace(/[^A-Z0-9]+/g,"_");
  return detected+"Connection URI (password masked — replace **** from your secret manager, never commit it):\n"+uriOut+
   "\n\nEnvironment variable:\n"+envName+"='"+uriOut+"'\n\nCLI:\nairflow connections add "+(schema||type)+"_conn --conn-uri '"+uriOut+"'"+
   "\n\nNotes: password was "+(pass?"masked and not echoed":"not provided")+"[STRING_PLACEHOLDER_1]";
 }});
