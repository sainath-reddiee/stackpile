/* Stackpile tool: ai-zeroshot (AI Tools). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("ai-zeroshot",{id:"ai-zeroshot",cat:"AI Tools",name:"AI Zero-Shot Text Classification (MobileBERT)",desc:"First use downloads a 27 MB model (MobileBERT fine-tuned on MNLI, Apache-2.0); then it runs on-device via ONNX Runtime Web. Type any labels you like — support tickets, leads, log lines — and the model scores how well each label fits the text, with no training and no fixed categories. Your text is never uploaded.",
 sample:"The nightly load finished two hours late again and the finance dashboard is showing yesterday's numbers.",
 extras:'<label class="f" for="zsLabels">Labels (comma-separated)</label><input type="text" id="zsLabels" value="incident report, feature request, billing question, praise">',
 run:function(inp){
   if(!inp.trim())throw new Error("Paste the text to classify first.");
   var labels=((($("zsLabels")&&$("zsLabels").value)||"").split(",").map(function(s){return s.trim();}).filter(Boolean));
   if(labels.length<2)throw new Error("Give at least 2 labels, comma-separated.");
   var text=inp.slice(0,1500);
   return aiBert("Xenova/mobilebert-uncased-mnli","toolMsg",true).then(function(m){
     var id2=(m.config&&m.config.id2label)||{"0":"ENTAILMENT","1":"NEUTRAL","2":"CONTRADICTION"};
     var entIx=0;Object.keys(id2).forEach(function(k){if(String(id2[k]).toUpperCase()==="ENTAILMENT")entIx=parseInt(k,10);});
     var conIx=2;Object.keys(id2).forEach(function(k){if(String(id2[k]).toUpperCase()==="CONTRADICTION")conIx=parseInt(k,10);});
     var results=[];
     aiSetMsg("toolMsg","Scoring labels on your device…");
     return labels.reduce(function(p,lab){
       return p.then(function(){
         var enc=aiEncode(m.tok,text,"This example is "+lab+".",512);
         return m.session.run(aiFeeds(m.ort,m.session,enc)).then(function(out){
           var t=out[m.session.outputNames[0]],lg=t.data;
           var e=lg[entIx],c=lg[conIx];
           var pEnt=1/(1+Math.exp(-(e-c)));
           results.push({label:lab,p:pEnt});
         });
       });
     },Promise.resolve()).then(function(){
       var sum=0;results.forEach(function(r){sum+=r.p;});
       results.forEach(function(r){r.share=sum>0?r.p/sum:0;});
       results.sort(function(a,b){return b.p-a.p;});
       return ["Zero-shot classification — best fit first:",""].concat(results.map(function(r,i){return "  "+(i+1)+". "+r.label+" — entailment "+(r.p*100).toFixed(1)+"% (share of scores: "+(r.share*100).toFixed(1)+"%)";})).concat(["","Model: MobileBERT-MNLI (Apache-2.0) via ONNX Runtime Web, on-device. For each label the model judges the statement “This example is {label}” against your text; the score is entailment vs contradiction. Short, concrete labels beat long abstract ones — and a label the text says nothing about can still score mid-range, so read the bottom of the list with suspicion."]).join("\n");
     });
   });
 }});
