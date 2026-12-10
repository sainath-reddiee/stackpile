/* Stackpile tool: json5-tool (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("json5-tool",{id:"json5-tool",cat:"Data & Formats",name:"JSON5 Validator & Converter",desc:"Validate JSON5 — the relaxed JSON humans actually write (comments, unquoted keys, single quotes, trailing commas, hex numbers) — and convert it to strict JSON. Every relaxation that had to be normalised is listed under the result. NaN and Infinity have no strict-JSON form, so they become null and are called out.",
 sample:"{\n  // nightly job\n  warehouse: 'COMPUTE_WH',\n  retries: 0x3,\n  ratio: .5,\n  tags: ['etl', 'nightly',],\n}",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some JSON5 first.");
   var notes=[],s=inp,i=0,n=s.length,out="";
   function noteOnce(msg){if(notes.indexOf(msg)<0)notes.push(msg);}
   while(i<n){
     var c=s.charAt(i);
     if(c==="/"&&s.charAt(i+1)==="/"){while(i<n&&s.charAt(i)!=="\n")i++;noteOnce("comments removed");continue;}
     if(c==="/"&&s.charAt(i+1)==="*"){var e=s.indexOf("*/",i+2);i=e<0?n:e+2;noteOnce("comments removed");continue;}
     if(c==='"'){
       var str=c;i++;
       while(i<n){var ch=s.charAt(i);str+=ch;if(ch==="\\"){str+=s.charAt(i+1)||"";i+=2;continue;}if(ch===c){i++;break;}i++;}
       out+=str;continue;
     }
     if(c==="'"){
       var inner="";i++;
       while(i<n){var ch2=s.charAt(i);if(ch2==="\\"){var nx=s.charAt(i+1);if(nx==="'")inner+="'";else if(nx==="n")inner+="\n";else if(nx==="t")inner+="\t";else if(nx==="r")inner+="\r";else inner+=nx;i+=2;continue;}if(ch2==="'"){i++;break;}if(ch2==='"')inner+='\\"';else inner+=ch2;i++;}
       out+='"'+inner.replace(/\n/g,"\\n")+'"';
       noteOnce("single-quoted strings converted");
       continue;
     }
     out+=c;i++;
   }
   var t=out;
   t=t.replace(/([{,]\s*)([A-Za-z_$][A-Za-z0-9_$]*)(\s*:)/g,function(m,p1,k,p3){noteOnce("unquoted keys quoted");return p1+'"'+k+'"'+p3;});
   t=t.replace(/,\s*([}\]])/g,function(m,p){noteOnce("trailing commas removed");return p;});
   t=t.replace(/:\s*0x([0-9a-fA-F]+)/g,function(m,h){noteOnce("hex numbers converted to decimal");return ": "+parseInt(h,16);});
   t=t.replace(/:\s*\+?(\.\d+)/g,function(m,d){noteOnce("leading-dot numbers normalised");return ": 0"+d;});
   t=t.replace(/:\s*\+(\d)/g,": $1");
   t=t.replace(/\bNaN\b/g,function(){noteOnce("NaN has no strict JSON form — written as null");return "null";});
   t=t.replace(/-?\bInfinity\b/g,function(){noteOnce("Infinity has no strict JSON form — written as null");return "null";});
   var obj;
   try{obj=JSON.parse(t);}
   catch(e){throw new Error("Still not valid after JSON5 normalisation: "+e.message);}
   return JSON.stringify(obj,null,2)+(notes.length?"\n\n— JSON5 relaxations normalised —\n"+notes.map(function(x){return "• "+x;}).join("\n"):"\n\n(No relaxations needed — this was already strict JSON.)");
 }});
