/* Stackpile tool: code-highlight (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("code-highlight",{id:"code-highlight",cat:"Developer",name:"Syntax Highlighter — Code to HTML",desc:"Turn a code snippet into a self-contained highlighted HTML block (inline styles, no CSS file needed) for docs, READMEs and blog posts: keywords, strings, comments and numbers coloured for JavaScript, CSS or HTML. A conservative tokenizer, not a full parser — exotic syntax may colour approximately.",
 sample:"// nightly check\nfunction ready(wh) {\n  return wh === \"COMPUTE_WH\" && count > 0;\n}",
 extras:'<label class="f" for="chLang">Language</label><select id="chLang"><option value="js">JavaScript</option><option value="css">CSS</option><option value="html">HTML</option></select>',
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some code first.");
   var lang=($("chLang")&&$("chLang").value)||"js";
   function escH(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
   function span(color,s){return '<span style="color:'+color+'">'+escH(s)+"</span>";}
   var out="",i=0,n=inp.length;
   if(lang==="html"){
     var re=/<!--[\s\S]*?-->|<\/?[a-zA-Z][^>]*>|[^<]+/g,m;
     while((m=re.exec(inp))!==null){
       var tok=m[0];
       if(tok.indexOf("<!--")===0)out+=span("#6a737d",tok);
       else if(tok.charAt(0)==="<")out+=span("#22863a",tok);
       else out+=escH(tok);
     }
     return '<pre style="background:#0d1117;color:#e6edf3;padding:14px;border-radius:10px;overflow:auto;font:13px/1.5 ui-monospace,Menlo,Consolas,monospace">'+out+"</pre>";
   }
   if(lang==="css"){
     var reC=/\/\*[\s\S]*?\*\/|[{}]|[^:;{}]+(?=\s*:)|:[^;{}]+|;/g,mc;
     var inBlock=false;
     while((mc=reC.exec(inp))!==null){
       var tc=mc[0];
       if(tc.indexOf("/*")===0)out+=span("#6a737d",tc);
       else if(tc==="{"){inBlock=true;out+=escH(tc);}
       else if(tc==="}"){inBlock=false;out+=escH(tc);}
       else if(inBlock&&tc.charAt(0)===":")out+=span("#79c0ff",tc);
       else if(inBlock)out+=span("#7ee787",tc);
       else out+=span("#ffa657",tc);
     }
     return '<pre style="background:#0d1117;color:#e6edf3;padding:14px;border-radius:10px;overflow:auto;font:13px/1.5 ui-monospace,Menlo,Consolas,monospace">'+out+"</pre>";
   }
   var KW={break:1,case:1,catch:1,class:1,const:1,continue:1,debugger:1,default:1,delete:1,do:1,else:1,export:1,extends:1,finally:1,for:1,function:1,if:1,import:1,in:1,instanceof:1,let:1,new:1,return:1,super:1,switch:1,this:1,throw:1,try:1,typeof:1,var:1,void:1,while:1,with:1,yield:1,async:1,await:1,of:1,static:1,get:1,set:1,null:1,true:1,false:1,undefined:1};
   while(i<n){
     var c=inp.charAt(i);
     if(c==="/"&&inp.charAt(i+1)==="/"){var e1=inp.indexOf("\n",i);if(e1<0)e1=n;out+=span("#6a737d",inp.slice(i,e1));i=e1;continue;}
     if(c==="/"&&inp.charAt(i+1)==="*"){var e2=inp.indexOf("*/",i+2);e2=e2<0?n:e2+2;out+=span("#6a737d",inp.slice(i,e2));i=e2;continue;}
     if(c==='"'||c==="'"||c==="`"){
       var q=c,j=i+1;
       while(j<n){if(inp.charAt(j)==="\\"){j+=2;continue;}if(inp.charAt(j)===q){j++;break;}j++;}
       out+=span("#a5d6ff",inp.slice(i,j));i=j;continue;
     }
     if(/[0-9]/.test(c)){var mnum=inp.slice(i).match(/^\d[\d._xobea-fA-F]*/);out+=span("#79c0ff",mnum[0]);i+=mnum[0].length;continue;}
     if(/[A-Za-z_$]/.test(c)){
       var mw=inp.slice(i).match(/^[A-Za-z_$][A-Za-z0-9_$]*/)[0];
       out+=KW[mw]?span("#ff7b72",mw):escH(mw);
       i+=mw.length;continue;
     }
     out+=escH(c);i++;
   }
   return '<pre style="background:#0d1117;color:#e6edf3;padding:14px;border-radius:10px;overflow:auto;font:13px/1.5 ui-monospace,Menlo,Consolas,monospace">'+out+"</pre>";
 }});
