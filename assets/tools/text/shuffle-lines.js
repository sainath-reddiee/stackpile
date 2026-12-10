/* Stackpile tool: shuffle-lines (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("shuffle-lines",{id:"shuffle-lines",cat:"Text",name:"Shuffle Lines",desc:"Randomise the order of lines with crypto-grade randomness — sampling, raffles, test order.",
 sample:"alpha\nbravo\ncharlie\ndelta\necho",
 run:function(inp){
   var lines=inp.split("\n").filter(function(l){return l.trim()!=="";});
   var arr=new Uint32Array(lines.length);crypto.getRandomValues(arr);
   for(var i=lines.length-1;i>0;i--){var j=arr[i]%(i+1);var t=lines[i];lines[i]=lines[j];lines[j]=t;}
   return lines.join("\n")+"\n\n-- "+lines.length+" lines shuffled";
 }});
