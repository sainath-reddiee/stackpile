/* Stackpile tool: avro-jsonschema (Data Engineering). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("avro-jsonschema",{id:"avro-jsonschema",cat:"Data Engineering",name:"Avro ⇄ JSON Schema Converter",desc:"Convert an Avro record schema to a JSON Schema (and note the reverse mapping) — schema-registry and API teams meet here.",
 sample:'{"type":"record","name":"Order","fields":[{"name":"order_id","type":"long"},{"name":"total","type":"double"},{"name":"paid","type":"boolean"}]}',
 extras:'<div class="row"><div><label class="f" for="ajDirection">Direction</label><select id="ajDirection"><option value="auto">auto-detect from the input</option><option value="a2j">Avro → JSON Schema</option><option value="j2a">JSON Schema → Avro</option></select></div><div><label class="f" for="ajName">Record name (JSON Schema → Avro, blank = title)</label><input type="text" id="ajName" value="" placeholder="GeneratedRecord"></div><div><label class="f" for="ajNamespace">Namespace (JSON Schema → Avro)</label><input type="text" id="ajNamespace" value="" placeholder="com.example"></div><div><label class="f" for="ajCompat">Compatibility check (Confluent rules)</label><select id="ajCompat"><option value="none">none — or fill the old schema below for all modes</option><option value="BACKWARD">BACKWARD — new reads old data</option><option value="FORWARD">FORWARD — old reads new data</option><option value="FULL">FULL — both</option></select></div></div><label class="f" for="optB">Previous (OLD) Avro schema for the compatibility check — the main input above is the NEW schema (leave empty to just convert)</label><textarea id="optB" placeholder="{&quot;type&quot;:&quot;record&quot;,&quot;name&quot;:&quot;Order&quot;,&quot;fields&quot;:[...]}"></textarea><p class="hint">Both directions: Avro named types become $defs/$ref (recursive records included), nullable unions keep their null, defaults make fields not-required, and logical types map to formats. JSON Schema anyOf/oneOf/$defs/enum/formats convert back; allOf, patternProperties and friends fail loudly instead of converting wrong. Fill the old-schema box to get BACKWARD / FORWARD / FULL verdicts with reasons.</p>',
 run:function(inp){
   function opt(id){var el=$(id);return el?String(el.value==null?"":el.value).trim():"";}
   var NAME=/^[A-Za-z_][A-Za-z0-9_]*$/;
   var PRIMS={null:1,boolean:1,int:1,long:1,float:1,double:1,bytes:1,string:1};
   function clone(o){return o==null?o:JSON.parse(JSON.stringify(o));}
   function pascal(s){
     var parts=String(s||"").split(/[^A-Za-z0-9]+/).filter(Boolean);
     var out=parts.map(function(p){return p.charAt(0).toUpperCase()+p.slice(1);}).join("");
     if(out&&!/^[A-Za-z_]/.test(out))out="N"+out;
     return out;
   }
   function singular(s){
     s=String(s||"item");
     if(/ies$/.test(s))return s.slice(0,-3)+"y";
     if(/(ses|xes|zes|ches|shes)$/.test(s))return s.slice(0,-2);
     if(/s$/.test(s)&&!/(ss|us|is)$/.test(s))return s.slice(0,-1);
     return s;
   }
   function fullname(name,ns){return name.indexOf(".")>=0?name:(ns?ns+"."+name:name);}
   function parseJson(text,label){
     var v;
     try{v=JSON.parse(text);}catch(e){throw new Error(label+" is not valid JSON ("+e.message+").");}
     return v;
   }

   /* ---------- direction detection ---------- */
   function detect(v){
     if(typeof v==="string")return "a2j"; /* Avro primitive / named reference */
     if(Array.isArray(v))return "a2j"; /* Avro union */
     if(typeof v==="boolean")return "j2a";
     if(!v||typeof v!=="object")throw new Error("Input must be an Avro schema or a JSON Schema object — got "+(v===null?"null":typeof v)+".");
     if(v["$schema"]||v["$defs"]||v.definitions||v.properties||v.anyOf||v.oneOf||v.allOf||v["$ref"]||v.patternProperties)return "j2a";
     var t=v.type;
     if(t==="record"||t==="enum"||t==="fixed"||t==="map")return "a2j";
     if(t==="object")return "j2a";
     if(Array.isArray(t))return "j2a";
     if(Array.isArray(v.fields))return "a2j";
     if(t==="array"){
       if(v.minItems!=null||v.maxItems!=null||v.prefixItems||v.contains)return "j2a";
       if(typeof v.items==="string")return "a2j";
       if(v.items&&typeof v.items==="object"&&(v.items.properties||v.items.format||v.items.type==="object"||v.items.anyOf))return "j2a";
       return "a2j";
     }
     if(Object.prototype.hasOwnProperty.call(PRIMS,t)){
       if(v.logicalType||v.namespace||v.symbols||v.size!=null)return "a2j";
       if(v.format||v.enum||v.pattern||v.minLength!=null||v.minimum!=null)return "j2a";
       return "a2j";
     }
     if(typeof t==="string"&&NAME.test(t.split(".").pop()))return "a2j"; /* named reference form */
     throw new Error("Cannot tell whether this is Avro or JSON Schema (type="+JSON.stringify(t)+", keys: "+Object.keys(v).join(", ")+"). Avro records have type:\"record\" with fields[]; JSON Schemas have type:\"object\" with properties{}. Pick a direction above if the shape is unusual.");
   }

   /* ---------- Avro validation + named-type registry ---------- */
   function validateAvro(root,label){
     var registry=Object.create(null),problems=[];
     function walk(t,ns,path,inUnion){
       if(Array.isArray(t)){
         if(inUnion)problems.push(path+": nested union is not allowed in Avro");
         if(!t.length)problems.push(path+": empty union");
         var keys=Object.create(null);
         t.forEach(function(b,i){
           var bt=typeof b==="string"?b:(b&&b.type);
           var key=(bt==="record"||bt==="enum"||bt==="fixed")?bt+":"+fullname(b.name||"",b.namespace||ns):String(bt);
           if(keys[key])problems.push(path+": union has two '"+bt+"' branches, which Avro forbids");
           keys[key]=1;
           walk(b,ns,path+"["+i+"]",true);
         });
         return;
       }
       if(typeof t==="string"){
         if(Object.prototype.hasOwnProperty.call(PRIMS,t))return;
         if(!resolveName(t,ns))problems.push(path+": reference to undefined named type '"+t+"' (Avro requires definition before use)");
         return;
       }
       if(!t||typeof t!=="object"){problems.push(path+": not a schema (got "+JSON.stringify(t)+")");return;}
       var ty=t.type;
       if(Array.isArray(ty)||(ty&&typeof ty==="object")){walk(ty,ns,path,inUnion);return;}
       if(typeof ty!=="string"){problems.push(path+": missing string 'type'");return;}
       var LT_OK={"timestamp-millis":["long"],"timestamp-micros":["long"],"local-timestamp-millis":["long"],
        "local-timestamp-micros":["long"],"date":["int"],"time-millis":["int"],"time-micros":["long"],
        "uuid":["string","fixed"],"duration":["fixed"]};
      if(t.logicalType&&Object.prototype.hasOwnProperty.call(LT_OK,t.logicalType)&&LT_OK[t.logicalType].indexOf(ty)<0)
        problems.push(path+": logicalType '"+t.logicalType+"' is not valid on "+ty+" (needs "+LT_OK[t.logicalType].join(" or ")+")");
      if(t.logicalType==="duration"&&ty==="fixed"&&t.size!==12)
        problems.push(path+": duration logical type needs fixed(12), got fixed("+t.size+")");
      if(t.logicalType==="decimal"){
         if(ty!=="bytes"&&ty!=="fixed")problems.push(path+": decimal logical type needs bytes/fixed, got "+ty);if(!(Number.isInteger(t.precision)&&t.precision>0))problems.push(path+": decimal precision must be a positive integer");
        if(t.scale!=null&&!(Number.isInteger(t.scale)&&t.scale>=0&&t.scale<=t.precision))problems.push(path+": decimal scale must be an integer between 0 and precision");
       }
       if(ty==="record"||ty==="enum"||ty==="fixed"){
         if(!(NAME.test(t.name||"")||/^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)+$/.test(t.name||"")))
          problems.push(path+": invalid "+ty+" name '"+t.name+"'");
         if(t.namespace!=null&&!/^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)*$/.test(t.namespace))
           problems.push(path+": invalid namespace '"+t.namespace+"'");
         var fn=fullname(t.name||"",t.namespace||ns);
         if(registry[fn])problems.push(path+": named type '"+fn+"' is defined twice — reference it by name after the first definition");
        var ownNs=(t.name||"").indexOf(".")>=0?(t.name||"").slice(0,(t.name||"").lastIndexOf(".")):(t.namespace||ns||"");
        registry[fn]={def:t,ns:ownNs};
        var childNs=ownNs;
         if(ty==="record"){
           if(!Array.isArray(t.fields))problems.push(path+": record '"+t.name+"' has no fields[] array");
           var seen=Object.create(null);
           (t.fields||[]).forEach(function(f){
             if(!f||typeof f!=="object"){problems.push(path+": field is not an object");return;}
             if(!NAME.test(f.name||""))problems.push(path+"."+f.name+": invalid field name");
             if(seen[f.name])problems.push(path+"."+f.name+": duplicate field name");
             seen[f.name]=1;
             if(f.type==null)problems.push(path+"."+f.name+": field has no type");
             else walk(f.type,childNs,path+"."+f.name,false);
             if(Object.prototype.hasOwnProperty.call(f,"default"))
               checkDefault(f.default,Array.isArray(f.type)?f.type[0]:f.type,childNs,path+"."+f.name);
           });
         }else if(ty==="enum"){
           if(!Array.isArray(t.symbols)||!t.symbols.length)problems.push(path+": enum '"+t.name+"' needs a non-empty symbols[]");
           var seenS=Object.create(null);
           (t.symbols||[]).forEach(function(s){
             if(!NAME.test(s))problems.push(path+": invalid enum symbol '"+s+"'");
             if(seenS[s])problems.push(path+": duplicate enum symbol '"+s+"'");
             seenS[s]=1;
           });
           if(t.default!=null&&!seenS[t.default])problems.push(path+": enum default '"+t.default+"' is not one of its symbols");
         }else if(!(Number.isInteger(t.size)&&t.size>0))problems.push(path+": fixed '"+t.name+"' size must be a positive integer");
         return;
       }
       if(ty==="array"){
         if(t.items==null)problems.push(path+": array without items");
         else walk(t.items,ns,path+".items",false);
         return;
       }
       if(ty==="map"){
         if(t.values==null)problems.push(path+": map without values");
         else walk(t.values,ns,path+".values",false);
         return;
       }
       if(Object.prototype.hasOwnProperty.call(PRIMS,ty))return;
       if(NAME.test(ty.split(".").pop())){
         if(!resolveName(ty,ns))problems.push(path+": reference to undefined named type '"+ty+"'");
         return;
       }
       problems.push(path+": unknown Avro type '"+ty+"'");
     }
     function resolveName(name,ns){
       if(registry[name])return name;
       var parts=(ns||"").split(".").filter(Boolean);
       for(var i=parts.length;i>=0;i--){
         var cand=parts.slice(0,i).concat([name]).join(".");
         if(registry[cand])return cand;
       }
       var matches=Object.keys(registry).filter(function(k){return k.split(".").pop()===name;});
       return matches.length===1?matches[0]:null;
     }
     function checkDefault(d,first,ns,path){
       var bt=typeof first==="string"?first:(first&&first.type);
       if(bt==="null"&&d!==null)problems.push(path+": default must be null because the first union branch is null (reorder the union or change the default)");
       else if((bt==="string"||bt==="bytes")&&typeof d!=="string")problems.push(path+": default for "+bt+" must be a string");
       else if((bt==="int"||bt==="long")&&!(typeof d==="number"&&d%1===0))problems.push(path+": default for "+bt+" must be an integer");
      else if(bt==="int"&&typeof d==="number"&&(d<-2147483648||d>2147483647))problems.push(path+": default "+d+" is outside int range");
      else if(bt==="bytes"&&typeof d==="string"&&Array.from(d).some(function(ch){return ch.codePointAt(0)>255;}))
        problems.push(path+": bytes default must be a string of \\u00XX code points (one per byte)");
       else if((bt==="float"||bt==="double")&&typeof d!=="number")problems.push(path+": default for "+bt+" must be a number");
       else if(bt==="boolean"&&typeof d!=="boolean")problems.push(path+": default for boolean must be true/false");
       else if(bt==="enum"&&first.symbols&&first.symbols.indexOf(d)<0)problems.push(path+": default '"+d+"' is not a symbol of enum "+first.name);
       else if(bt==="array"&&!Array.isArray(d))problems.push(path+": default for array must be an array");
       else if((bt==="map"||bt==="record")&&(!d||typeof d!=="object"||Array.isArray(d)))problems.push(path+": default for "+bt+" must be an object");
       else if(typeof bt==="string"&&!Object.prototype.hasOwnProperty.call(PRIMS,bt)&&bt!=="record"&&bt!=="enum"&&bt!=="fixed"&&bt!=="array"&&bt!=="map"){
         var fn=resolveName(bt,ns);
         if(fn&&registry[fn].def.type==="enum"&&registry[fn].def.symbols.indexOf(d)<0)
           problems.push(path+": default '"+d+"' is not a symbol of enum "+bt);
       }
     }
     walk(root,"",label||"schema",false);
     if(problems.length)
       throw new Error("Invalid Avro schema — a registry would reject it: "+problems.join("; ")+".");
     return {registry:registry,resolveName:resolveName};
   }

   /* ---------- Avro -> JSON Schema ---------- */
   function avroToJson(root){
     var v=validateAvro(root,"schema");
     var defs=Object.create(null),inProgress=Object.create(null),referenced=Object.create(null);
     function refFor(fn){
       referenced[fn]=1;
       return {"$ref":"#/$defs/"+fn.replace(/~/g,"~0").replace(/\//g,"~1")};
     }
     function addDesc(schema,text){
       if(!text)return schema;
       schema.description=schema.description?schema.description+" "+text:text;
       return schema;
     }
     function conv(t,ns,isRoot){
       if(Array.isArray(t)){
         var branches=t.map(function(b){return conv(b,ns,false);});
         var plain=branches.every(function(b){
           var ks=Object.keys(b);
           return ks.length===1&&ks[0]==="type"&&typeof b.type==="string";
         });
         if(plain){
           var types=branches.map(function(b){return b.type;});
           if(new Set(types).size===types.length)return {type:types.length===1?types[0]:types};
         }
         return {anyOf:branches};
       }
       if(typeof t==="string"){
         if(Object.prototype.hasOwnProperty.call(PRIMS,t))return primJson(t,null);
         var fn=v.resolveName(t,ns);
         if(!fn)throw new Error("Reference to undefined named type '"+t+"'.");
         return refFor(fn);
       }
       var ty=t.type;
       if(Array.isArray(ty)||(ty&&typeof ty==="object")){
         var inner=conv(ty,ns,isRoot);
         return addDesc(inner,t.doc||null);
       }
       if(ty==="record"||ty==="enum"||ty==="fixed"){
         var fn2=fullname(t.name,t.namespace||ns);
         if(!isRoot){
           if(defs[fn2]||inProgress[fn2])return refFor(fn2);
           inProgress[fn2]=1;
           var body=namedBody(t,ns);
           delete inProgress[fn2];
           defs[fn2]=body;
           return refFor(fn2);
         }
         inProgress[fn2]=1;
         var rootBody=namedBody(t,ns);
         delete inProgress[fn2];
         if(referenced[fn2])defs[fn2]=clone(rootBody); /* recursive self-reference needs the $defs copy */
         return rootBody;
       }
       if(ty==="array"){
         var arr={type:"array",items:conv(t.items,ns,false)};
         if(t.default!=null)arr.default=clone(t.default);
         return addDesc(arr,t.doc||null);
       }
       if(ty==="map"){
         var mp={type:"object",additionalProperties:conv(t.values,ns,false)};
         return addDesc(mp,t.doc||null);
       }
       if(Object.prototype.hasOwnProperty.call(PRIMS,ty)){
         var p=primJson(ty,t);
         return addDesc(p,t.doc||null);
       }
       var fn3=v.resolveName(ty,ns);
       if(!fn3)throw new Error("Reference to undefined named type '"+ty+"'.");
       return addDesc(refFor(fn3),t.doc||null);
     }
     function primJson(ty,t){
       var lt=t&&t.logicalType;
       if(lt==="timestamp-millis"||lt==="timestamp-micros")
         return {type:"string",format:"date-time",description:"Avro "+lt+" (epoch "+(lt==="timestamp-micros"?"microseconds":"milliseconds")+", UTC).","x-avro-logicalType":lt};
       if(lt==="local-timestamp-millis"||lt==="local-timestamp-micros")
         return {type:"string",format:"date-time",description:"Avro "+lt+" — wall-clock time with NO timezone; do not treat as UTC.","x-avro-logicalType":lt};
       if(lt==="date"&&ty==="int")return {type:"string",format:"date"};
       if((lt==="time-millis"&&ty==="int")||(lt==="time-micros"&&ty==="long"))
         return {type:"string",format:"time",description:"Avro "+lt+".","x-avro-logicalType":lt};
       if(lt==="uuid"&&ty==="string")return {type:"string",format:"uuid"};
       if(lt==="decimal"&&(ty==="bytes"||ty==="fixed"))
         return {type:"number",description:"Avro decimal(precision "+t.precision+", scale "+(t.scale||0)+") — JSON numbers are binary floats, so validate precision/scale in code; do not round-trip money through a double.","x-avro-logicalType":"decimal","x-avro-precision":t.precision,"x-avro-scale":t.scale||0};
       var out;
       if(ty==="null")out={type:"null"};
       else if(ty==="boolean")out={type:"boolean"};
       else if(ty==="int")out={type:"integer",format:"int32"};
       else if(ty==="long")out={type:"integer",format:"int64",description:"Avro long — values beyond 2^53 lose exactness in JSON/JavaScript consumers."};
       else if(ty==="float")out={type:"number",format:"float"};
       else if(ty==="double")out={type:"number",format:"double"};
       else if(ty==="string")out={type:"string"};
       else if(ty==="bytes")out={type:"string",description:"Avro bytes — JSON encoding is a string of \\u00XX code points (one per byte), not base64."};
       else out={type:"string"};
       if(lt)addDesc(out,"Avro logicalType '"+lt+"' on "+ty+" has no JSON Schema equivalent and was not enforced.");
       return out;
     }
     function namedBody(t,ns){
       var childNs=t.namespace||ns;
       if(t.type==="enum"){
         var en={type:"string",title:t.name,enum:(t.symbols||[]).slice()};
         if(t.default!=null)en.default=t.default;
         if(t.doc)en.description=t.doc;
         return en;
       }
       if(t.type==="fixed"){
         var fx={type:"string",title:t.name,
           description:"Avro fixed("+t.size+") — exactly "+t.size+" bytes; JSON encoding is a string of \\u00XX code points, not base64.",
           "x-avro-fixedSize":t.size};
         if(t.logicalType==="decimal"){
           fx.type="number";
           fx.description="Avro decimal(precision "+t.precision+", scale "+(t.scale||0)+") on fixed("+t.size+").";
           fx["x-avro-logicalType"]="decimal";fx["x-avro-precision"]=t.precision;fx["x-avro-scale"]=t.scale||0;
         }
         if(t.doc)fx.description=t.doc+" "+fx.description;
         return fx;
       }
       var props=Object.create(null),req=[];
       (t.fields||[]).forEach(function(f){
         var s=conv(f.type,childNs,false);
         if(f.doc)s.description=f.doc+(s.description?" "+s.description:"");
         if(f.aliases&&f.aliases.length)s["x-avro-aliases"]=f.aliases.slice();
         if(Object.prototype.hasOwnProperty.call(f,"default"))s.default=clone(f.default);
         else req.push(f.name); /* nullable without a default is still required-present */
         props[f.name]=s;
       });
       var rec={type:"object",title:t.name};
       if(t.doc)rec.description=t.doc;rec.properties=props;
        rec.additionalProperties=false;
        if(req.length)rec.required=req;
       return rec;
     }
     var body=conv(root,"",true);
     var out={"$schema":"https://json-schema.org/draft/2020-12/schema"};
     Object.keys(body).forEach(function(k){out[k]=body[k];});
     if(Object.keys(defs).length)out["$defs"]=defs;
     return out;
   }

   /* ---------- JSON Schema -> Avro ---------- */
   function jsonToAvro(root,opts){
     opts=opts||{};
     var caveats=[],usedNames=Object.create(null),defCache=Object.create(null),defInProgress=Object.create(null);
     function note(s){if(caveats.indexOf(s)<0)caveats.push(s);}
     var UNSUPPORTED=["allOf","patternProperties","not","if","then","else","contains","prefixItems","propertyNames","dependentRequired","dependentSchemas","unevaluatedProperties","unevaluatedItems","$dynamicRef","$recursiveRef"];
     function claimName(base){
       if(!usedNames[base]){usedNames[base]=1;return base;}
       var i=2;while(usedNames[base+i])i++;
       usedNames[base+i]=1;return base+i;
     }
     var rootName=opts.name||pascal(root&&root.title)||"GeneratedRecord";
     if(!NAME.test(rootName))throw new Error("Record name '"+rootName+"' is not a valid Avro name (must match [A-Za-z_][A-Za-z0-9_]*).");
     if(root&&root.title&&pascal(root.title)!==root.title&&!opts.name)
       note("Title '"+root.title+"' is not a valid Avro name; record named '"+rootName+"'.");
     function resolvePointer(ref){
       if(ref==="#")return {target:root,key:"#"};
       if(!/^#\//.test(ref))
         throw new Error("External $ref '"+ref+"' cannot be converted offline — inline the referenced schema (or paste it under $defs) and re-run.");
       var parts=ref.slice(2).split("/").map(function(p){return decodeURIComponent(p.replace(/~1/g,"/").replace(/~0/g,"~"));});
       var cur=root;
       for(var i=0;i<parts.length;i++){
         if(!cur||typeof cur!=="object"||!Object.prototype.hasOwnProperty.call(cur,parts[i]))
           throw new Error("$ref '"+ref+"' does not resolve inside this document (missing '"+parts[i]+"').");
         cur=cur[parts[i]];
       }
       return {target:cur,key:ref,last:parts[parts.length-1]};
     }
     function branchKey(b){
       if(typeof b==="string")return b;
       if(b&&typeof b==="object"){
         if(b.type==="record"||b.type==="enum"||b.type==="fixed")return b.type+":"+b.name;
         return String(b.type);
       }
       return "?";
     }
     function unionOf(branches,hint){
       var flat=[];
       branches.forEach(function(b){
         if(Array.isArray(b))b.forEach(function(x){flat.push(x);});
         else flat.push(b);
       });
       var seen=Object.create(null),out=[];
       flat.forEach(function(b){
         var k=branchKey(b);
         if(seen[k]!=null){
           if(JSON.stringify(seen[k])!==JSON.stringify(b))
             throw new Error("Field '"+hint+"' would need two '"+k+"' union branches with different shapes (e.g. two string formats) — Avro unions cannot hold both. Split the field or pick one shape.");
           return;
         }
         seen[k]=b;out.push(b);
       });
       return out.length===1?out[0]:out;
     }
     function defaultMatches(d,branch){
       var bt=typeof branch==="string"?branch:(branch&&branch.type);
       if(bt==="null")return d===null;
       if(bt==="string"||bt==="bytes")return typeof d==="string";
       if(bt==="int"||bt==="long")return typeof d==="number"&&d%1===0;
       if(bt==="float"||bt==="double")return typeof d==="number";
       if(bt==="boolean")return typeof d==="boolean";
       if(bt==="enum")return branch.symbols.indexOf(d)>=0;
       if(bt==="array")return Array.isArray(d);
       if(bt==="map"||bt==="record")return !!d&&typeof d==="object"&&!Array.isArray(d);
       return true; /* named reference: validated later */
     }
     function conv(js,hint,isRoot,forcedName){
       if(js===true){
         if(isRoot)throw new Error("A bare 'true' JSON Schema accepts anything — there is no Avro type to infer. Paste a schema with type/properties.");
         note("Field '"+hint+"' is unconstrained (true); assumed string — verify by hand.");
         return "string";
       }
       if(js===false)throw new Error("Field '"+hint+"' is 'false' (accepts nothing) — Avro has no never type; remove the field.");
       if(!js||typeof js!=="object"||Array.isArray(js))
         throw new Error("Field '"+hint+"' is not a JSON Schema object (got "+JSON.stringify(js)+").");
       UNSUPPORTED.forEach(function(k){
         if(js[k]!=null)
           throw new Error("Unsupported JSON Schema construct '"+k+"' at '"+hint+"' — Avro cannot express it, and converting anyway would silently change the contract. Rewrite it with properties/anyOf/oneOf/$defs (e.g. flatten allOf compositions into one object schema) and re-run.");
       });
       if(js["$ref"]!=null){
         var r=resolvePointer(String(js["$ref"]));
         if(r.key==="#"){
           if(!(root&&(root.properties||root.type==="object")))
             throw new Error("$ref '#' points at a non-record root — recursive references only convert when the root is an object record.");
           return rootName;
         }
         if(defCache[r.key]!=null){
           var cached=defCache[r.key];
           return typeof cached==="string"?cached:clone(cached);
         }
         if(defInProgress[r.key])return defInProgress[r.key]; /* recursive named type */
         var defHint=pascal(r.last)||hint;
         /* pre-claim a record/enum name so recursion resolves */
         var tgt=r.target;
         var willName=tgt&&typeof tgt==="object"&&(tgt.properties||tgt.type==="object"||Array.isArray(tgt.enum));
         if(willName)defInProgress[r.key]=claimName(pascal(tgt.title)||defHint+(Array.isArray(tgt.enum)?"Enum":"Record"));
         var converted=conv(tgt,defHint,false,defInProgress[r.key]||null);
         delete defInProgress[r.key];
         if(converted&&typeof converted==="object"&&(converted.type==="record"||converted.type==="enum"||converted.type==="fixed")){
           defCache[r.key]=converted.name;
           return converted;
         }
         defCache[r.key]=converted;
         return clone(converted);
       }
       var combos=["anyOf","oneOf"].filter(function(k){return js[k]!=null;});
       if(combos.length){
         if(combos.length>1)throw new Error("Field '"+hint+"' has both anyOf and oneOf — pick one; Avro has a single union concept.");
         var k2=combos[0];
         if(!Array.isArray(js[k2])||!js[k2].length)throw new Error("Field '"+hint+"': "+k2+" must be a non-empty array of schemas.");
         var siblings=Object.keys(js).filter(function(x){return [k2,"description","title","default","$defs","definitions","$schema"].indexOf(x)<0;});
         if(siblings.length)
           throw new Error("Field '"+hint+"' combines "+k2+" with "+siblings.join(", ")+" — Avro unions cannot carry sibling constraints. Move the constraints into each branch.");
         return unionOf(js[k2].map(function(b,i){return conv(b,hint,false);}),hint);
       }
       if(js["const"]!==undefined){
         var c=js["const"];
         if(typeof c==="string"){
           if(!NAME.test(c))throw new Error("Field '"+hint+"' has const '"+c+"', which is not a valid Avro enum symbol — rename it (letters/digits/underscore) or model it as string with the const enforced in code.");
           return {type:"enum",name:claimName(pascal(hint)+"Enum"),symbols:[c],default:c};
         }
         note("Field '"+hint+"' const "+JSON.stringify(c)+" became its base type with that default — Avro cannot enforce constancy.");
         return typeof c==="boolean"?"boolean":typeof c==="number"?(c%1===0?"long":"double"):"string";
       }
       if(Array.isArray(js.enum)){
         if(!js.enum.length)throw new Error("Field '"+hint+"' has an empty enum[].");
         var bad=js.enum.filter(function(s){return typeof s!=="string"||!NAME.test(s);});
         if(bad.length)
           throw new Error("Field '"+hint+"' enum value(s) "+bad.map(function(s){return JSON.stringify(s);}).join(", ")+" are not valid Avro symbols (must match [A-Za-z_][A-Za-z0-9_]*) — rename them in the contract (e.g. 'in-progress' -> 'IN_PROGRESS') or keep the field a plain string.");
         var en={type:"enum",name:claimName(pascal(hint)+"Enum"),symbols:js.enum.slice()};
         if(js.default!=null&&js.enum.indexOf(js.default)>=0)en.default=js.default;
         if(js.description)en.doc=js.description;
         return en;
       }
       var t=js.type;
       if(Array.isArray(t)){
         if(!t.length)throw new Error("Field '"+hint+"' has an empty type[] array.");
         return unionOf(t.map(function(one){
           var sub=clone(js);sub.type=one;delete sub.default;
           return conv(sub,hint,false);
         }),hint);
       }
       if(t==null){
         if(js.properties)t="object";
         else if(js.items)t="array";
         else throw new Error("Field '"+hint+"' has no type, properties, items, enum or $ref (keys: "+Object.keys(js).join(", ")+") — nothing to convert. Add a type.");
       }
       /* constraint caveats Avro cannot enforce */
       ["pattern","minLength","maxLength","minimum","maximum","exclusiveMinimum","exclusiveMaximum","minItems","maxItems","uniqueItems","minProperties","maxProperties"].forEach(function(k){
         if(js[k]!=null)note("Constraint '"+k+"' on '"+hint+"' ("+JSON.stringify(js[k])+") is not enforceable in Avro and was dropped — enforce it in producers/consumers or a data contract.");
       });
       if(t==="null")return "null";
       if(t==="boolean")return "boolean";
       if(t==="integer"){
         if(js.format==="int32")return "int";
         if(js.format==="int64")return "long";
         if(typeof js.minimum==="number"&&typeof js.maximum==="number"&&js.minimum>=-2147483648&&js.maximum<=2147483647)return "int";
         note("Field '"+hint+"' is integer with no format/bounds; assumed long (add format:\"int32\" or minimum/maximum if int is intended).");
         return "long";
       }
       if(t==="number"){
         if(js["x-avro-logicalType"]==="decimal"||js.format==="decimal"){
           var prec=js["x-avro-precision"]||18,scale=js["x-avro-scale"]!=null?js["x-avro-scale"]:2;
           return {type:"bytes",logicalType:"decimal",precision:prec,scale:scale};
         }
         if(js.format==="float")return "float";
         return "double";
       }
       if(t==="string"){
         if(js["x-avro-fixedSize"]!=null)
           return {type:"fixed",name:claimName(pascal(hint)+"Fixed"),size:js["x-avro-fixedSize"]};
         switch(js.format){
           case "date-time":
             if(js["x-avro-logicalType"]==="timestamp-micros")return {type:"long",logicalType:"timestamp-micros"};
             if(js["x-avro-logicalType"]==="local-timestamp-millis")return {type:"long",logicalType:"local-timestamp-millis"};
             if(js["x-avro-logicalType"]==="local-timestamp-micros")return {type:"long",logicalType:"local-timestamp-micros"};
             return {type:"long",logicalType:"timestamp-millis"};
           case "date":return {type:"int",logicalType:"date"};
           case "time":
             return js["x-avro-logicalType"]==="time-micros"?{type:"long",logicalType:"time-micros"}:{type:"int",logicalType:"time-millis"};
           case "uuid":return {type:"string",logicalType:"uuid"};
           case "byte":case "binary":
             note("Field '"+hint+"' format '"+js.format+"' became Avro bytes — check the base64 vs \\u00XX JSON encoding convention with your serializer.");
             return "bytes";
           case undefined:case null:return "string";
           default:
             note("Field '"+hint+"' format '"+js.format+"' has no Avro logical type; kept as plain string — validate the format in code.");
             return "string";
         }
       }
       if(t==="array"){
         if(js.items===false||Array.isArray(js.items))
           throw new Error("Field '"+hint+"' is a tuple (items:false / array-form items) — Avro arrays are homogeneous; model tuples as a record with named fields.");
         if(js.items==null){
           note("Field '"+hint+"' is an array with no items schema; items assumed string — verify by hand.");
           return {type:"array",items:"string"};
         }
         return {type:"array",items:conv(js.items,singular(hint),false)};
       }
       if(t==="object"){
         var props=js.properties||null;
         var addl=js.additionalProperties;
         if(props&&addl&&typeof addl==="object")
           throw new Error("Field '"+hint+"' has both properties and a schema-valued additionalProperties — an Avro record cannot also be an open map. Split it into a record field plus a map field.");
         if(!props||!Object.keys(props).length){
           if(addl&&typeof addl==="object")return {type:"map",values:conv(addl,hint,false)};
           note("Field '"+hint+"' is an unconstrained object; assumed map<string,string> — give it properties (record) or additionalProperties (map) to convert exactly.");
           return {type:"map",values:"string"};
         }
         if(addl===true)note("Field '"+hint+"' allows additionalProperties, but an Avro record has fixed fields — extra properties will be rejected/dropped by Avro writers.");
         var required=Array.isArray(js.required)?js.required:[];
         var unknownReq=required.filter(function(r){return !Object.prototype.hasOwnProperty.call(props,r);});
         if(unknownReq.length)
           throw new Error("required[] names field(s) "+unknownReq.join(", ")+" that are not in properties of '"+hint+"' — fix the JSON Schema first.");
         var badNames=Object.keys(props).filter(function(k){return !NAME.test(k);});
         if(badNames.length)
           throw new Error("Property name(s) "+badNames.map(function(n){return "'"+n+"'";}).join(", ")+" in '"+hint+"' are not valid Avro field names (must match [A-Za-z_][A-Za-z0-9_]*) — rename them in the contract (e.g. order-id -> order_id).");
         var fields=Object.keys(props).map(function(k){
           var sub=props[k];
           var ft=conv(sub,k,false);
           var f={name:k,type:ft};
           var hasDefault=sub&&typeof sub==="object"&&Object.prototype.hasOwnProperty.call(sub,"default");
           var isReq=required.indexOf(k)>=0;
           if(hasDefault){
             var d=sub.default;
             if(Array.isArray(ft)){
               var matchIdx=-1;
               for(var i=0;i<ft.length;i++)if(defaultMatches(d,ft[i])){matchIdx=i;break;}
               if(matchIdx<0)
                 throw new Error("Field '"+k+"' default "+JSON.stringify(d)+" matches no branch of its union — Avro requires the default to match the first branch.");
               if(matchIdx>0){var m=ft.splice(matchIdx,1)[0];ft.unshift(m);f.type=ft;}
             }else if(d===null&&ft!=="null"){
               f.type=["null",ft];
             }else if(!defaultMatches(d,ft)){
               throw new Error("Field '"+k+"' default "+JSON.stringify(d)+" does not match its type "+JSON.stringify(ft)+" — fix the default or the type.");
             }
             f.default=clone(d);
           }else if(!isReq){
             f.type=Array.isArray(ft)?(ft[0]==="null"?ft:["null"].concat(ft.filter(function(x){return x!=="null";}))):["null",ft];
             f.default=null;
           }
           if(sub&&typeof sub==="object"&&sub.description&&!(ft&&typeof ft==="object"&&ft.doc))f.doc=sub.description;
           if(sub&&typeof sub==="object"&&Array.isArray(sub["x-avro-aliases"]))f.aliases=sub["x-avro-aliases"].slice();
           return f;
         });
         var rec={type:"record",name:forcedName||(isRoot?claimName(rootName):claimName(pascal(js.title)||pascal(singular(hint))+"Record")),fields:fields};
         if(js.description)rec.doc=js.description;
         return rec;
       }
       throw new Error("Field '"+hint+"' has unknown JSON Schema type "+JSON.stringify(t)+" (want object/array/string/integer/number/boolean/null, a type array, anyOf/oneOf, enum or $ref).");
     }
     var result=conv(root,rootName,true);
     if(result&&typeof result==="object"&&result.type==="record"){
       var ordered={type:"record",name:result.name};
       if(opts.namespace)ordered.namespace=opts.namespace;
       var docParts=[];
       if(result.doc)docParts.push(result.doc);
       docParts.push("Converted from JSON Schema. Fields that were not required became nullable [\"null\", T] with default null; required fields stayed required.");
       if(caveats.length)docParts.push("Caveats: "+caveats.join(" "));
       ordered.doc=docParts.join(" ");
       ordered.fields=result.fields;
       result=ordered;
     }else if(caveats.length&&result&&typeof result==="object"&&!Array.isArray(result)){
       result.doc=(result.doc?result.doc+" ":"")+"Caveats: "+caveats.join(" ");
     }
     validateAvro(result,"converted schema");
     return result;
   }

   /* ---------- compatibility (Confluent / Avro resolution) ---------- */
   function compatReport(newSchema,oldSchema,mode){
     var nv=validateAvro(newSchema,"new schema");
     var ov=validateAvro(oldSchema,"old schema");
     var WIDEN={int:["long","float","double"],long:["float","double"],float:["double"],string:["bytes"],bytes:["string"]};
     function deref(t,side,ns){
       if(typeof t==="string"&&!Object.prototype.hasOwnProperty.call(PRIMS,t)){
         var fn=side.resolveName(t,ns);
         if(fn)return {def:side.registry[fn].def,ns:side.registry[fn].ns,fn:fn};
       }
       if(t&&typeof t==="object"&&typeof t.type==="string"&&!Object.prototype.hasOwnProperty.call(PRIMS,t.type)&&["record","enum","fixed","array","map"].indexOf(t.type)<0){
         var fn2=side.resolveName(t.type,ns);
         if(fn2)return {def:side.registry[fn2].def,ns:side.registry[fn2].ns,fn:fn2};
       }
       return null;
     }
     function typeLabel(t){
       if(Array.isArray(t))return "union["+t.map(typeLabel).join(", ")+"]";
       if(typeof t==="string")return t;
       if(t&&t.logicalType)return t.type+"/"+t.logicalType;
       if(t&&(t.type==="record"||t.type==="enum"||t.type==="fixed"))return t.type+" "+t.name;
       return t?t.type:"?";
     }
     /* reader/writer sides swap per mode, so bind them explicitly: */
     function check(reader,writer,rSide,wSide,rNs,wNs,path,breaks,notes,visited){
       var rRef=deref(reader,rSide,rNs),wRef=deref(writer,wSide,wNs);
       var r=rRef?rRef.def:reader,w=wRef?wRef.def:writer;
       var rNs2=rRef?rRef.ns:rNs,wNs2=wRef?wRef.ns:wNs;
       if(Array.isArray(w)){
         w.forEach(function(branch,i){
           var subBreaks=[];
           check(reader,branch,rSide,wSide,rNs,wNs2,path,subBreaks,notes,visited);
           if(subBreaks.length)breaks.push(path+": writer union branch "+typeLabel(branch)+" cannot be read by reader "+typeLabel(reader)+" ("+subBreaks[0]+")");
         });
         return;
       }
       if(Array.isArray(r)){
         var ok=false,best=null;
         for(var i=0;i<r.length;i++){
           var sub=[];
           check(r[i],writer,rSide,wSide,rNs2,wNs,path,sub,notes,visited);
           if(!sub.length){ok=true;break;}
           if(!best)best=sub;
         }
         if(!ok)breaks.push(path+": writer type "+typeLabel(writer)+" matches no branch of reader union "+typeLabel(reader)+(best?" ("+best[0]+")":""));
         return;
       }
       var rt=typeof r==="string"?r:(r&&r.type),wt=typeof w==="string"?w:(w&&w.type);
       if(rt==="record"&&wt==="record"){
         var rFn=fullname(r.name,r.namespace||rNs2),wFn=fullname(w.name,w.namespace||wNs2);
         var aliases=(r.aliases||[]).map(function(a){return fullname(a,r.namespace||rNs2);});
         if(rFn!==wFn&&aliases.indexOf(wFn)<0){
           breaks.push(path+": record name changed '"+wFn+"' -> '"+rFn+"' with no alias on the reader record — readers cannot match the types (add aliases:[\""+wFn+"\"] to the new record if this is a rename)");
           return;
         }
         if(rFn!==wFn)notes.push(path+": record renamed '"+wFn+"' -> '"+rFn+"', matched via reader alias");
         var pair=rFn+"<="+wFn;
         if(visited[pair])return;
         visited[pair]=1;
         var wFields=Object.create(null);
         (w.fields||[]).forEach(function(f){wFields[f.name]=f;});
         var matchedWriter=Object.create(null);
         (r.fields||[]).forEach(function(rf){
           var wf=wFields[rf.name];
           if(!wf&&(rf.aliases||[]).length){
             for(var i=0;i<rf.aliases.length;i++)if(wFields[rf.aliases[i]]){wf=wFields[rf.aliases[i]];notes.push(path+"."+rf.name+": matched writer field '"+rf.aliases[i]+"' via reader alias");break;}
           }
           if(!wf){
             if(Object.prototype.hasOwnProperty.call(rf,"default"))
               notes.push(path+"."+rf.name+": reader field absent in writer, filled from its default "+JSON.stringify(rf.default));
             else
               breaks.push(path+"."+rf.name+": reader requires this field but the writer does not have it and the reader field has no default — add a default (e.g. [\"null\", T] with default null) to make this compatible");
             return;
           }
           matchedWriter[wf.name]=1;
           check(rf.type,wf.type,rSide,wSide,r.namespace||rNs2,w.namespace||wNs2,path+"."+rf.name,breaks,notes,visited);
         });
         (w.fields||[]).forEach(function(wf){
           if(!matchedWriter[wf.name])notes.push(path+"."+wf.name+": writer field not in reader — ignored by readers (safe to drop only once no reader needs it)");
         });
         return;
       }
       if(rt==="enum"&&wt==="enum"){
         var rFn2=fullname(r.name,r.namespace||rNs2),wFn2=fullname(w.name,w.namespace||wNs2);
         var eAliases=(r.aliases||[]).map(function(a){return fullname(a,r.namespace||rNs2);});
         if(rFn2!==wFn2&&eAliases.indexOf(wFn2)<0){breaks.push(path+": enum name changed '"+wFn2+"' -> '"+rFn2+"' with no alias");return;}
         var missing=(w.symbols||[]).filter(function(s){return (r.symbols||[]).indexOf(s)<0;});
         if(missing.length){
           if(r.default!=null)notes.push(path+": writer enum symbol(s) "+missing.join(", ")+" unknown to reader, resolved to reader default '"+r.default+"'");
           else breaks.push(path+": writer enum symbol(s) "+missing.join(", ")+" do not exist in the reader enum and the reader enum has no default — old readers will fail on those values");
         }
         return;
       }
       if(rt==="fixed"&&wt==="fixed"){if(r.size!==w.size){breaks.push(path+": fixed size changed "+w.size+" -> "+r.size);return;}
        checkDecimal(r,w,path,breaks);checkLogical(r,w,path,breaks);
         return;
       }
       if(rt==="array"&&wt==="array"){check(r.items,w.items,rSide,wSide,rNs2,wNs2,path+"[]",breaks,notes,visited);return;}
       if(rt==="map"&&wt==="map"){check(r.values,w.values,rSide,wSide,rNs2,wNs2,path+"{}",breaks,notes,visited);return;}if(Object.prototype.hasOwnProperty.call(PRIMS,rt)&&Object.prototype.hasOwnProperty.call(PRIMS,wt)){
        if(rt===wt){checkDecimal(r,w,path,breaks);checkLogical(r,w,path,breaks);return;}
         if((WIDEN[wt]||[]).indexOf(rt)>=0){
           notes.push(path+": type widened "+wt+" -> "+rt+" (reader accepts writer values)");
           return;
         }
         breaks.push(path+": writer type "+wt+" cannot be read as reader type "+rt+" (allowed widenings: int->long->float->double, string<->bytes; narrowing or unrelated changes break readers)");
         return;
       }
       breaks.push(path+": writer type "+typeLabel(writer)+" cannot be read as reader type "+typeLabel(reader));
     }
     function checkLogical(r,w,path,breaks){
      var rl=r&&typeof r==="object"?r.logicalType:null,wl=w&&typeof w==="object"?w.logicalType:null;
      if(rl==="decimal"||wl==="decimal")return; /* checkDecimal owns it */
      if(rl!==wl)breaks.push(path+": logical type changed "+(wl||"(none)")+" -> "+(rl||"(none)")+
        " — same wire type, different meaning (e.g. timestamp-millis vs timestamp-micros misreads every value by 1000x); treat as breaking");
    }
    function checkDecimal(r,w,path,breaks){
       var rDec=r&&typeof r==="object"&&r.logicalType==="decimal";
       var wDec=w&&typeof w==="object"&&w.logicalType==="decimal";
       if(rDec&&wDec){
         if((r.scale||0)!==(w.scale||0))breaks.push(path+": decimal scale changed "+(w.scale||0)+" -> "+(r.scale||0)+" — stored values would be misread by a factor of 10^"+Math.abs((r.scale||0)-(w.scale||0)));
         else if(r.precision<w.precision)breaks.push(path+": decimal precision shrank "+w.precision+" -> "+r.precision+" — writer values may overflow the reader");
       }else if(rDec!==wDec){
         breaks.push(path+": decimal logical type "+(wDec?"removed":"added")+" — bytes layout is the same but readers will interpret amounts differently; treat as breaking");
       }
     }
     function runMode(m){
       var breaks=[],notes=[];
       if(m==="BACKWARD")check(newSchema,oldSchema,nv,ov,"","",rootLabel(newSchema),breaks,notes,{});
       else check(oldSchema,newSchema,ov,nv,"","",rootLabel(oldSchema),breaks,notes,{});
       /* dedupe notes */
       notes=notes.filter(function(n,i){return notes.indexOf(n)===i;});
       return {pass:!breaks.length,breaks:breaks,notes:notes};
     }
     function rootLabel(s){return s&&s.name?s.name:"schema";}
     var back=runMode("BACKWARD"),fwd=runMode("FORWARD");
     var lines=["","--- Compatibility check (main input = NEW schema, second box = OLD schema) ---"];
     function detail(title,res){
       lines.push(title+": "+(res.pass?"PASS":"FAIL"));
       res.breaks.forEach(function(b){lines.push("  ✗ "+b);});
       res.notes.forEach(function(n){lines.push("  • "+n);});
       if(res.pass&&!res.notes.length)lines.push("  • No breaking changes found.");
     }
     if(mode==="BACKWARD"||mode==="none")detail("BACKWARD (new schema reads data written by old)",back);
     if(mode==="FORWARD"||mode==="none")detail("FORWARD (old schema reads data written by new)",fwd);
     if(mode==="FULL"){
       detail("BACKWARD (new schema reads data written by old)",back);
       detail("FORWARD (old schema reads data written by new)",fwd);
     }
     if(mode==="none"||mode==="FULL")
       lines.push("FULL (both directions): "+(back.pass&&fwd.pass?"PASS":"FAIL"));
     if(mode==="BACKWARD")lines.push("FORWARD would be: "+(fwd.pass?"PASS":"FAIL")+" (select FORWARD/FULL for reasons)");
     if(mode==="FORWARD")lines.push("BACKWARD would be: "+(back.pass?"PASS":"FAIL")+" (select BACKWARD/FULL for reasons)");
     lines.push("Rules applied: field added needs a default for BACKWARD; field removed needs a default on the old field for FORWARD; int->long->float->double and string<->bytes widen; enum symbols removed/added break the side that must read unknown symbols (unless that enum has a default); renames need aliases.");
     return lines.join("\n");
   }

   /* ---------- main ---------- */
   var direction=opt("ajDirection")||"auto";
   if(["auto","a2j","j2a"].indexOf(direction)<0)throw new Error("Direction must be auto, a2j or j2a, got '"+direction+"'.");
   var compatMode=opt("ajCompat")||"none";
   if(["none","BACKWARD","FORWARD","FULL"].indexOf(compatMode)<0)throw new Error("Compatibility mode must be none, BACKWARD, FORWARD or FULL, got '"+compatMode+"'.");
   var ajName=opt("ajName"),ajNs=opt("ajNamespace");
   if(ajName&&!NAME.test(ajName))throw new Error("Record name '"+ajName+"' is not a valid Avro name (must match [A-Za-z_][A-Za-z0-9_]*).");
   if(ajNs&&!/^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)*$/.test(ajNs))
     throw new Error("Namespace '"+ajNs+"' is not valid (dot-separated Avro names, e.g. com.example.orders).");
   var text=String(inp==null?"":inp).trim();
   if(!text)throw new Error("Paste an Avro schema or a JSON Schema to convert.");
   var parsed=parseJson(text,"Input");
   var dir=direction==="auto"?detect(parsed):direction;
   var converted,newAvro;
   if(dir==="a2j"){
     converted=avroToJson(parsed);
     newAvro=parsed;
   }else{
     newAvro=jsonToAvro(parsed,{name:ajName||null,namespace:ajNs||null});
     converted=newAvro;
   }
   var out=JSON.stringify(converted,null,2);
   var oldText=opt("optB");
   if(compatMode!=="none"&&!oldText)
     throw new Error("Compatibility mode "+compatMode+" is selected but the previous (OLD) schema box is empty — paste the old Avro schema there, or set the mode to none.");
   if(oldText){
     var oldParsed=parseJson(oldText,"Previous (old) schema");
     var oldDir=detect(oldParsed);
     var oldAvro=oldDir==="a2j"?oldParsed:jsonToAvro(oldParsed,{});
     out+="\n"+compatReport(newAvro,oldAvro,compatMode);
   }
   return out;
 }});
