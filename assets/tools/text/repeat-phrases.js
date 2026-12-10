/* Stackpile tool: repeat-phrases (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("repeat-phrases",{id:"repeat-phrases",cat:"Text",name:"Repeated Phrase Finder",desc:"Phrases of two to four words that appear more than once in a text — the boilerplate, the verbal tics and the copy-paste seams in docs, posts and proposals. Longest phrases first, with counts.",
 sample:"Time and again the data team said the data platform would save time, and time and again the data platform slipped. In the end, the data team shipped a smaller data platform.",
 run:function(inp){
   var words=(inp.toLowerCase().match(/[a-z0-9']+/g)||[]);
   if(words.length<4)throw new Error("Paste a longer text — phrases need a few words to repeat.");
   var found={};
   [4,3,2].forEach(function(n){
     for(var i=0;i+n<=words.length;i++){
       var gram=words.slice(i,i+n).join(" ");
       found[gram]=found[gram]||{n:n,count:0};found[gram].count++;
     }
   });
   var list=Object.keys(found).filter(function(g){return found[g].count>1;}).sort(function(a,b){return found[b].n-found[a].n||found[b].count-found[a].count;});
   var kept=[];
   list.forEach(function(g){
     var subsumed=kept.some(function(k){return k.indexOf(g)>=0&&found[k].count===found[g].count;});
     if(!subsumed)kept.push(g);
   });
   if(!kept.length)return "No repeated phrases of 2–4 words — every phrase in this text is used once.";
   return ["Repeated phrases ("+kept.length+"):",""].concat(kept.slice(0,25).map(function(g){return "• \""+g+"\" — "+found[g].count+"×";})).join("\n");
 }});
