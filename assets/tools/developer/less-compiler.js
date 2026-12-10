/* Stackpile tool: less-compiler (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("less-compiler",{id:"less-compiler",cat:"Developer",name:"LESS → CSS Compiler",desc:"Compile LESS to plain CSS with the real Less compiler (Apache-2.0), loaded once from CDN and then run entirely in this tab: variables, nesting, mixins and functions all work. If the CDN is unreachable the tool says so rather than faking a result. SCSS / Sass and Stylus compilers are not offered: their in-browser builds are multi-megabyte compiler ports whose output this page cannot verify, and a wrong compile is worse than none.",
 sample:"@brand: #0f766e;\n.card {\n  color: @brand;\n  &:hover { color: lighten(@brand, 10%); }\n  .title { font-weight: bold; }\n}",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some LESS first.");
   function compile(){
     return window.less.render(inp,{}).then(function(res){return res.css;});
   }
   if(window.less)return compile();
   return new Promise(function(resolve,reject){
     var s=document.createElement("script");
     s.src="https://cdn.jsdelivr.net/npm/less@4.2.0/dist/less.min.js";
     s.integrity="sha384-SlYTcCEsC10TwMfcpGjqd+bWfA2QdB0CInBtPX6erDT3NnEkhX2X3gJ83UyHtXs3";
     s.crossOrigin="anonymous";
     s.onload=function(){ if(window.less)compile().then(resolve,reject); else reject(new Error("The Less compiler loaded but did not initialise.")); };
     s.onerror=function(){ reject(new Error("The Less compiler could not be downloaded from the CDN — check your connection and try again. Nothing was compiled.")); };
     document.head.appendChild(s);
   }).then(function(css){return css;},function(e){throw e;});
 }});
