/* Stackpile tool: roman-numerals (Students). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("roman-numerals",{id:"roman-numerals",cat:"Students",name:"Roman Numeral Converter",desc:"Convert between ordinary numbers (1 to 3999) and Roman numerals, with the place-value breakdown shown so you can see how the numeral is built.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="rnDir">Convert</label><select id="rnDir"><option value="to">Number to Roman</option><option value="from">Roman to Number</option></select></div><div><label class="f" for="rnVal">Value</label><input type="text" id="rnVal" value="2026"></div></div>',
 noInput:true,
 run:function(){
   var dir=($("rnDir")&&$("rnDir").value)||"to";
   var v=($("rnVal").value||"").trim();
   var table=[[1000,"M"],[900,"CM"],[500,"D"],[400,"CD"],[100,"C"],[90,"XC"],[50,"L"],[40,"XL"],[10,"X"],[9,"IX"],[5,"V"],[4,"IV"],[1,"I"]];
   function toRoman(n){
     var out="",parts=[],i;
     for(i=0;i<table.length;i++){while(n>=table[i][0]){out+=table[i][1];parts.push(table[i][0]+" = "+table[i][1]);n-=table[i][0];}}
     return {roman:out,parts:parts};
   }
   function fromRoman(s){
     var map={I:1,V:5,X:10,L:50,C:100,D:500,M:1000},total=0,i;
     for(i=0;i<s.length;i++){var cur=map[s[i]],nxt=map[s[i+1]]||0;total+=(cur<nxt?-cur:cur);}
     return total;
   }
   if(dir==="to"){
     if(!/^\d+$/.test(v))throw new Error("Enter a whole number from 1 to 3999.");
     var n=parseInt(v,10);
     if(n<1||n>3999)throw new Error("Roman numerals in this tool cover 1 to 3999 only.");
     var r=toRoman(n);
     return ["Number: "+n,"Roman: "+r.roman,"Breakdown: "+r.parts.join(" + "),"Check: "+r.roman+" = "+n].join("\n");
   }
   var s=v.toUpperCase();
   if(!/^[IVXLCDM]+$/.test(s))throw new Error("Enter a Roman numeral using only I, V, X, L, C, D and M.");
   var num=fromRoman(s);
   if(num<1||num>3999)throw new Error("That numeral is outside 1 to 3999.");
   if(toRoman(num).roman!==s)throw new Error("That is not a standard Roman numeral. Check the order: larger values first, with at most one smaller value before a larger one (for example IV, not IIII).");
   var br=toRoman(num);
   return ["Roman: "+s,"Number: "+num,"Breakdown: "+br.parts.join(" + "),"Check: "+num+" = "+s].join("\n");
 }});
