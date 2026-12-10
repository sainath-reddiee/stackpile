/* Stackpile tool: json-to-pdf (PDF). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("json-to-pdf",{id:"json-to-pdf",cat:"PDF",name:"JSON → PDF",desc:"Render a JSON document as a tidy, readable PDF — pretty-printed with its structure intact, one key per line — for attaching payloads to tickets, archiving API responses and sharing configs with people who do not read raw JSON. Long documents flow over as many pages as they need.",
 sample:'{"warehouse":"COMPUTE_WH","credits":12.5,"owner":{"team":"data","active":true},"tags":["etl","nightly"]}',
 run:function(inp){
   var obj;
   try{obj=JSON.parse(inp);}catch(e){throw new Error("Invalid JSON: "+e.message);}
   if(typeof PDFLib==="undefined")throw new Error("The PDF library didn't load — check your connection and reload.");
   var pretty=JSON.stringify(obj,null,2);
   return SPX.textToPdfBytes(pretty.split("\n"),"JSON document").then(function(bytes){
     dlBlob(new Blob([bytes],{type:"application/pdf"}),"document.pdf");
     return "Built document.pdf from "+pretty.split("\n").length+" line(s) of pretty-printed JSON — it is staged on the green Download bar below.";
   });
 }});
