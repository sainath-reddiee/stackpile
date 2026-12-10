/* Stackpile tool: env-example (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("env-example",{id:"env-example",cat:"Developer",name:".env → .env.example Generator",desc:"Paste a real .env and get the committable .env.example: same keys, same structure and comments, values replaced with safe placeholders — plus a report of the secret-looking keys that must never be committed and any duplicates. The real values never leave this tab.",
 sample:"# App\nAPP_NAME=stackpile\nAPP_ENV=production\nPORT=8080\nDEBUG=false\n\n# Secrets\nDATABASE_URL=postgres://prod:s3cret@db.internal:5432/app\nAPI_KEY=sk-live-9f2kd81\nSESSION_SECRET=change-me-not-really",
 run:function(inp){
   var lines=inp.split("\n"),out=[],secrets=[],dups=[],seen={},count=0;
   function placeholder(key,val){
     var k=key.toUpperCase();
     if(/SECRET|TOKEN|PASSWORD|PASSWD|API_?KEY|PRIVATE|CREDENTIAL|DSN|DATABASE_URL|AUTH/.test(k)){secrets.push(key);return "";}
     if(/_URL$|_URI$|_ENDPOINT$/.test(k))return "https://example.com";
     if(/_HOST$/.test(k))return "localhost";
     if(/_PORT$/.test(k))return "8080";
     if(/_EMAIL$/.test(k))return "you@example.com";
     if(/_REGION$/.test(k))return "us-east-1";
     if(/^(true|false)$/i.test(val))return val;
     if(/^\d+$/.test(val))return val;
     if(/^(debug|info|warn|error|trace|development|staging|production|test)$/i.test(val))return val;
     return "";
   }
   lines.forEach(function(l){
     var m=l.match(/^(\s*(?:export\s+)?)([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
     if(!m){out.push(l);return;}
     var key=m[2],val=m[3].replace(/^["']|["']$/g,"");
     if(seen[key])dups.push(key);seen[key]=1;count++;
     var ph=placeholder(key,val);
     out.push(m[1]+key+"="+ph+(ph===""&&val!==""?"  # TODO: set this":""));
   });
   var rep=["","# ── Report ──────────────────────────────────────────────","# Keys processed: "+count];
   if(secrets.length)rep.push("# Secret-looking keys (values blanked — if the real .env was ever committed,","# rotate these, deleting them from history is not enough): "+secrets.join(", "));
   if(dups.length)rep.push("# Duplicate keys found (the last one wins in most loaders): "+dups.join(", "));
   rep.push("# Safe defaults kept as-is: booleans, numbers, log levels and environment names.","# Everything else was blanked or replaced with an example value.");
   return out.concat(rep).join("\n");
 }});
