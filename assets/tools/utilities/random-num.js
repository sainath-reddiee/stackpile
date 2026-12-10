/* Stackpile tool: random-num (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("random-num",{id:"random-num",cat:"Utilities",name:"Random Number Generator",desc:"Cryptographically random integers in a range — test data, sampling, raffles.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="rnMin">Min</label><input type="number" id="rnMin" value="1"></div><div><label class="f" for="rnMax">Max</label><input type="number" id="rnMax" value="100"></div><div><label class="f" for="rnN">How many</label><input type="number" id="rnN" value="5" min="1" max="100"></div></div>',
 noInput:true,
 run:function(){
   var mn=parseInt($("rnMin").value,10)||0,mx=parseInt($("rnMax").value,10)||0,n=Math.min(100,Math.max(1,parseInt($("rnN").value,10)||1));
   if(mx<=mn)throw new Error("Max must be greater than Min.");
   var arr=new Uint32Array(n);crypto.getRandomValues(arr);var out=[];
   for(var i=0;i<n;i++)out.push(mn+(arr[i]%(mx-mn+1)));
   return out.join("\n");
 }});
