/* Stackpile tool: dup-words (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("dup-words",{id:"dup-words",cat:"Text",name:"Duplicate Word Finder",desc:"The words you lean on too hard — and the accidental doubles ('the the') that spellcheck waves through. Counts every repeated word with its frequency, then lists the back-to-back doubles separately, because they are different problems.",
 sample:"The the roadmap says the platform team will ship the the new platform dashboard, and the platform metrics will prove the platform works.",
 run:function(inp){
   var text=inp.toLowerCase();
   var words=text.match(/[a-z0-9']+/g)||[];
   if(!words.length)throw new Error("Paste some text first.");
   var counts={};words.forEach(function(w){counts[w]=(counts[w]||0)+1;});
   var dups=Object.keys(counts).filter(function(w){return counts[w]>1;}).sort(function(a,b){return counts[b]-counts[a];});
   var doubles=[];for(var i=1;i<words.length;i++){if(words[i]===words[i-1])doubles.push(words[i]+" "+words[i]);}
   var lines=["Words: "+words.length+" · unique: "+Object.keys(counts).length+" · repeated words: "+dups.length,"","Most repeated:"];
   dups.slice(0,20).forEach(function(w){lines.push("• "+w+" — "+counts[w]+"× ("+(counts[w]/words.length*100).toFixed(1)+"%)");});
   if(!dups.length)lines.push("• none — every word is used once.");
   lines.push("","Accidental doubles (same word twice in a row):");
   if(doubles.length){var seen={};doubles.forEach(function(d){if(!seen[d]){lines.push("• \""+d+"\"");seen[d]=1;}});}
   else lines.push("• none found.");
   return lines.join("\n");
 }});
