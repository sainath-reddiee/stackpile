/* Stackpile tool: multiplication-tables (Students). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("multiplication-tables",{id:"multiplication-tables",cat:"Students",name:"Multiplication Tables",desc:"Print the times table for any number, 1 to 20, up to any limit you set. Say each line aloud, then cover the answers and test yourself.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="mtNum">Number</label><input type="number" id="mtNum" value="7" min="1" max="99" step="1"></div><div><label class="f" for="mtUpTo">Up to (x)</label><input type="number" id="mtUpTo" value="12" min="1" max="20" step="1"></div></div>',
 noInput:true,
 run:function(){
   var n=parseInt($("mtNum").value,10),up=parseInt($("mtUpTo").value,10);
   if(!(n>=1&&n<=99))throw new Error("Enter a whole number from 1 to 99 for the table.");
   if(!(up>=1&&up<=20))throw new Error("Enter an upper limit from 1 to 20.");
   var out=["Times table for "+n+" (1 to "+up+")",""];
   var i;
   for(i=1;i<=up;i++){out.push(n+" x "+i+" = "+(n*i));}
   out.push("","Check: "+n+" x "+up+" = "+(n*up)+". "+n+" x 10 = "+(n*10)+".");
   return out.join("\n");
 }});
