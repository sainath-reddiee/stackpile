/* Stackpile tool: yaml-xml (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("yaml-xml",{id:"yaml-xml",cat:"Data & Formats",name:"YAML → XML",desc:"Convert YAML to XML: maps become nested elements, lists become repeated <item> elements under their key, scalars become text. Attribute-style data has no YAML equivalent here, so everything is elements — predictable output your pipelines can rely on.",
 sample:"name: nightly_etl\nretries: 2\ntags:\n  - etl\n  - nightly\nowner:\n  team: data",
 extras:'<label class="f" for="yxRoot">Root element name</label><input type="text" id="yxRoot" value="root">',
 run:function(inp){
   var obj=SPX.parseYAML(inp);
   function tagName(k){
     var t=String(k).replace(/[^a-zA-Z0-9_.-]/g,"_");
     if(!/^[a-zA-Z_]/.test(t))t="_"+t;
     return t;
   }
   function escX(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}
   function conv(v,key,ind){
     var pad=new Array(ind+1).join("  "),tag=tagName(key);
     if(Array.isArray(v)){
       if(!v.length)return pad+"<"+tag+" />";
       return pad+"<"+tag+">\n"+v.map(function(x){return conv(x,"item",ind+1);}).join("\n")+"\n"+pad+"</"+tag+">";
     }
     if(v&&typeof v==="object"){
       var keys=Object.keys(v);
       if(!keys.length)return pad+"<"+tag+" />";
       return pad+"<"+tag+">\n"+keys.map(function(k){return conv(v[k],k,ind+1);}).join("\n")+"\n"+pad+"</"+tag+">";
     }
     if(v===null)return pad+"<"+tag+" />";
     return pad+"<"+tag+">"+escX(v)+"</"+tag+">";
   }
   var root=((($("yxRoot")&&$("yxRoot").value)||"root").trim())||"root";
   if(obj&&typeof obj==="object"&&!Array.isArray(obj)){
     var keys=Object.keys(obj);
     return "<"+tagName(root)+">\n"+keys.map(function(k){return conv(obj[k],k,1);}).join("\n")+"\n</"+tagName(root)+">";
   }
   return conv(obj,root,0);
 }});
