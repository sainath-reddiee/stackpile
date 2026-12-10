/* Stackpile tool: dice (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("dice",{id:"dice",cat:"Utilities",name:"Dice Roller & Coin Flip",desc:"Roll dice and flip a coin with crypto-grade randomness — games, sampling, decisions.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="dcSides">Dice sides</label><input type="number" id="dcSides" value="6" min="2" max="100"></div><div><label class="f" for="dcN">Dice to roll</label><input type="number" id="dcN" value="2" min="1" max="20"></div></div>',
 noInput:true,
 run:function(){var sides=Math.max(2,parseInt($("dcSides").value,10)||6),n=Math.min(20,Math.max(1,parseInt($("dcN").value,10)||1));var arr=new Uint32Array(n+1);crypto.getRandomValues(arr);var rolls=[];for(var i=0;i<n;i++)rolls.push(1+arr[i]%sides);var total=rolls.reduce(function(a,b){return a+b;},0);return ["Rolls: "+rolls.join(", "),"Total: "+total,"Average: "+(total/n).toFixed(1),"","Coin flip: "+(arr[n]%2?"Heads":"Tails")].join("\n");}});
