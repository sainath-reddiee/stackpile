/* Stackpile tool: bitwise-calc (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("bitwise-calc",{id:"bitwise-calc",cat:"Developer",name:"Bitwise Calculator",desc:"AND, OR, XOR, NAND, NOR, XNOR, NOT and shifts on two 32-bit integers, shown in decimal, hex and binary. The calculators other tool sites split into six pages, on one — pick the input base, enter A and B, press Run.",
 sample:"",
 extras:'<div class="row"><div><label class="f" for="bwA">A</label><input type="text" id="bwA" value="60"></div><div><label class="f" for="bwB">B</label><input type="text" id="bwB" value="13"></div><div><label class="f" for="bwBase">Input base</label><select id="bwBase"><option value="10">Decimal</option><option value="16">Hex</option><option value="2">Binary</option></select></div></div>',
 noInput:true,
 run:function(){
   var base=parseInt(($("bwBase")&&$("bwBase").value)||"10",10);
   function parseNum(id){
     var raw=(($(id)&&$(id).value)||"").trim().replace(/^0x/i,"");
     if(!raw)throw new Error("Enter both A and B.");
     var v=parseInt(raw,base);
     if(isNaN(v))throw new Error("'"+raw+"' is not a valid base-"+base+" number.");
     return v>>>0;
   }
   var a=parseNum("bwA"),b=parseNum("bwB");
   var MASK=0xffffffff;
   function fmt(label,v){
     v=v>>>0;
     return label.padEnd(10," ")+" dec "+String(v).padEnd(12," ")+" hex 0x"+v.toString(16).toUpperCase().padStart(8,"0")+"  bin "+v.toString(2).padStart(32,"0");
   }
   return [fmt("A",a),fmt("B",b),"",
     fmt("A AND B",a&b),fmt("A OR B",a|b),fmt("A XOR B",a^b),
     fmt("A NAND B",(~(a&b))&MASK),fmt("A NOR B",(~(a|b))&MASK),fmt("A XNOR B",(~(a^b))&MASK),
     fmt("NOT A",(~a)&MASK),
     fmt("A << B",b<32?((a<<b)>>>0):0),fmt("A >> B",b<32?(a>>>b):0)].join("\n");
 }});
