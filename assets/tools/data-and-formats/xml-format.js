/* Stackpile tool: xml-format (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("xml-format",{id:"xml-format",cat:"Data & Formats",name:"XML Formatter",desc:"Indent XML so configs, SOAP payloads and RSS feeds are readable again.",
 sample:"<catalog><book id=\"1\"><title>Data Pipelines</title><author>Asha</author></book></catalog>",
 run:function(inp){
   function fmt(src,html){
   var toks=src.match(/<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<[^>]+>|[^<]+/g)||[];
   var VOID=/^(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)$/i,INLINE=/^(a|abbr|b|bdi|bdo|big|br|button|cite|code|data|del|dfn|em|font|i|img|input|ins|kbd|label|mark|q|s|samp|select|small|span|strike|strong|sub|sup|time|tt|u|var|wbr)$/i,RAW=/^(pre|script|style|textarea)$/i;
   var out=[];function ind(n){return new Array(n+1).join("  ");}
   function info(t){if(t.charAt(0)!=="<")return{k:"text"};if(/^<!|^<\?/.test(t))return{k:"leaf"};var m=t.match(/^<(\/)?\s*([^\s\/>]+)/);if(!m)return{k:"leaf"};if(m[1])return{k:"close",name:m[2]};if(/\/>$/.test(t)||(html&&VOID.test(m[2])))return{k:"leaf",name:m[2]};return{k:"open",name:m[2]};}
   function matchClose(i){var d=0;for(var j=i;j<toks.length;j++){var k=info(toks[j]).k;if(k==="open")d++;else if(k==="close"){d--;if(d===0)return j;}}return -1;}
   function render(a,b,lv){
     for(var i=a;i<b;){var t=toks[i],inf=info(t);
       if(inf.k==="text"){var tx=t.replace(/\s+/g," ").trim();if(tx)out.push(ind(lv)+tx);i++;continue;}
       if(inf.k==="leaf"||inf.k==="close"){out.push(ind(lv)+t.trim());i++;continue;}
       var j=matchClose(i);if(j<0||j>=b){out.push(ind(lv)+t);i++;continue;}
       if(html&&RAW.test(inf.name)){out.push(ind(lv)+toks.slice(i,j+1).join(""));i=j+1;continue;}
       var inner=toks.slice(i+1,j),simple=inner.every(function(x){var q=info(x);return q.k==="text"||(html&&q.name&&INLINE.test(q.name)&&q.k!=="leaf"||html&&q.k==="leaf"&&q.name&&INLINE.test(q.name));});
       if(simple){out.push(ind(lv)+t+inner.join("").replace(/\s+/g," ").trim()+toks[j]);}
       else{out.push(ind(lv)+t);render(i+1,j,lv+1);out.push(ind(lv)+toks[j]);}
       i=j+1;}
   }
   render(0,toks.length,0);return out.join("\n");
 }
   if(!inp.trim())throw new Error("Paste some XML first.");
   var src=inp.trim();
   var toks=src.match(/<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<[^>]+>|[^<]+/g)||[];
   var stack=[],roots=0;
   for(var i=0;i<toks.length;i++){
     var t=toks[i];
     if(t.charAt(0)!=="<"){if(!stack.length&&t.trim())throw new Error("Not well-formed XML: text outside the root element.");continue;}
     if(/^<\?/.test(t)||/^<!--/.test(t)||/^<!\[CDATA\[/.test(t)||/^<!DOCTYPE/i.test(t))continue;
     var m=t.match(/^<(\/)?\s*([^\s\/>]+)/);
     if(!m)throw new Error("Not well-formed XML: cannot read tag "+t.slice(0,40));
     if(m[1]){
       var open=stack.pop();
       if(open!==m[2])throw new Error("Not well-formed XML: </"+m[2]+"> closes "+(open?"<"+open+">":"nothing")+" — check for an unclosed or mismatched tag.");
     }else if(/\/>$/.test(t)){
       if(!stack.length)roots++;
     }else{
       if(!stack.length)roots++;
       stack.push(m[2]);
     }
   }
   if(stack.length)throw new Error("Not well-formed XML: <"+stack[stack.length-1]+"> is never closed.");
   if(roots!==1)throw new Error("Not well-formed XML: expected exactly one root element, found "+roots+".");
   return fmt(src,false);
 }});
