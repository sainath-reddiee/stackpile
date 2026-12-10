/* Stackpile tool: rtf-text (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("rtf-text",{id:"rtf-text",cat:"Data & Formats",name:"RTF → Plain Text",desc:"Extract the plain text from an RTF document: control words stripped, \\par becomes a line break, \\'hh hex escapes and \\uN Unicode escapes decoded, and the font / colour tables skipped. RTF written by Word, WordPad and old macOS TextEdit all reads the same way. Formatting is not preserved — the words are the point.",
 sample:"{\\rtf1\\ansi\\deff0 {\\fonttbl {\\f0 Arial;}}\\f0\\fs24 Hello \\b world\\b0, this is \\u8212? a test.\\par Second line.}",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some RTF first.");
   if(inp.indexOf("\\rtf")<0&&inp.charAt(0)!=="{")throw new Error("That does not look like RTF — RTF documents start with {\\rtf1.");
   var s=inp,out=[],i=0,n=s.length,depth=0,skipDepth=-1;
   var SKIP={fonttbl:1,colortbl:1,stylesheet:1,info:1,pict:1,object:1,header:1,footer:1,footnote:1};
   while(i<n){
     var c=s.charAt(i);
     if(c==="{"){
       var ahead=s.slice(i+1,i+40);
       var m=ahead.match(/^\\\*?\\?([a-zA-Z]+)/);
       var wordMatch=s.slice(i).match(/^\{\s*(\\\*)?\\([a-zA-Z]+)/);
       depth++;
       if(wordMatch&&SKIP[wordMatch[2]])skipDepth=depth;
       i++;continue;
     }
     if(c==="}"){if(skipDepth===depth)skipDepth=-1;depth--;i++;continue;}
     if(skipDepth>=0&&depth>=skipDepth){i++;continue;}
     if(c==="\\"){
       var rest=s.slice(i+1);
       var hex=rest.match(/^'([0-9a-fA-F]{2})/);
       if(hex){out.push(String.fromCharCode(parseInt(hex[1],16)));i+=4;continue;}
       var cw=rest.match(/^([a-zA-Z]+)(-?\d+)?\s?/);
       if(cw){
         var word=cw[1];
         if(word==="par"||word==="line")out.push("\n");
         else if(word==="tab")out.push("\t");
         else if(word==="u"&&cw[2]!==undefined){var cp=parseInt(cw[2],10);if(cp<0)cp+=65536;out.push(String.fromCodePoint(cp));i+=1+cw[0].length;if(s.charAt(i)==="?")i++;continue;}
         i+=1+cw[0].length;continue;
       }
       var sym=rest.charAt(0);
       if(sym==="\\"||sym==="{"||sym==="}"){out.push(sym);i+=2;continue;}
       if(sym==="~"){out.push(" ");i+=2;continue;}
       i+=2;continue;
     }
     if(c==="\n"||c==="\r"){i++;continue;}
     out.push(c);i++;
   }
   return out.join("").replace(/\n{3,}/g,"\n\n").trim();
 }});
