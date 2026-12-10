/* Stackpile tool: readability (Text). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("readability",{id:"readability",cat:"Text",name:"Readability Score (Flesch)",desc:"Flesch Reading Ease and Flesch–Kincaid grade level for docs, blog drafts and release notes — plus sentence stats, so you can see WHY a paragraph feels heavy.",
 sample:"Data pipelines fail quietly. A pipeline that fails quietly costs more than one that fails loudly, because bad data reaches dashboards before anyone notices. Testing data at each stage catches failures early. Freshness checks catch the pipelines that never ran at all.",
 run:function(inp){
   var sents=(inp.match(/[^.!?]+[.!?]+/g)||[]).length;
   var words=(inp.match(/[A-Za-z']+/g)||[]);
   if(words.length<10)throw new Error("Paste at least a few full sentences.");
   if(!sents)sents=1;
   function syll(w){w=w.toLowerCase().replace(/[^a-z]/g,"");if(w.length<=3)return 1;w=w.replace(/(?:[^laeiouy]e|ed|es)$/,"").replace(/^y/,"");var m=w.match(/[aeiouy]{1,2}/g);return m?m.length:1;}
   var sy=0; words.forEach(function(w){sy+=syll(w);});
   var wps=words.length/sents, spw=sy/words.length;
   var ease=206.835-1.015*wps-84.6*spw;
   var grade=0.39*wps+11.8*spw-15.59;
   var band=ease>=80?"Very easy — general audience":ease>=60?"Easy — most blog readers":ease>=50?"Fairly difficult — educated readers":ease>=30?"Difficult — graduate level":"Very confusing — academic / legal density";
   var mins=words.length/200;
   return ["Flesch Reading Ease: "+ease.toFixed(0)+" / 100 — "+band,"Flesch–Kincaid grade: US grade "+Math.max(0,grade).toFixed(1),"","Words: "+words.length+" · Sentences: "+sents+" · Avg words/sentence: "+wps.toFixed(1)+" · Avg syllables/word: "+spw.toFixed(2),"Reading time: ~"+(mins<1?"under a minute":mins.toFixed(1)+" min"),"","For public docs and blog posts, aim for ease 60+ and sentences under 20 words. Technical terms inflate syllable counts, so treat the score as a smoke alarm, not a verdict."].join("\n");
 }});
