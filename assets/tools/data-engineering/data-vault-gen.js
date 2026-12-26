/* Stackpile tool: data-vault-gen (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("data-vault-gen",{id:"data-vault-gen",cat:"Data Engineering",name:"Data Vault 2.0 Generator (Hubs, Links, Satellites)",desc:"Design a Data Vault 2.0 model in plain lines — hubs with their business keys, links joining hubs, satellites with their attributes — and get the full DDL: hash keys, hashdiffs, load timestamps and record sources, plus the load patterns that keep a vault honest (hub inserts that never duplicate a business key, satellite inserts that only fire when the hashdiff changes). Dialect and hash function are yours to pick; the generated SQL follows the Data Vault 2.0 standard's shapes, not any vendor's template.",
 sample:"hub customer: customer_id\nhub product: product_sku\nlink order_line: order_id | customer, product\nsat customer: name, email, region\nsat product: title, list_price",
 extras:'<div class="row"><div><label class="f" for="dvDialect">Dialect</label><select id="dvDialect"><option value="snowflake">Snowflake</option><option value="postgres">PostgreSQL</option><option value="bigquery">BigQuery</option><option value="spark">Spark SQL (Delta)</option></select></div><div><label class="f" for="dvHash">Hash function</label><select id="dvHash"><option value="sha256">SHA-256</option><option value="md5">MD5 (classic Data Vault)</option></select></div></div>',
 run:function(inp){
  /* Syntax (one declaration per line, # or -- comments):
       hub customer: customer_id:int, region_code
       link order_line: order_id:int | customer, product
       link reports_to: | employee as manager, employee as report   (role-named parents)
       sat customer: name, email:varchar(320), list_price:decimal(18,2)
       sat customer[details]: segment, lifetime_value:decimal(18,2)  -> sat_customer_details
       sat order_line: discount_pct:decimal(9,4)                     (satellite on a link)
       sat customer[contacts:multi:contact_type]: phone, email       (multi-active satellite)
       sat customer_contacts[multi:contact_type]: phone              (same, shorthand)
       effsat order_line                                             (effectivity satellite)
       pit customer: sat_customer, sat_customer_details
       bridge customer_order: order_line | customer, product
     Types are optional (default string): varchar(n), text, string, int, bigint, smallint,
     decimal(p,s), double, boolean, date, timestamp, timestamptz.
     Link parents must be declared hubs. Staging contract: stg_<name> supplies the business
     keys / parent hash keys / attributes plus load_dts and record_source on every row. */
  var dialect=(($("dvDialect")&&$("dvDialect").value)||"snowflake").toLowerCase();
  var hashFn=(($("dvHash")&&$("dvHash").value)||"sha256").toLowerCase();
  if(["snowflake","postgres","bigquery","spark"].indexOf(dialect)<0)
    throw new Error("Dialect must be snowflake, postgres, bigquery or spark — got '"+dialect+"'.");
  if(["sha256","md5"].indexOf(hashFn)<0)
    throw new Error("Hash function must be sha256 or md5 — got '"+hashFn+"'.");

  var RESERVED={select:1,from:1,where:1,table:1,user:1,order:1,group:1,join:1,on:1,as:1,and:1,or:1,not:1,null:1,primary:1,key:1,check:1,constraint:1,create:1,insert:1,into:1,values:1,case:1,when:1,then:1,else:1,end:1,union:1,all:1,distinct:1,current_timestamp:1,load_dts:1,load_end_dts:1,record_source:1,hashdiff:1,snapshot_dts:1};
  var IDENT_LIMIT={postgres:63,snowflake:255,bigquery:1024,spark:128}[dialect];
  function ident(s,what){
    if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(s||""))
      throw new Error(what+" '"+s+"' is not a plain identifier (letters, digits, underscore; must not start with a digit). Nothing is interpolated into SQL unchecked.");
    if(s.length>IDENT_LIMIT)
      throw new Error(what+" '"+s+"' is "+s.length+" characters — over the "+dialect+" identifier limit of "+IDENT_LIMIT+", where it would be truncated and could collide.");
    return s;
  }
  function checkGenerated(name,what){
    if(name.length>IDENT_LIMIT)
      throw new Error("Generated "+what+" '"+name+"' is "+name.length+" characters — over the "+dialect+" identifier limit of "+IDENT_LIMIT+". Shorten the declared name.");
    return name;
  }
  function splitTop(text){
    var parts=[],depth=0,cur="";
    for(var i=0;i<text.length;i++){var ch=text[i];
      if(ch==="(")depth++;else if(ch===")")depth--;
      if(depth<0)throw new Error("Unbalanced parentheses in: '"+text+"'");
      if(ch===","&&depth===0){parts.push(cur);cur="";}else cur+=ch;}
    if(depth!==0)throw new Error("Unbalanced parentheses in: '"+text+"'");
    parts.push(cur);
    return parts.map(function(x){return x.trim();}).filter(Boolean);
  }
  function parseType(raw,owner,colName){
    if(!raw)return{base:"string"};
    var m=/^([a-z]+)(?:\((\d+)(?:\s*,\s*(\d+))?\))?$/.exec(raw.toLowerCase().replace(/\s+/g,""));
    if(!m)throw new Error("Type '"+raw+"' for "+owner+"."+colName+" is not understood — use varchar(n), text, string, int, bigint, smallint, decimal(p,s), double, boolean, date, timestamp or timestamptz.");
    var base=m[1],a=m[2]?parseInt(m[2],10):null,b=m[3]?parseInt(m[3],10):null;
    if(base==="integer")base="int"; if(base==="numeric")base="decimal";
    if(base==="float")base="double"; if(base==="bool")base="boolean";
    var known=["varchar","text","string","int","bigint","smallint","decimal","double","boolean","date","timestamp","timestamptz"];
    if(known.indexOf(base)<0)throw new Error("Type '"+raw+"' for "+owner+"."+colName+" is not supported — use varchar(n), text, string, int, bigint, smallint, decimal(p,s), double, boolean, date, timestamp or timestamptz.");
    if(base==="varchar"){
      if(b!==null)throw new Error("varchar for "+owner+"."+colName+" takes one length, e.g. varchar(320).");
      if(a!==null&&(a<1||a>65535))throw new Error("varchar("+a+") for "+owner+"."+colName+" is outside the portable range 1..65535.");
      return{base:base,n:a};
    }
    if(base==="decimal"){
      var p=a===null?18:a,s=b===null?(a===null?2:0):b;
      if(p<1||p>38||s<0||s>p)throw new Error("decimal("+p+","+s+") for "+owner+"."+colName+" is invalid — precision 1..38 and scale 0..precision.");
      if(dialect==="bigquery"&&s>9)throw new Error("decimal("+p+","+s+") for "+owner+"."+colName+": BigQuery NUMERIC scale is at most 9 — reduce the scale or pick another dialect.");
      return{base:base,p:p,s:s};
    }
    if(a!==null)throw new Error("Type '"+raw+"' for "+owner+"."+colName+" takes no (n) parameter here.");
    return{base:base};
  }
  function parseCols(text,owner){
    var seen=Object.create(null),cols=splitTop(text).map(function(raw){
      var bits=raw.split(":");
      if(bits.length>2)throw new Error("Column '"+raw+"' in "+owner+": use name or name:type.");
      var name=ident(bits[0].trim(),"Column");
      if(Object.prototype.hasOwnProperty.call(RESERVED,name.toLowerCase()))
        throw new Error("Column '"+name+"' in "+owner+" is a reserved word or a generated vault column (load_dts, record_source, hashdiff…) — rename it.");
      if(seen[name.toLowerCase()])throw new Error("Duplicate column '"+name+"' in "+owner+" — remove the repeat.");
      seen[name.toLowerCase()]=1;
      var t=parseType(bits[1]?bits[1].trim():"",owner,name);
      t.name=name;return t;
    });
    if(!cols.length)throw new Error(owner+" has no columns — list at least one after the colon.");
    return cols;
  }
  function sqlType(c){
    switch(c.base){
      case "varchar": return dialect==="bigquery"?(c.n?"STRING("+c.n+")":"STRING"):dialect==="spark"?(c.n?"VARCHAR("+c.n+")":"STRING"):dialect==="postgres"?(c.n?"VARCHAR("+c.n+")":"TEXT"):(c.n?"VARCHAR("+c.n+")":"VARCHAR");
      case "text": case "string": return dialect==="bigquery"||dialect==="spark"?"STRING":dialect==="postgres"?"TEXT":"VARCHAR";
      case "int": return dialect==="bigquery"?"INT64":dialect==="spark"?"INT":"INTEGER";
      case "bigint": return dialect==="bigquery"?"INT64":"BIGINT";
      case "smallint": return dialect==="bigquery"?"INT64":"SMALLINT";
      case "decimal": return (dialect==="snowflake"?"NUMBER":dialect==="spark"?"DECIMAL":"NUMERIC")+"("+c.p+","+c.s+")";
      case "double": return dialect==="bigquery"?"FLOAT64":dialect==="postgres"?"DOUBLE PRECISION":"DOUBLE";
      case "boolean": return "BOOLEAN";
      case "date": return "DATE";
      case "timestamp": return dialect==="snowflake"?"TIMESTAMP_NTZ":"TIMESTAMP";
      case "timestamptz": return dialect==="snowflake"?"TIMESTAMP_TZ":dialect==="postgres"?"TIMESTAMPTZ":"TIMESTAMP";
    }
  }
  var STR=dialect==="bigquery"||dialect==="spark"?"STRING":dialect==="postgres"?"TEXT":"VARCHAR";
  var TS=dialect==="snowflake"?"TIMESTAMP_NTZ":dialect==="postgres"?"TIMESTAMPTZ":"TIMESTAMP";
  var NOW=dialect==="postgres"?"current_timestamp":"current_timestamp()";
  /* Length-prefixed hash input: NULL -> '-1:', '' -> '0:', 'a|b' -> '3:a|b'.
     Injective before hashing, so ('a|b','c') and ('a','b|c') can never collide,
     NULL never equals '', and a literal '~' is ordinary data, not a null marker. */
  function segment(expr){
    var v="cast("+expr+" as "+STR+")";
    return "case when "+expr+" is null then '-1:' else concat(cast(length("+v+") as "+STR+"), ':', "+v+") end";
  }
  function hashExpr(exprs){
    var joined="concat("+exprs.map(segment).join(", '|', ")+")";
    if(dialect==="snowflake")return hashFn==="md5"?"md5("+joined+")":"sha2("+joined+", 256)";
    if(dialect==="spark")return hashFn==="md5"?"md5("+joined+")":"sha2("+joined+", 256)";
    if(dialect==="postgres")return hashFn==="md5"?"md5("+joined+")":"encode(sha256(convert_to("+joined+", 'UTF8')), 'hex')";
    return hashFn==="md5"?"to_hex(md5("+joined+"))":"to_hex(sha256("+joined+"))";
  }
  function pk(cols){return "PRIMARY KEY ("+cols.join(", ")+")"+(dialect==="bigquery"?" NOT ENFORCED":"");}
  function tableEnd(){return dialect==="spark"?") USING DELTA;":");";}
  function unknownLiteral(c){
    if(c.base==="int"||c.base==="bigint"||c.base==="smallint"||c.base==="decimal"||c.base==="double")return "-1";
    if(c.base==="boolean")return "false";
    if(c.base==="date")return "DATE '1900-01-01'";
    if(c.base==="timestamp"||c.base==="timestamptz")return "TIMESTAMP '1900-01-01 00:00:00'";
    return "'"+(c.n&&c.n<7?"UNKNOWN".slice(0,c.n):"UNKNOWN")+"'";
  }

  var hubs=Object.create(null),links=Object.create(null),sats=[],effsats=[],pits=[],bridges=[],order=[];
  var hubOrder=[],linkOrder=[];
  String(inp||"").split("\n").forEach(function(line){
    var L=line.trim().replace(/;$/,"");
    if(!L||/^#/.test(L)||/^--/.test(L))return;
    var km=/^([A-Za-z]+)\s+(.+)$/.exec(L);
    if(!km)throw new Error("Could not read the line: '"+L+"' — use hub/link/sat/effsat/pit/bridge declarations (see the syntax in the output header).");
    var kind=km[1].toLowerCase(),rest=km[2].trim();
    if(kind==="satellite")kind="sat";
    if(["hub","link","sat","effsat","pit","bridge"].indexOf(kind)<0)
      throw new Error("Unknown declaration '"+km[1]+"' in line: '"+L+"' — use hub, link, sat, effsat, pit or bridge, e.g. hub customer: customer_id (then link/sat lines). CREATE TABLE DDL and plain English are not parsed here.");
    var depth=0,colon=-1;
    for(var i=0;i<rest.length;i++){var ch=rest[i];
      if(ch==="[")depth++;else if(ch==="]")depth--;
      else if(ch===":"&&depth===0){colon=i;break;}}
    var head=(colon<0?rest:rest.slice(0,colon)).trim();
    var body=colon<0?null:rest.slice(colon+1).trim();
    var hm=/^([^\[\s]+)(?:\[([^\]]*)\])?$/.exec(head);
    if(!hm)throw new Error("Could not read the "+kind+" name in line: '"+L+"'");
    var name=ident(hm[1],kind+" name").toLowerCase();
    var bracket=hm[2]!==undefined?hm[2].trim():null;
    if(bracket!==null&&kind!=="sat"&&kind!=="effsat")
      throw new Error(kind+" "+name+": [...] variants belong on sat/effsat declarations, not here.");
    if(kind!=="effsat"&&(body===null||body===""))
      throw new Error(kind+" "+name+" needs ': ...' after the name — line: '"+L+"'");

    if(kind==="hub"){
      if(hubs[name])throw new Error("Duplicate hub '"+name+"' — declare it once; a second declaration would emit a duplicate CREATE TABLE.");
      if(links[name])throw new Error("'"+name+"' is already a link — a hub and a link cannot share a name (satellite parents would be ambiguous).");
      var keys=parseCols(body,"hub "+name);
      keys.forEach(function(c){
        if(c.name.toLowerCase()===name+"_hk")throw new Error("Business key '"+c.name+"' in hub "+name+" collides with the generated hash key column "+name+"_hk — rename it.");});
      hubs[name]={name:name,keys:keys};hubOrder.push(name);order.push("hub:"+name);
    }else if(kind==="link"){
      if(links[name])throw new Error("Duplicate link '"+name+"' — declare it once.");
      if(hubs[name])throw new Error("'"+name+"' is already a hub — a hub and a link cannot share a name (satellite parents would be ambiguous).");
      var parts=body.split("|");
      if(parts.length>2)throw new Error("link "+name+": use 'link "+name+": own_cols | hub, hub' — one '|' at most.");
      var own=parts.length>1&&parts[0].trim()?parseCols(parts[0],"link "+name):[];
      var parentText=(parts.length>1?parts[1]:parts[0]).trim();
      if(!parentText)throw new Error("link "+name+" lists no parent hubs — use 'link "+name+": own_cols | hub, hub'.");
      var roleSeen=Object.create(null),parents=splitTop(parentText).map(function(raw){
        var pm=/^([^\s]+)(?:\s+as\s+([^\s]+))?$/i.exec(raw);
        if(!pm)throw new Error("Link parent '"+raw+"' in link "+name+": use hub_name or hub_name as role.");
        var hub=ident(pm[1],"Link parent hub").toLowerCase();
        var role=pm[2]?ident(pm[2],"Link parent role").toLowerCase():hub;
        if(Object.prototype.hasOwnProperty.call(RESERVED,role))throw new Error("Link parent role '"+role+"' in link "+name+" is a reserved word — pick another role.");
        if(roleSeen[role])throw new Error("Duplicate parent role '"+role+"' in link "+name+" — the same hub twice needs distinct roles, e.g. 'employee as manager, employee as report'.");
        roleSeen[role]=1;
        return{hub:hub,role:role,col:role+"_hk"};
      });
      if(parents.length<2)throw new Error("link "+name+" has only one parent hub — a link joins at least two hubs (the same hub twice needs roles). A single-hub relationship belongs in a satellite.");
      own.forEach(function(c){
        if(c.name.toLowerCase()===name+"_hk")throw new Error("Column '"+c.name+"' in link "+name+" collides with the generated hash key column "+name+"_hk — rename it.");
        parents.forEach(function(p){
          if(c.name.toLowerCase()===p.col)throw new Error("Column '"+c.name+"' in link "+name+" collides with the generated parent hash key "+p.col+" — rename it.");});});
      links[name]={name:name,own:own,parents:parents};linkOrder.push(name);order.push("link:"+name);
    }else if(kind==="sat"){
      var label=null,multiKey=null;
      if(bracket!==null){
        var bm=/^(?:([A-Za-z_][A-Za-z0-9_]*):)?multi(?::([^\s:\]]+)(?::([^\]]+))?)?$/.exec(bracket);
        if(bm){
          label=bm[1]?ident(bm[1],"Satellite label").toLowerCase():null;
          var mkName=bm[2]?ident(bm[2],"Multi-active key"):"multi_active_key";
          if(Object.prototype.hasOwnProperty.call(RESERVED,mkName.toLowerCase()))throw new Error("Multi-active key '"+mkName+"' is a reserved word or a generated vault column — rename it.");
          multiKey=parseType(bm[3]?bm[3].trim():"","sat "+name,mkName);multiKey.name=mkName;
        }else if(/^[A-Za-z_][A-Za-z0-9_]*$/.test(bracket)){
          label=ident(bracket,"Satellite label").toLowerCase();
        }else throw new Error("sat "+name+"["+bracket+"]: variant must be [label], [multi], [multi:key_col] or [label:multi:key_col].");
      }
      var attrs=parseCols(body,"sat "+name);
      if(multiKey&&attrs.some(function(c){return c.name.toLowerCase()===multiKey.name.toLowerCase();}))
        throw new Error("Multi-active key '"+multiKey.name+"' also appears as an attribute of sat "+name+" — list it once, in the [multi:...] variant.");
      sats.push({name:name,label:label,multiKey:multiKey,attrs:attrs});
    }else if(kind==="effsat"){
      var elabel=null;
      if(bracket!==null){
        if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(bracket))
          throw new Error("effsat "+name+"["+bracket+"]: variant must be a plain [label].");
        elabel=ident(bracket,"Effectivity satellite label").toLowerCase();
      }
      var start={base:"timestamp",name:"effective_start_dts"},end={base:"timestamp",name:"effective_end_dts"};
      if(body){
        parseCols(body,"effsat "+name).forEach(function(c){
          if(c.name==="effective_start_dts")start=c;
          else if(c.name==="effective_end_dts")end=c;
          else throw new Error("effsat "+name+": only effective_start_dts / effective_end_dts may be typed here — got '"+c.name+"'. Descriptive attributes belong in a regular sat on the link.");
          if(c.base!=="timestamp"&&c.base!=="timestamptz"&&c.base!=="date")
            throw new Error("effsat "+name+"."+c.name+" must be date, timestamp or timestamptz — got "+c.base+".");
        });
      }
      effsats.push({link:name,label:elabel,start:start,end:end});
    }else if(kind==="pit"){
      var refs=splitTop(body).map(function(r){return ident(r,"PIT satellite reference").toLowerCase();});
      if(!refs.length)throw new Error("pit "+name+" lists no satellites — use 'pit "+name+": sat_a, sat_b'.");
      var rseen=Object.create(null);refs.forEach(function(r){
        if(rseen[r])throw new Error("pit "+name+" lists '"+r+"' twice — remove the repeat.");rseen[r]=1;});
      if(pits.some(function(p){return p.name===name;}))throw new Error("Duplicate pit '"+name+"' — declare it once.");
      pits.push({name:name,refs:refs});
    }else if(kind==="bridge"){
      var bp=body.split("|");
      if(bp.length!==2)throw new Error("bridge "+name+": use 'bridge "+name+": link_name | hub, hub'.");
      var blink=ident(bp[0].trim(),"Bridge link").toLowerCase();
      var entries=splitTop(bp[1]).map(function(e){return ident(e,"Bridge hub").toLowerCase();});
      if(entries.length<2)throw new Error("bridge "+name+" spans fewer than two hubs — a bridge flattens a link across at least two hubs.");
      var eseen=Object.create(null);entries.forEach(function(e){
        if(eseen[e])throw new Error("bridge "+name+" lists '"+e+"' twice — remove the repeat.");eseen[e]=1;});
      if(bridges.some(function(b){return b.name===name;}))throw new Error("Duplicate bridge '"+name+"' — declare it once.");
      bridges.push({name:name,link:blink,entries:entries});
    }
  });

  if(!hubOrder.length)throw new Error("Declare at least one hub, e.g.  hub customer: customer_id");

  linkOrder.forEach(function(ln){
    links[ln].parents.forEach(function(p){
      if(!hubs[p.hub])throw new Error("link "+ln+" references hub '"+p.hub+"', which is not declared — declared hubs: "+hubOrder.join(", ")+". Declare 'hub "+p.hub+": <business key>' first; no ghost hash key is invented for you.");
    });
  });

  function resolveParent(satName,label){
    if(hubs[satName])return{kind:"hub",name:satName};
    if(links[satName])return{kind:"link",name:satName};
    if(label)throw new Error("sat "+satName+"["+label+"]: '"+satName+"' is not a declared hub or link — the [label] form names its parent exactly. Declared: "+hubOrder.concat(linkOrder).join(", ")+".");
    var best=null;
    hubOrder.concat(linkOrder).forEach(function(pn){
      if(satName.indexOf(pn+"_")===0&&(!best||pn.length>best.length))best=pn;});
    if(!best)throw new Error("Satellite '"+satName+"' does not match any hub or link — name it after its parent (sat customer: … / sat customer[details]: …). Declared: "+hubOrder.concat(linkOrder).join(", ")+".");
    return{kind:hubs[best]?"hub":"link",name:best};
  }
  var tableRegistry=Object.create(null);
  function registerTable(table,what){
    checkGenerated(table,"table name");
    if(tableRegistry[table])throw new Error("Table name collision: "+what+" and "+tableRegistry[table]+" both generate "+table+" — rename one of them.");
    tableRegistry[table]=what;
  }
  hubOrder.forEach(function(n){registerTable("hub_"+n,"hub "+n);checkGenerated(n+"_hk","column name");});
  linkOrder.forEach(function(n){registerTable("link_"+n,"link "+n);checkGenerated(n+"_hk","column name");});

  var satByTable=Object.create(null);
  sats.forEach(function(s){
    var parent=resolveParent(s.name,s.label);
    s.parentKind=parent.kind;s.parentName=parent.name;s.parentCol=parent.name+"_hk";
    if(s.label)s.table="sat_"+s.name+"_"+s.label;
    else if(s.multiKey&&s.name===parent.name)s.table="sat_"+s.name+"_multi";
    else s.table="sat_"+s.name;
    s.staging="stg_"+s.table.slice(4);
    registerTable(s.table,"sat "+s.name+(s.label?"["+s.label+"]":""));
    s.attrs.forEach(function(c){
      if(c.name.toLowerCase()===s.parentCol)throw new Error("Attribute '"+c.name+"' in "+s.table+" collides with the generated parent hash key "+s.parentCol+" — rename it.");});
    if(s.multiKey&&s.multiKey.name.toLowerCase()===s.parentCol)
      throw new Error("Multi-active key '"+s.multiKey.name+"' collides with the generated parent hash key "+s.parentCol+" — rename it.");
    satByTable[s.table]=s;
  });
  var effByLink=Object.create(null);
  effsats.forEach(function(e){
    if(!links[e.link]){
      if(hubs[e.link])throw new Error("effsat "+e.link+": '"+e.link+"' is a hub — an effectivity satellite dates a relationship, so it belongs on a link.");
      throw new Error("effsat "+e.link+": link '"+e.link+"' is not declared — declared links: "+(linkOrder.join(", ")||"(none)")+".");
    }
    if(effByLink[e.link])throw new Error("Duplicate effsat for link "+e.link+" — one effectivity satellite per link, so bridge/PIT loads know which dates govern the relationship.");
    e.parentKind="link";e.parentName=e.link;e.parentCol=e.link+"_hk";
    e.table="sat_"+e.link+(e.label?"_"+e.label:"")+"_eff";
    e.staging="stg_"+e.table.slice(4);
    registerTable(e.table,"effsat "+e.link);
    effByLink[e.link]=e;satByTable[e.table]=e;
  });
  pits.forEach(function(p){
    p.sats=p.refs.map(function(r){
      var t=r.indexOf("sat_")===0?r:"sat_"+r;
      if(!satByTable[t])throw new Error("pit "+p.name+" references '"+r+"', which is not a declared satellite — declared: "+(Object.keys(satByTable).join(", ")||"(none)")+".");
      return satByTable[t];
    });
    var pitSeen=Object.create(null);
    p.sats.forEach(function(s){if(pitSeen[s.table])throw new Error("pit "+p.name+" references satellite "+s.table+" twice (via different spellings) — list it once.");
      pitSeen[s.table]=1;checkGenerated(s.table+"_load_dts","column name");});
    p.parentName=p.sats[0].parentName;p.parentKind=p.sats[0].parentKind;p.parentCol=p.parentName+"_hk";
    p.sats.forEach(function(s){
      if(s.parentName!==p.parentName)
        throw new Error("pit "+p.name+" mixes satellites of "+p.parentName+" and "+s.parentName+" — a PIT snapshots one hub/link and its own satellites.");});
    if((hubs[p.name]||links[p.name])&&p.name!==p.parentName)
      throw new Error("pit "+p.name+" is named after "+p.name+" but its satellites belong to "+p.parentName+" — rename the PIT or fix the satellite list.");
    p.table="pit_"+p.name;registerTable(p.table,"pit "+p.name);
  });
  bridges.forEach(function(b){
    if(!links[b.link])throw new Error("bridge "+b.name+" references link '"+b.link+"', which is not declared — declared links: "+(linkOrder.join(", ")||"(none)")+".");
    var link=links[b.link];
    b.parents=b.entries.map(function(e){
      var byRole=link.parents.filter(function(p){return p.role===e;});
      if(byRole.length===1)return byRole[0];
      var byHub=link.parents.filter(function(p){return p.hub===e;});
      if(byHub.length===1)return byHub[0];
      if(byHub.length>1)throw new Error("bridge "+b.name+": hub '"+e+"' appears in link "+b.link+" under several roles ("+byHub.map(function(p){return p.role;}).join(", ")+") — name the role you want.");
      throw new Error("bridge "+b.name+": '"+e+"' is not a parent of link "+b.link+" — its parents are: "+link.parents.map(function(p){return p.role===p.hub?p.hub:p.hub+" as "+p.role;}).join(", ")+".");
    });
    var pseen=Object.create(null);b.parents.forEach(function(p){
      if(p.col===b.link+"_hk")throw new Error("bridge "+b.name+": parent role '"+p.role+"' generates "+p.col+", colliding with the link hash key column — rename the role in the link declaration.");
      checkGenerated(p.col,"column name");
      if(pseen[p.col])throw new Error("bridge "+b.name+" resolves two entries to "+p.col+" — list each role once.");pseen[p.col]=1;});
    checkGenerated(b.link+"_load_dts","column name");
    b.table="bridge_"+b.name;registerTable(b.table,"bridge "+b.name);
  });

  var warnings=[];
  function warnTyped(cols,owner){
    cols.forEach(function(c){
      if(c.base==="double")warnings.push(owner+"."+c.name+" is double: its text form can differ by engine and value (1.0 vs 1) — hash a decimal(p,s) or a canonical string from staging instead.");
      if(c.base==="timestamp"||c.base==="timestamptz")warnings.push(owner+"."+c.name+" is a timestamp: hash input uses the engine's text form and session timezone — normalize to UTC text in staging if keys must match another system.");
    });
  }
  hubOrder.forEach(function(n){warnTyped(hubs[n].keys,"hub "+n);});
  linkOrder.forEach(function(n){warnTyped(links[n].own,"link "+n);});
  sats.forEach(function(s){warnTyped(s.attrs,s.table);});

  var out=[];
  out.push("-- Data Vault 2.0 — generated model ("+dialect+", "+(hashFn==="md5"?"MD5":"SHA-256")+")");
  out.push("-- Syntax: hub name: key[:type], … · link name: own_cols | hub [as role], hub");
  out.push("--         sat parent[label]: attr[:type], … · sat parent[label:multi:key_col]: attr, …");
  out.push("--         effsat link · pit name: sat_a, sat_b · bridge name: link | hub, hub");
  out.push("-- Staging contract: stg_<name> supplies business keys (hubs), parent hash keys + own");
  out.push("-- columns (links), parent hash key + attributes (satellites), and on every row");
  out.push("-- load_dts + record_source (one staging table per entity may feed its hub/link and");
  out.push("-- its satellites). One staging row per hash key per load; loads run in");
  out.push("-- load_dts order (a late historical row needs an as-of hashdiff comparison).");
  out.push("-- Hash input is length-prefixed per column: NULL -> '-1:', '' -> '0:', 'a|b' -> '3:a|b',");
  out.push("-- so ('a|b','c') vs ('a','b|c'), NULL vs '' and a literal '~' can never collide pre-hash.");
  out.push("-- No foreign keys by design: load order + ghost records (below) keep references honest.");
  if(hashFn==="md5")out.push("-- MD5 is the classic Data Vault hash; its collision resistance is weak — prefer SHA-256 for new vaults.");
  warnings.forEach(function(w){out.push("-- WARNING: "+w);});
  out.push("");

  function ddl(table,lines){
    out.push("CREATE TABLE "+table+" (");
    /* Comma goes before any trailing -- comment, never inside it. */
    out.push(lines.map(function(line,i){
      if(i===lines.length-1)return line;
      var ci=line.indexOf("  -- ");
      return ci<0?line+",":line.slice(0,ci)+","+line.slice(ci);
    }).join("\n"));
    out.push(tableEnd(),"");
  }
  order.forEach(function(k){
    if(k.indexOf("hub:")===0){
      var h=hubs[k.slice(4)];
      var lines=["  "+h.name+"_hk "+STR+" NOT NULL  -- "+hashExpr(h.keys.map(function(c){return c.name;}))];
      h.keys.forEach(function(c){lines.push("  "+c.name+" "+sqlType(c)+" NOT NULL");});
      lines.push("  load_dts "+TS+" NOT NULL","  record_source "+STR+" NOT NULL","  "+pk([h.name+"_hk"]));
      ddl("hub_"+h.name,lines);
    }else{
      var l=links[k.slice(5)];
      var hashCols=l.parents.map(function(p){return p.col;}).concat(l.own.map(function(c){return c.name;}));
      var llines=["  "+l.name+"_hk "+STR+" NOT NULL  -- "+hashExpr(hashCols)];
      l.parents.forEach(function(p){llines.push("  "+p.col+" "+STR+" NOT NULL");});
      l.own.forEach(function(c){llines.push("  "+c.name+" "+sqlType(c)+" NOT NULL");});
      llines.push("  load_dts "+TS+" NOT NULL","  record_source "+STR+" NOT NULL","  "+pk([l.name+"_hk"]));
      ddl("link_"+l.name,llines);
    }
  });
  sats.forEach(function(s){
    var hashCols=(s.multiKey?[s.multiKey.name]:[]).concat(s.attrs.map(function(c){return c.name;}));
    var lines=["  "+s.parentCol+" "+STR+" NOT NULL"];
    if(s.multiKey)lines.push("  "+s.multiKey.name+" "+sqlType(s.multiKey)+" NOT NULL  -- multi-active key: several rows per "+s.parentCol+" are live at once");
    lines.push("  hashdiff "+STR+" NOT NULL  -- "+hashExpr(hashCols));
    s.attrs.forEach(function(c){lines.push("  "+c.name+" "+sqlType(c));});
    lines.push("  load_dts "+TS+" NOT NULL",
               "  load_end_dts "+TS+"  -- raw vault leaves this NULL; end-dating is a business-vault/PIT concern, never an UPDATE here",
               "  record_source "+STR+" NOT NULL",
               "  "+pk([s.parentCol].concat(s.multiKey?[s.multiKey.name]:[]).concat(["load_dts"])));
    ddl(s.table,lines);
  });
  effsats.forEach(function(e){
    var lines=["  "+e.parentCol+" "+STR+" NOT NULL",
      "  hashdiff "+STR+" NOT NULL  -- "+hashExpr([e.start.name,e.end.name]),
      "  "+e.start.name+" "+sqlType(e.start)+" NOT NULL",
      "  "+e.end.name+" "+sqlType(e.end)+"  -- NULL = relationship still in effect",
      "  load_dts "+TS+" NOT NULL",
      "  load_end_dts "+TS,
      "  record_source "+STR+" NOT NULL",
      "  "+pk([e.parentCol,"load_dts"])];
    if(dialect==="postgres"||dialect==="snowflake")
      lines.push("  CONSTRAINT "+checkGenerated(e.table+"_dates","constraint name")+" CHECK ("+e.end.name+" IS NULL OR "+e.end.name+" > "+e.start.name+")");
    ddl(e.table,lines);
    if(dialect==="bigquery"||dialect==="spark")
      out.push("-- "+e.table+": "+dialect+" has no CHECK constraint here, so the load below filters end <= start rows — quarantine and count them, do not drop them silently.","");
  });
  pits.forEach(function(p){
    var lines=["  "+p.parentCol+" "+STR+" NOT NULL","  snapshot_dts "+TS+" NOT NULL"];
    p.sats.forEach(function(s){lines.push("  "+s.table+"_load_dts "+TS+"  -- NULL = no "+s.table+" row as of the snapshot");});
    lines.push("  load_dts "+TS+" NOT NULL","  record_source "+STR+" NOT NULL","  "+pk([p.parentCol,"snapshot_dts"]));
    ddl(p.table,lines);
  });
  bridges.forEach(function(b){
    var lines=["  snapshot_dts "+TS+" NOT NULL","  "+b.link+"_hk "+STR+" NOT NULL"];
    b.parents.forEach(function(p){lines.push("  "+p.col+" "+STR+" NOT NULL");});
    lines.push("  "+b.link+"_load_dts "+TS+" NOT NULL","  load_dts "+TS+" NOT NULL","  record_source "+STR+" NOT NULL",
               "  "+pk(["snapshot_dts",b.link+"_hk"]));
    ddl(b.table,lines);
  });

  out.push("-- Ghost / unknown records: insert once, before the first load, so facts and links");
  out.push("-- that arrive before their hub row point at a real row instead of NULL. The ghost");
  out.push("-- hash key is all zeros (not hash-shaped output of any business key you will meet);");
  out.push("-- links to an unknown hub use the ghost "+ "hub hash key, never a NULL parent.");
  hubOrder.forEach(function(n){
    var h=hubs[n];
    out.push("-- ghost hub_"+n+": "+n+"_hk = '"+new Array((hashFn==="md5"?32:64)+1).join("0")+"', "+
      h.keys.map(function(c){return c.name+" = "+unknownLiteral(c);}).join(", ")+
      ", load_dts = TIMESTAMP '1900-01-01 00:00:00', record_source = 'GHOST'");
  });
  out.push("");

  out.push("-- Load patterns (staging names per the contract in the header):","");
  hubOrder.forEach(function(n){
    var h=hubs[n];
    var qkeys=h.keys.map(function(c){return "s."+c.name;});
    out.push("-- hub_"+n+": a hub row is born once — insert business keys not already there.");
    out.push("INSERT INTO hub_"+n+" ("+n+"_hk, "+h.keys.map(function(c){return c.name;}).join(", ")+", load_dts, record_source)");
    out.push("SELECT DISTINCT "+hashExpr(qkeys)+", "+qkeys.join(", ")+", s.load_dts, s.record_source");
    out.push("FROM stg_"+n+" s");
    out.push("WHERE s.load_dts IS NOT NULL AND s.record_source IS NOT NULL");
    out.push("  AND "+qkeys.map(function(q){return q+" IS NOT NULL";}).join(" AND ")+"  -- NULL business keys are quarantined upstream, never hashed into a hub");
    out.push("  AND NOT EXISTS (SELECT 1 FROM hub_"+n+" h WHERE h."+n+"_hk = "+hashExpr(qkeys)+");","");
  });
  linkOrder.forEach(function(n){
    var l=links[n];
    var qparents=l.parents.map(function(p){return "s."+p.col;});
    var qown=l.own.map(function(c){return "s."+c.name;});
    var qhash=qparents.concat(qown);
    out.push("-- link_"+n+": insert relationships not already there; parent hash keys come from the hubs (ghost key when unknown).");
    out.push("INSERT INTO link_"+n+" ("+n+"_hk, "+l.parents.map(function(p){return p.col;}).concat(l.own.map(function(c){return c.name;})).join(", ")+", load_dts, record_source)");
    out.push("SELECT DISTINCT "+hashExpr(qhash)+", "+qhash.join(", ")+", s.load_dts, s.record_source");
    out.push("FROM stg_"+n+" s");
    out.push("WHERE s.load_dts IS NOT NULL AND s.record_source IS NOT NULL");
    out.push("  AND "+qhash.map(function(q){return q+" IS NOT NULL";}).join(" AND "));
    out.push("  AND NOT EXISTS (SELECT 1 FROM link_"+n+" l WHERE l."+n+"_hk = "+hashExpr(qhash)+");","");
  });
  function latestSat(table,partitionCols){
    var part=partitionCols.join(", ");
    if(dialect==="snowflake")
      return "(SELECT * FROM "+table+" QUALIFY row_number() OVER (PARTITION BY "+part+" ORDER BY load_dts DESC) = 1)";
    return "(SELECT * FROM (SELECT *, row_number() OVER (PARTITION BY "+part+" ORDER BY load_dts DESC) AS rn FROM "+table+") ranked WHERE rn = 1)";
  }
  function satLoad(table,staging,parentCol,multiKey,hashColNames,insertColNames,extraWhere,comment){
    var qhash=hashColNames.map(function(c){return "s."+c;});
    var partition=[parentCol].concat(multiKey?[multiKey.name]:[]);
    out.push(comment);
    out.push("INSERT INTO "+table+" ("+parentCol+(multiKey?", "+multiKey.name:"")+", hashdiff, "+insertColNames.join(", ")+", load_dts, record_source)");
    out.push("SELECT DISTINCT s."+parentCol+(multiKey?", s."+multiKey.name:"")+", "+hashExpr(qhash)+", "+
      insertColNames.map(function(c){return "s."+c;}).join(", ")+", s.load_dts, s.record_source");
    out.push("FROM "+staging+" s");
    out.push("WHERE s."+parentCol+" IS NOT NULL"+(multiKey?" AND s."+multiKey.name+" IS NOT NULL":"")+
      " AND s.load_dts IS NOT NULL AND s.record_source IS NOT NULL"+(extraWhere?" AND "+extraWhere:""));
    out.push("  AND NOT EXISTS (SELECT 1 FROM "+latestSat(table,partition)+" cur");
    out.push("    WHERE "+partition.map(function(c){return "cur."+c+" = s."+c;}).join(" AND ")+" AND cur.hashdiff = "+hashExpr(qhash)+");","");
  }
  sats.forEach(function(s){
    var hashCols=(s.multiKey?[s.multiKey.name]:[]).concat(s.attrs.map(function(c){return c.name;}));
    satLoad(s.table,s.staging,s.parentCol,s.multiKey,hashCols,s.attrs.map(function(c){return c.name;}),"",
      "-- "+s.table+": insert only when the descriptive attributes actually changed"+
      (s.multiKey?" (compared within each "+s.multiKey.name+")":"")+".");
  });
  effsats.forEach(function(e){
    satLoad(e.table,e.staging,e.parentCol,null,[e.start.name,e.end.name],[e.start.name,e.end.name],
      "s."+e.start.name+" IS NOT NULL AND (s."+e.end.name+" IS NULL OR s."+e.end.name+" > s."+e.start.name+")",
      "-- "+e.table+": a new row whenever the relationship's effective window changes; end-date by inserting, never by updating the link.");
  });
  pits.forEach(function(p){
    var parentTable=(p.parentKind==="hub"?"hub_":"link_")+p.parentName;
    out.push("-- "+p.table+": one row per "+p.parentCol+" per snapshot, pointing at the satellite");
    out.push("-- row that was current then. Replace the snapshot literal for backfills; re-running");
    out.push("-- the same snapshot inserts nothing.");
    out.push("WITH params AS (SELECT "+NOW+" AS snapshot_dts)");
    out.push("INSERT INTO "+p.table+" ("+p.parentCol+", snapshot_dts, "+
      p.sats.map(function(s){return s.table+"_load_dts";}).join(", ")+", load_dts, record_source)");
    out.push("SELECT h."+p.parentCol+", p.snapshot_dts,");
    p.sats.forEach(function(s,i){
      out.push("  (SELECT max(sat.load_dts) FROM "+s.table+" sat WHERE sat."+p.parentCol+" = h."+p.parentCol+
        " AND sat.load_dts <= p.snapshot_dts),");});
    out.push("  p.snapshot_dts, 'PIT'");
    out.push("FROM "+parentTable+" h CROSS JOIN params p");
    out.push("WHERE NOT EXISTS (SELECT 1 FROM "+p.table+" pit WHERE pit."+p.parentCol+" = h."+p.parentCol+
      " AND pit.snapshot_dts = p.snapshot_dts);","");
  });
  bridges.forEach(function(b){
    var eff=effByLink[b.link];
    out.push("-- "+b.table+": flatten link_"+b.link+" across "+b.parents.map(function(p){return p.role;}).join(", ")+
      " as of one snapshot"+(eff?", keeping only relationships effective then (per "+eff.table+")":"")+".");
    if(!eff)out.push("-- No effsat on link_"+b.link+", so every relationship is treated as current — add 'effsat "+b.link+"' if relationships end-date.");
    out.push("WITH params AS (SELECT "+NOW+" AS snapshot_dts)"+(eff?",":""));
    if(eff){
      out.push("eff AS (SELECT * FROM (SELECT e.*, row_number() OVER (PARTITION BY e."+b.link+"_hk ORDER BY e.load_dts DESC) AS rn");
      out.push("  FROM "+eff.table+" e CROSS JOIN params p WHERE e.load_dts <= p.snapshot_dts) ranked WHERE rn = 1)");
    }
    out.push("INSERT INTO "+b.table+" (snapshot_dts, "+b.link+"_hk, "+
      b.parents.map(function(p){return p.col;}).join(", ")+", "+b.link+"_load_dts, load_dts, record_source)");
    out.push("SELECT p.snapshot_dts, l."+b.link+"_hk, "+
      b.parents.map(function(p){return "l."+p.col;}).join(", ")+", l.load_dts, p.snapshot_dts, 'BRIDGE'");
    out.push("FROM link_"+b.link+" l CROSS JOIN params p");
    out.push("WHERE l.load_dts <= p.snapshot_dts");
    if(eff)out.push("  AND EXISTS (SELECT 1 FROM eff WHERE eff."+b.link+"_hk = l."+b.link+"_hk AND eff."+
      eff.start.name+" <= p.snapshot_dts AND (eff."+eff.end.name+" IS NULL OR eff."+eff.end.name+" > p.snapshot_dts))");
    out.push("  AND NOT EXISTS (SELECT 1 FROM "+b.table+" br WHERE br.snapshot_dts = p.snapshot_dts AND br."+b.link+"_hk = l."+b.link+"_hk);","");
  });

  out.push("-- Reviewer checklist: record_source values name the real feed; satellite loads run");
  out.push("-- in load_dts order; PIT/bridge snapshots are scheduled, not ad hoc; hash keys are");
  out.push("-- never recomputed with a different hash or input format after first load.");
  return out.join("\n");
 }});
