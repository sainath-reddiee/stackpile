/* Stackpile tool: ai-sentiment (AI Tools). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("ai-sentiment",{id:"ai-sentiment",cat:"AI Tools",name:"AI Sentiment Analysis (DistilBERT)",desc:"First use downloads a 67 MB model (DistilBERT SST-2, Apache-2.0) from Hugging Face's CDN; after that it runs fully on your device via ONNX Runtime Web — your text is never uploaded, and no account or API key exists anywhere in the flow. Classifies text as positive or negative with a confidence score.",
 sample:"The new pipeline is fast, the docs are clear, and the migration took an afternoon. Best tooling upgrade we have made this year.",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some text first.");
   return aiBert("Xenova/distilbert-base-uncased-finetuned-sst-2-english","toolMsg",true).then(function(m){
     var enc=aiEncode(m.tok,inp.slice(0,3000),null,512);
     aiSetMsg("toolMsg","Running sentiment analysis on your device…");
     return m.session.run(aiFeeds(m.ort,m.session,enc)).then(function(out){
       var t=out[m.session.outputNames[0]],lg=t.data;
       var labels=(m.config&&m.config.id2label)||{"0":"NEGATIVE","1":"POSITIVE"};
       var mx=Math.max(lg[0],lg[1]),res=[0,1].map(function(i){return {label:labels[String(i)]||("LABEL_"+i),p:Math.exp(lg[i]-mx)/(Math.exp(lg[0]-mx)+Math.exp(lg[1]-mx))};}).sort(function(a,b){return b.p-a.p;});
       return ["Sentiment: "+res[0].label+" — "+(res[0].p*100).toFixed(1)+"% confidence","","Full breakdown:"].concat(res.map(function(r){return "  "+r.label+": "+(r.p*100).toFixed(1)+"%";})).concat(["","Model: DistilBERT fine-tuned on SST-2 (Apache-2.0), running on your device via ONNX Runtime Web. English only; sarcasm, negation and mixed reviews fool it, because it reads tone words rather than meaning. Research (9 Dec 2026): narrow classifiers like this are the most reliable client-side AI there is — near-instant even on phones."]).join("\n");
     });
   });
 }});
