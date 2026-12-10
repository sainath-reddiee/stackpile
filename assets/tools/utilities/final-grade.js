/* Stackpile tool: final-grade (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("final-grade",{id:"final-grade",cat:"Utilities",name:"Final Grade Calculator",desc:"What do you need on the final? Enter your current grade, how much of the course weight is already decided, and the grade you want — get the exact score the remaining work has to average, whether it is still reachable, and a table of outcomes for every final score.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="fgCur">Current grade (%)</label><input type="number" id="fgCur" value="88" min="0" max="100" step="0.1"></div><div><label class="f" for="fgDone">Course weight already decided (%)</label><input type="number" id="fgDone" value="70" min="0" max="100" step="0.1"></div><div><label class="f" for="fgTarget">Target grade (%)</label><input type="number" id="fgTarget" value="90" min="0" max="100" step="0.1"></div></div>',
 noInput:true,
 run:function(){
  var cur=parseFloat($("fgCur").value),done=parseFloat($("fgDone").value),target=parseFloat($("fgTarget").value);
  if(!(cur>=0&&cur<=100)||!(done>0&&done<100)||!(target>=0&&target<=100))throw new Error("Enter a current grade and target between 0 and 100, and a decided weight between 1 and 99.");
  var w=done/100,need=(target-cur*w)/(1-w);
  var out=[];
  if(need<=0)out.push("Target already secured: even a 0 on the remaining work leaves you at "+(cur*w).toFixed(1)+"%, above your "+target+"% target.");
  else if(need>100)out.push("Not reachable: you would need "+need.toFixed(1)+"% on the remaining work. A perfect score lands you at "+(cur*w+100*(1-w)).toFixed(1)+"% — aim there, or renegotiate the target.");
  else out.push("You need to average "+need.toFixed(1)+"% on the remaining "+(100-done)+"% of the course to finish at "+target+"%.");
  out.push("","If the remaining work scores…  →  you finish at…");
  for(var f=0;f<=100;f+=10)out.push("  "+f+"%  →  "+(cur*w+f*(1-w)).toFixed(1)+"%");
  out.push("","Weighted-average maths: final grade = current × decided weight + remaining score × remaining weight. If your course weights the final exam differently from the other remaining work, run it once per piece.");
  return out.join("\n");
 }});
