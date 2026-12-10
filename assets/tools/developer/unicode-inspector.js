/* Stackpile tool: unicode-inspector (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("unicode-inspector",{id:"unicode-inspector",cat:"Developer",name:"Unicode Character Inspector",desc:"Inspect every character in a string: code point, UTF-8 bytes, UTF-16 units, HTML entity and escape forms, plus the Unicode block it lives in — for debugging the invisible (zero-width spaces, smart quotes, emoji) in data.",
 sample:"Café → ₹5 😀",
 run:function(inp){
   if(!inp)throw new Error("Type or paste at least one character.");
   var blocks=[[0x0000,0x007F,"Basic Latin"],[0x0080,0x00FF,"Latin-1 Supplement"],[0x0100,0x024F,"Latin Extended"],[0x0900,0x097F,"Devanagari"],[0x2000,0x206F,"General Punctuation"],[0x20A0,0x20BF,"Currency Symbols"],[0x2190,0x21FF,"Arrows"],[0x2200,0x22FF,"Mathematical Operators"],[0x2500,0x257F,"Box Drawing"],[0x3000,0x30FF,"CJK / Kana"],[0x4E00,0x9FFF,"CJK Unified Ideographs"],[0x1F300,0x1F5FF,"Misc Symbols & Pictographs"],[0x1F600,0x1F64F,"Emoticons"],[0x1F680,0x1F6FF,"Transport & Map Symbols"]];
   function block(cp){for(var i=0;i<blocks.length;i++)if(cp>=blocks[i][0]&&cp<=blocks[i][1])return blocks[i][2];return "Other / unlisted block";}
   var lines=[];
   var chars=Array.from(inp);
   chars.slice(0,60).forEach(function(ch){
     var cp=ch.codePointAt(0);
     var utf8=Array.prototype.map.call(new TextEncoder().encode(ch),function(b){return b.toString(16).toUpperCase().padStart(2,"0");}).join(" ");
     var units=[];for(var i=0;i<ch.length;i++)units.push("\\u"+ch.charCodeAt(i).toString(16).toUpperCase().padStart(4,"0"));
     var shown=ch===" "?"␣ (space)":(ch==="\n"?"↵ (newline)":(ch==="\t"?"⇥ (tab)":ch));
     lines.push(shown+"   U+"+cp.toString(16).toUpperCase().padStart(4,"0")+"  ("+cp+")   UTF-8: "+utf8+"   JS escape: "+units.join(" ")+"   HTML: &#x"+cp.toString(16).toUpperCase()+";   "+block(cp));
   });
   if(chars.length>60)lines.push("… "+(chars.length-60)+" more character(s) not shown.");
   return lines.join("\n");
 }});
