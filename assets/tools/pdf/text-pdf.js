/* Stackpile tool: text-pdf (PDF). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("text-pdf",{id:"text-pdf",cat:"PDF",name:"Text → PDF",desc:"Turn plain text into a downloadable PDF document — notes, reports and exports, generated locally.",
 sample:"Weekly data platform report\n\nAll nightly pipelines completed.\nWarehouse spend is within budget.",
 run:function(inp){
   if(!inp.trim()) throw new Error("Enter some text first.");
   if(typeof SPX==="undefined"||!SPX.textToPdfBytes)throw new Error("The PDF engine didn't load — reload the page.");
   var lines=inp.split("\n");
   return SPX.textToPdfBytes(lines,"Text document").then(function(bytes){
     dlBlob(new Blob([bytes],{type:"application/pdf"}),"document.pdf");
     return "PDF generated — tap the green Download button below to save document.pdf ("+lines.length+" line(s)). Latin-1 and common symbols are preserved; scripts outside WinAnsi may be substituted.";
   });
 }});
