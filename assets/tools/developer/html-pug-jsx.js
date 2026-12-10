/* Stackpile tool: html-pug-jsx (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("html-pug-jsx",{id:"html-pug-jsx",cat:"Developer",name:"HTML → Pug / JSX Converter",desc:"Convert an HTML fragment to Pug (the indentation-based template syntax) or to JSX (class → className, for → htmlFor, inline styles → style objects, void elements self-closed, comments → JSX comments). Structural conversion only: event-handler attributes and exotic style values need a hand pass afterwards, and the tool says so on the result.",
 sample:"<div class=\"card active\" id=\"main\"><h1>Hello</h1><img src=\"a.png\" alt=\"A\"><!-- note --><p style=\"color: red\">Text</p></div>",
 extras:'<label class="f" for="hpMode">Target</label><select id="hpMode"><option value="pug">Pug</option><option value="jsx">JSX</option></select>',
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some HTML first.");
   var mode=($("hpMode")&&$("hpMode").value)||"pug";
   var doc=new DOMParser().parseFromString(inp,"text/html");
   var VOID={area:1,base:1,br:1,col:1,embed:1,hr:1,img:1,input:1,link:1,meta:1,source:1,track:1,wbr:1};
   function kids(el){var out=[];for(var i=0;i<el.childNodes.length;i++)out.push(el.childNodes[i]);return out;}
   if(mode==="pug"){
     var lines=[];
     function walkPug(node,depth){
       var pad=new Array(depth+1).join("  ");
       if(node.nodeType===3){var t=node.nodeValue.replace(/\s+/g," ").trim();if(t)lines.push(pad+"| "+t);return;}
       if(node.nodeType===8){lines.push(pad+"// "+node.nodeValue.trim());return;}
       if(node.nodeType!==1)return;
       var tag=node.tagName.toLowerCase();
       var sel=tag,attrs=[];
       for(var i=0;i<node.attributes.length;i++){
         var a=node.attributes[i];
         if(a.name==="id")sel+="#"+a.value;
         else if(a.name==="class")sel+="."+a.value.trim().split(/\s+/).join(".");
         else attrs.push(a.name+'="'+a.value.replace(/"/g,"&quot;")+'"');
       }
       if(sel===tag&&tag==="div")sel="div";
       var head=sel+(attrs.length?"("+attrs.join(" ")+")":"");
       var childNodes=kids(node);
       var onlyText=childNodes.length===1&&childNodes[0].nodeType===3;
       if(onlyText){lines.push(pad+head+" "+childNodes[0].nodeValue.replace(/\s+/g," ").trim());return;}
       lines.push(pad+head);
       childNodes.forEach(function(c){walkPug(c,depth+1);});
     }
     kids(doc.body).forEach(function(c){walkPug(c,0);});
     return lines.join("\n");
   }
   function jsxAttrs(el){
     var out=[];
     for(var i=0;i<el.attributes.length;i++){
       var a=el.attributes[i],name=a.name;
       if(name==="class")name="className";
       else if(name==="for")name="htmlFor";
       else if(name==="tabindex")name="tabIndex";
       else if(name==="colspan")name="colSpan";
       else if(name==="rowspan")name="rowSpan";
       if(name==="style"){
         var pairs=a.value.split(";").map(function(p){return p.trim();}).filter(Boolean).map(function(p){
           var ci=p.indexOf(":");if(ci<0)return null;
           var prop=p.slice(0,ci).trim().replace(/-([a-z])/g,function(m,c){return c.toUpperCase();});
           return prop+": '"+p.slice(ci+1).trim().replace(/'/g,"\\'")+"'";
         }).filter(Boolean);
         out.push("style={{"+pairs.join(", ")+"}}");
       }
       else out.push(name+'="'+a.value.replace(/"/g,"&quot;")+'"');
     }
     return out.length?" "+out.join(" "):"";
   }
   var jl=[];
   function walkJsx(node,depth){
     var pad=new Array(depth+1).join("  ");
     if(node.nodeType===3){var t=node.nodeValue.replace(/\s+/g," ").trim();if(t)jl.push(pad+t.replace(/</g,"{'<'}"));return;}
     if(node.nodeType===8){jl.push(pad+"{/* "+node.nodeValue.trim()+" */}");return;}
     if(node.nodeType!==1)return;
     var tag=node.tagName.toLowerCase();
     var open="<"+tag+jsxAttrs(node);
     var childNodes=kids(node);
     if(VOID[tag]){jl.push(pad+open+" />");return;}
     if(!childNodes.length){jl.push(pad+open+"></"+tag+">");return;}
     if(childNodes.length===1&&childNodes[0].nodeType===3){jl.push(pad+open+">"+childNodes[0].nodeValue.replace(/\s+/g," ").trim()+"</"+tag+">");return;}
     jl.push(pad+open+">");
     childNodes.forEach(function(c){walkJsx(c,depth+1);});
     jl.push(pad+"</"+tag+">");
   }
   kids(doc.body).forEach(function(c){walkJsx(c,0);});
   return jl.join("\n")+"\n\n// Basic conversion: check event attributes (onclick etc. need camelCase handlers in real JSX) and any style values with special characters.";
 }});
