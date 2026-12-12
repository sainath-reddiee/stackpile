/* Stackpile tool: json-xml (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("json-xml",{id:"json-xml",cat:"Data & Formats",name:"JSON → XML",desc:"Convert JSON to XML for legacy integrations, SOAP-adjacent payloads and config files.",
 sample:'{"order":{"id":1024,"total":249.5}}',
 run:function(inp){
   var obj;try{obj=JSON.parse(inp);}catch(e){throw new Error("Input must be valid JSON: "+e.message);}
   var renamed=[];
   function tag(s){
     var orig=String(s),t=orig.replace(/[^A-Za-z0-9_.-]/g,"_");
     if(/^[0-9.-]/.test(t))t="_"+t;
     if(/^xml/i.test(t))t="_"+t;
     if(t!==orig)renamed.push(orig+" → "+t);
     return t;
   }
   function xe(v){return String(v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}
   function x(name,v){
     var t=tag(name);
     if(Array.isArray(v))return v.map(function(i){return x(name,i);}).join("");
     if(v===null)return "<"+t+' nil="true"></'+t+">";
     if(v&&typeof v==="object")return "<"+t+">"+Object.keys(v).map(function(k){return x(k,v[k]);}).join("")+"</"+t+">";
     return "<"+t+">"+xe(v)+"</"+t+">";
   }
   var body;
   if(obj&&typeof obj==="object"&&!Array.isArray(obj)&&Object.keys(obj).length===1){
     var root=Object.keys(obj)[0];body=x(root,obj[root]);
   }else body=x("root",obj);
   var out='<?xml version="1.0" encoding="UTF-8"?>\n'+body;
   if(renamed.length)out+="\n<!-- Element names sanitised to valid XML names: "+renamed.join(", ")+" -->";
   return out;
 }});
