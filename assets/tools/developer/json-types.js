/* Stackpile tool: json-types (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("json-types",{id:"json-types",cat:"Developer",name:"JSON → Types — All Languages",desc:"Infer types from a JSON sample — or merge several samples (paste an array of objects) so optional fields and mixed types are caught — and generate TypeScript, Zod, Python (dataclass, Pydantic or TypedDict), Go, Rust (serde), C#, Java (class or record), Kotlin, Swift (Codable) or Dart. Nested objects become their own named types. Inference written in-house in this tab; the multi-target pattern follows quicktype (Apache-2.0).",
 sample:'[{"order_id": 1024, "customer": "Asha Rao", "total": 499.5, "paid": true, "tags": ["priority"], "address": {"city": "Hyderabad", "pin": "500081"}}, {"order_id": 1025, "customer": "Ravi", "total": 120.0, "paid": false, "tags": [], "address": {"city": "Pune", "pin": "411001"}, "coupon": "DIWALI10"}]',
 extras:'<div class="row"><div><label class="f" for="jtTarget">Target language</label><select id="jtTarget"><option value="typescript">TypeScript interface</option><option value="zod">TypeScript + Zod schema</option><option value="pydantic">Python — Pydantic model</option><option value="dataclass">Python — dataclass</option><option value="typeddict">Python — TypedDict</option><option value="go">Go struct</option><option value="rust">Rust struct (serde)</option><option value="csharp">C# class</option><option value="java">Java class (getters/setters)</option><option value="javarecord">Java record</option><option value="kotlin">Kotlin data class</option><option value="swift">Swift struct (Codable)</option><option value="dart">Dart class (fromJson / toJson)</option></select></div><div><label class="f" for="jtName">Root type name</label><input type="text" id="jtName" value="Root"></div></div>',
 run:function(inp){
   var data;try{data=JSON.parse(inp);}catch(e){throw new Error("Input must be valid JSON: "+e.message);}
   var samples=Array.isArray(data)?data:[data];
   samples=samples.filter(function(s){return s&&typeof s==="object"&&!Array.isArray(s);});
   if(!samples.length)throw new Error("Paste a JSON object, or an array of objects to merge several samples.");
   var target=($("jtTarget")&&$("jtTarget").value)||"typescript";
   var rootName=(($("jtName")&&$("jtName").value)||"Root").trim()||"Root";
   function kindOf(v){if(v===null)return "null";if(Array.isArray(v))return "array";var t=typeof v;if(t==="number")return v%1===0?"int":"float";if(t==="boolean")return "bool";if(t==="string")return "string";return "object";}
   function buildDesc(v){
     var k=kindOf(v),d={prim:{},obj:null,arr:null};
     if(k==="array"){var ed=null;v.forEach(function(el){ed=ed?mergeDesc(ed,buildDesc(el)):buildDesc(el);});d.arr=ed||{prim:{string:1},obj:null,arr:null};return d;}
     if(k==="object"){var o={n:1,fields:{}};Object.keys(v).forEach(function(key){o.fields[key]={d:buildDesc(v[key]),c:1};});d.obj=o;return d;}
     d.prim[k]=1;return d;
   }
   function mergeDesc(a,b){
     var d={prim:{},obj:null,arr:null};
     Object.keys(a.prim).forEach(function(k){d.prim[k]=1;});Object.keys(b.prim).forEach(function(k){d.prim[k]=1;});
     if(a.obj&&b.obj){var o={n:a.obj.n+b.obj.n,fields:{}};Object.keys(a.obj.fields).forEach(function(k){o.fields[k]={d:a.obj.fields[k].d,c:a.obj.fields[k].c};});Object.keys(b.obj.fields).forEach(function(k){if(o.fields[k]){o.fields[k]={d:mergeDesc(o.fields[k].d,b.obj.fields[k].d),c:o.fields[k].c+b.obj.fields[k].c};}else o.fields[k]={d:b.obj.fields[k].d,c:b.obj.fields[k].c};});d.obj=o;}
     else d.obj=a.obj||b.obj;
     if(a.arr&&b.arr)d.arr=mergeDesc(a.arr,b.arr);else d.arr=a.arr||b.arr;
     return d;
   }
   var rootDesc=null;samples.forEach(function(s){rootDesc=rootDesc?mergeDesc(rootDesc,buildDesc(s)):buildDesc(s);});
   if(!rootDesc.obj)throw new Error("The samples must be JSON objects.");
   function pascal(s){return s.replace(/[^A-Za-z0-9]+(.)/g,function(m,c){return c.toUpperCase();}).replace(/^[^A-Za-z]*/,"").replace(/^(.)/,function(c){return c.toUpperCase();})||"Field";}
   function camel(s){var p=pascal(s);return p.charAt(0).toLowerCase()+p.slice(1);}
   function singular(s){return s.length>1&&/s$/.test(s)&&!/ss$/.test(s)?s.slice(0,-1):s;}
   var namedTypes=[],usedNames={};
   function registerType(desc,hint){
     var base=pascal(singular(hint)),name=base,n=2;
     var sig=desc.obj?Object.keys(desc.obj.fields).sort().join(","):"";
     while(usedNames[name]&&usedNames[name]!==sig){name=base+(n++);}
     if(!usedNames[name]){usedNames[name]=sig;var entry={name:name,obj:desc.obj};namedTypes.push(entry);Object.keys(desc.obj.fields).forEach(function(k){var f=desc.obj.fields[k];walkRegister(f.d,k,f.d.arr&&f.d.arr.obj);});}
     return name;
   }
   function walkRegister(d,hint,isArrObj){if(d.obj)registerType(d,hint);if(d.arr)walkRegister(d.arr,hint,false);}
   Object.keys(rootDesc.obj.fields).forEach(function(k){var f=rootDesc.obj.fields[k];walkRegister(f.d,k);});
   var PRIM={typescript:{int:"number",float:"number",bool:"boolean",string:"string"},pydantic:{int:"int",float:"float",bool:"bool",string:"str"},dataclass:{int:"int",float:"float",bool:"bool",string:"str"},typeddict:{int:"int",float:"float",bool:"bool",string:"str"},go:{int:"int64",float:"float64",bool:"bool",string:"string"},rust:{int:"i64",float:"f64",bool:"bool",string:"String"},csharp:{int:"long",float:"double",bool:"bool",string:"string"},java:{int:"Long",float:"Double",bool:"Boolean",string:"String"},javarecord:{int:"Long",float:"Double",bool:"Boolean",string:"String"},kotlin:{int:"Long",float:"Double",bool:"Boolean",string:"String"},swift:{int:"Int",float:"Double",bool:"Bool",string:"String"},dart:{int:"int",float:"double",bool:"bool",string:"String"}};
   function primKinds(d){var ks=Object.keys(d.prim).filter(function(k){return k!=="null";});if(ks.indexOf("int")>=0&&ks.indexOf("float")>=0)ks=ks.filter(function(k){return k!=="int";});return ks;}
   function baseType(d,hint){
     var pk=primKinds(d),hasObj=!!d.obj,hasArr=!!d.arr,shapes=pk.length+(hasObj?1:0)+(hasArr?1:0);
     var pyT=(target==="pydantic"||target==="dataclass"||target==="typeddict")?"pydantic":target;
     if(shapes>1){
       if(target==="typescript")return pk.map(function(k){return PRIM.typescript[k];}).concat(hasObj?[registerType(d,hint)]:[]).concat(hasArr?[baseType(d.arr,hint)+"[]"]:[]).join(" | ");
       if(target==="zod")return "z.any() /* mixed types across samples — narrow this by hand */";
       if(pyT==="pydantic")return "Any";
       if(target==="go")return "interface{}";
       if(target==="rust")return "serde_json::Value";
       if(target==="csharp"||target==="java"||target==="javarecord")return "Object";
       if(target==="kotlin")return "Any";
       if(target==="swift")return "String /* mixed types across samples — model this properly before shipping */";
       if(target==="dart")return "dynamic";
       return "any";
     }
     if(hasObj){var nm=registerType(d,hint);return target==="zod"?nm+"Schema":nm;}
     if(hasArr){var inner=baseType(d.arr,singular(hint));var unionInner=primKinds(d.arr).length+(d.arr.obj?1:0)+(d.arr.arr?1:0)>1;
       if(target==="typescript")return (unionInner?"("+inner+")":inner)+"[]";
       if(target==="zod")return "z.array("+inner+")";
       if(pyT==="pydantic")return "list["+inner+"]";
       if(target==="go")return "[]"+inner;
       if(target==="rust")return "Vec<"+inner+">";
       if(target==="csharp"||target==="java"||target==="javarecord"||target==="kotlin")return "List<"+inner+">";
       if(target==="swift")return "["+inner+"]";
       if(target==="dart")return "List<"+inner+">";
       return inner+"[]";}
     if(pk.length===1){if(target==="zod")return {int:"z.number()",float:"z.number()",bool:"z.boolean()",string:"z.string()"}[pk[0]];return PRIM[pyT==="pydantic"?target:target][pk[0]]||PRIM.typescript[pk[0]];}
     if(target==="zod")return "z.null()";
     return pyT==="pydantic"?"Any":target==="go"?"interface{}":target==="rust"?"serde_json::Value":"string";
   }
   function fieldType(f,hint){
     var absent=f.c<(f._n||1),hasNull=!!f.d.prim["null"];
     var d2={prim:{},obj:f.d.obj,arr:f.d.arr};Object.keys(f.d.prim).forEach(function(k){if(k!=="null")d2.prim[k]=1;});
     var t=baseType(d2,hint),opt=absent||hasNull;
     return {t:t,opt:opt,nullable:hasNull};
   }
   function fieldsOf(obj){return Object.keys(obj.fields).map(function(k){var f=obj.fields[k];f._n=obj.n;var ft=fieldType(f,k);return {key:k,name:pascal(k),camel:camel(k),t:ft.t,opt:ft.opt,nullable:ft.nullable};});}
   var out=[];
   function emit(name,obj,isRoot){
     var fields=fieldsOf(obj);
     if(target==="typescript"){
       out.push((isRoot?"export ":"")+"interface "+name+" {");
       fields.forEach(function(f){out.push("  "+f.key+(f.opt?"?":"")+": "+f.t+(f.nullable?" | null":"")+";");});
       out.push("}","");
     }else if(target==="zod"){
       out.push("export const "+name+"Schema = z.object({");
       fields.forEach(function(f){var z=f.t;if(f.nullable)z="z.nullable("+z+")";if(f.opt)z=z+".optional()";out.push("  "+f.key+": "+z+",");});
       out.push("});","export type "+name+" = z.infer<typeof "+name+"Schema>;","");
     }else if(target==="pydantic"||target==="dataclass"||target==="typeddict"){
       var sorted=fields.slice().sort(function(a,b){return (a.opt?1:0)-(b.opt?1:0);});
       if(target==="dataclass")out.push("@dataclass");
       if(target==="typeddict")out.push("class "+name+"(TypedDict):");
       else out.push("class "+name+(target==="pydantic"?"(BaseModel):":":"));
       if(target!=="typeddict"&&!sorted.length)out.push("    pass");
       sorted.forEach(function(f){
         if(target==="typeddict")out.push("    "+f.key+": "+(f.opt?"NotRequired["+f.t+"]":f.t));
         else if(f.opt)out.push("    "+f.key+": Optional["+f.t+"] = None");
         else out.push("    "+f.key+": "+f.t);
       });
       out.push("");
     }else if(target==="go"){
       out.push("type "+name+" struct {");
       fields.forEach(function(f){var t=f.t;if(f.opt&&t.indexOf("[]")!==0&&t.indexOf("interface")!==0)t="*"+t;out.push("\t"+f.name+" "+t+" `json:\""+f.key+(f.opt?",omitempty":"")+"\"`");});
       out.push("}","");
     }else if(target==="rust"){
       out.push("#[derive(Debug, Clone, Serialize, Deserialize)]","pub struct "+name+" {");
       fields.forEach(function(f){if(f.key!==f.key.toLowerCase()||/[^a-z0-9_]/.test(f.key))out.push("    #[serde(rename = \""+f.key+"\")]");out.push("    pub "+f.key.replace(/[^A-Za-z0-9_]/g,"_")+": "+(f.opt?"Option<"+f.t+">":f.t)+",");});
       out.push("}","");
     }else if(target==="csharp"){
       out.push("public class "+name,"{");
       fields.forEach(function(f){if(f.name.toLowerCase()!==f.key.toLowerCase()&&pascal(f.key)!==f.key)out.push("    [JsonPropertyName(\""+f.key+"\")]");out.push("    public "+f.t+(f.opt?"?":"")+" "+f.name+" { get; set; }");});
       out.push("}","");
     }else if(target==="java"){
       out.push("public class "+name+" {");
       fields.forEach(function(f){out.push("    private "+f.t+" "+f.camel+";");});
       fields.forEach(function(f){out.push("    public "+f.t+" get"+f.name+"() { return "+f.camel+"; }","    public void set"+f.name+"("+f.t+" "+f.camel+") { this."+f.camel+" = "+f.camel+"; }");});
       out.push("}","");
     }else if(target==="javarecord"){
       out.push("public record "+name+"(");
       fields.forEach(function(f,i){out.push("    "+f.t+" "+f.camel+(i<fields.length-1?",":""));});
       out.push(") {}","");
     }else if(target==="kotlin"){
       out.push("data class "+name+"(");
       fields.forEach(function(f,i){out.push("    val "+f.camel+": "+f.t+(f.opt?"?":"")+(f.opt?" = null":"")+(i<fields.length-1?",":""));});
       out.push(")","");
     }else if(target==="swift"){
       out.push("struct "+name+": Codable {");
       fields.forEach(function(f){out.push("    let "+f.camel+": "+f.t+(f.opt?"?":""));});
       var renamed=fields.filter(function(f){return f.camel!==f.key;});
       if(renamed.length){out.push("","    enum CodingKeys: String, CodingKey {");renamed.forEach(function(f){out.push("        case "+f.camel+" = \""+f.key+"\"");});fields.filter(function(f){return f.camel===f.key;}).forEach(function(f){out.push("        case "+f.camel);});out.push("    }");}
       out.push("}","");
     }else if(target==="dart"){
       out.push("class "+name+" {");
       fields.forEach(function(f){out.push("  final "+f.t+(f.opt?"?":"")+" "+f.camel+";");});
       out.push("","  "+name+"({"+fields.map(function(f){return (f.opt?"this."+f.camel:"required this."+f.camel);}).join(", ")+"});","");
       out.push("  factory "+name+".fromJson(Map<String, dynamic> json) => "+name+"(");
       fields.forEach(function(f,i){out.push("        "+f.camel+": json['"+f.key+"'] as "+f.t+(f.opt?"?":"")+(i<fields.length-1?",":""));});
       out.push("      );","","  Map<String, dynamic> toJson() => {");
       fields.forEach(function(f,i){out.push("        '"+f.key+"': "+f.camel+(i<fields.length-1?",":""));});
       out.push("      };","}","");
     }
   }
   namedTypes.slice().reverse().forEach(function(nt){emit(nt.name,nt.obj,false);});
   emit(rootName,rootDesc.obj,true);
   var heads={pydantic:"from pydantic import BaseModel\nfrom typing import Any, Optional\n",dataclass:"from dataclasses import dataclass\nfrom typing import Any, Optional\n",typeddict:"from typing import Any, TypedDict\nfrom typing_extensions import NotRequired  # typing.NotRequired on Python 3.11+\n",zod:"import { z } from \"zod\";\n",rust:"use serde::{Serialize, Deserialize};\n",csharp:"using System.Text.Json.Serialization;\n// Nullable reference types assumed (C# 8+); value types get ? when optional.\n",java:"import java.util.List;\n",javarecord:"import java.util.List;\n",kotlin:"// Pair with kotlinx.serialization (@Serializable) or Jackson annotations as your stack needs.\n",dart:"// Null-safe Dart. Nested fromJson calls are simplified to casts — wire the nested factories for production.\n"};
   var cmt=(target==="pydantic"||target==="dataclass"||target==="typeddict")?"# ":"// ";
   var notes=[cmt+"Inferred from "+samples.length+" sample(s). Fields missing from some samples are optional;",cmt+"fields whose type changed between samples are unions (or Any/interface{} where the",cmt+"target has no union). Check names, then rename "+rootName+" to your domain type."];
   var head=heads[target]?heads[target]+"\n":"";
   return head+out.join("\n")+"\n"+notes.join("\n");
 }});
