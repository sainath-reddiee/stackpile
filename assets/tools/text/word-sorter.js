/* Stackpile tool: word-sorter (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("word-sorter",{id:"word-sorter",cat:"Text",name:"Word Sorter",desc:"Pull every word out of a text and sort the words themselves alphabetically — deduplicated, one per line, with the count. For glossaries, keyword lists, tag clouds and checking which words a document actually uses. (Sort Lines sorts whole lines; this sorts the words inside the text.)",
 sample:"the quick brown fox jumps over the lazy dog and the quick fox runs",
 extras:'<label class="check"><input type="checkbox" id="wsDesc"> Reverse (Z → A)</label><label class="check"><input type="checkbox" id="wsKeepDupes"> Keep duplicates</label>',
 run:function(inp){
   var words=inp.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}'-]*/gu)||[];
   if(!words.length)throw new Error("No words found in that text.");
   var total=words.length;
   if(!($("wsKeepDupes")&&$("wsKeepDupes").checked)){
     var seen={},uniq=[];
     words.forEach(function(w){if(!seen[w]){seen[w]=1;uniq.push(w);}});
     words=uniq;
   }
   words.sort(function(a,b){return a<b?-1:a>b?1:0;});
   if($("wsDesc")&&$("wsDesc").checked)words.reverse();
   return words.join("\n")+"\n\n— "+words.length+" word(s) shown, from "+total+" in the text.";
 }});
