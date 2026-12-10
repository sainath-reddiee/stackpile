/* Stackpile tool: ai-semantic (AI Tools). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("ai-semantic",{id:"ai-semantic",cat:"AI Tools",name:"AI Semantic Search (MiniLM)",desc:"First use downloads a 23 MB model (all-MiniLM-L6-v2 embeddings, Apache-2.0); then everything runs on-device via ONNX Runtime Web. Line 1 is your query, the rest are lines to rank by MEANING — paraphrases rank high even with no shared words. The smallest, most reliable AI model in this hub, and the building block for searching your own documents locally.",
 sample:"how do I stop duplicate rows?\nUse ROW_NUMBER to deduplicate a table\nThe warehouse bill doubled this month\nDedupe with QUALIFY ROW_NUMBER() OVER (PARTITION BY id)\nFreshness checks catch pipelines that never ran",
 run:function(inp){
   var lines=inp.split("\n").map(function(l){return l.trim();}).filter(Boolean);
   if(lines.length<3)throw new Error("Line 1 = your query, then at least 2 lines to rank.");
   var query=lines[0],docs=lines.slice(1);
   return aiBert("Xenova/all-MiniLM-L6-v2","toolMsg",true).then(function(m){
     function embed(text){
       var enc=aiEncode(m.tok,text,null,256);
       return m.session.run(aiFeeds(m.ort,m.session,enc)).then(function(out){
         var t=out[m.session.outputNames[0]],dims=t.dims,data=t.data,seq=dims[1],hid=dims[2];
         var vec=new Float32Array(hid),cnt=0,j;
         for(var s2=0;s2<seq;s2++){if(!enc.mask[s2])continue;cnt++;for(j=0;j<hid;j++)vec[j]+=data[s2*hid+j];}
         var norm=0;
         for(j=0;j<hid;j++){vec[j]/=Math.max(cnt,1);norm+=vec[j]*vec[j];}
         norm=Math.sqrt(norm)||1;
         for(j=0;j<hid;j++)vec[j]/=norm;
         return vec;
       });
     }
     var texts=[query].concat(docs),embeds=[];
     aiSetMsg("toolMsg","Embedding on your device…");
     return texts.reduce(function(p,t2){return p.then(function(){return embed(t2).then(function(v){embeds.push(v);});});},Promise.resolve()).then(function(){
       var q=embeds[0];
       var scored=docs.map(function(doc,i){var s=0;for(var j=0;j<q.length;j++)s+=q[j]*embeds[i+1][j];return {doc:doc,score:s};}).sort(function(a,b){return b.score-a.score;});
       return ["Semantic matches for: "+query,""].concat(scored.map(function(x,i){return "  "+(i+1)+". ["+(x.score*100).toFixed(1)+"%] "+x.doc;})).concat(["","Embeddings computed on your device (all-MiniLM-L6-v2, 23 MB, Apache-2.0) via ONNX Runtime Web. Scores are cosine similarity. Research (9 Dec 2026): embeddings are near-parity with server embeddings for search — the best quality-per-MB in client-side AI."]).join("\n");
     });
   });
 }});
