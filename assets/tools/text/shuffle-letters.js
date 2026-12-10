/* Stackpile tool: shuffle-letters (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("shuffle-letters",{id:"shuffle-letters",cat:"Text",name:"Shuffle Letters in Each Word",desc:"Shuffle the letters inside every word while the word order and punctuation stay put. Tick the classic option to keep the first and last letters fixed — the famous readability effect: aoccdrnig to rscheearch, the olny iprmoetnt tihng is the frist and lsat ltteer.",
 sample:"The quick brown fox jumps over the lazy dog",
 extras:'<label class="check"><input type="checkbox" id="slEnds" checked> Keep first & last letter of each word fixed</label>',
 run:function(inp){
   var keepEnds=$("slEnds")&&$("slEnds").checked;
   function shuffleWord(w){
     var m=w.match(/^([^A-Za-z]*)([A-Za-z]+)([^A-Za-z]*)$/);
     if(!m)return w;
     var core=m[2];
     if(core.length<3)return w;
     var start=keepEnds?1:0,end=keepEnds?core.length-1:core.length;
     var mid=core.slice(start,end).split("");
     for(var i=mid.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=mid[i];mid[i]=mid[j];mid[j]=t;}
     return m[1]+core.slice(0,start)+mid.join("")+core.slice(end)+m[3];
   }
   return inp.replace(/[^\s]+/g,shuffleWord);
 }});
