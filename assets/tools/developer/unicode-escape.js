/* Stackpile tool: unicode-escape (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("unicode-escape",{id:"unicode-escape",cat:"Developer",name:"Unicode Escape Converter",desc:"Convert text to and from escape forms: \\uXXXX (with surrogate pairs for emoji), code-point lists (U+0041), and HTML numeric entities — the formats that show up in JSON, Java properties files and legacy feeds.",
 sample:"Café ₹ 😀",
 extras:'<label class="f" for="ueMode">Mode</label><select id="ueMode"><option value="toU">Text → \\uXXXX escapes</option><option value="fromU">\\uXXXX / \\xXX escapes → text</option><option value="toCp">Text → U+XXXX code points</option><option value="fromCp">U+XXXX / hex entities → text</option></select>',
 run:function(inp){
   var mode=($("ueMode")&&$("ueMode").value)||"toU";
   if(mode==="toU"){
     var out="";
     for(var i=0;i<inp.length;i++){var c=inp.charCodeAt(i);out+=(c<0x20||c>0x7E)?"\\u"+c.toString(16).toUpperCase().padStart(4,"0"):inp[i];}
     return out;
   }
   if(mode==="fromU"){
     return inp.replace(/\\u\{([0-9a-fA-F]+)\}/g,function(m,h){return String.fromCodePoint(parseInt(h,16));})
       .replace(/\\u([0-9a-fA-F]{4})/g,function(m,h){return String.fromCharCode(parseInt(h,16));})
       .replace(/\\x([0-9a-fA-F]{2})/g,function(m,h){return String.fromCharCode(parseInt(h,16));});
   }
   if(mode==="toCp")return Array.from(inp).map(function(ch){return "U+"+ch.codePointAt(0).toString(16).toUpperCase().padStart(4,"0");}).join(" ");
   return inp.replace(/&#x([0-9a-fA-F]+);?/g,function(m,h){return String.fromCodePoint(parseInt(h,16));})
     .replace(/&#(\d+);?/g,function(m,d){return String.fromCodePoint(+d);})
     .split(/[\s,]+/).filter(Boolean).map(function(tok){
       var m=tok.match(/^U\+([0-9a-fA-F]{1,6})$/i);
       return m?String.fromCodePoint(parseInt(m[1],16)):tok;
     }).join("");
 }});
