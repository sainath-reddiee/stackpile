/* Stackpile tool: uuid (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("uuid",{id:"uuid",cat:"Developer",name:"UUID Generator",desc:"Generate random UUID v4 values for surrogate keys, idempotency keys and test fixtures.",
 sample:"",
 extras:'<label class="f" for="optCount">How many</label><input type="number" id="optCount" value="5" min="1" max="100">',
 noInput:true,
 run:function(){
   var n=Math.min(100,Math.max(1,parseInt(($("optCount")&&$("optCount").value)||"5",10)||5)),out=[];
   for(var i=0;i<n;i++)out.push(crypto.randomUUID());
   return out.join("\n");
 }});
