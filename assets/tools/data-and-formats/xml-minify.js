/* Stackpile tool: xml-minify (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("xml-minify",{id:"xml-minify",cat:"Data & Formats",name:"XML Minifier",desc:"Strip the pretty-printing back out of XML: whitespace between tags removed, text runs collapsed — one dense document for payloads, configs and storage.",
 sample:"<catalog>\n  <book id=\"1\">\n    <title>Data Pipelines</title>\n    <author>Asha</author>\n  </book>\n</catalog>",
 run:function(inp){
   var s=inp.trim();if(!s)throw new Error("Paste some XML first.");
   var doc=new DOMParser().parseFromString(s,"text/xml");
   if(doc.getElementsByTagName("parsererror").length)throw new Error("That is not valid XML — check for unclosed tags or unescaped & characters.");
   var out=new XMLSerializer().serializeToString(doc).replace(/>\s+</g,"><").replace(/\s+/g," ").trim();
   return out+"\n\n-- "+s.length.toLocaleString()+" → "+out.length.toLocaleString()+" characters ("+Math.max(0,Math.round((1-out.length/s.length)*100))+"% smaller). Attribute and text spacing is normalised; mixed-content documents (text interleaved with tags) can read differently — check before shipping.";
 }});
