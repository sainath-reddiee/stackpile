/* Stackpile tool: lua-minifier (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("lua-minifier",{id:"lua-minifier",cat:"Developer",name:"Lua Minifier",desc:"Minify Lua source: line and block comments removed, whitespace collapsed, spaces around punctuation dropped — while string literals (single, double and long-bracket) are preserved exactly, since in Lua a space inside a string is data. Long strings and long comments are handled as units.",
 sample:"-- greet the team\nlocal msg = \"hello  world\"\nlocal x = 1 + 2\nprint(msg, x)",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some Lua first.");
   var out="",i=0,n=inp.length;
   function longBracket(s,pos){
     var m=s.slice(pos).match(/^\[(=*)\[/);
     return m?m[1].length:-1;
   }
   while(i<n){
     var c=inp.charAt(i);
     if(c==="-"&&inp.charAt(i+1)==="-"){
       var lb=longBracket(inp,i+2);
       if(lb>=0){
         var close="]"+new Array(lb+1).join("=")+"]";
         var endL=inp.indexOf(close,i+2);
         i=endL<0?n:endL+close.length;
       }else{
         while(i<n&&inp.charAt(i)!=="\n")i++;
       }
       out+=" ";continue;
     }
     if(c==='"'||c==="'"){
       var q=c,str=c;i++;
       while(i<n){var ch=inp.charAt(i);str+=ch;if(ch==="\\"){str+=inp.charAt(i+1)||"";i+=2;continue;}if(ch===q){i++;break;}i++;}
       out+=str;continue;
     }
     if(c==="["){
       var lb2=longBracket(inp,i);
       if(lb2>=0){
         var close2="]"+new Array(lb2+1).join("=")+"]";
         var end2=inp.indexOf(close2,i);
         if(end2<0){out+=inp.slice(i);break;}
         out+=inp.slice(i,end2+close2.length);i=end2+close2.length;continue;
       }
     }
     out+=c;i++;
   }
   return out.replace(/\s+/g," ").replace(/\s*([^\w\s])\s*/g,"$1").replace(/(\w)\s+(\w)/g,"$1 $2").trim();
 }});
