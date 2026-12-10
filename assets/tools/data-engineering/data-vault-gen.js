/* Stackpile tool: data-vault-gen (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("data-vault-gen",{id:"data-vault-gen",cat:"Data Engineering",name:"Data Vault 2.0 Generator (Hubs, Links, Satellites)",desc:"Design a Data Vault 2.0 model in plain lines — hubs with their business keys, links joining hubs, satellites with their attributes — and get the full DDL: hash keys, hashdiffs, load timestamps and record sources, plus the load patterns that keep a vault honest (hub inserts that never duplicate a business key, satellite inserts that only fire when the hashdiff changes). Dialect and hash function are yours to pick; the generated SQL follows the Data Vault 2.0 standard's shapes, not any vendor's template.",
 sample:"hub customer: customer_id\nhub product: product_sku\nlink order_line: order_id | customer, product\nsat customer: name, email, region\nsat product: title, list_price",
 extras:'<div class="row"><div><label class="f" for="dvDialect">Dialect</label><select id="dvDialect"><option value="snowflake">Snowflake</option><option value="postgres">PostgreSQL</option><option value="bigquery">BigQuery</option></select></div><div><label class="f" for="dvHash">Hash function</label><select id="dvHash"><option value="sha256">SHA-256</option><option value="md5">MD5 (classic Data Vault)</option></select></div></div>',
 run:function(inp){
   var dialect=($("dvDialect")&&$("dvDialect").value)||"snowflake";
   var hashFn=($("dvHash")&&$("dvHash").value)||"sha256";
   var hubs={},links={},sats=[],order=[];
   inp.split("\n").forEach(function(line){
     var L=line.trim();if(!L||/^#/.test(L))return;
     var m=/^(hub|link|sat(?:ellite)?)\s+([\w]+)\s*:\s*(.+)$/i.exec(L);
     if(!m)throw new Error("Could not read the line: “"+L+"” — use: hub name: key_cols · link name: own_cols | hub, hub · sat name: attr_cols");
     var kind=m[1].toLowerCase(),name=m[2].toLowerCase(),rest=m[3];
     if(kind==="hub"){hubs[name]={name:name,keys:rest.split(",").map(function(x){return x.trim();}).filter(Boolean)};order.push("hub:"+name);}
     else if(kind==="link"){
       var parts=rest.split("|"),own=parts.length>1?parts[0].split(",").map(function(x){return x.trim();}).filter(Boolean):[];
       var parents=(parts.length>1?parts[1]:parts[0]).split(",").map(function(x){return x.trim().toLowerCase();}).filter(Boolean);
       links[name]={name:name,own:own,parents:parents};order.push("link:"+name);
     }else sats.push({name:name,attrs:rest.split(",").map(function(x){return x.trim();}).filter(Boolean)});
   });
   if(!Object.keys(hubs).length)throw new Error("Declare at least one hub, e.g.  hub customer: customer_id");
   sats.forEach(function(s){
     var parent=hubs[s.name]?"hub":links[s.name]?"link":null;
     if(!parent){Object.keys(hubs).concat(Object.keys(links)).forEach(function(pn){if(s.name.indexOf(pn+"_")===0)parent=hubs[pn]?"hub":"link",s.parentName=pn;});}
     if(!parent)throw new Error("Satellite “"+s.name+"” does not match any hub or link — name it after its parent (sat customer: … for hub customer).");
     s.parent=parent;s.parentName=s.parentName||s.name;
   });
   function hashExpr(cols){
     var casted=cols.map(function(c){return "coalesce(cast("+c+" as "+(dialect==="bigquery"?"string":"varchar")+"), '~')";});
     var joined=dialect==="bigquery"?"concat("+casted.join(", '|', ")+")":"concat_ws('|', "+casted.join(", ")+")";
     if(dialect==="snowflake")return hashFn==="md5"?"md5("+joined+")":"sha2("+joined+", 256)";
     if(dialect==="postgres")return hashFn==="md5"?"md5("+joined+")":"encode(sha256("+joined+"::bytea), 'hex')";
     return hashFn==="md5"?"to_hex(md5("+joined+"))":"to_hex(sha256("+joined+"))";
   }
   var T=dialect==="bigquery"?"STRING":dialect==="postgres"?"TEXT":"VARCHAR";
   var TS=dialect==="bigquery"?"TIMESTAMP":"TIMESTAMP_NTZ";
   if(dialect==="postgres")TS="TIMESTAMPTZ";
   var out=["-- Data Vault 2.0 — generated model","-- Hash: "+(hashFn==="md5"?"MD5":"SHA-256")+" · Dialect: "+dialect,"-- Rules baked in: business keys are never updated; satellites are insert-only;","-- every row carries load_dts + record_source so any value can be traced to its feed.",""];
   order.forEach(function(k){
     if(k.indexOf("hub:")===0){
       var h=hubs[k.slice(4)];
       out.push("CREATE TABLE hub_"+h.name+" (");
       out.push("  "+h.name+"_hk "+T+" NOT NULL,  -- "+hashExpr(h.keys));
       h.keys.forEach(function(bk){out.push("  "+bk+" "+T+",");});
       out.push("  load_dts "+TS+" NOT NULL,");
       out.push("  record_source "+T+" NOT NULL,");
       out.push("  PRIMARY KEY ("+h.name+"_hk)");
       out.push(");","");
     }else{
       var l=links[k.slice(5)];
       out.push("CREATE TABLE link_"+l.name+" (");
       var hkCols=l.parents.map(function(p){return p+"_hk";}).concat(l.own);
       out.push("  "+l.name+"_hk "+T+" NOT NULL,  -- "+hashExpr(hkCols));
       l.parents.forEach(function(p){out.push("  "+p+"_hk "+T+" NOT NULL,");});
       l.own.forEach(function(c){out.push("  "+c+" "+T+",");});
       out.push("  load_dts "+TS+" NOT NULL,");
       out.push("  record_source "+T+" NOT NULL,");
       out.push("  PRIMARY KEY ("+l.name+"_hk)");
       out.push(");","");
     }
   });
   sats.forEach(function(s){
     out.push("CREATE TABLE sat_"+s.name+" (");
     out.push("  "+s.parentName+"_hk "+T+" NOT NULL,");
     out.push("  hashdiff "+T+" NOT NULL,  -- "+hashExpr(s.attrs));
     s.attrs.forEach(function(a){out.push("  "+a+" "+T+",");});
     out.push("  load_dts "+TS+" NOT NULL,");
     out.push("  load_end_dts "+TS+",");
     out.push("  record_source "+T+" NOT NULL,");
     out.push("  PRIMARY KEY ("+s.parentName+"_hk, load_dts)");
     out.push(");","");
   });
   out.push("-- Load patterns (adapt the staging names to your feeds):","");
   Object.keys(hubs).forEach(function(hn){
     var h=hubs[hn];
     out.push("-- hub_"+hn+": insert business keys that are not already there — a hub row is born once.");
     out.push("INSERT INTO hub_"+hn+" ("+hn+"_hk, "+h.keys.join(", ")+", load_dts, record_source)");
     out.push("SELECT DISTINCT "+hashExpr(h.keys)+", "+h.keys.join(", ")+", current_timestamp, 'SRC'");
     out.push("FROM stg_"+hn+" s");
     out.push("WHERE NOT EXISTS (SELECT 1 FROM hub_"+hn+" h WHERE h."+hn+"_hk = "+hashExpr(h.keys)+");","");
   });
   sats.slice(0,2).forEach(function(s){
     out.push("-- sat_"+s.name+": insert only when the descriptive attributes actually changed.");
     out.push("INSERT INTO sat_"+s.name+" ("+s.parentName+"_hk, hashdiff, "+s.attrs.join(", ")+", load_dts, record_source)");
     out.push("SELECT "+s.parentName+"_hk, "+hashExpr(s.attrs)+", "+s.attrs.join(", ")+", current_timestamp, 'SRC'");
     out.push("FROM stg_"+s.name+" s");
     out.push("WHERE NOT EXISTS (SELECT 1 FROM (SELECT * FROM sat_"+s.name+" QUALIFY row_number() OVER (PARTITION BY "+s.parentName+"_hk ORDER BY load_dts DESC) = 1) cur");
     out.push("  WHERE cur."+s.parentName+"_hk = s."+s.parentName+"_hk AND cur.hashdiff = "+hashExpr(s.attrs)+");","");
   });
   out.push("-- Next steps a reviewer will ask about: PIT and bridge tables for as-of joins,");
   out.push("-- an effectivity satellite on each link that can end-date relationships, and");
   out.push("-- record_source values that name the real feed, not the word SRC.");
   return out.join("\n");
 }});
