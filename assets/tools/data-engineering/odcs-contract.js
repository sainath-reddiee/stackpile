/* Stackpile tool: odcs-contract (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";

/* Input flexibility: DDL / dbt schema.yml / JSON / CSV sample -> native DSL.
   Native input returns null (unchanged). Detected note names assumptions. */
function __flexOdcs(inp){
  var s=String(inp==null?"":inp),t=s.trim();if(!t)return null;
  var TARGET="odcs";
  function inferType(vals){var v=vals.filter(function(x){return x!=null&&String(x).trim()!=="";});
    if(!v.length)return "string";
    function all(re){return v.every(function(x){return re.test(String(x).trim());});}
    if(all(/^(true|false)$/i))return "boolean";if(all(/^[+-]?\d+$/))return "bigint";
    if(all(/^[+-]?(\d+\.\d+|\d+)([eE][+-]?\d+)?$/))return "decimal(18,2)";
    if(all(/^\d{4}-\d{2}-\d{2}$/))return "date";if(all(/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/))return "timestamp";return "string";}
  function build(table,cols,rows,kind,extra){
    cols.forEach(function(c,i){
      if(rows&&rows.length){var vals=rows.map(function(r){return r[i];});
        var present=vals.filter(function(x){return x!=null&&String(x).trim()!=="";});
        if(!c.type)c.type=inferType(vals);
        if(present.length===rows.length)c.notNull=true;
        var uniq={};present.forEach(function(x){uniq[String(x)]=1;});
        if(rows.length>1&&present.length===rows.length&&Object.keys(uniq).length===rows.length&&(/_id$/i.test(c.name)||/^id$/i.test(c.name)))c.unique=true;
      }
      if(!c.type)c.type="string";
    });
    var native;
    if(TARGET==="rule"){
      native=table+" | "+cols.map(function(c){var r=[];
        if(c.pk||c.unique)r.push("unique");if(c.pk||c.notNull)r.push("notnull");
        if(c.range)r.push("range="+c.range[0]+".."+c.range[1]);
        if(c.values)r.push("values["+c.values.join("|")+"]");
        if(c.ref)r.push("references="+c.ref);
        if(!r.length)r.push("nullable");
        return c.name+": "+r.join(", ");}).join(" | ");
    }else if(TARGET==="sql"){
      native=cols.map(function(c){var r=[];
        if(c.pk||c.unique)r.push("unique");if(c.pk||c.notNull)r.push("notnull");
        if(c.range)r.push("range="+c.range[0]+".."+c.range[1]);
        if(c.values)r.push("values="+c.values.join("|"));
        if(c.ref)r.push("references="+c.ref);
        return c.name+(r.length?"; "+r.join(", "):"");}).join("\n");
    }else if(TARGET==="ge"){
      native=table+": "+cols.map(function(c){var r=[];
        if(c.pk||c.unique)r.push("unique");if(c.pk||c.notNull)r.push("notnull");
        if(c.range)r.push("range="+c.range[0]+".."+c.range[1]);
        if(c.values)r.push("values="+c.values.join("|"));
        if(c.ref)r.push("references="+c.ref);
        return c.name+(r.length?"["+r.join(",")+"]":"");}).join(", ");
    }else{ /* odcs */
      native=table+": "+cols.map(function(c){var r=[];
        if(c.pk)r.push("pk");else{if(c.notNull)r.push("not null");if(c.unique)r.push("unique");}
        if(/(email|phone|ssn|aadhaar|passport)/i.test(c.name))r.push("pii");
        return c.name+" "+c.type+(r.length?" "+r.join(" "):"");}).join(", ");
    }
    return {native:native,table:table,
      note:"# Detected: "+kind+" ("+cols.length+" columns"+(rows&&rows.length?", "+rows.length+" sample rows":"")+") — only declared pk/unique/not-null/CHECK/FK constraints carried over"+(rows&&rows.length?"; sample-unique id columns marked unique, NOT assumed primary key":"")+(table==="dataset"||table==="my_table"?"; table name unknown, rename '"+table+"'":"")+(extra?"; "+extra:"")+". Verify before relying on these checks."};
  }
  function splitTop(str){var out=[],depth=0,cur="",q=null;
    for(var i=0;i<str.length;i++){var ch=str[i];
      if(q){cur+=ch;if(ch===q)q=null;continue;}
      if(ch==="'"||ch==='"'){q=ch;cur+=ch;continue;}
      if(ch==="(")depth++;if(ch===")")depth--;
      if(ch===","&&depth===0){out.push(cur);cur="";}else cur+=ch;}
    if(cur.trim())out.push(cur);return out.map(function(x){return x.trim();}).filter(Boolean);}
  /* CREATE TABLE DDL (odcs already native) */
  var ddl=t.match(/create\s+table\s+(?:if\s+not\s+exists\s+)?"?([a-z_][\w.]*)"?\s*\(([\s\S]*)\)\s*;?\s*$/i);
  if(ddl&&TARGET!=="odcs"){
    var table=ddl[1],cols=[],byName={};
    splitTop(ddl[2]).forEach(function(part){
      var m;
      if((m=part.match(/^(?:constraint\s+\w+\s+)?primary\s+key\s*\(([^)]+)\)/i))){
        m[1].split(",").forEach(function(n){n=n.trim().replace(/"/g,"");if(byName[n.toLowerCase()]){byName[n.toLowerCase()].pk=true;byName[n.toLowerCase()].notNull=true;}});return;}
      if((m=part.match(/^(?:constraint\s+\w+\s+)?foreign\s+key\s*\((\w+)\)\s*references\s+([a-z_][\w.]*)\s*\(\s*(\w+)\s*\)/i))){
        if(byName[m[1].toLowerCase()])byName[m[1].toLowerCase()].ref=m[2]+"."+m[3];return;}
      if((m=part.match(/^(?:constraint\s+\w+\s+)?unique\s*\(([^)]+)\)/i))){
        m[1].split(",").forEach(function(n){n=n.trim();if(byName[n.toLowerCase()])byName[n.toLowerCase()].unique=true;});return;}
      if(/^(constraint|check|key|index)\b/i.test(part))return;
      m=part.match(/^"?([a-z_]\w*)"?\s+([a-z][\w]*(?:\s*\([^)]*\))?)([\s\S]*)$/i);
      if(!m)return;
      var c={name:m[1],type:m[2].toLowerCase().replace(/\s+/g,""),rest:m[3]||""};
      if(/\bprimary\s+key\b/i.test(c.rest)){c.pk=true;c.notNull=true;}
      if(/\bnot\s+null\b/i.test(c.rest))c.notNull=true;
      if(/\bunique\b/i.test(c.rest))c.unique=true;
      var rm=c.rest.match(/\breferences\s+([a-z_][\w.]*)\s*\(\s*(\w+)\s*\)/i);if(rm)c.ref=rm[1]+"."+rm[2];
      var cm=c.rest.match(/check\s*\(\s*\w+\s+between\s+(-?[\d.]+)\s+and\s+(-?[\d.]+)\s*\)/i);
      if(cm)c.range=[cm[1],cm[2]];
      var im=c.rest.match(/check\s*\(\s*\w+\s+in\s*\(([^)]+)\)\s*\)/i);
      if(im)c.values=splitTop(im[1]).map(function(v){return v.replace(/^'|'$/g,"").replace(/''/g,"'");});
      cols.push(c);byName[c.name.toLowerCase()]=c;
    });
    if(cols.length)return build(table,cols,[],"CREATE TABLE DDL");
    throw new Error("Detected CREATE TABLE but no columns parsed — check the DDL, or use the native syntax in the hint above.");
  }
  /* dbt schema.yml */
  if(/^(version\s*:|models\s*:|sources\s*:)/m.test(t)&&/columns\s*:/.test(t)){
    var lines=t.split(/\r?\n/),stable=null,scols=[],cur=null,others=[],inCols=false;
    lines.forEach(function(line){var m;
      if(/^\s*columns:\s*$/.test(line)){inCols=true;return;}
      if((m=line.match(/^(\s*)-\s*name:\s*([\w]+)\s*$/))){
        if(inCols&&m[1].length>=4&&stable&&!others.length){cur={name:m[2]};scols.push(cur);}
        else if(!stable){stable=m[2];inCols=false;}
        else if(m[1].length<4){others.push(m[2]);cur=null;inCols=false;}
        return;}
      if(!cur)return;
      if((m=line.match(/^\s*data_type:\s*([\w() ,]+)\s*$/i)))cur.type=m[1].trim();
      if(/^\s*(data_)?tests\s*:/.test(line)||/^\s*-\s/.test(line)){
        if(/\bunique\b/.test(line))cur.unique=true;
        if(/\bnot_null\b/.test(line))cur.notNull=true;
        var vm=line.match(/accepted_values[^[]*\[([^\]]+)\]/)||line.match(/values\s*:\s*\[([^\]]+)\]/);
        if(vm)cur.values=vm[1].split(",").map(function(v){return v.trim().replace(/^['"]|['"]$/g,"");}).filter(Boolean);
        var rel=line.match(/relationships[\s\S]*?to:\s*ref\(['"]([\w]+)['"]\)[\s\S]*?field:\s*(\w+)/);
        if(rel)cur.ref=rel[1]+"."+rel[2];
      }
    });
    if(stable&&scols.length)return build(stable,scols,[],"dbt schema.yml"+(others.length?" (first model; also present: "+others.join(", ")+")":""));
    throw new Error("Detected dbt schema.yml but no model with columns found — expected models: - name: orders / columns: - name: order_id.");
  }
  /* JSON sample */
  if(/^[\[{]/.test(t)){
    var data=null;try{data=JSON.parse(t);}catch(e){
      var nd=t.split(/\r?\n/).filter(function(l){return l.trim();});
      try{data=nd.map(function(l){return JSON.parse(l);});}catch(e2){}}
    if(data!=null){
      var rows=Array.isArray(data)?data:[data];
      if(rows.length&&rows.every(function(r){return r&&typeof r==="object"&&!Array.isArray(r);})){
        var names=[],seen={};
        rows.forEach(function(r){Object.keys(r).forEach(function(k){if(!seen[k]&&/^[A-Za-z_]\w*$/.test(k)){seen[k]=1;names.push(k);}});});
        if(names.length)return build("dataset",names.map(function(n){return{name:n};}),
          rows.map(function(r){return names.map(function(n){return r[n];});}),"JSON sample");
      }
      throw new Error("Detected JSON but not an object/array of objects with identifier keys.");
    }
  }
  /* CSV sample */
  var csvLines=t.split(/\r?\n/).filter(function(l){return l.trim();});
  if(csvLines.length>=2&&csvLines[0].indexOf(",")>=0&&!/:/.test(csvLines[0])){
    function splitCsv(line){var out=[],cur="",q=false;
      for(var i=0;i<line.length;i++){var ch=line[i];
        if(q){if(ch==='"'){if(line[i+1]==='"'){cur+='"';i++;}else q=false;}else cur+=ch;}
        else if(ch==='"')q=true;else if(ch===","){out.push(cur.trim());cur="";}else cur+=ch;}
      out.push(cur.trim());return out;}
    var header=splitCsv(csvLines[0]);
    if(header.length>=2&&header.every(function(h){return /^[A-Za-z_][\w ]*$/.test(h);})){
      var crows=csvLines.slice(1).map(splitCsv);
      if(crows.every(function(r){return r.length===header.length;}))
        return build("dataset",header.map(function(h){return{name:h.replace(/\s+/g,"_")};}),crows,"CSV sample");
    }
  }
  /* comma column list (dq-sql only): order_id, email, total */
  if(TARGET==="sql"&&csvLines.length===1&&t.indexOf(",")>=0&&t.split(",").every(function(x){return /^[A-Za-z_]\w*$/.test(x.trim());})){
    return build("my_table",t.split(",").map(function(x){return{name:x.trim()};}),[],"comma-separated column list","table name from the Table field above");
  }
  /* English rules, one per line (dq-rule-gen only) */
  if(TARGET==="rule"&&/\b(must be|should be)\b/i.test(t)){
    var etable="my_table",ecols=[],ok=true;
    t.split(/\r?\n/).map(function(l){return l.trim();}).filter(Boolean).forEach(function(line){
      var tm=line.match(/^table\s+([a-z_][\w.]*)\s*:?$/i);if(tm){etable=tm[1];return;}
      var m=line.match(/^([a-z_]\w*)\s+(?:must be|should be|is)\s+(.+)$/i);
      if(!m){ok=false;return;}
      var c={name:m[1]},rest=m[2].toLowerCase();
      if(/\bunique\b/.test(rest))c.unique=true;
      if(/\bnot null\b/.test(rest))c.notNull=true;
      var bm=rest.match(/between\s+(-?[\d.]+)\s+and\s+(-?[\d.]+)/);if(bm)c.range=[bm[1],bm[2]];
      var vm=m[2].match(/(?:one of|in)\s*\(?\s*([a-z0-9_ ,|']+)\)?\s*$/i);
      if(vm&&!bm)c.values=vm[1].split(/[,|]/).map(function(v){return v.trim().replace(/^'|'$/g,"");}).filter(Boolean);
      if(!c.unique&&!c.notNull&&!c.range&&!c.values)ok=false;
      ecols.push(c);
    });
    if(ok&&ecols.length)return build(etable,ecols,[],"English rules (one per line)");
  }
  return null;
}
__lazyFill("odcs-contract",{id:"odcs-contract",cat:"Data Engineering",name:"Data Contract Generator (ODCS v3)",desc:"Generate an Open Data Contract Standard (ODCS) v3.1 contract — schema with logical types, freshness SLA and owner — from 'table: col type, …'. The contract format data products are standardising on, not a home-grown YAML.",
 sample:"orders: order_id bigint, customer_id bigint, customer_name varchar, total decimal(10,2), placed_on timestamp",
 extras:'<div class="row"><div><label class="f" for="odcsOwner">Owner / team</label><input type="text" id="odcsOwner" value="data-platform"></div>'
 +'<div><label class="f" for="odcsFresh">Freshness SLA (hours)</label><input type="number" id="odcsFresh" value="24" min="0" step="any"></div>'
 +'<div><label class="f" for="odcsVersion">Version (semver)</label><input type="text" id="odcsVersion" value="1.0.0"></div></div>'
 +'<div class="row"><div><label class="f" for="odcsStatus">Status</label><select id="odcsStatus"><option value="draft">draft</option><option value="proposed">proposed</option><option value="active">active</option><option value="deprecated">deprecated</option><option value="retired">retired</option></select></div>'
 +'<div><label class="f" for="odcsDomain">Domain</label><input type="text" id="odcsDomain" placeholder="finance"></div>'
 +'<div><label class="f" for="odcsRetention">Retention (days, optional)</label><input type="number" id="odcsRetention" min="1" step="1" placeholder="365"></div></div>'
 +'<div class="row"><div><label class="f" for="odcsTeam">Team (name:role, comma list)</label><input type="text" id="odcsTeam" placeholder="jane-doe:dataSteward, bob"></div>'
 +'<div><label class="f" for="odcsReaders">Reader roles (comma list)</label><input type="text" id="odcsReaders" placeholder="analyst, finance_reader"></div>'
 +'<div><label class="f" for="odcsSupport">Support channel</label><input type="text" id="odcsSupport" placeholder="#data-help"></div></div>'
 +'<div class="row"><div><label class="f" for="odcsServerType">Server type (optional)</label><select id="odcsServerType"><option value="">none declared</option><option value="snowflake">snowflake</option><option value="bigquery">bigquery</option><option value="databricks">databricks</option><option value="postgres">postgres</option><option value="mysql">mysql</option><option value="duckdb">duckdb</option><option value="redshift">redshift</option><option value="spark">spark</option><option value="kafka">kafka</option><option value="s3">s3</option><option value="gcs">gcs</option><option value="azure">azure</option><option value="sqlserver">sqlserver</option><option value="oracle">oracle</option><option value="trino">trino</option></select></div>'
 +'<div><label class="f" for="odcsDatabase">Database</label><input type="text" id="odcsDatabase" placeholder="ANALYTICS"></div>'
 +'<div><label class="f" for="odcsSchema">Schema</label><input type="text" id="odcsSchema" placeholder="PUBLIC"></div></div>'
 +'<label class="f" for="odcsPrevSchema">Previous schema (optional — compatibility / breaking-change check)</label><textarea id="odcsPrevSchema" spellcheck="false" style="min-height:80px" placeholder="order_id bigint pk, total decimal(10,2) not null — or paste the earlier CREATE TABLE / YAML schema list"></textarea>',
 run:function(inp){var __flex=__flexOdcs(inp);if(__flex)inp=__flex.native;
   function val(id){if(typeof $!=="function")return "";var e=$(id);return e&&e.value!=null?String(e.value).trim():"";}
   function yamlStr(s){s=String(s);if(/^[A-Za-z0-9_][A-Za-z0-9_ ./-]*$/.test(s)&&!/^(true|false|null|yes|no|on|off|~)$/i.test(s)&&!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(s)&&!/^\d+\.\d+\.\d+/.test(s)&&s.trim()===s&&s.indexOf("  ")<0)return s;return JSON.stringify(s);}
   function yamlInline(list){return "["+list.map(yamlStr).join(", ")+"]";}
   function splitTop(str,what){
     var out=[],depth=0,angle=0,cur="",q=null;
     for(var i=0;i<str.length;i++){var ch=str[i];
       if(q){cur+=ch;if(ch===q){if(q==="'"&&str[i+1]==="'"){cur+=str[++i];}else q=null;}else if(q==='"'&&ch==="\\"){cur+=str[++i]||"";}continue;}
       if((ch==="'"||ch==='"'||ch==="`")&&(i===0||/[\s(,=\[<]/.test(str[i-1]))){q=ch;cur+=ch;continue;}
       if(ch==="("||ch==="[")depth++;
       else if(ch===")"||ch==="]"){depth--;if(depth<0)throw new Error("Unbalanced closing '"+ch+"' in "+what+".");}
       else if(ch==="<"&&/(array|struct|map)\s*$/i.test(cur))angle++;
       else if(ch===">"&&angle>0)angle--;
       if(ch===","&&depth===0&&angle===0){out.push(cur);cur="";}else cur+=ch;
     }
     if(q)throw new Error("Unterminated quote in "+what+".");
     if(depth!==0||angle!==0)throw new Error("Unbalanced brackets in "+what+" — check decimal(10,2), array<...> and check (...) syntax.");
     out.push(cur);
     return out;
   }
   function splitOptions(raw){
     var segs=[],depth=0,angle=0,cur="",q=null;
     for(var i=0;i<raw.length;i++){var ch=raw[i];
       if(q){cur+=ch;if(ch===q){if(q==="'"&&raw[i+1]==="'"){cur+=raw[++i];}else q=null;}else if(q==='"'&&ch==="\\"){cur+=raw[++i]||"";}continue;}
       if((ch==="'"||ch==='"'||ch==="`")&&(i===0||/[\s(,=\[<]/.test(raw[i-1]))){q=ch;cur+=ch;continue;}
       if(ch==="("||ch==="[")depth++;
       else if(ch===")"||ch==="]")depth--;
       else if(ch==="<"&&/(array|struct|map)\s*$/i.test(cur))angle++;
       else if(ch===">"&&angle>0)angle--;
       if(ch==="|"&&depth===0&&angle===0){segs.push(cur);cur="";}else cur+=ch;
     }
     if(q)throw new Error("Unterminated quote in input.");
     segs.push(cur);
     var opts={};
     for(var j=1;j<segs.length;j++){
       var seg=segs[j].trim();
       if(!seg)throw new Error("Empty option after '|' — remove the trailing '|' or add key=value.");
       var m=seg.match(/^([a-z][a-z0-9_]*)\s*=\s*([\s\S]+)$/);
       if(!m)throw new Error("Option '"+seg+"' is not key=value. Supported options are listed in the tool help / error messages for unknown keys.");
       if(opts[m[1]]!==undefined)throw new Error("Option '"+m[1]+"' given twice — keep one value so the contract is unambiguous.");
       opts[m[1]]=m[2].trim();
     }
     return {body:segs[0].trim(),opts:opts};
   }
   var IDENT='(?:"[^"]+"|`[^`]+`|\\[[^\\]]+\\]|[A-Za-z_][\\w$]*)';
   function cleanIdent(s){s=s.trim();if(/^".*"$/.test(s))return s.slice(1,-1).replace(/""/g,'"');if(/^`.*`$/.test(s))return s.slice(1,-1);if(/^\[.*\]$/.test(s))return s.slice(1,-1);return s;}
   function qualifiedName(s,what){
     var parts=s.split(".").map(function(p){return cleanIdent(p);});
     if(parts.some(function(p){return !p||/[\s;'"`]/.test(p);}))throw new Error(what+" '"+s+"' is not a plain (optionally schema-qualified) identifier.");
     return parts.join(".");
   }
   var TYPE_BASE={tinyint:1,smallint:1,mediumint:1,int:1,integer:1,bigint:1,smallserial:1,serial:1,bigserial:1,decimal:1,numeric:1,number:1,money:1,float:1,double:1,real:1,varchar:1,char:1,nvarchar:1,nchar:1,text:1,string:1,clob:1,boolean:1,bool:1,bit:1,date:1,time:1,timestamp:1,timestamptz:1,datetime:1,datetime2:1,variant:1,json:1,jsonb:1,object:1,array:1,binary:1,varbinary:1,blob:1,bytes:1,bytea:1,uuid:1,interval:1,point:1,geography:1,geometry:1};
   function logicalType(base){
     if(/^(tinyint|smallint|mediumint|int|integer|bigint|smallserial|serial|bigserial)$/.test(base))return "integer";
     if(/^(decimal|numeric|number|money|float|double|real)$/.test(base))return "number";
     if(/^(boolean|bool)$/.test(base))return "boolean";
     if(base==="date")return "date";
     if(/^(timestamp|timestamptz|datetime|datetime2)/.test(base))return "timestamp";
     if(/^time($| )/.test(base)||base==="timetz")return "time";
     if(base==="array")return "array";
     if(/^(object|struct|map|variant|json|jsonb)$/.test(base))return "object";
     return "string";
   }
   function validateParams(name,base,params){
     if(params===null)return;
     var nums=params.split(",").map(function(x){return x.trim();});
     if(nums.some(function(x){return !/^\d+$/.test(x);}))throw new Error("Column '"+name+"': type parameters '("+params+")' must be non-negative integers, e.g. varchar(255) or decimal(10,2).");
     var p=nums.map(Number);
     function need(n,msg){if(p.length!==n)throw new Error("Column '"+name+"': "+base+" takes "+msg+" — got ("+params+").");}
     if(/^(varchar|char|nvarchar|nchar|binary|varbinary|bit)$/.test(base)){need(1,"one length");if(p[0]<1)throw new Error("Column '"+name+"': "+base+" length must be at least 1.");}
     else if(/^(decimal|numeric|number)$/.test(base)){if(p.length>2)throw new Error("Column '"+name+"': "+base+" takes (precision[, scale]) — got ("+params+").");if(p[0]<1)throw new Error("Column '"+name+"': "+base+" precision must be at least 1.");if(p.length===2&&p[1]>p[0])throw new Error("Column '"+name+"': "+base+"("+params+") has scale greater than precision — that type cannot hold the values it claims.");}
     else if(/^(timestamp|timestamptz|datetime2|time)$/.test(base)){need(1,"one fractional-seconds precision");if(p[0]>9)throw new Error("Column '"+name+"': "+base+" precision "+p[0]+" is out of range 0-9.");}
     else if(/^(tinyint|smallint|mediumint|int|integer|bigint)$/.test(base)){need(1,"one display width");}
     else if(base==="float"){need(1,"one precision");}
     else throw new Error("Column '"+name+"': type '"+base+"' does not take parameters ("+params+") — remove them or use a parameterised type (varchar(n), decimal(p,s), timestamp(p)).");
   }
   function parseType(name,rest){
     var m;
     if(m=rest.match(/^(array|struct|map)\s*</i)){
       var depth=0,end=-1;
       for(var j=0;j<rest.length;j++){if(rest[j]==="<")depth++;else if(rest[j]===">"){depth--;if(depth===0){end=j;break;}}}
       if(end<0)throw new Error("Column '"+name+"': unbalanced < > in type '"+rest+"'.");
       var inner=rest.slice(m[0].length,end).trim();
       if(!inner)throw new Error("Column '"+name+"': "+m[1].toLowerCase()+"<> is empty — declare the element type, e.g. array<bigint>.");
       var checkInner=function(txt){var r=parseType(name,txt.trim()+" __end__");if(r.rest!=="__end__")throw new Error("Column '"+name+"': unrecognised text '"+r.rest.replace(/__end__$/,"").trim()+"' inside "+m[1].toLowerCase()+"<...> type.");};
       if(m[1].toLowerCase()==="array")checkInner(inner);
       else if(m[1].toLowerCase()==="map"){var kv=splitTop(inner,"map type of '"+name+"'");if(kv.length!==2)throw new Error("Column '"+name+"': map needs <key_type, value_type>.");checkInner(kv[0]);checkInner(kv[1]);}
       else splitTop(inner,"struct type of '"+name+"'").forEach(function(f){var fm=f.trim().match(new RegExp("^("+IDENT+")\\s+([\\s\\S]+)$"));if(!fm)throw new Error("Column '"+name+"': struct field '"+f.trim()+"' needs 'field_name type'.");checkInner(fm[2]);});
       var phys=m[1].toLowerCase()+"<"+inner.replace(/\s+/g," ").toLowerCase()+">";
       var tail=rest.slice(end+1).trim();
       var arr=false;
       if(/^\[\s*\]/.test(tail)){arr=true;tail=tail.replace(/^\[\s*\]\s*/,"");}
       return {physical:phys+(arr?"[]":""),base:m[1].toLowerCase(),params:null,arraySuffix:arr,rest:tail};
     }
     m=rest.match(/^(double\s+precision|timestamp\s+(?:with|without)\s+time\s+zone|time\s+(?:with|without)\s+time\s+zone|character\s+varying|national\s+character\s+varying|[A-Za-z]+)\s*(\([^)]*\))?\s*(\[\s*\])?\s*/i);
     if(!m)throw new Error("Column '"+name+"': cannot read a type from '"+rest+"'.");
     var baseRaw=m[1].toLowerCase().replace(/\s+/g," ");
     var base=baseRaw==="double precision"?"double":baseRaw==="character varying"||baseRaw==="national character varying"?"varchar":baseRaw;
     if(TYPE_BASE[base]===undefined&&base.indexOf("timestamp ")!==0&&base.indexOf("time ")!==0)
       throw new Error("Column '"+name+"': type '"+m[1]+"' is not a recognised SQL type. Use a standard type (bigint, varchar(255), decimal(10,2), timestamp, variant, text[], array<bigint>, …) — refusing to guess string.");
     var params=m[2]?m[2].slice(1,-1).replace(/\s*\.\s*/g,"."):null;
     validateParams(name,base,params);
     var physical=base+(params!==null?"("+params+")":"")+(m[3]?"[]":"");
     return {physical:physical,base:base,params:params,arraySuffix:!!m[3],rest:rest.slice(m[0].length).trim()};
   }
   function balancedParen(str,start){
     var depth=0,q=null;
     for(var i=start;i<str.length;i++){var ch=str[i];
       if(q){if(ch===q){if(q==="'"&&str[i+1]==="'")i++;else q=null;}continue;}
       if(ch==="'"||ch==='"'){q=ch;continue;}
       if(ch==="(")depth++;else if(ch===")"){depth--;if(depth===0)return i;}
     }
     return -1;
   }
   function parseColumns(colStr,table){
     var warnings=[],parts=splitTop(colStr,"column list of '"+table+"'");
     var cols=[],seen={},tablePk=null,compositeUnique=[],tableChecks=[],foreignKeys=[];
     parts.forEach(function(rawPart,idx){
       var part=rawPart.trim();
       if(!part){
         if(idx===parts.length-1&&parts.length>1){warnings.push("Trailing comma in the column list was ignored.");return;}
         throw new Error("Empty column definition (double comma?) in '"+table+"'.");
       }
       var cm;
       if(cm=part.match(/^constraint\s+(?:"[^"]+"|[A-Za-z_][\w$]*)\s+([\s\S]+)$/i))part=cm[1].trim();
       if(cm=part.match(/^primary\s+key\s*\(([^)]+)\)$/i)){
         if(tablePk)throw new Error("Two table-level PRIMARY KEY clauses — a table has one primary key.");
         tablePk=cm[1].split(",").map(function(s){return cleanIdent(s.trim());});
         return;
       }
       if(cm=part.match(/^unique(?:\s+(?:key|index))?(?:\s+(?:"[^"]+"|[A-Za-z_][\w$]*))?\s*\(([^)]+)\)$/i)){
         compositeUnique.push(cm[1].split(",").map(function(s){return cleanIdent(s.trim());}));
         return;
       }
       if(/^check\s*\(/i.test(part)){
         var e1=balancedParen(part,part.indexOf("("));
         if(e1!==part.length-1)throw new Error("Table CHECK '"+part+"' has trailing text this generator cannot parse.");
         tableChecks.push(part.slice(part.indexOf("(")+1,e1).trim());
         return;
       }
       if(cm=part.match(new RegExp("^foreign\\s+key\\s*\\(([^)]+)\\)\\s*references\\s+("+IDENT+"(?:\\s*\\.\\s*"+IDENT+")*)\\s*\\(([^)]+)\\)$","i"))){
         foreignKeys.push({cols:cm[1].split(",").map(function(s){return cleanIdent(s.trim());}),ref:qualifiedName(cm[2].replace(/\s*\.\s*/g,"."),"Referenced table")+"."+cm[3].split(",").map(function(s){return cleanIdent(s.trim());}).join(",")});
         return;
       }
       if(/^(key|index)\s/i.test(part)){warnings.push("Index definition '"+part+"' ignored — indexes are not contract semantics.");return;}
       if(/^(constraint|foreign\s+key|exclude|like\s)/i.test(part))
         throw new Error("Table clause '"+part+"' is not supported — declare pk/unique/not null/check on columns, or PRIMARY KEY (a, b) / UNIQUE (a, b) / CHECK (...) / FOREIGN KEY (a) REFERENCES t (b).");
       cm=part.match(new RegExp("^("+IDENT+")\\s+([\\s\\S]+)$"));
       if(!cm)throw new Error("Column '"+part+"' has no type. Every contract column needs an explicit type, e.g. 'total decimal(10,2)' — refusing to guess string.");
       var name=cleanIdent(cm[1]),rest=cm[2].trim();
       var low=name.toLowerCase();
       if(seen[low])throw new Error("Duplicate column '"+name+"' — a contract cannot list a column twice (case-insensitive).");
       seen[low]=1;
       var t=parseType(name,rest);rest=t.rest;
       var col={name:name,type:t.physical,base:t.base,params:t.params,arraySuffix:t.arraySuffix,
         logical:t.arraySuffix?"array":logicalType(t.base),required:false,requiredSet:false,
         unique:false,explicitUnique:false,pk:false,pkPos:null,partition:false,partitionPos:null,
         classification:null,def:null,ref:null,checks:[],description:null,collate:null,identity:false};
       /* DBML-style [pk, not null, ref: > tbl.col] */
       if(rest.charAt(0)==="["){
         var close=rest.indexOf("]");
         if(close<0)throw new Error("Column '"+name+"': unterminated [ ... ] attribute list.");
         var attrs=rest.slice(1,close);
         rest=(attrs.split(",").map(function(a){a=a.trim();
           var rm=a.match(/^ref:\s*>\s*([\w.]+)$/i);
           if(rm)return "references "+rm[1].replace(/\.([^.]+)$/," ($1)");
           if(/^note:/i.test(a))throw new Error("Column '"+name+"': DBML note: is not parsed — use comment '...' instead.");
           return a;
         }).join(" ")+" "+rest.slice(close+1)).trim();
       }
       while(rest){
         var c;
         if(c=rest.match(/^(?:primary\s+key|pk)\b\s*/i)){col.pk=true;col.required=true;col.requiredSet=true;}
         else if(c=rest.match(/^unique\b\s*/i)){col.unique=true;col.explicitUnique=true;}
         else if(c=rest.match(/^not\s+null\b\s*/i)){if(col.requiredSet&&!col.required)throw new Error("Column '"+name+"' says both NULL and NOT NULL — pick one.");col.required=true;col.requiredSet=true;}
         else if(c=rest.match(/^null\b\s*/i)){if(col.pk)throw new Error("Column '"+name+"' is a primary key and NULL — a PK cannot be nullable.");if(col.requiredSet&&col.required)throw new Error("Column '"+name+"' says both NOT NULL and NULL — pick one.");col.required=false;col.requiredSet=true;}
         else if(c=rest.match(/^(?:partitioned|partition)\b\s*/i)){col.partition=true;}
         else if(c=rest.match(/^(pii|sensitive|confidential|public|internal)\b\s*/i)){
           var cls=c[1].toLowerCase()==="sensitive"?"pii":c[1].toLowerCase();
           if(col.classification&&col.classification!==cls)throw new Error("Column '"+name+"' has two classifications ('"+col.classification+"', '"+cls+"') — pick one.");
           col.classification=cls;
         }
         else if(c=rest.match(/^classification\s*[:=]?\s*([A-Za-z][\w-]*)\s*/i)){col.classification=c[1].toLowerCase();}
         else if(c=rest.match(/^(?:auto_increment|autoincrement|identity)\b\s*/i)){col.identity=true;}
         else if(c=rest.match(/^default\s+('(?:[^']|'')*'|"(?:[^"]|"")*"|[^\s,]+(?:\([^)]*\))?)\s*/i)){
           if(col.def!==null)throw new Error("Column '"+name+"' has two DEFAULTs — pick one.");
           col.def=c[1];
         }
         else if(c=rest.match(new RegExp("^references\\s+("+IDENT+"(?:\\s*\\.\\s*"+IDENT+")*)\\s*(?:\\(\\s*("+IDENT+")\\s*\\))?\\s*","i"))){
           col.ref=qualifiedName(c[1].replace(/\s*\.\s*/g,"."),"Referenced table")+(c[2]?"."+cleanIdent(c[2]):"");
         }
         else if(/^check\s*\(/i.test(rest)){
           var e2=balancedParen(rest,rest.indexOf("("));
           if(e2<0)throw new Error("Column '"+name+"': unbalanced CHECK (...).");
           col.checks.push(rest.slice(rest.indexOf("(")+1,e2).trim());
           rest=rest.slice(e2+1).trim();continue;
         }
         else if(c=rest.match(/^(?:comment|description|desc)\s+('(?:[^']|'')*'|"(?:[^"]|"")*")\s*/i)){
           col.description=c[1].slice(1,-1).replace(/''/g,"'").replace(/""/g,'"');
         }
         else if(c=rest.match(/^collate\s+([A-Za-z_][\w-]*)\s*/i)){col.collate=c[1];}
         else throw new Error("Column '"+name+"': unrecognised constraint '"+rest.split(/\s+/)[0]+"'. Supported: pk / primary key, unique, not null, null, partition, pii / confidential / public, default <value>, references tbl(col), check (...), comment '...', identity, collate <name>.");
         rest=rest.slice(c[0].length).trim();
       }
       cols.push(col);
     });
     if(!cols.length)throw new Error("No columns found for '"+table+"'.");
     function findCol(n,ctx){
       var hit=cols.filter(function(x){return x.name.toLowerCase()===String(n).toLowerCase();})[0];
       if(!hit)throw new Error(ctx+" lists '"+n+"' but no such column is defined.");
       return hit;
     }
     if(tablePk){
       if(new Set(tablePk.map(function(s){return s.toLowerCase();})).size!==tablePk.length)throw new Error("PRIMARY KEY lists a column twice.");
       tablePk.forEach(function(n,i){var h=findCol(n,"PRIMARY KEY");h.pk=true;h.required=true;h.requiredSet=true;h.pkPos=i+1;});
     }
     var inlinePk=cols.filter(function(c){return c.pk;});
     inlinePk.forEach(function(c,i){if(c.pkPos===null)c.pkPos=i+1;});
     if(inlinePk.length===1)inlinePk[0].unique=true;
     compositeUnique=compositeUnique.filter(function(list){
       list.forEach(function(n){findCol(n,"UNIQUE");});
       if(list.length===1){var h=findCol(list[0],"UNIQUE");h.unique=true;h.explicitUnique=true;return false;}
       return true;
     });
     foreignKeys.forEach(function(fk){fk.cols.forEach(function(n){findCol(n,"FOREIGN KEY");});});
     var ppos=0;
     cols.forEach(function(c){if(c.partition)c.partitionPos=++ppos;});
     return {cols:cols,compositeUnique:compositeUnique,tableChecks:tableChecks,foreignKeys:foreignKeys,warnings:warnings};
   }
   function parseSchemaBody(body){
     var warnings=[];
     var ddl=body.match(/^create\s+(?:or\s+replace\s+)?(?:temp(?:orary)?\s+|unlogged\s+)?table\s+(?:if\s+not\s+exists\s+)?/i);
     if(ddl){
       var rest=body.slice(ddl[0].length);
       var nm=rest.match(new RegExp("^("+IDENT+"(?:\\s*\\.\\s*"+IDENT+")*)\\s*\\("));
       if(!nm)throw new Error("CREATE TABLE needs 'CREATE TABLE [schema.]table (col type, …)'.");
       var table=qualifiedName(nm[1].replace(/\s*\.\s*/g,"."),"Table name");
       var open=rest.indexOf("(",nm[1].length);
       var close=balancedParen(rest,open);
       if(close<0)throw new Error("CREATE TABLE '"+table+"' has unbalanced parentheses.");
       var trailing=rest.slice(close+1).trim().replace(/;$/,"").trim();
       if(trailing)warnings.push("Trailing DDL clause '"+trailing+"' was not carried into the contract — check whether it carries semantics (partitioning, clustering, retention) you must declare separately.");
       var parsed=parseColumns(rest.slice(open+1,close),table);
       parsed.table=table;parsed.warnings=warnings.concat(parsed.warnings);
       return parsed;
     }
     var mm=body.match(new RegExp("^("+IDENT+"(?:\\s*\\.\\s*"+IDENT+")*)\\s*:\\s*([\\s\\S]+)$"));
     if(!mm)throw new Error("Use: table: col1 type [pk|unique|not null|pii|default x], …  — or paste a CREATE TABLE statement.");
     var t2=qualifiedName(mm[1].replace(/\s*\.\s*/g,"."),"Table name");
     var p2=parseColumns(mm[2],t2);p2.table=t2;
     return p2;
   }
   function parsePrevious(text){
     var raw=String(text).trim();
     if(!raw)return null;
     /* YAML property list pasted from an earlier contract */
     if(/-\s+name\s*:/.test(raw)){
       var entries=[],cur=null;
       raw.split(/\n/).forEach(function(line){
         var m;
         if(m=line.match(/^\s*-\s+name\s*:\s*(.+?)\s*$/)){cur={name:cleanIdent(m[1].replace(/^['"]|['"]$/g,""))};entries.push(cur);}
         else if(cur&&(m=line.match(/^\s+(?:type|physicalType)\s*:\s*(.+?)\s*$/)))cur.type=m[1].replace(/^['"]|['"]$/g,"");
         else if(cur&&(m=line.match(/^\s+required\s*:\s*(true|false)\s*$/i)))cur.required=m[1].toLowerCase()==="true";
         else if(cur&&(m=line.match(/^\s+(?:primaryKey|primary_key)\s*:\s*(true|false)\s*$/i)))cur.pk=m[1].toLowerCase()==="true";
         else if(cur&&(m=line.match(/^\s+unique\s*:\s*(true|false)\s*$/i)))cur.unique=m[1].toLowerCase()==="true";
       });
       if(!entries.length||entries.some(function(e){return !e.type;}))
         throw new Error("Previous schema looks like YAML but an entry is missing its type/physicalType — every previous column needs 'name:' and 'type:'/'physicalType:' so compatibility can be judged, not guessed.");
       var asCols=entries.map(function(e){return e.name+" "+e.type+(e.pk?" pk":"")+(e.required&&!e.pk?" not null":"")+(e.unique&&!e.pk?" unique":"");}).join(", ");
       return parseColumns(asCols,"previous schema");
     }
     if(/^create\s/i.test(raw)||new RegExp("^"+IDENT+"(?:\\s*\\.\\s*"+IDENT+")*\\s*:").test(raw))return parseSchemaBody(raw);
     /* bare column list; semicolons / newlines at top level also separate columns */
     var norm="",depth=0,q=null;
     for(var i=0;i<raw.length;i++){var ch=raw[i];
       if(q){norm+=ch;if(ch===q)q=null;continue;}
       if(ch==="'"||ch==='"'){q=ch;norm+=ch;continue;}
       if(ch==="("||ch==="<"||ch==="[")depth++;
       else if(ch===")"||ch===">"||ch==="]")depth--;
       if((ch===";"||ch==="\n")&&depth===0)norm+=",";
       else norm+=ch;
     }
     norm=norm.replace(/,(\s*,)+/g,",");
     try{return parseColumns(norm,"previous schema");}
     catch(e){throw new Error("Previous schema could not be parsed: "+e.message+" Paste it as 'col type [not null|pk], …', 'table: col type, …', a CREATE TABLE, or the YAML schema list from the earlier contract.");}
   }
   /* ---- compatibility ---- */
   function typeInfo(col){
     var base=col.base,params=col.params?col.params.split(",").map(Number):null;
     var syn={integer:"int",numeric:"decimal",number:"decimal",bool:"boolean",serial:"int",bigserial:"bigint",smallserial:"smallint",datetime:"timestamp",datetime2:"timestamp"};
     if(syn[base])base=syn[base];
     if(base==="timestamp with time zone")base="timestamptz";
     if(base==="timestamp without time zone")base="timestamp";
     if(base==="time with time zone")base="timetz";
     if(base==="time without time zone")base="time";
     if(/^(json|jsonb|variant)$/.test(base))base="variant";
     return {base:base,params:params,arraySuffix:col.arraySuffix,physical:col.type||col.physical};
   }
   function typeVerdict(prev,cur){
     /* returns {kind:'same'|'widening'|'breaking', why} */
     if(prev.physical===cur.physical)return {kind:"same",why:"unchanged"};
     if(prev.arraySuffix||cur.arraySuffix){
       if(prev.arraySuffix&&cur.arraySuffix){
         var a={base:prev.base,params:prev.params,arraySuffix:false,physical:prev.physical.replace(/\[\]$/,"")};
         var b={base:cur.base,params:cur.params,arraySuffix:false,physical:cur.physical.replace(/\[\]$/,"")};
         var inner=typeVerdict(a,b);
         return inner.kind==="breaking"?{kind:"breaking",why:"array element "+inner.why}:{kind:inner.kind,why:"array element "+inner.why};
       }
       return {kind:"breaking",why:"scalar ↔ array change"};
     }
     var intRank={tinyint:1,smallint:2,mediumint:3,int:4,bigint:5};
     var intDigits={tinyint:3,smallint:5,mediumint:8,int:10,bigint:19};
     if(intRank[prev.base]&&intRank[cur.base])
       return intRank[cur.base]>=intRank[prev.base]?{kind:"widening",why:"integer widening"}:{kind:"breaking",why:"integer narrowing — values can overflow"};
     if(intRank[prev.base]&&cur.base==="decimal"){
       if(!cur.params)return {kind:"widening",why:"integer → unbounded decimal"};
       return cur.params[0]-(cur.params[1]||0)>=intDigits[prev.base]?{kind:"widening",why:"integer fits in decimal("+cur.params.join(",")+")"}:{kind:"breaking",why:"decimal("+cur.params.join(",")+") cannot hold every "+prev.base};
     }
     if(intRank[prev.base]&&(cur.base==="double"||cur.base==="float"||cur.base==="real")){
       if(cur.base==="double"&&intRank[prev.base]<=4)return {kind:"widening",why:"integer exactly representable in double"};
       return {kind:"breaking",why:"integer → float loses exact values"};
     }
     if(prev.base==="decimal"&&cur.base==="decimal"){
       if(!prev.params&&!cur.params)return {kind:"same",why:"unchanged"};
       if(!cur.params)return {kind:"widening",why:"decimal → unbounded decimal"};
       if(!prev.params)return {kind:"breaking",why:"unbounded decimal → decimal("+cur.params.join(",")+"): cannot prove every old value fits"};
       var p1=prev.params[0],s1=prev.params[1]||0,p2=cur.params[0],s2=cur.params[1]||0;
       return (p2-s2>=p1-s1&&s2>=s1)?{kind:"widening",why:"decimal precision/scale widening"}:{kind:"breaking",why:"decimal narrowing (integer digits "+(p1-s1)+"→"+(p2-s2)+", scale "+s1+"→"+s2+")"};
     }
     if(prev.base==="decimal"&&intRank[cur.base])return {kind:"breaking",why:"decimal → integer drops the fractional part"};
     if(/^(float|real|double)$/.test(prev.base)&&/^(float|real|double)$/.test(cur.base)){
       var fr={real:1,float:1,double:2};
       return fr[cur.base]>=fr[prev.base]?{kind:"widening",why:"float widening"}:{kind:"breaking",why:"float narrowing"};
     }
     var strLen=function(t){if(/^(text|string|clob)$/.test(t.base))return Infinity;if(/^(varchar|char|nvarchar|nchar)$/.test(t.base))return t.params?t.params[0]:Infinity;return null;};
     var pl=strLen(prev),cl=strLen(cur);
     if(pl!==null&&cl!==null){
       if(/^(varchar|nvarchar)$/.test(prev.base)&&/^(char|nchar)$/.test(cur.base))return {kind:"breaking",why:"varchar → char changes padding/comparison semantics"};
       return cl>=pl?{kind:"widening",why:"string length widening"}:{kind:"breaking",why:"string length narrowing "+(pl===Infinity?"unbounded":pl)+" → "+cl+" — values can truncate"};
     }
     var binLen=function(t){if(/^(blob|bytes|bytea)$/.test(t.base))return Infinity;if(/^(binary|varbinary)$/.test(t.base))return t.params?t.params[0]:Infinity;return null;};
     var pb=binLen(prev),cb=binLen(cur);
     if(pb!==null&&cb!==null)return cb>=pb?{kind:"widening",why:"binary length widening"}:{kind:"breaking",why:"binary length narrowing"};
     if(/^(array|struct|map)$/.test(prev.base)&&prev.base===cur.base){
       var innerOf=function(t){return t.physical.slice(t.physical.indexOf("<")+1,t.physical.lastIndexOf(">"));};
       var infoOf=function(txt){return typeInfo(parseType("element",txt.trim()));};
       if(prev.base==="array"){
         var av=typeVerdict(infoOf(innerOf(prev)),infoOf(innerOf(cur)));
         return av.kind==="breaking"?{kind:"breaking",why:"array element "+av.why}:{kind:av.kind,why:"array element "+av.why};
       }
       if(prev.base==="map"){
         var pkv=splitTop(innerOf(prev),"map type"),ckv=splitTop(innerOf(cur),"map type");
         if(pkv[0].trim().toLowerCase()!==ckv[0].trim().toLowerCase())return {kind:"breaking",why:"map key type change "+pkv[0].trim()+" → "+ckv[0].trim()};
         var mv=typeVerdict(infoOf(pkv[1]),infoOf(ckv[1]));
         return mv.kind==="breaking"?{kind:"breaking",why:"map value "+mv.why}:{kind:mv.kind,why:"map value "+mv.why};
       }
       var fieldsOf=function(t){var o={};splitTop(innerOf(t),"struct type").forEach(function(f){var fm=f.trim().match(/^(\S+)\s+([\s\S]+)$/);if(fm)o[fm[1].toLowerCase()]={name:fm[1],type:fm[2].trim()};});return o;};
       var pf=fieldsOf(prev),cf=fieldsOf(cur),notes=[];
       for(var fk in pf){
         if(!cf[fk])return {kind:"breaking",why:"struct field '"+pf[fk].name+"' removed"};
         var fv=typeVerdict(infoOf(pf[fk].type),infoOf(cf[fk].type));
         if(fv.kind==="breaking")return {kind:"breaking",why:"struct field '"+pf[fk].name+"' "+fv.why};
         if(fv.kind==="widening")notes.push("field '"+pf[fk].name+"' "+fv.why);
       }
       for(var ck in cf)if(!pf[ck])notes.push("field '"+cf[ck].name+"' added");
       return notes.length?{kind:"widening",why:"struct change: "+notes.join("; ")}:{kind:"same",why:"unchanged"};
     }
     if(prev.base===cur.base){
       var pp=prev.params?prev.params[0]:0,cp=cur.params?cur.params[0]:0;
       if(/^(timestamp|timestamptz|time|timetz|bit)$/.test(prev.base))
         return cp>=pp?{kind:"widening",why:"precision/length widening"}:{kind:"breaking",why:"precision/length narrowing"};
       return {kind:"widening",why:"equivalent type (synonym)"};
     }
     if(prev.base==="bit"&&cur.base==="boolean"&&(prev.params?prev.params[0]:1)===1)return {kind:"widening",why:"bit(1) → boolean"};
     return {kind:"breaking",why:"type family change "+prev.base+" → "+cur.base};
   }
   function compareSchemas(prevParsed,curParsed,version){
     var prev=prevParsed.cols,cur=curParsed.cols;
     var prevBy={},curBy={};
     prev.forEach(function(c,i){prevBy[c.name.toLowerCase()]={col:c,idx:i};});
     cur.forEach(function(c,i){curBy[c.name.toLowerCase()]={col:c,idx:i};});
     var breaking=[],compatible=[],warnings=[];
     var removed=prev.filter(function(c){return !curBy[c.name.toLowerCase()];});
     var added=cur.filter(function(c){return !prevBy[c.name.toLowerCase()];});
     /* possible renames: same position + same type, or a unique same-type pair */
     var pairedRemoved={},pairedAdded={};
     removed.forEach(function(r){
       var ri=prevBy[r.name.toLowerCase()].idx;
       var cand=added.filter(function(a){return !pairedAdded[a.name.toLowerCase()]&&typeVerdict(typeInfo(r),typeInfo(a)).kind!=="breaking";});
       var samePos=cand.filter(function(a){return curBy[a.name.toLowerCase()].idx===ri;});
       var pick=samePos.length===1?samePos[0]:(removed.length===1&&cand.length===1?cand[0]:null);
       if(pick){
         pairedRemoved[r.name.toLowerCase()]=1;pairedAdded[pick.name.toLowerCase()]=1;
         breaking.push("possible rename '"+r.name+"' → '"+pick.name+"' ("+r.type+" → "+pick.type+", same position/type) — consumers reading '"+r.name+"' break; if it is not a rename it is a removal plus an addition, which is still breaking");
       }
     });
     removed.filter(function(r){return !pairedRemoved[r.name.toLowerCase()];}).forEach(function(r){
       breaking.push("column '"+r.name+"' ("+r.type+") removed — consumers selecting it break");
     });
     added.filter(function(a){return !pairedAdded[a.name.toLowerCase()];}).forEach(function(a){
       if(a.required&&a.def===null)breaking.push("column '"+a.name+"' ("+a.type+") added as required with no default — producers that do not emit it now fail the contract");
       else compatible.push("column '"+a.name+"' ("+a.type+(a.required?", required with default":", nullable")+") added — existing consumers are unaffected");
     });
     var commonPrevOrder=[],commonCurOrder=[];
     prev.forEach(function(c){if(curBy[c.name.toLowerCase()])commonPrevOrder.push(c.name.toLowerCase());});
     cur.forEach(function(c){if(prevBy[c.name.toLowerCase()])commonCurOrder.push(c.name.toLowerCase());});
     if(commonPrevOrder.join(",")!==commonCurOrder.join(","))
       warnings.push("column order changed ("+commonPrevOrder.join(", ")+" → "+commonCurOrder.join(", ")+") — safe for name-based consumers, breaking for positional SELECT * consumers");
     prev.forEach(function(p){
       var hit=curBy[p.name.toLowerCase()];if(!hit)return;
       var c=hit.col;
       var tv=typeVerdict(typeInfo(p),typeInfo(c));
       if(tv.kind==="breaking")breaking.push("column '"+p.name+"' type "+p.type+" → "+c.type+": "+tv.why);
       else if(tv.kind==="widening")compatible.push("column '"+p.name+"' type "+p.type+" → "+c.type+": "+tv.why);
       if(!p.required&&c.required)breaking.push("column '"+p.name+"' became required (was nullable) — existing rows/producers with NULLs now fail");
       else if(p.required&&!c.required)compatible.push("column '"+p.name+"' relaxed from required to nullable");
       if(p.classification!==c.classification)warnings.push("column '"+p.name+"' classification "+(p.classification||"none")+" → "+(c.classification||"none")+" — handling/masking obligations change even though the schema shape does not");
       if(p.def!==c.def)compatible.push("column '"+p.name+"' default "+(p.def===null?"(none)":p.def)+" → "+(c.def===null?"(none)":c.def));
     });
     var pkPrev=prev.filter(function(c){return c.pk;}).map(function(c){return c.name.toLowerCase();}).sort().join(",");
     var pkCur=cur.filter(function(c){return c.pk;}).map(function(c){return c.name.toLowerCase();}).sort().join(",");
     if(pkPrev!==pkCur)breaking.push("primary key changed ("+(pkPrev||"none")+" → "+(pkCur||"none")+") — the grain of the table changed");
     var uPrev={},uCur={};
     prev.forEach(function(c){if(c.explicitUnique)uPrev[c.name.toLowerCase()]=1;});
     cur.forEach(function(c){if(c.explicitUnique)uCur[c.name.toLowerCase()]=1;});
     Object.keys(uCur).forEach(function(k){if(!uPrev[k]&&prevBy[k])breaking.push("unique constraint added on '"+k+"' — producers emitting duplicates now fail");});
     Object.keys(uPrev).forEach(function(k){if(!uCur[k]&&curBy[k])compatible.push("unique constraint dropped on '"+k+"' — consumers must stop assuming uniqueness");});
     var verdict=breaking.length?"BREAKING":(compatible.length||warnings.length?"COMPATIBLE (with notes)":"NO CHANGE");
     var suggested=null;
     var vm=String(version).match(/^(\d+)\.(\d+)\.(\d+)/);
     if(vm){
       if(breaking.length)suggested=(+vm[1]+1)+".0.0";
       else if(compatible.length)suggested=vm[1]+"."+(+vm[2]+1)+".0";
       else suggested=version+" (no bump needed)";
     }
     var lines=["Compatibility report vs previous schema: "+verdict+" — "+breaking.length+" breaking, "+compatible.length+" compatible, "+warnings.length+" warning(s)."];
     breaking.forEach(function(s){lines.push("  BREAKING: "+s);});
     compatible.forEach(function(s){lines.push("  compatible: "+s);});
     warnings.forEach(function(s){lines.push("  warning: "+s);});
     if(suggested)lines.push("  Suggested next version: "+suggested+(breaking.length?" (major bump)":compatible.length?" (minor bump)":"")+" — current version field is "+version+"; update it before publishing if this report describes a real change.");
     return lines;
   }
   function parseTeam(owner,text){
     var members=[{username:owner,role:"owner"}],seen={};
     seen[owner.toLowerCase()]="owner";
     if(text){
       text.split(",").map(function(s){return s.trim();}).filter(Boolean).forEach(function(entry){
         var m=entry.match(/^(.+?)(?::\s*([A-Za-z][\w-]*))?$/);
         if(!m)throw new Error("Team entry '"+entry+"' is not 'name' or 'name:role' (e.g. jane-doe:dataSteward).");
         var name=m[1].trim(),role=m[2]||"dataSteward";
         if(!name||/[\n;]/.test(name))throw new Error("Team entry '"+entry+"' has no usable name.");
         var prevRole=seen[name.toLowerCase()];
         if(prevRole){
           if(prevRole!==role)throw new Error("Team member '"+name+"' appears with two roles ('"+prevRole+"', '"+role+"') — pick one.");
           return;
         }
         seen[name.toLowerCase()]=role;
         members.push({username:name,role:role});
       });
     }
     return members;
   }
   function parseReaders(text){
     if(!text)return [];
     var out=[],seen={};
     text.split(",").map(function(s){return s.trim();}).filter(Boolean).forEach(function(r){
       if(!/^[A-Za-z_][\w-]*$/.test(r))throw new Error("Reader role '"+r+"' is not a plain role identifier (letters, digits, _ and -).");
       if(!seen[r.toLowerCase()]){seen[r.toLowerCase()]=1;out.push(r);}
     });
     return out;
   }
   function numOpt(raw,label,min,max,integer){
     if(!/^\d+(\.\d+)?$/.test(raw))throw new Error(label+"='"+raw+"' must be a plain number"+(integer?" (whole days)":"")+", e.g. "+(integer?"365":"24")+" — no units, no sign.");
     var n=Number(raw);
     if(integer&&Math.floor(n)!==n)throw new Error(label+"='"+raw+"' must be a whole number.");
     if(!(n>min)||n>max)throw new Error(label+"='"+raw+"' is out of range ("+min+" < value ≤ "+max+").");
     return n;
   }
   var raw=String(inp==null?"":inp).trim();
   if(!raw)throw new Error("Use: table: col1 type [pk|unique|not null|pii|default x], … — or paste a CREATE TABLE. Options after | : owner=team, version=1.0.0, status=draft, domain=finance, freshness_hours=24, retention_days=365, team=jane:dataSteward, readers=analyst, support=#data-help, server_type=snowflake, database=ANALYTICS, schema=PUBLIC, prev=<previous col list>");
   var split=splitOptions(raw),opts=split.opts;
   var KNOWN={owner:1,team:1,readers:1,support:1,version:1,status:1,domain:1,freshness_hours:1,freshness:1,retention_days:1,retention:1,server_type:1,database:1,schema:1,prev:1,previous_schema:1};
   Object.keys(opts).forEach(function(k){if(!KNOWN[k])throw new Error("Unknown option '"+k+"'. Supported: "+Object.keys(KNOWN).join(", ")+".");});
   function pick(names,extraId,def){
     var found=null;
     names.forEach(function(n){if(opts[n]!==undefined){if(found!==null&&found!==opts[n])throw new Error("Options '"+names.join("' and '")+"' disagree ('"+found+"' vs '"+opts[n]+"') — keep one.");found=opts[n];}});
     if(found!==null)return {value:found,explicit:true};
     var ex=extraId?val(extraId):"";
     if(ex)return {value:ex,explicit:true};
     return {value:def,explicit:false};
   }
   function textOpt(p,label){
     var v=String(p.value==null?"":p.value).trim();
     if(/[\n\r\t]/.test(v)||v.length>200)throw new Error(label+" must be a single line of at most 200 characters.");
     return v;
   }
   var parsed=parseSchemaBody(split.body);
   var table=parsed.table,cols=parsed.cols,warnings=parsed.warnings.slice();
   var ownerP=pick(["owner"],"odcsOwner","data-platform");
   var owner=textOpt(ownerP,"owner")||"data-platform";
   if(!ownerP.explicit)warnings.push("Owner defaulted to 'data-platform' — set Owner / team (or | owner=<team>) to the team that actually owns this contract.");
   var version=textOpt(pick(["version"],"odcsVersion","1.0.0"),"version");
   if(!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version))throw new Error("version='"+version+"' must be semver, e.g. 1.0.0.");
   var status=textOpt(pick(["status"],"odcsStatus","draft"),"status").toLowerCase();
   if(!/^(proposed|draft|active|deprecated|retired)$/.test(status))throw new Error("status='"+status+"' must be one of: proposed, draft, active, deprecated, retired.");
   var domain=textOpt(pick(["domain"],"odcsDomain",""),"domain");
   var freshP=pick(["freshness_hours","freshness"],"odcsFresh","24");
   var fresh=numOpt(String(freshP.value),"freshness_hours",0,8760,false);
   var retentionP=pick(["retention_days","retention"],"odcsRetention","");
   var retention=retentionP.value?numOpt(String(retentionP.value),"retention_days",0,36500,true):null;
   var team=parseTeam(owner,textOpt(pick(["team"],"odcsTeam",""),"team"));
   var readers=parseReaders(textOpt(pick(["readers"],"odcsReaders",""),"readers"));
   var support=textOpt(pick(["support"],"odcsSupport",""),"support");
   var serverType=textOpt(pick(["server_type"],"odcsServerType",""),"server_type").toLowerCase();
   var database=textOpt(pick(["database"],"odcsDatabase",""),"database");
   var serverSchema=textOpt(pick(["schema"],"odcsSchema",""),"schema");
   if(serverType&&!/^(snowflake|bigquery|databricks|postgres|mysql|duckdb|redshift|spark|kafka|s3|gcs|azure|sqlserver|oracle|trino)$/.test(serverType))
     throw new Error("server_type='"+serverType+"' is not a recognised ODCS server type (snowflake, bigquery, databricks, postgres, mysql, duckdb, redshift, spark, kafka, s3, gcs, azure, sqlserver, oracle, trino).");
   if(!serverType&&(database||serverSchema))throw new Error("database/schema were given without server_type — set server_type (e.g. snowflake) so the server entry is unambiguous, or drop database/schema.");
   var prevText=val("odcsPrevSchema");
   var prevOpt=opts.prev!==undefined?opts.prev:(opts.previous_schema!==undefined?opts.previous_schema:"");
   if(opts.prev!==undefined&&opts.previous_schema!==undefined&&opts.prev!==opts.previous_schema)throw new Error("Options 'prev' and 'previous_schema' disagree — keep one.");
   if(prevText&&prevOpt&&prevText.replace(/\s+/g," ")!==prevOpt.replace(/\s+/g," "))throw new Error("Previous schema was given both in the Previous schema field and as | prev=… and they differ — keep one so the compatibility verdict is unambiguous.");
   var prevParsed=parsePrevious(prevText||prevOpt);
   var shortName=table.split(".").pop();
   function sqlIdent(n){return /^[A-Za-z_][\w$]*$/.test(n)?n:'"'+n.replace(/"/g,'""')+'"';}
   var sqlTable=table.split(".").map(sqlIdent).join(".");
   var pkCols=cols.filter(function(c){return c.pk;});
   if(!pkCols.length)warnings.push("No primary key declared — primaryKey is false everywhere and no duplicate check was generated. Add 'pk' to the grain column(s) if the table has one; the first column was NOT assumed to be the key.");
   var L=[];
   warnings.forEach(function(w){L.push("# WARNING: "+w);});
   L.push("# required / unique / primaryKey reflect only what you declared (pk, unique, not null).");
   L.push("apiVersion: v3.1.0");
   L.push("kind: DataContract");
   L.push("id: "+yamlStr(table));
   L.push("name: "+yamlStr(shortName.replace(/_/g," ")));
   L.push("version: "+yamlStr(version));
   L.push("status: "+status);
   if(domain)L.push("domain: "+yamlStr(domain));
   L.push("description:");
   L.push("  purpose: "+yamlStr("TODO — the decision or product "+table+" exists to serve"));
   L.push("  usage: "+yamlStr("TODO — who consumes "+table+", and for what"));
   L.push("  limitations: "+yamlStr("TODO — what "+table+" must NOT be used for"));
   L.push("schema:");
   L.push("  - name: "+yamlStr(shortName));
   L.push("    physicalType: table");
   L.push("    physicalName: "+yamlStr(table));
   L.push("    description: "+yamlStr("TODO — one sentence on the grain of "+table));
   L.push("    properties:");
   cols.forEach(function(c){
     L.push("      - name: "+yamlStr(c.name));
     L.push("        logicalType: "+c.logical);
     L.push("        physicalType: "+yamlStr(c.type));
     L.push("        required: "+c.required);
     L.push("        unique: "+c.unique);
     L.push("        primaryKey: "+c.pk);
     if(c.pk&&pkCols.length>1)L.push("        primaryKeyPosition: "+c.pkPos);
     if(c.partition){L.push("        partitioned: true");L.push("        partitionKeyPosition: "+c.partitionPos);}
     if(c.classification)L.push("        classification: "+yamlStr(c.classification));
     if(c.description)L.push("        description: "+yamlStr(c.description));
     var lo=[];
     if(/^(varchar|char|nvarchar|nchar)$/.test(c.base)&&c.params)lo.push("maxLength: "+c.params);
     if(c.base==="uuid")lo.push("format: uuid");
     if(lo.length){L.push("        logicalTypeOptions:");lo.forEach(function(x){L.push("          "+x);});}
     var custom=[];
     if(c.def!==null)custom.push(["default",c.def.replace(/^'|'$/g,"").replace(/''/g,"'")]);
     if(c.ref)custom.push(["references",c.ref]);
     if(c.collate)custom.push(["collate",c.collate]);
     if(c.identity)custom.push(["generated","identity"]);
     if(custom.length){
       L.push("        customProperties:");
       custom.forEach(function(kv){L.push("          - property: "+kv[0]);L.push("            value: "+yamlStr(kv[1]));});
     }
   });
   L.push("    quality:");
   function qSql(desc,query,must){
     L.push("      - type: sql");
     L.push("        description: "+yamlStr(desc));
     L.push("        query: "+yamlStr(query));
     L.push("        "+must);
   }
   function qText(desc){
     L.push("      - type: text");
     L.push("        description: "+yamlStr(desc));
   }
   qSql("Table must not be empty","SELECT COUNT(*) FROM "+sqlTable,"mustBeGreaterThan: 0");
   if(pkCols.length){
     var pkList=pkCols.map(function(c){return sqlIdent(c.name);}).join(", ");
     qSql("No duplicate primary key ("+pkCols.map(function(c){return c.name;}).join(", ")+")",
       "SELECT COUNT(*) FROM (SELECT "+pkList+" FROM "+sqlTable+" GROUP BY "+pkList+" HAVING COUNT(*) > 1) dup","mustBe: 0");
   }
   parsed.compositeUnique.forEach(function(list){
     var l=list.map(sqlIdent).join(", ");
     qSql("No duplicates on unique ("+list.join(", ")+")",
       "SELECT COUNT(*) FROM (SELECT "+l+" FROM "+sqlTable+" GROUP BY "+l+" HAVING COUNT(*) > 1) dup","mustBe: 0");
   });
   cols.filter(function(c){return c.unique&&!c.pk;}).forEach(function(c){
     qSql("No duplicates on unique column "+c.name,
       "SELECT COUNT(*) FROM (SELECT "+sqlIdent(c.name)+" FROM "+sqlTable+" GROUP BY "+sqlIdent(c.name)+" HAVING COUNT(*) > 1) dup","mustBe: 0");
   });
   cols.filter(function(c){return c.required;}).forEach(function(c){
     qSql(c.name+" is not null","SELECT COUNT(*) FROM "+sqlTable+" WHERE "+sqlIdent(c.name)+" IS NULL","mustBe: 0");
   });
   cols.forEach(function(c){c.checks.forEach(function(chk){
     qSql("CHECK ("+chk+") holds for "+c.name,"SELECT COUNT(*) FROM "+sqlTable+" WHERE NOT ("+chk+")","mustBe: 0");
   });});
   parsed.tableChecks.forEach(function(chk){
     qSql("CHECK ("+chk+") holds","SELECT COUNT(*) FROM "+sqlTable+" WHERE NOT ("+chk+")","mustBe: 0");
   });
   parsed.foreignKeys.forEach(function(fk){
     qText("Foreign key ("+fk.cols.join(", ")+") references "+fk.ref+" — every value must resolve in the referenced table");
   });
   cols.filter(function(c){return c.ref;}).forEach(function(c){
     qText(c.name+" references "+c.ref+" — every value must resolve in the referenced table");
   });
   cols.filter(function(c){return c.classification==="pii";}).forEach(function(c){
     qText(c.name+" is PII — mask/hash before sharing outside the owning team");
   });
   qText("Freshness: newest data in "+table+" must be at most "+fresh+"h old (see slaProperties)");
   if(serverType){
     L.push("servers:");
     L.push("  - server: "+yamlStr([database,serverSchema,shortName].filter(Boolean).join(".")));
     L.push("    type: "+serverType);
     if(database)L.push("    database: "+yamlStr(database));
     if(serverSchema)L.push("    schema: "+yamlStr(serverSchema));
     L.push("    description: "+yamlStr("TODO — account/host and environment for this server; never put credentials in a contract"));
   }
   L.push("slaProperties:");
   L.push("  - property: freshness");
   L.push("    value: "+fresh);
   L.push("    unit: h");
   if(retention!==null){
     L.push("  - property: retention");
     L.push("    value: "+retention);
     L.push("    unit: d");
   }else L.push("# retention: not declared — set Retention (days) or | retention_days=<days> from your retention policy; no default was invented.");
   L.push("team:");
   team.forEach(function(m){
     L.push("  - username: "+yamlStr(m.username));
     L.push("    role: "+yamlStr(m.role));
   });
   if(readers.length){
     L.push("roles:");
     readers.forEach(function(r){L.push("  - role: "+yamlStr(r));L.push("    access: read");});
   }else L.push("# roles: none declared — set Reader roles (or | readers=analyst,finance_reader) for who may read "+table+".");
   if(support){
     L.push("support:");
     L.push("  - channel: "+yamlStr(support));
   }else L.push("# support: none declared — set Support channel (or | support=#data-help) so consumers know where to ask.");
   L.push("");
   L.push("# ODCS v3.1 (Open Data Contract Standard, Bitol / LF AI & Data).");
   L.push("# A contract is a promise with a version number: bump the version and give");
   L.push("# consumers notice before any breaking change (dropped/renamed column,");
   L.push("# narrowing type change, newly required column, tightened SLA).");
   if(prevParsed){
     L.push("");
     compareSchemas(prevParsed,parsed,version).forEach(function(line){L.push("# "+line);});
   }else{
     L.push("# Compatibility: paste the previous schema into Previous schema (or | prev=col type, …)");
     L.push("# to get a breaking/compatible verdict appended here as comments.");
   }
   return (__flex?__flex.note+"\n":"")+L.join("\n");
 }});
