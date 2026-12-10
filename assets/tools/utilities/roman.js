/* Stackpile tool: roman (Utilities). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("roman",{id:"roman",cat:"Utilities",name:"Roman Numeral Converter",desc:"Numbers to Roman numerals and back — years, outlines, chapters.",
 sample:"2026",
 run:function(inp){
   var v=inp.trim().toUpperCase();
   if(/^\d+$/.test(v)){var n=parseInt(v,10);if(n<1||n>3999)throw new Error("Enter a number between 1 and 3999.");var table=[[1000,"M"],[900,"CM"],[500,"D"],[400,"CD"],[100,"C"],[90,"XC"],[50,"L"],[40,"XL"],[10,"X"],[9,"IX"],[5,"V"],[4,"IV"],[1,"I"]],out="";table.forEach(function(t){while(n>=t[0]){out+=t[1];n-=t[0];}});return v+" = "+out;}
   var vals={I:1,V:5,X:10,L:50,C:100,D:500,M:1000},total=0,prev=0;
   for(var i=v.length-1;i>=0;i--){var cur=vals[v[i]];if(!cur)throw new Error("Not a Roman numeral or a number.");if(cur<prev)total-=cur;else total+=cur;prev=cur;}
   return v+" = "+total;
 }});
