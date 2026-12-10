/* Stackpile tool: chmod (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("chmod",{id:"chmod",cat:"Developer",name:"chmod Calculator",desc:"Translate a Unix permission mode (755) into rwx for owner/group/other — and the chmod command.",
 sample:"755",
 run:function(inp){
   var v=inp.trim();if(!/^[0-7]{3,4}$/.test(v))throw new Error("Enter a 3- or 4-digit octal mode like 755 or 644.");
   var digits=v.slice(-3).split("").map(Number),names=["Owner","Group","Other"];
   function rwx(d){return ((d&4)?"r":"-")+((d&2)?"w":"-")+((d&1)?"x":"-");}
   var out=digits.map(function(d,i){return names[i]+": "+rwx(d)+" ("+d+")";});
   out.push("","Symbolic: "+digits.map(rwx).join(""),"Command:  chmod "+v+" <file>");
   return out.join("\n");
 }});
