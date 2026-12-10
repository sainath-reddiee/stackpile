/* Stackpile tool: scss-format (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("scss-format",{id:"scss-format",cat:"Developer",name:"SCSS / LESS Formatter",desc:"Re-indent nested stylesheets — SCSS and LESS: selectors and at-rules opened by braces, one declaration per line, nesting preserved at 2-space steps. Variables, mixins and & selectors pass through untouched.",
 sample:".card{color:#333;.title{font-size:20px;margin:0}&:hover{color:#000}}",
 run:function(inp){
   var s=inp;if(!s.trim())throw new Error("Paste some SCSS or LESS first.");
   var chunks=[],cur="",i=0,n=s.length;
   while(i<n){
     var c=s.charAt(i);
     if(c==='"'||c==="'"){var q=c,j=i+1;while(j<n){if(s.charAt(j)==="\\"){j+=2;continue;}if(s.charAt(j)===q)break;j++;}cur+=s.slice(i,Math.min(j+1,n));i=j+1;continue;}
     if(c==="/"&&s.charAt(i+1)==="*"){var e=s.indexOf("*/",i+2);if(e<0)e=n-2;cur+=s.slice(i,e+2);i=e+2;continue;}
     if(c==="/"&&s.charAt(i+1)==="/"&&(i===0||s.charAt(i-1)!==":")){var e2=s.indexOf("\n",i);if(e2<0)e2=n;chunks.push({k:"raw",v:s.slice(i,e2).trim()});i=e2;continue;}
     if(c==="{"||c==="}"||c===";"){chunks.push({k:c,v:cur});cur="";i++;continue;}
     cur+=c;i++;
   }
   if(cur.trim())chunks.push({k:";",v:cur});
   var out=[],indent=0;
   function normDecl(t){return t.replace(/\s+/g," ").replace(/\s*:\s*/,": ").replace(/\s*,\s*/g,", ").trim();}
   chunks.forEach(function(ch){
     var pad=new Array(indent+1).join("  "),txt=ch.v.replace(/\s+/g," ").trim();
     if(ch.k==="{"){out.push(pad+txt+" {");indent++;}
     else if(ch.k==="}"){indent=Math.max(0,indent-1);if(txt)out.push(new Array(indent+2).join(" ")+normDecl(txt)+";");out.push(new Array(indent+1).join("  ")+"}");}
     else if(ch.k==="raw"){out.push(pad+ch.v);}
     else if(txt)out.push(pad+normDecl(txt)+";");
   });
   return out.join("\n");
 }});
