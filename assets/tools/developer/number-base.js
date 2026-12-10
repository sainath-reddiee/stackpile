/* Stackpile tool: number-base (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("number-base",{id:"number-base",cat:"Developer",name:"Number Base Converter",desc:"Convert an integer between binary, octal, decimal and hexadecimal — bit flags, permissions, IDs.",
 sample:"255",
 extras:'<label class="f" for="nbFrom">Input is in base</label><select id="nbFrom"><option value="10" selected>Decimal (10)</option><option value="2">Binary (2)</option><option value="8">Octal (8)</option><option value="16">Hexadecimal (16)</option></select>',
 run:function(inp){
   var from=parseInt(($("nbFrom")&&$("nbFrom").value)||"10",10),n=parseInt(inp.trim(),from);
   if(isNaN(n))throw new Error("That is not a valid number in base "+from+".");
   return ["Binary (2):      "+n.toString(2),"Octal (8):       "+n.toString(8),"Decimal (10):    "+n.toString(10),"Hexadecimal (16): "+n.toString(16).toUpperCase()].join("\n");
 }});
