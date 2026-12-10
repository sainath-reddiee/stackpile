/* Stackpile tool: ascii-table (Developer). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("ascii-table",{id:"ascii-table",cat:"Developer",name:"ASCII Table",desc:"The full 0–127 ASCII chart — decimal, hex, octal and the control-character names — the reference you need when a protocol doc says 'terminate with 0x0A' or a file starts with a BOM.",
 noInput:true,
 run:function(){
   var names=["NUL","SOH","STX","ETX","EOT","ENQ","ACK","BEL","BS","HT","LF","VT","FF","CR","SO","SI","DLE","DC1","DC2","DC3","DC4","NAK","SYN","ETB","CAN","EM","SUB","ESC","FS","GS","RS","US"];
   function cell(n){
     var ch=n===32?"SPC":(n<32?names[n]:(n===127?"DEL":String.fromCharCode(n)));
     return String(n).padStart(3," ")+"  0x"+n.toString(16).toUpperCase().padStart(2,"0")+"  "+n.toString(8).padStart(3,"0")+"  "+ch.padEnd(4," ");
   }
   var lines=["Dec  Hex  Oct  Char      (four columns of 32, read down each column)",""];
   for(var r=0;r<32;r++)lines.push([r,r+32,r+64,r+96].map(cell).join("   "));
   return lines.join("\n");
 }});
