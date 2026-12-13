/* Stackpile tool: page-replacement (Computer Science). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("page-replacement",{id:"page-replacement",cat:"Computer Science",name:"Page Replacement Simulator",desc:"FIFO, LRU, Optimal and LFU page replacement with a step-by-step frame trace, page-fault counts and hit ratios.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="prRefs">Reference string (pages separated by spaces or commas)</label><input type="text" id="prRefs" value="7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1"></div></div><div class="row"><div><label class="f" for="prFrames">Frames</label><input type="number" id="prFrames" value="3" min="1" step="1"></div><div><label class="f" for="prAlgo">Algorithm</label><select id="prAlgo"><option value="all">Compare all four</option><option value="fifo">FIFO</option><option value="lru">LRU</option><option value="optimal">Optimal (OPT)</option><option value="lfu">LFU</option></select></div></div><p class="mono">The default is the classic textbook reference string. LFU ties break by least-recently-used.</p>',
 noInput:true,
 run:function(){
  var raw=($("prRefs").value||"").trim();
  if(!raw)throw new Error("Enter a reference string, e.g. 7 0 1 2 0 3 0 4");
  var refs=raw.split(/[\s,]+/).filter(Boolean);
  if(refs.length>200)throw new Error("At most 200 references — the step trace stops being readable beyond that.");
  var frames=parseFloat($("prFrames").value);
  if(!(frames>=1)||Math.floor(frames)!==frames)throw new Error("Frames must be a whole number of at least 1.");
  if(frames>20)throw new Error("At most 20 frames in this simulator.");
  var algo=($("prAlgo")&&$("prAlgo").value)||"all";
  function simulate(kind){
    var slots=[],faults=0,steps=[],freq={},lastUsed={},loadedAt={},clock=0;
    refs.forEach(function(page,i){
      clock++;
      var hit=slots.indexOf(page)>=0,evicted=null;
      if(hit){freq[page]=(freq[page]||0)+1;lastUsed[page]=clock;}
      else{
        faults++;
        if(slots.length<frames){slots.push(page);}
        else{
          var victim=0;
          if(kind==="fifo"){victim=0;for(var j=1;j<slots.length;j++)if(loadedAt[slots[j]]<loadedAt[slots[victim]])victim=j;}
          else if(kind==="lru"){victim=0;for(var j2=1;j2<slots.length;j2++)if(lastUsed[slots[j2]]<lastUsed[slots[victim]])victim=j2;}
          else if(kind==="lfu"){victim=0;for(var j3=1;j3<slots.length;j3++){var a=slots[j3],b=slots[victim];if((freq[a]||0)<(freq[b]||0)||((freq[a]||0)===(freq[b]||0)&&lastUsed[a]<lastUsed[b]))victim=j3;}}
          else if(kind==="optimal"){
            victim=0;var farthest=-1;
            for(var j4=0;j4<slots.length;j4++){
              var nextUse=Infinity;
              for(var k=i+1;k<refs.length;k++)if(refs[k]===slots[j4]){nextUse=k;break;}
              if(nextUse>farthest){farthest=nextUse;victim=j4;}
            }
          }
          evicted=slots[victim];slots[victim]=page;
        }
        freq[page]=(freq[page]||0)+1;lastUsed[page]=clock;loadedAt[page]=clock;
      }
      var display=slots.slice();while(display.length<frames)display.push("-");
      steps.push({i:i+1,page:page,frames:display.join(" "),result:hit?"hit":"FAULT"+(evicted!==null?" (evict "+evicted+")":"")});
    });
    return {steps:steps,faults:faults,hits:refs.length-faults};
  }
  var ALGOS={
    fifo:{label:"FIFO (First In, First Out)",note:"Evicts the page that has been in memory longest, regardless of use. Suffers Belady's anomaly: more frames can mean more faults."},
    lru:{label:"LRU (Least Recently Used)",note:"Evicts the page unused for the longest time. Good approximation of Optimal; no Belady's anomaly (stack algorithm)."},
    optimal:{label:"Optimal (OPT / MIN)",note:"Evicts the page used furthest in the future. Impossible to implement for real (needs future knowledge) — it is the benchmark others are measured against."},
    lfu:{label:"LFU (Least Frequently Used)",note:"Evicts the page with the fewest references so far; ties break by least-recently-used. Old popular pages can linger (no ageing here)."}
  };
  var keys=algo==="all"?["fifo","lru","optimal","lfu"]:[algo];
  if(!ALGOS[keys[0]])throw new Error("Pick FIFO, LRU, Optimal, LFU, or compare all.");
  var out=["Page replacement — "+refs.length+" reference(s), "+frames+" frame(s)","Reference string: "+refs.join(" "),"",
    "Frames start empty, so the first "+Math.min(frames,refs.length)+" distinct pages always fault (compulsory / cold misses).",""];
  var results={};
  keys.forEach(function(k){
    var r=simulate(k);results[k]=r;
    out.push("=== "+ALGOS[k].label+" ===",ALGOS[k].note,"","Step  Ref  Frames after  Result");
    r.steps.forEach(function(s){out.push(s.i+"     "+s.page+"    ["+s.frames+"]    "+s.result);});
    out.push("","Page faults = "+r.faults+" of "+refs.length,
      "Hits        = "+r.hits,
      "Hit ratio   = "+r.hits+"/"+refs.length+" = "+(Math.round(r.hits/refs.length*1000)/10)+"%",
      "Fault rate  = "+(Math.round(r.faults/refs.length*1000)/10)+"%","");
  });
  if(keys.length>1){
    out.push("=== Comparison (fewest faults first) ===");
    keys.slice().sort(function(a,b){return results[a].faults-results[b].faults;}).forEach(function(k){
      out.push(ALGOS[k].label.split(" (")[0]+": "+results[k].faults+" faults, hit ratio "+(Math.round(results[k].hits/refs.length*1000)/10)+"%");
    });
    out.push("","Try the same string with one more frame: if FIFO faults go UP, you have reproduced Belady's anomaly. LRU and Optimal can never do that.");
  }
  out.push("","Limits: demand paging only — no prefetching, no dirty-page write-back cost, no TLB. LFU counts references since load (including the faulting one) with no periodic ageing; textbooks vary on tie-breaking, stated above.");
  return out.join("\n");
 }});
