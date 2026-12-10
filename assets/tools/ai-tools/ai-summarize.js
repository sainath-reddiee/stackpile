/* Stackpile tool: ai-summarize (AI Tools). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("ai-summarize",{id:"ai-summarize",cat:"AI Tools",name:"AI Summarisation (DistilBART)",desc:"First use downloads ~271 MB of models (DistilBART-CNN-6-6, Apache-2.0); summarisation then runs fully on your device via ONNX Runtime Web — your text is never uploaded. Abstractive: it rewrites in its own words like a news editor, unlike the hub's extractive summarizer which only lifts sentences. Best on articles and reports of a few paragraphs.",
 sample:"The city council voted on Tuesday to approve the new data platform budget after a three-hour debate. Supporters said the platform would cut reporting time from days to minutes and save the equivalent of four full-time roles each year. Critics worried about the upfront cost of two million pounds and asked for a phased rollout with a review after six months. The chief data officer said the first phase would migrate the finance and operations dashboards by March, with the remaining departments following by the end of the year. The motion passed with nine votes in favour and three against. A public dashboard showing project spending will be published once the first phase goes live.",
 run:function(inp){
   if(inp.trim().length<200)throw new Error("Paste a longer text (a few paragraphs) — DistilBART summarises articles, not sentences.");
   return aiSeq2Seq("Xenova/distilbart-cnn-6-6","toolMsg").then(function(m){
     var ids=[0].concat(m.tok.encode(inp.slice(0,6000))).concat([2]);
     if(ids.length>1024)ids=ids.slice(0,1024);
     aiSetMsg("toolMsg","Summarising on your device…");
     return aiS2SEncode(m,ids).then(function(enc){
       return aiS2SDecode(m,enc,{startId:2,eosIds:[2],maxNew:140,forcedFirst:0,minNew:40}).then(function(gen){
         var out=m.tok.decode(gen,true).trim();
         return [out,"","— DistilBART-CNN (Apache-2.0), summarised on your device via ONNX Runtime Web. Abstractive summaries can subtly distort numbers and names — check them against the source before quoting. Research estimate: ~80% of server summarisation quality. Nothing was uploaded."].join("\n");
       });
     });
   });
 }});
