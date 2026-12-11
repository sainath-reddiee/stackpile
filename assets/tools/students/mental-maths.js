/* Stackpile tool: mental-maths (Students). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("mental-maths",{id:"mental-maths",cat:"Students",name:"Mental Maths Practice",desc:"A fresh set of mental-maths questions each run: add, subtract, multiply, divide or a mix. Work them out in your head, then check the answers at the end.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="mmOp">Operation</label><select id="mmOp"><option value="mixed">Mixed</option><option value="add">Addition</option><option value="subtract">Subtraction</option><option value="multiply">Multiplication</option><option value="divide">Division</option></select></div><div><label class="f" for="mmCount">Questions</label><input type="number" id="mmCount" value="10" min="5" max="20" step="1"></div><div><label class="f" for="mmMax">Largest number</label><input type="number" id="mmMax" value="20" min="5" max="100" step="1"></div></div>',
 noInput:true,
 run:function(){
   var op=($("mmOp")&&$("mmOp").value)||"mixed";
   var count=parseInt($("mmCount").value,10),max=parseInt($("mmMax").value,10);
   if(!(count>=5&&count<=20))throw new Error("Enter a question count from 5 to 20.");
   if(!(max>=5&&max<=100))throw new Error("Enter a largest number from 5 to 100.");
   var ops=["add","subtract","multiply","divide"];
   function ri(lo,hi){return lo+Math.floor(Math.random()*(hi-lo+1));}
   var qs=[],i,o,a,b,ans,txt;
   for(i=0;i<count;i++){
     o=(op==="mixed")?ops[Math.floor(Math.random()*ops.length)]:op;
     if(o==="add"){a=ri(2,max);b=ri(2,max);ans=a+b;txt=a+" + "+b+" = ?";}
     else if(o==="subtract"){a=ri(2,max);b=ri(2,a);ans=a-b;txt=a+" - "+b+" = ?";}
     else if(o==="multiply"){a=ri(2,Math.min(max,12));b=ri(2,Math.min(max,12));ans=a*b;txt=a+" x "+b+" = ?";}
     else{b=ri(2,Math.min(max,12));ans=ri(2,Math.min(max,12));a=b*ans;txt=a+" / "+b+" = ?";}
     qs.push({q:txt,a:ans});
   }
   var out=["Mental maths: "+count+" question"+(count===1?"":"s")+" ("+op+")","Work them out in your head, then scroll to the answers.",""];
   qs.forEach(function(q,i){out.push((i+1)+". "+q.q);});
   out.push("","ANSWERS:","");
   qs.forEach(function(q,i){out.push((i+1)+". "+q.q.replace(" = ?"," = "+q.a));});
   out.push("","Score yourself out of "+count+". Missed one? Work it again on paper before the next round.");
   return out.join("\n");
 }});
