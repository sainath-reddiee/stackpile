/* Stackpile tool: ai-ner (AI Tools). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("ai-ner",{id:"ai-ner",cat:"AI Tools",name:"AI Named-Entity Finder & Redactor (NER)",desc:"First use downloads a 108 MB model (BERT-base-NER, Apache-2.0); then it runs on-device via ONNX Runtime Web. Finds people, organisations, places and miscellaneous named entities in text and produces a redacted copy — a first pass before sharing text anywhere.",
 sample:"Asha Verma from InfoCepts met Ravi Kosaraju in Hyderabad on 3 December 2026 to discuss the Snowflake rollout with Microsoft and HDFC Bank.",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some text first.");
   var text=inp.slice(0,2500);
   return aiBert("Xenova/bert-base-NER","toolMsg",false).then(function(m){
     var enc=aiEncode(m.tok,text,null,512);
     aiSetMsg("toolMsg","Finding entities on your device…");
     return m.session.run(aiFeeds(m.ort,m.session,enc)).then(function(out){
       var t=out[m.session.outputNames[0]],dims=t.dims,data=t.data,L=dims[2];
       var labels=(m.config&&m.config.id2label)||{};
       var groups=[],cur=null;
       for(var i=1;i<enc.toks.length;i++){
         var tok=enc.toks[i]; if(tok.text==="[SEP]")break;
         var best=0,bv=-Infinity;
         for(var j=0;j<L;j++){var v=data[i*L+j];if(v>bv){bv=v;best=j;}}
         var tag=labels[String(best)]||"O";
         if(tag==="O"){cur=null;continue;}
         var type=tag.slice(2),pref=tag.slice(0,1);
         if(pref==="I"&&cur&&cur.type===type)cur.end=tok.end;
         else if(pref==="B"&&cur&&cur.type===type&&tok.start===cur.end)cur.end=tok.end;
         else{cur={type:type,start:tok.start,end:tok.end};groups.push(cur);}
       }
       var redacted=text;
       groups.slice().sort(function(a,b){return b.start-a.start;}).forEach(function(g){redacted=redacted.slice(0,g.start)+"["+g.type+"]"+redacted.slice(g.end);});
       var list=groups.length?groups.map(function(g){return "  ["+g.type+"] "+text.slice(g.start,g.end);}).join("\n"):"  (no named entities found)";
       return ["ENTITIES FOUND ("+groups.length+"):",list,"","REDACTED COPY:","",redacted,"","Model: bert-base-NER (Apache-2.0) via ONNX Runtime Web, on-device. Honest limits: NER catches names, organisations and places — NOT Aadhaar, PAN, card numbers, emails or phone numbers, and this model has no DATE label. Run the Aadhaar/PAN Scanner and the AI Prompt Shield as well before pasting text into any external AI tool."].join("\n");
     });
   });
 }});
