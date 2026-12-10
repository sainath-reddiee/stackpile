/* Stackpile tool: ai-qa (AI Tools). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("ai-qa",{id:"ai-qa",cat:"AI Tools",name:"Ask a Document — Extractive QA",desc:"First use downloads a 66 MB model (DistilBERT-SQuAD, Apache-2.0); then it runs on-device via ONNX Runtime Web. Paste a document, ask a question, get an answer copied word-for-word from the text. This is the local, phone-friendly core of Chat with PDF — pair it with PDF → Text for real PDFs.",
 sample:"The Ariat offer was for Lead Data Engineer, Snowflake and Data Analytics, based in Hyderabad. Fixed pay was 23 lakh rupees with a 10 percent variable component. The joining date in the corrected letter was 1 February 2027. The office is in HITEC City with a 1 to 10 PM shift.",
 extras:'<label class="f" for="qaQ">Your question</label><input type="text" id="qaQ" value="What was the fixed pay?">',
 run:function(inp){
   var q=(($("qaQ")&&$("qaQ").value)||"").trim(); if(!q)throw new Error("Enter a question first.");
   if(inp.trim().length<40)throw new Error("Paste a longer document (a paragraph or more) as the input.");
   var ctx=inp.slice(0,6000);
   return aiBert("Xenova/distilbert-base-cased-distilled-squad","toolMsg",false).then(function(m){
     var enc=aiEncode(m.tok,q,ctx,512);
     aiSetMsg("toolMsg","Reading the document on your device…");
     return m.session.run(aiFeeds(m.ort,m.session,enc)).then(function(out){
       var sT=out.start_logits||out[m.session.outputNames[0]],eT=out.end_logits||out[m.session.outputNames[1]];
       var s=sT.data,e=eT.data;
       var sepIdx=-1,i;
       for(i=0;i<enc.toks.length;i++){if(enc.toks[i].text==="[SEP]"){sepIdx=i;break;}}
       var bestScore=-Infinity,bs=-1,be=-1;
       for(i=sepIdx+1;i<s.length;i++){
         for(var j=i;j<Math.min(i+30,s.length);j++){
           if(enc.toks[j].text==="[SEP]")break;
           var sc=s[i]+e[j];
           if(sc>bestScore){bestScore=sc;bs=i;be=j;}
         }
       }
       if(bs<0)throw new Error("No answer span found in the document.");
       var answer=ctx.slice(enc.toks[bs].start,enc.toks[be].end);
       var mx=-Infinity,sum=0;
       for(i=sepIdx+1;i<s.length;i++)if(s[i]>mx)mx=s[i];
       for(i=sepIdx+1;i<s.length;i++)sum+=Math.exp(s[i]-mx);
       var conf=Math.exp(s[bs]-mx)/sum*100;
       return ["Answer: "+answer,"Start confidence: "+conf.toFixed(1)+"% (probability the answer starts where the model says)","","Extractive QA (DistilBERT-SQuAD, Apache-2.0) via ONNX Runtime Web, on-device. The answer is lifted verbatim from your document — it cannot invent facts, but it WILL return something even when the document doesn't contain the answer, so read the source paragraph yourself. Long documents are truncated to the model's 512-token window."].join("\n");
     });
   });
 }});
