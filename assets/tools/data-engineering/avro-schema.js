/* Stackpile tool: avro-schema (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("avro-schema",{id:"avro-schema",cat:"Data Engineering",name:"Avro Schema Generator",desc:"Infer an Apache Avro record schema from a JSON sample — Kafka payloads and schema-registry work.",
 sample:'{"order_id":1024,"customer":"Asha","total":249.5,"paid":true,"tags":["etl"]}',
 extras:'<div class="row"><div><label class="f" for="avName">Record name</label><input type="text" id="avName" value="GeneratedRecord"></div><div><label class="f" for="avNamespace">Namespace (- = none)</label><input type="text" id="avNamespace" value="com.example"></div><div><label class="f" for="avMoney">Money fields (total / amount / price / cost / balance)</label><select id="avMoney"><option value="decimal">decimal logical type on bytes (exact)</option><option value="double">double (lossy, analytics-only)</option></select></div><div><label class="f" for="avEnum">Enum inference (few distinct values, 3+ records)</label><select id="avEnum"><option value="on">on</option><option value="off">off — plain string</option></select></div><div><label class="f" for="avNullable">Nullable by default (every field ["null", T], default null)</label><select id="avNullable"><option value="off">off — only absent / null fields</option><option value="on">on — evolution-friendly, weaker contract</option></select></div></div><p class="hint">Paste one JSON object or an array of records (more records = better inference: enums, maps, optionality). Money-like numbers become decimal, small integers become int (not long), ISO timestamps/dates/times/UUIDs get logical types, and key-varying objects become maps. The generated schema is validated internally before it is shown.</p>',
 run:function(inp){
   function opt(id){var el=(typeof $==="function")?$(id):null;return el?String(el.value==null?"":el.value).trim():"";}
   var NAME=/^[A-Za-z_][A-Za-z0-9_]*$/;
   var recName=opt("avName")||"GeneratedRecord";
   if(!NAME.test(recName))throw new Error("Record name '"+recName+"' is not a valid Avro name (must match [A-Za-z_][A-Za-z0-9_]*). Fix it in the Record name box.");
   var nsRaw=opt("avNamespace");
   /* The extras box ships prefilled; an untouched empty value in a bare harness means the default. */
   var namespace=nsRaw===""?"com.example":nsRaw;
   if(namespace!=="-"&&!/^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)*$/.test(namespace))
     throw new Error("Namespace '"+namespace+"' is not valid (dot-separated Avro names, e.g. com.example.orders — or '-' for no namespace).");
   if(namespace==="-")namespace="";
   var moneyMode=opt("avMoney")||"decimal";
   if(moneyMode!=="decimal"&&moneyMode!=="double")throw new Error("Money handling must be 'decimal' or 'double', got '"+moneyMode+"'.");
   var enumMode=opt("avEnum")||"on";
   if(enumMode!=="on"&&enumMode!=="off")throw new Error("Enum inference must be 'on' or 'off', got '"+enumMode+"'.");
   var nullableAll=(opt("avNullable")||"off")==="on";

   var data;
   try{data=JSON.parse(inp);}catch(e){
     var ls=String(inp||"").trim().split(/\r?\n/).map(function(x){return x.trim();}).filter(Boolean);
     if(ls.length>1){data=ls.map(function(l,i){try{return JSON.parse(l);}catch(e2){
       throw new Error("Line "+(i+1)+" is not valid JSON ("+e2.message+") — paste a JSON object, an array of objects, or NDJSON (one object per line), e.g. {\"order_id\":1}\n{\"order_id\":2}.");}});}
     else throw new Error("Input is not valid JSON ("+e.message+"). Paste a JSON object, an array of objects, or NDJSON (one object per line).");}
   var records;
   if(Array.isArray(data)){
     if(!data.length)throw new Error("Empty array: nothing to infer from. Paste at least one record.");
     if(data.length>10000)throw new Error(data.length+" records is more than inference needs — paste a representative sample (up to 10,000).");
     data.forEach(function(r,i){
       if(!r||typeof r!=="object"||Array.isArray(r))throw new Error("Record "+(i+1)+" is "+(r===null?"null":Array.isArray(r)?"an array":typeof r)+", not an object — the top level must be records with named fields.");
     });
     records=data;
   }else if(data&&typeof data==="object"){
     records=[data];
   }else{
     throw new Error("Paste a JSON object (or an array of objects) to infer the schema from; got "+(data===null?"null":typeof data)+".");
   }
   if(records.every(function(r){return !Object.keys(r).length;}))
     throw new Error("Every record is an empty object {} — no fields to infer. Paste records with actual fields.");

   var caveats=[],badNames=[],usedNames=Object.create(null),namedCache=Object.create(null);
   function note(s){if(caveats.indexOf(s)<0)caveats.push(s);}
   function kind(v){if(v===null)return "null";if(Array.isArray(v))return "array";return typeof v;}
   function pascal(s){
     var parts=String(s||"Nested").split(/[^A-Za-z0-9]+/).filter(Boolean);
     var out=parts.map(function(p){return p.charAt(0).toUpperCase()+p.slice(1);}).join("");
     if(!out)out="Nested";
     if(!/^[A-Za-z_]/.test(out))out="N"+out;
     return out;
   }
   function singular(s){
     s=String(s||"item");
     if(/ies$/.test(s))return s.slice(0,-3)+"y";
     if(/(ses|xes|zes|ches|shes)$/.test(s))return s.slice(0,-2);
     if(/s$/.test(s)&&!/(ss|us|is)$/.test(s))return s.slice(0,-1);
     return s;
   }
   function claimName(base){
     if(!usedNames[base]){usedNames[base]=1;return base;}
     var i=2;while(usedNames[base+i])i++;
     usedNames[base+i]=1;return base+i;
   }
   function tokens(hint){
     return String(hint||"").replace(/([a-z0-9])([A-Z])/g,"$1_$2").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)
       .map(function(t){return t.length>3&&/s$/.test(t)&&!/(ss|us|is)$/.test(t)?t.slice(0,-1):t;});
   }
   var MONEY={total:1,amount:1,price:1,cost:1,balance:1,subtotal:1};
   function isMoney(hint){return tokens(hint).some(function(t){return Object.prototype.hasOwnProperty.call(MONEY,t);});}
   var ENUM_HINT={status:1,state:1,type:1,kind:1,category:1,level:1,priority:1,currency:1,channel:1,mode:1,phase:1,stage:1,severity:1};
   function isEnumHint(hint){return tokens(hint).some(function(t){return Object.prototype.hasOwnProperty.call(ENUM_HINT,t);});}
   function isBytesHint(hint){
     var h=String(hint||"").toLowerCase();
     return /(^|_)(payload|blob|bytes|binary|base64|b64|content_b64|data_b64)($|_)/.test(h)||/_b64$/.test(h)||/base64$/.test(h);
   }

   /* ---- numbers ---- */
   function decimalSchema(vals,hint){
     var maxFrac=0,maxInt=1;
     vals.forEach(function(v){
       var s=String(Math.abs(v));
       var mant=s,exp=0;
       if(/[eE]/.test(s)){var p=s.split(/[eE]/);mant=p[0];exp=parseInt(p[1],10);}
       var ip=mant.split(".")[0],fp=mant.split(".")[1]||"";
       var intDigits=ip==="0"?0:ip.length,fracDigits=fp.length;
       if(exp>0){intDigits+=exp;fracDigits=Math.max(0,fracDigits-exp);}
       else if(exp<0){fracDigits+=-exp;intDigits=Math.max(0,intDigits+exp);}
       if(fracDigits>maxFrac)maxFrac=fracDigits;
       if(intDigits>maxInt)maxInt=intDigits;
     });
     var scale=Math.max(2,maxFrac);
     var precision=Math.min(38,Math.max(10,maxInt+scale));
     if(scale>precision)precision=scale;
     if(maxInt+scale>precision)note("Field '"+hint+"' sample needs decimal precision "+(maxInt+scale)+" (integer digits "+maxInt+" + scale "+scale+") but precision is capped at "+precision+" — the largest sampled values will overflow this decimal; widen precision in the registry schema or send money as a decimal string.");
     note("Field '"+hint+"' looks like money, so it is decimal(precision "+precision+", scale "+scale+") on bytes — sized from the sample (minimum DECIMAL(10,2)); widen precision before production if amounts can grow, and note JSON writers must emit decimal as bytes, not a JSON number.");
     return {type:"bytes",logicalType:"decimal",precision:precision,scale:scale};
   }
   function numberSchema(vals,hint){
     var fractional=vals.some(function(v){return v%1!==0;});
     if(vals.some(function(v){return Math.abs(v)>9007199254740991;}))
       note("Field '"+hint+"' has values beyond 2^53 — JSON.parse already rounded them, so the inferred type is fine but the sample values are not exact; send such ids as strings.");
     if(isMoney(hint)){
       if(moneyMode==="decimal")return decimalSchema(vals,hint);
       if(fractional){note("Field '"+hint+"' looks like money but Money handling is 'double' — binary floating point cannot represent most decimal amounts exactly; use decimal for anything that must reconcile.");return "double";}
     }
     if(fractional)return "double";
     var fitsInt=vals.every(function(v){return v>=-2147483648&&v<=2147483647;});
     return fitsInt?"int":"long";
   }

   /* ---- strings ---- */
   function validDate(y,m,d){
     if(m<1||m>12||d<1||d>31)return false;
     var dt=new Date(Date.UTC(y,m-1,d));
     return dt.getUTCFullYear()===y&&dt.getUTCMonth()===m-1&&dt.getUTCDate()===d;
   }
   function stringSchema(vals,hint){
     var all=function(re){return vals.every(function(v){return re.test(v);});};
     /* ISO datetime with timezone */
     if(all(/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:?\d{2})$/)){
       var okTz=vals.every(function(v){var p=v.split(/[-T :]/);return validDate(+p[0],+p[1],+p[2])&&+p[3]<24&&+p[4]<60&&(!p[5]||parseInt(p[5],10)<60)&&(!/[+-]\d{2}:?\d{2}$/.test(v)||(+v.slice(-5,-3)<=14&&+v.slice(-2)<=59)||(+v.slice(-4,-2)<=14&&+v.slice(-2)<=59));});
       if(okTz){
         var micros=vals.some(function(v){var m=v.match(/\.(\d+)/);return m&&m[1].length>3;});
         return {type:"long",logicalType:micros?"timestamp-micros":"timestamp-millis"};
       }
       note("Field '"+hint+"' looks like an ISO timestamp but has an impossible calendar value — kept as string; fix the producer before using a timestamp logical type.");
       return "string";
     }
     /* ISO datetime without timezone -> local timestamp */
     if(all(/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2})?(\.\d+)?$/)){
       var okLocal=vals.every(function(v){var p=v.split(/[-T :]/);return validDate(+p[0],+p[1],+p[2])&&+p[3]<24&&+p[4]<60&&(!p[5]||parseInt(p[5],10)<60)&&(!/[+-]\d{2}:?\d{2}$/.test(v)||(+v.slice(-5,-3)<=14&&+v.slice(-2)<=59)||(+v.slice(-4,-2)<=14&&+v.slice(-2)<=59));});
       if(okLocal){
         var micros2=vals.some(function(v){var m=v.match(/\.(\d+)/);return m&&m[1].length>3;});
         note("Field '"+hint+"' is a timestamp with no timezone, so it is local-timestamp-"+(micros2?"micros":"millis")+" — consumers in other zones will read different instants; prefer UTC timestamp-millis from the producer.");
         return {type:"long",logicalType:micros2?"local-timestamp-micros":"local-timestamp-millis"};
       }
       return "string";
     }
     if(all(/^\d{4}-\d{2}-\d{2}$/)){
       if(vals.every(function(v){var p=v.split("-");return validDate(+p[0],+p[1],+p[2]);}))
         return {type:"int",logicalType:"date"};
       note("Field '"+hint+"' looks like a date but has an impossible calendar value — kept as string.");
       return "string";
     }
     if(all(/^\d{2}:\d{2}(:\d{2})?(\.\d+)?$/)){
       var okTime=vals.every(function(v){var p=v.split(":");return +p[0]<24&&+p[1]<60&&(!p[2]||parseInt(p[2],10)<60);});
       if(okTime){
         var micros3=vals.some(function(v){var m=v.match(/\.(\d+)/);return m&&m[1].length>3;});
         return micros3?{type:"long",logicalType:"time-micros"}:{type:"int",logicalType:"time-millis"};
       }
       return "string";
     }
     if(all(/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/))
       return {type:"string",logicalType:"uuid"};
     /* enum inference */
     if(enumMode==="on"&&vals.length>=3){
       var counts=Object.create(null),order=[];
       vals.forEach(function(v){if(counts[v]==null){counts[v]=0;order.push(v);}counts[v]++;});
       var distinct=order.length;
       var symbolsOk=order.every(function(v){return NAME.test(v);});
       var upper=order.every(function(v){return /^[A-Z][A-Z0-9_]*$/.test(v);});
       if(symbolsOk&&distinct>=2&&distinct<=12&&(upper||isEnumHint(hint))&&(distinct<vals.length||isEnumHint(hint))){
         var def=order[0];
         order.forEach(function(v){if(counts[v]>counts[def])def=v;});
         var base=pascal(hint)+"Enum";
         var sig=base+"|"+order.join(",");
         if(namedCache[sig])return namedCache[sig];
         var nm=claimName(base);
         var en={type:"enum",name:nm,symbols:order.slice(),default:def,
           doc:"Inferred enum: "+distinct+" distinct value(s) across "+vals.length+" observation(s). Unseen values will fail writers — add symbols (and keep the default) as the domain grows."};
         namedCache[sig]=nm;
         note("Field '"+hint+"' inferred as enum "+nm+" ("+order.join(", ")+", default "+def+") from "+vals.length+" observations — if the domain is actually open-ended, switch Enum inference off.");
         return en;
       }
     }
     /* bytes only on strong evidence: binary-ish name + canonical base64 */
     if(isBytesHint(hint)&&vals.length&&vals.every(function(v){
       return v.length>=20&&v.length%4===0&&/^[A-Za-z0-9+/]+={0,2}$/.test(v)&&/[+/=]/.test(v);
     })){
       note("Field '"+hint+"' inferred as bytes: binary-ish name plus canonical base64 in every record. Avro JSON encoding of bytes is a string of \\u00XX code points, not base64 — check your serializer's convention.");
       return "bytes";
     }
     return "string";
   }

   /* ---- objects: map vs record ---- */
   function objectSchema(objs,hint,depth){
     var keys=[],freq=Object.create(null);
     objs.forEach(function(o){
       Object.keys(o).forEach(function(k){
         if(keys.indexOf(k)<0)keys.push(k);
         freq[k]=(freq[k]||0)+1;
       });
     });
     if(!keys.length){
       note("Field '"+hint+"' is an empty object in every record; assumed map<string,string> — verify by hand, there is nothing to infer from.");
       return {type:"map",values:"string"};
     }
     var allVals=[];
     objs.forEach(function(o){Object.keys(o).forEach(function(k){allVals.push(o[k]);});});
     var kinds=Object.create(null);allVals.forEach(function(v){kinds[kind(v)]=1;});
     var homogeneous=Object.keys(kinds).filter(function(k){return k!=="null";}).length<=1;
     var invalidKeys=keys.filter(function(k){return !NAME.test(k);});
     var avgKeys=objs.reduce(function(s,o){return s+Object.keys(o).length;},0)/objs.length;
     var noUniversalKey=keys.every(function(k){return freq[k]<objs.length;});
     var dataLikeKeys=keys.every(function(k){return !NAME.test(k)||/^\d+$/.test(k)||/^\d{4}[-/]\d{2}/.test(k);});
     var isMap=false,why="";
     if(objs.length>=3&&keys.length>=6&&keys.length>=avgKeys*2&&noUniversalKey){
       isMap=true;why=keys.length+" distinct keys across "+objs.length+" objects (avg "+avgKeys.toFixed(1)+" keys each, no key present everywhere) — the keys look like data, not schema";
     }else if(invalidKeys.length&&homogeneous&&(objs.length===1?keys.length>=2:dataLikeKeys||invalidKeys.length===keys.length)){
       isMap=true;why="keys like '"+invalidKeys[0]+"' are not valid Avro field names and values are homogeneous — a map is the only valid Avro shape";
     }else if(objs.length===1&&keys.length>=4&&homogeneous&&dataLikeKeys){
       isMap=true;why="all "+keys.length+" keys look like data (ids/dates), not field names";
     }
     if(isMap){
       note("Field '"+hint+"' inferred as a map: "+why+". If it is really a record with many optional fields, this loses per-field types — check before registering.");
       return {type:"map",values:infer(allVals,hint,depth+1)};
     }
     return recordSchema(objs,hint,depth);
   }

   function recordSchema(objs,hint,depth){
     var keys=[],present=Object.create(null);
     objs.forEach(function(o){
       Object.keys(o).forEach(function(k){
         if(!NAME.test(k)&&badNames.indexOf(k)<0)badNames.push(k);
         if(keys.indexOf(k)<0)keys.push(k);
         present[k]=(present[k]||0)+1;
       });
     });
     var fields=keys.map(function(k){
       var vals=[],missing=false;
       objs.forEach(function(o){
         if(Object.prototype.hasOwnProperty.call(o,k))vals.push(o[k]);
         else missing=true;
       });
       var t=infer(vals,k,depth+1);
       var nullable=missing||nullableAll;
       if(missing)note("Field '"+k+"' is absent from some records; made nullable with default null.");
       if(nullable){
         if(Array.isArray(t)){if(t[0]!=="null")t=["null"].concat(t.filter(function(x){return x!=="null";}));}
         else t=["null",t];
       }
       var f={name:k,type:t};
       if(Array.isArray(t)&&t[0]==="null")f.default=null;
       return f;
     });
     var base=pascal(singular(hint))+"Record";
     var sig=base+"|"+JSON.stringify(fields);
     if(namedCache[sig])return namedCache[sig];
     var nm=claimName(base);
     var rec={type:"record",name:nm,fields:fields};
     namedCache[sig]=nm;
     return rec;
   }

   /* schema for a set of values observed for the same field/element */
   function infer(values,hint,depth){
     if(depth>32)throw new Error("Nesting deeper than 32 levels at field '"+hint+"' — refusing to infer; flatten the payload or hand-write the schema for the deep part.");
     var byKind=Object.create(null);
     values.forEach(function(v){var k=kind(v);(byKind[k]=byKind[k]||[]).push(v);});
     var parts=[];
     Object.keys(byKind).forEach(function(k){
       if(k==="null")return;
       var vs=byKind[k];
       if(k==="boolean")parts.push("boolean");
       else if(k==="number")parts.push(numberSchema(vs,hint));
       else if(k==="string")parts.push(stringSchema(vs,hint));
       else if(k==="array"){
         var elems=[];
         vs.forEach(function(a){a.forEach(function(e){elems.push(e);});});
         if(!elems.length){
           note("Field '"+hint+"' was an empty array in every record; items assumed string — verify by hand.");
           parts.push({type:"array",items:"string"});
         }else{
           parts.push({type:"array",items:infer(elems,typeof hint==="string"?hint:"item",depth+1)});
         }
       }
       else if(k==="object")parts.push(objectSchema(vs,hint,depth));
     });
     /* widen string-family logical types mixed with plain string/enum, and
        timestamp precision mixes, so the union has no duplicate branch type */
     function branchType(p){
       if(typeof p==="string")return p;
       if(p&&typeof p==="object"&&typeof p.type==="string")return p.type;
       return null;
     }
     var seen=Object.create(null),dedup=[];
     parts.forEach(function(p){
       var bt=branchType(p);
       var key=(bt==="record"||bt==="enum"||bt==="fixed")?bt+":"+(p.name||""):bt;
       if(key&&seen[key]!=null){
         var prev=dedup[seen[key]];
         /* keep the wider / plainer of the two */
         if(bt==="long"&&prev&&prev.logicalType&&p.logicalType&&/timestamp/.test(prev.logicalType)&&/timestamp/.test(p.logicalType)){
           if(/micros/.test(p.logicalType))dedup[seen[key]]=p;
         }else if(bt==="string"||bt==="bytes"||bt==="int"||bt==="long"){
           dedup[seen[key]]=bt; /* logical type lost in the mix */
           note("Field '"+hint+"' mixes values with and without a logical type; widened to plain "+bt+" so the union stays valid — clean the producer to keep the logical type.");
         }
         return;
       }
       if(key)seen[key]=dedup.length;
       dedup.push(p);
     });
     parts=dedup;
     if(byKind["null"]){
       if(!parts.length){
         note("Field '"+hint+"' is null in every record; type assumed string — verify by hand.");
         return ["null","string"];
       }
       return ["null"].concat(parts);
     }
     if(parts.length===1)return parts[0];
     if(!parts.length)return ["null","string"];
     return parts;
   }

   /* top level is always a record (never a map), named by the extras */
   var topFields=(function(){
     var keys=[];
     records.forEach(function(r){Object.keys(r).forEach(function(k){if(keys.indexOf(k)<0)keys.push(k);});});
     return keys.map(function(k){
       var vals=[],missing=false;
       records.forEach(function(r){
         if(Object.prototype.hasOwnProperty.call(r,k))vals.push(r[k]);
         else missing=true;
       });
       if(!NAME.test(k)&&badNames.indexOf(k)<0)badNames.push(k);
       var t=infer(vals,k,1);
       if(missing)note("Field '"+k+"' is absent from some records; made nullable with default null.");
       if(missing||nullableAll){
         if(Array.isArray(t)){if(t[0]!=="null")t=["null"].concat(t.filter(function(x){return x!=="null";}));}
         else t=["null",t];
       }
       var f={name:k,type:t};
       if(Array.isArray(t)&&t[0]==="null")f.default=null;
       return f;
     });
   })();
   if(badNames.length)
     throw new Error("Field name(s) "+badNames.map(function(n){return "'"+n+"'";}).join(", ")+" are not valid Avro names (must match [A-Za-z_][A-Za-z0-9_]*) — a schema registry would reject this schema. Rename them in the payload (e.g. order-id -> order_id) and re-run. (Key-varying objects with homogeneous values are inferred as maps instead; these were not.)");
   if(usedNames[recName])
     throw new Error("Record name '"+recName+"' collides with a nested type of the same name inferred from the payload — pick a different Record name.");
   var out={type:"record",name:recName};
   if(namespace)out.namespace=namespace;
   out.fields=topFields;

   /* ---- internal validation: never emit a schema a registry would reject ---- */
   (function validate(){
     var defined=Object.create(null),problems=[];
     function fullname(n,ns){return n.indexOf(".")>=0?n:(ns?ns+"."+n:n);}
     function checkDefault(f,first,path){
       if(!Object.prototype.hasOwnProperty.call(f,"default"))return;
       var d=f.default;
       var bt=typeof first==="string"?first:(first&&first.type);
       if(bt==="null"&&d!==null)problems.push(path+": default must be null because the first union branch is null");
       else if((bt==="string"||bt==="bytes")&&typeof d!=="string")problems.push(path+": default must be a string for "+bt);
       else if((bt==="int"||bt==="long")&&!(typeof d==="number"&&d%1===0))problems.push(path+": default must be an integer for "+bt);
       else if((bt==="float"||bt==="double")&&typeof d!=="number")problems.push(path+": default must be a number for "+bt);
       else if(bt==="boolean"&&typeof d!=="boolean")problems.push(path+": default must be a boolean");
       else if(bt==="enum"&&first.symbols.indexOf(d)<0)problems.push(path+": default '"+d+"' is not an enum symbol");
       else if(bt==="array"&&!Array.isArray(d))problems.push(path+": default must be an array");
       else if((bt==="map"||bt==="record")&&(!d||typeof d!=="object"||Array.isArray(d)))problems.push(path+": default must be an object");
     }
     function walk(t,ns,path,inUnion){
       if(Array.isArray(t)){
         if(inUnion)problems.push(path+": nested union is not allowed in Avro");
         if(!t.length)problems.push(path+": empty union");
         var branchKeys=Object.create(null);
         t.forEach(function(b,i){
           var bt=typeof b==="string"?b:(b&&b.type);
           var key=(bt==="record"||bt==="enum"||bt==="fixed")?bt+":"+fullname(b.name||"",b.namespace||ns):bt;
           if(branchKeys[key])problems.push(path+": union has two '"+bt+"' branches, which Avro forbids");
           branchKeys[key]=1;
           walk(b,ns,path+"["+i+"]",true);
         });
         return;
       }
       if(typeof t==="string"){
         if(["null","boolean","int","long","float","double","bytes","string"].indexOf(t)>=0)return;
         if(!defined[fullname(t,ns)]&&!defined[t])problems.push(path+": reference to undefined named type '"+t+"'");
         return;
       }
       if(!t||typeof t!=="object"){problems.push(path+": not a schema");return;}
       var ty=t.type;
       if(Array.isArray(ty)){walk(ty,ns,path,inUnion);return;}
       if(typeof ty==="object"){walk(ty,ns,path,inUnion);return;}
       if(t.logicalType==="decimal"){
         if(ty!=="bytes"&&ty!=="fixed")problems.push(path+": decimal logical type needs bytes/fixed, got "+ty);
         if(!(t.precision>0))problems.push(path+": decimal precision must be positive");
         if(t.scale!=null&&(t.scale<0||t.scale>t.precision))problems.push(path+": decimal scale must be between 0 and precision");
       }
       if(ty==="record"||ty==="enum"||ty==="fixed"){
         if(!NAME.test(t.name||""))problems.push(path+": invalid "+ty+" name '"+t.name+"'");
         var fn=fullname(t.name||"",t.namespace||ns);
         if(defined[fn])problems.push(path+": named type '"+fn+"' defined twice");
         defined[fn]=1;
         var childNs=t.namespace||ns;
         if(ty==="record"){
           var seenF=Object.create(null);
           (t.fields||[]).forEach(function(f){
             if(!NAME.test(f.name||""))problems.push(path+"."+f.name+": invalid field name");
             if(seenF[f.name])problems.push(path+"."+f.name+": duplicate field");
             seenF[f.name]=1;
             walk(f.type,childNs,path+"."+f.name,false);
             checkDefault(f,Array.isArray(f.type)?f.type[0]:f.type,path+"."+f.name);
           });
         }else if(ty==="enum"){
           var seenS=Object.create(null);
           (t.symbols||[]).forEach(function(s){
             if(!NAME.test(s))problems.push(path+": invalid enum symbol '"+s+"'");
             if(seenS[s])problems.push(path+": duplicate enum symbol '"+s+"'");
             seenS[s]=1;
           });
           if(t.default!=null&&!seenS[t.default])problems.push(path+": enum default '"+t.default+"' is not a symbol");
         }else if(!(t.size>0))problems.push(path+": fixed size must be positive");
         return;
       }
       if(ty==="array"){if(t.items==null)problems.push(path+": array without items");else walk(t.items,ns,path+".items",false);return;}
       if(ty==="map"){if(t.values==null)problems.push(path+": map without values");else walk(t.values,ns,path+".values",false);return;}
       if(["null","boolean","int","long","float","double","bytes","string"].indexOf(ty)>=0)return;
       /* {"type":"SomeNamedType"} reference form */
       if(typeof ty==="string"&&NAME.test(ty.split(".").pop())){
         if(!defined[fullname(ty,ns)]&&!defined[ty])problems.push(path+": reference to undefined named type '"+ty+"'");
         return;
       }
       problems.push(path+": unknown type '"+ty+"'");
     }
     walk(out,namespace,out.name,false);
     if(problems.length)
       throw new Error("Internal validation failed — refusing to emit an invalid Avro schema: "+problems.join("; ")+". This is a tool bug for this payload shape; simplify the sample or hand-write the schema.");
   })();

   out.doc="Inferred from "+records.length+" record(s); types merged across all of them (drift becomes unions, absent fields become nullable with default null)."+
     (nullableAll?" Nullable-by-default is ON: every field is [\"null\", T] with default null.":"")+
     (caveats.length?" Caveats: "+caveats.join(" "):"")+
     " Integer-valued floats (100.0) are indistinguishable from integers in JSON. When renaming a field later, add the old name to the new field's aliases so BACKWARD readers keep working; never reuse a retired field name with a different type.";
   /* keep doc after fields for readability: rebuild key order */
   var ordered={type:"record",name:out.name};
   if(out.namespace)ordered.namespace=out.namespace;
   ordered.doc=out.doc;
   ordered.fields=out.fields;
   return JSON.stringify(ordered,null,2);
 }});
