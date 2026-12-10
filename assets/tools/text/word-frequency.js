/* Stackpile tool: word-frequency (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("word-frequency",{id:"word-frequency",cat:"Text",name:"Word Frequency Counter",desc:"The most-used words in a text with counts and share — spotting overused terms in docs, repeated keywords in posts, and the vocabulary of a log file.",
 sample:"the pipeline failed because the pipeline retried the same batch and the batch failed again",
 extras:'<label class="check"><input type="checkbox" id="wfStop" checked> Ignore common stopwords (the, and, is…)</label>',
 run:function(inp){
   var stop={the:1,a:1,an:1,and:1,or:1,of:1,to:1,in:1,is:1,are:1,was:1,were:1,it:1,its:1,for:1,on:1,at:1,by:1,with:1,as:1,be:1,this:1,that:1,from:1,but:1,not:1,have:1,has:1,had:1,you:1,your:1,we:1,our:1,they:1,their:1,will:1,would:1,can:1,could:1,should:1};
   var filt=$("wfStop")&&$("wfStop").checked;
   var words=(inp.toLowerCase().match(/[a-z0-9']+/g)||[]),freq=Object.create(null),total=0;
   words.forEach(function(w){if(filt&&Object.prototype.hasOwnProperty.call(stop,w))return;freq[w]=(freq[w]||0)+1;total++;});
   var keys=Object.keys(freq).sort(function(a,b){return freq[b]-freq[a];});
   if(!keys.length)throw new Error("No words counted — everything was filtered out.");
   var top=keys.slice(0,30);
   return ["Words counted: "+total+" · Unique: "+keys.length,""].concat(top.map(function(w,i){return "  "+(i+1)+". "+w+" — "+freq[w]+" ("+(freq[w]/total*100).toFixed(1)+"%)";})).join("\n");
 }});
