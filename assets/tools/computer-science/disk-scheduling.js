/* Stackpile tool: disk-scheduling (Computer Science). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("disk-scheduling",{id:"disk-scheduling",cat:"Computer Science",name:"Disk Scheduling Simulator",desc:"FCFS, SSTF, SCAN, C-SCAN, LOOK and C-LOOK disk scheduling with seek sequences, total head movement and comparison.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="dsQueue">Request queue (cylinder numbers)</label><input type="text" id="dsQueue" value="98 183 37 122 14 124 65 67"></div></div><div class="row"><div><label class="f" for="dsHead">Head position</label><input type="number" id="dsHead" value="53" min="0" step="1"></div><div><label class="f" for="dsSize">Disk size (cylinders, 0 to size-1)</label><input type="number" id="dsSize" value="200" min="2" step="1"></div><div><label class="f" for="dsDir">Initial direction</label><select id="dsDir"><option value="up">Towards higher cylinders</option><option value="down">Towards lower cylinders</option></select></div><div><label class="f" for="dsAlgo">Algorithm</label><select id="dsAlgo"><option value="all">Compare all six</option><option value="fcfs">FCFS</option><option value="sstf">SSTF</option><option value="scan">SCAN</option><option value="cscan">C-SCAN</option><option value="look">LOOK</option><option value="clook">C-LOOK</option></select></div></div><p class="mono">Default is the classic textbook queue. SCAN/C-SCAN travel to the physical end of the disk; LOOK/C-LOOK turn at the last request.</p>',
 noInput:true,
 run:function(){
  var raw=($("dsQueue").value||"").trim();
  if(!raw)throw new Error("Enter the request queue, e.g. 98 183 37 122 14 124 65 67");
  var queue=raw.split(/[\s,]+/).filter(Boolean).map(Number);
  if(queue.some(function(x){return !isFinite(x)||Math.floor(x)!==x||x<0;}))throw new Error("Every request must be a whole cylinder number of 0 or more.");
  if(queue.length>100)throw new Error("At most 100 requests for a readable seek sequence.");
  var head=parseFloat($("dsHead").value),size=parseFloat($("dsSize").value);
  var dir=($("dsDir")&&$("dsDir").value)||"up";
  var algo=($("dsAlgo")&&$("dsAlgo").value)||"all";
  if(!(size>=2)||Math.floor(size)!==size)throw new Error("Disk size must be a whole number of at least 2 cylinders.");
  if(!(head>=0&&head<size)||Math.floor(head)!==head)throw new Error("Head position must be a cylinder between 0 and "+(size-1)+".");
  var bad=queue.filter(function(x){return x>=size;});
  if(bad.length)throw new Error("Request(s) "+bad.join(", ")+" are outside the disk (cylinders 0-"+(size-1)+"). Increase the disk size or fix the queue.");
  var maxC=size-1,up=dir==="up";
  function total(seq){var t=0,prev=head;seq.forEach(function(x){t+=Math.abs(x-prev);prev=x;});return t;}
  function sortedUnique(){return queue.slice();}
  function fcfs(){return queue.slice();}
  function sstf(){
    var pending=queue.slice(),seq=[],cur=head;
    while(pending.length){
      var best=0;
      for(var i=1;i<pending.length;i++){
        var d=Math.abs(pending[i]-cur),bd=Math.abs(pending[best]-cur);
        if(d<bd||(d===bd&&pending[i]<pending[best]))best=i;
      }
      cur=pending.splice(best,1)[0];seq.push(cur);
    }
    return seq;
  }
  function split(){
    var above=queue.filter(function(x){return x>=head;}).sort(function(a,b){return a-b;});
    var below=queue.filter(function(x){return x<head;}).sort(function(a,b){return a-b;});
    return {above:above,below:below};
  }
  function scan(){
    var s=split();
    if(up)return s.above.concat([maxC],s.below.slice().reverse());
    return s.below.slice().reverse().concat([0],s.above);
  }
  function cscan(){
    var s=split();
    if(up)return s.above.concat([maxC,0],s.below);
    return s.below.slice().reverse().concat([0,maxC],s.above.slice().reverse());
  }
  function look(){
    var s=split();
    if(up)return s.above.concat(s.below.slice().reverse());
    return s.below.slice().reverse().concat(s.above);
  }
  function clook(){
    var s=split();
    if(up)return s.above.concat(s.below);
    return s.below.slice().reverse().concat(s.above.slice().reverse());
  }
  var ALGOS={
    fcfs:{label:"FCFS",fn:fcfs,note:"Serves requests in arrival order. Fair, no starvation, but the head zig-zags — usually the worst total movement."},
    sstf:{label:"SSTF (Shortest Seek Time First)",fn:sstf,note:"Always serves the nearest pending request (ties: lower cylinder). Greedy and fast, but far requests can starve under steady load."},
    scan:{label:"SCAN (elevator)",fn:scan,note:"Sweeps in the initial direction to the physical end of the disk ("+(up?maxC:0)+"), serving on the way, then reverses. Requests just missed wait a full sweep."},
    cscan:{label:"C-SCAN (circular SCAN)",fn:cscan,note:"Sweeps one way only, then jumps back to the start (the jump counts in total movement) — more uniform waiting times than SCAN."},
    look:{label:"LOOK",fn:look,note:"Like SCAN but turns at the last request in each direction instead of travelling to the physical end. What real elevators (and disks) do."},
    clook:{label:"C-LOOK",fn:clook,note:"Like C-SCAN but jumps from the last request in the sweep direction straight to the furthest request at the other end."}
  };
  var keys=algo==="all"?["fcfs","sstf","scan","cscan","look","clook"]:[algo];
  if(!ALGOS[keys[0]])throw new Error("Pick FCFS, SSTF, SCAN, C-SCAN, LOOK, C-LOOK, or compare all.");
  var out=["Disk scheduling — head at "+head+", disk cylinders 0-"+maxC+", initial direction "+(up?"up (towards "+maxC+")":"down (towards 0)"),
    "Queue ("+queue.length+" requests): "+queue.join(", "),"",
    "Total head movement = sum of |next - current| along the seek sequence, including end-of-disk travel and circular jumps.",""];
  var results={};
  keys.forEach(function(k){
    var seq=ALGOS[k].fn(),t=total(seq);results[k]={seq:seq,total:t};
    var legs=[],prev=head;
    seq.forEach(function(x){legs.push(prev+"->"+x+" ("+Math.abs(x-prev)+")");prev=x;});
    out.push("=== "+ALGOS[k].label+" ===",ALGOS[k].note,"",
      "Seek sequence: "+head+" -> "+seq.join(" -> "),
      "Movement: "+legs.join(" + "),
      "Total head movement = "+t+" cylinders",
      "Average seek per request = "+(Math.round(t/queue.length*100)/100)+" cylinders","");
  });
  if(keys.length>1){
    out.push("=== Comparison (least head movement first) ===");
    keys.slice().sort(function(a,b){return results[a].total-results[b].total;}).forEach(function(k){
      out.push(ALGOS[k].label+": "+results[k].total+" cylinders");
    });
    var fcfsTotal=results.fcfs?results.fcfs.total:total(fcfs());
    var best=keys.slice().sort(function(a,b){return results[a].total-results[b].total;})[0];
    out.push("","Best here: "+ALGOS[best].label+" ("+results[best].total+") vs FCFS ("+fcfsTotal+") — "+(fcfsTotal?Math.round((1-results[best].total/fcfsTotal)*1000)/10:0)+"% less head movement. Totals alone do not capture fairness: SSTF can starve, SCAN-family algorithms bound the wait.");
  }
  out.push("","Limits: static queue (all requests known at time 0), seek distance only — no rotational latency, transfer time, or request arrival times. Duplicate requests are served as listed. Some textbooks do not count the C-SCAN return jump; here it is counted and shown explicitly so you can subtract it if your course excludes it.");
  return out.join("\n");
 }});
