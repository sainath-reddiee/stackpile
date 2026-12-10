/* Stackpile tool: xml-validator (Data & Formats). Loaded on demand by assets/js/tool-lazy.js. */
"use strict";
__lazyFill("xml-validator",{id:"xml-validator",cat:"Data & Formats",name:"XML Validator",desc:"Check an XML document for well-formedness with the browser's real XML parser and get a structural summary: root element, element and attribute counts, maximum depth. If the document is malformed, the parser's own complaint is shown. (DTD / XSD schema validation needs the schema engine of a server tool — this checks the document itself, thoroughly.)",
 sample:"<catalog><book id=\"1\"><title>Data Pipelines</title></book></catalog>",
 run:function(inp){
   if(!inp.trim())throw new Error("Paste some XML first.");
   var doc=new DOMParser().parseFromString(inp.trim(),"text/xml");
   var err=doc.getElementsByTagName("parsererror");
   if(err.length){
     return "✗ Not well-formed XML.\n\nThe parser reports:\n"+(err[0].textContent||"").replace(/\s+/g," ").trim().slice(0,400);
   }
   var total=0,attrs=0,maxDepth=0;
   function walk(el,depth){
     total++;attrs+=el.attributes.length;maxDepth=Math.max(maxDepth,depth);
     for(var i=0;i<el.childNodes.length;i++)if(el.childNodes[i].nodeType===1)walk(el.childNodes[i],depth+1);
   }
   walk(doc.documentElement,1);
   var ns=doc.documentElement.namespaceURI;
   return ["✓ Well-formed XML.","",
     "Root element: <"+doc.documentElement.tagName+">",
     "Elements: "+total,
     "Attributes: "+attrs,
     "Maximum depth: "+maxDepth,
     ns&&ns!=="null"?"Namespace: "+ns:"Namespace: (none declared on the root)"].join("\n");
 }});
