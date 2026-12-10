/* Stackpile tool: text-analyzer (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("text-analyzer",{id:"text-analyzer",cat:"Text",name:"Text Analyzer",desc:"Deep text stats: paragraphs, average word length, reading level signals and the 10 most frequent words.",
 sample:"Data pipelines move data. Good pipelines test data, log data, and never lose data.",
 run:function(inp){
   var words=(inp.match(/[A-Za-z']+/g)||[]),freq=Object.create(null);
   words.forEach(function(w){var k=w.toLowerCase();freq[k]=(freq[k]||0)+1;});
   var top=Object.keys(freq).sort(function(a,b){return freq[b]-freq[a];}).slice(0,10);
   var paras=inp.split(/\n\s*\n/).filter(function(p){return p.trim();}).length;
   var avg=words.length?words.join("").length/words.length:0;
   return ["Words: "+words.length,"Unique words: "+Object.keys(freq).length,"Paragraphs: "+paras,"Average word length: "+avg.toFixed(1)+" characters","","Most frequent:",top.map(function(w,i){return "  "+(i+1)+". "+w+" — "+freq[w];}).join("\n")].join("\n");
 }});
